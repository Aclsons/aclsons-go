package services

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
	"unicode"

	"github.com/daisonth/aclsons-go/internal/models"
)

type AuditService struct {
	db *sql.DB
}

func NewAuditService(db *sql.DB) *AuditService {
	return &AuditService{db: db}
}

// FieldChange is one field's before/after value in an update event. Values
// are the unwrapped Go value (nil for an absent sql.Null*, not the wrapper
// struct) so it marshals to plain JSON the frontend can render directly.
type FieldChange struct {
	From any `json:"from"`
	To   any `json:"to"`
}

// alwaysIgnoredFields are skipped on every model — bookkeeping columns that
// are never meaningful to show as a "change" in history.
var alwaysIgnoredFields = map[string]bool{
	"ID": true, "CreatedAt": true, "CreatedBy": true, "UpdatedAt": true, "UpdatedBy": true,
}

// Diff compares two structs of the same type field-by-field and returns a
// map of human-readable field label -> {from, to} for every field that
// differs. old/new must be the same struct type (pass the model, not a
// pointer). extraIgnore names additional fields to skip — joined/computed
// fields that aren't real columns on the entity (e.g. Product.CategoryName).
func (s *AuditService) Diff(old, new any, extraIgnore ...string) map[string]FieldChange {
	ignore := map[string]bool{}
	for k := range alwaysIgnoredFields {
		ignore[k] = true
	}
	for _, f := range extraIgnore {
		ignore[f] = true
	}

	changes := map[string]FieldChange{}

	oldVal := reflect.ValueOf(old)
	newVal := reflect.ValueOf(new)
	if oldVal.Kind() != reflect.Struct || newVal.Kind() != reflect.Struct {
		return changes
	}

	t := oldVal.Type()
	for i := 0; i < t.NumField(); i++ {
		field := t.Field(i)
		if !field.IsExported() || ignore[field.Name] {
			continue
		}

		ov := unwrapValue(oldVal.Field(i))
		nv := unwrapValue(newVal.Field(i))
		if reflect.DeepEqual(ov, nv) {
			continue
		}

		changes[humanizeFieldName(field.Name)] = FieldChange{From: ov, To: nv}
	}

	return changes
}

// unwrapValue turns a sql.Null* wrapper into its underlying value (or nil
// when not valid) so diffs compare actual data, not wrapper structs.
func unwrapValue(v reflect.Value) any {
	switch val := v.Interface().(type) {
	case sql.NullString:
		if !val.Valid {
			return nil
		}
		return val.String
	case sql.NullInt64:
		if !val.Valid {
			return nil
		}
		return val.Int64
	case sql.NullBool:
		if !val.Valid {
			return nil
		}
		return val.Bool
	case sql.NullFloat64:
		if !val.Valid {
			return nil
		}
		return val.Float64
	default:
		return val
	}
}

// humanizeFieldName turns a Go field name into a readable label:
// "PacketSize" -> "Packet Size", "CategoryID" -> "Category ID".
func humanizeFieldName(name string) string {
	runes := []rune(name)
	var b strings.Builder
	for i, r := range runes {
		if i > 0 && unicode.IsUpper(r) {
			prevLower := unicode.IsLower(runes[i-1])
			nextLower := i+1 < len(runes) && unicode.IsLower(runes[i+1])
			if prevLower || nextLower {
				b.WriteRune(' ')
			}
		}
		b.WriteRune(r)
	}
	return b.String()
}

// Log records one audit event. actorID of 0 is stored as NULL (system/no
// actor context, shouldn't normally happen but handled defensively).
func (s *AuditService) Log(entityType string, entityID int64, entityLabel, action string, actorID int64, actorName string, changes map[string]FieldChange) error {
	var changesJSON sql.NullString
	if len(changes) > 0 {
		b, err := json.Marshal(changes)
		if err != nil {
			return err
		}
		changesJSON = sql.NullString{String: string(b), Valid: true}
	}

	var actor sql.NullInt64
	if actorID > 0 {
		actor = sql.NullInt64{Int64: actorID, Valid: true}
	}

	_, err := s.db.Exec(`
		INSERT INTO audit_log (entity_type, entity_id, entity_label, action, changes, actor_id, actor_name)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, entityType, entityID, entityLabel, action, changesJSON, actor, actorName)
	return err
}

type AuditLogListParams struct {
	EntityType string
	EntityID   *int64 // nil = every item of this entity type
	Page       int
	Limit      int
}

type AuditLogListResult struct {
	Entries    []models.AuditLog
	Total      int
	Page       int
	Limit      int
	TotalPages int
}

func (s *AuditService) List(params AuditLogListParams) (*AuditLogListResult, error) {
	if params.Page < 1 {
		params.Page = 1
	}
	if params.Limit < 1 || params.Limit > 100 {
		params.Limit = 25
	}

	where := "WHERE audit_log.entity_type = ?"
	args := []any{params.EntityType}
	if params.EntityID != nil {
		where += " AND audit_log.entity_id = ?"
		args = append(args, *params.EntityID)
	}

	var total int
	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM audit_log %s", where)
	if err := s.db.QueryRow(countQuery, args...).Scan(&total); err != nil {
		return nil, err
	}

	// actor_email is resolved live via admin_users, not denormalized like
	// actor_name — it's only used to color an avatar, so it's fine if it
	// goes NULL once the actor's account is deleted (actor_id ON DELETE
	// SET NULL); the label already falls back to the name-only display in
	// that case, and the frontend hashes the name instead for the avatar.
	offset := (params.Page - 1) * params.Limit
	query := fmt.Sprintf(`
		SELECT audit_log.id, audit_log.entity_type, audit_log.entity_id, audit_log.entity_label,
		       audit_log.action, audit_log.changes, audit_log.actor_id, audit_log.actor_name,
		       admin_users.email, audit_log.created_at
		FROM audit_log
		LEFT JOIN admin_users ON admin_users.id = audit_log.actor_id
		%s
		ORDER BY audit_log.created_at DESC, audit_log.id DESC
		LIMIT ? OFFSET ?
	`, where)
	args = append(args, params.Limit, offset)

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var entries []models.AuditLog
	for rows.Next() {
		var e models.AuditLog
		if err := rows.Scan(&e.ID, &e.EntityType, &e.EntityID, &e.EntityLabel, &e.Action,
			&e.Changes, &e.ActorID, &e.ActorName, &e.ActorEmail, &e.CreatedAt); err != nil {
			return nil, err
		}
		entries = append(entries, e)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	totalPages := total / params.Limit
	if total%params.Limit > 0 {
		totalPages++
	}

	return &AuditLogListResult{
		Entries:    entries,
		Total:      total,
		Page:       params.Page,
		Limit:      params.Limit,
		TotalPages: totalPages,
	}, nil
}
