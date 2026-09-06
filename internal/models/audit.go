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
	ActorEmail  sql.NullString // NULL if the actor's account was later deleted (actor_id set NULL)
	CreatedAt   string
}
