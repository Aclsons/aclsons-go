package models

import "database/sql"

type ContactSubmission struct {
	ID        int64
	Name      string
	Email     sql.NullString
	Phone     sql.NullString
	Message   string
	IsRead    bool
	CreatedAt string
}

type NotificationRecipient struct {
	ID             int64
	Name           string
	Email          sql.NullString
	Phone          sql.NullString
	NotifyEmail    bool
	NotifyWhatsApp bool
	IsActive       bool
	CreatedAt      string
	UpdatedAt      string
}
