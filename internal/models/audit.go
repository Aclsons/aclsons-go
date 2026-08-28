package models

import "database/sql"

type AuditLog struct {
	ID          int64
	EntityType  string
	EntityID    int64
	EntityLabel string
	Action      string
	Changes     sql.NullString
	ActorID     sql.NullInt64
	ActorName   string
	CreatedAt   string
}
