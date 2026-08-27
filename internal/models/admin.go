package models

import "database/sql"

type AdminUser struct {
	ID                int64
	Email             string
	PasswordHash      sql.NullString
	Name              string
	Role              string // super_admin, admin, editor
	GoogleID          sql.NullString
	AvatarURL         sql.NullString
	AuthProvider      string // local, google
	IsActive          bool
	MustResetPassword bool
	InvitedBy         sql.NullInt64
	InvitedAt         sql.NullString
	LastLoginAt       sql.NullString
	CreatedAt         string
	UpdatedAt         string
}

type AdminSession struct {
	ID          int64
	AdminUserID int64
	TokenHash   string
	ExpiresAt   string
	UserAgent   sql.NullString
	IPAddress   sql.NullString
	CreatedAt   string
	LastUsedAt  string
}
