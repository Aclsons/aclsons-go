package admin

import (
	"net/http"
	"strconv"

	"github.com/daisonth/aclsons-go/internal/handlers/api/dto"
	"github.com/daisonth/aclsons-go/internal/services"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type AuditHandler struct {
	audit *services.AuditService
}

func NewAuditHandler(audit *services.AuditService) *AuditHandler {
	return &AuditHandler{audit: audit}
}

func entityIDQueryParam(r *http.Request) (*int64, error) {
	v := r.URL.Query().Get("entityId")
	if v == "" {
		return nil, nil
	}
	id, err := strconv.ParseInt(v, 10, 64)
	if err != nil {
		return nil, err
	}
	return &id, nil
}

// List handles GET /api/admin/audit — entityType, entityId (optional), page.
// Omitting entityId returns every event for that entity type (the "per
// list" history view); passing it scopes to a single item.
func (h *AuditHandler) List(w http.ResponseWriter, r *http.Request) {
	entityType := r.URL.Query().Get("entityType")
	if entityType == "" {
		utils.WriteError(w, http.StatusBadRequest, "entityType is required")
		return
	}

	entityID, err := entityIDQueryParam(r)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid entityId")
		return
	}

	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

	result, err := h.audit.List(services.AuditLogListParams{
		EntityType: entityType,
		EntityID:   entityID,
		Action:     r.URL.Query().Get("action"),
		Label:      r.URL.Query().Get("label"),
		Field:      r.URL.Query().Get("field"),
		Page:       page,
		Limit:      limit, // AuditService.List clamps invalid/zero values to a default of 25, max 100
	})
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load audit log")
		return
	}

	utils.WriteJSON(w, http.StatusOK, dto.FromAuditLogList(result))
}

// Fields handles GET /api/admin/audit/fields — entityType, entityId
// (optional) — the distinct set of fields with any update history, used to
// populate the "what changed" filter chips.
func (h *AuditHandler) Fields(w http.ResponseWriter, r *http.Request) {
	entityType := r.URL.Query().Get("entityType")
	if entityType == "" {
		utils.WriteError(w, http.StatusBadRequest, "entityType is required")
		return
	}

	entityID, err := entityIDQueryParam(r)
	if err != nil {
		utils.WriteError(w, http.StatusBadRequest, "invalid entityId")
		return
	}

	fields, err := h.audit.ListChangedFields(entityType, entityID)
	if err != nil {
		utils.WriteError(w, http.StatusInternalServerError, "failed to load changed fields")
		return
	}

	utils.WriteJSON(w, http.StatusOK, map[string]any{"fields": fields})
}
