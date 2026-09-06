package models

import "database/sql"

type Customer struct {
	ID           int64
	Name         sql.NullString
	PasswordHash sql.NullString
	Status       string // shadow, active
	ClaimedAt    sql.NullString
	LastLoginAt  sql.NullString
	IsActive     bool
	CreatedAt    string
	UpdatedAt    string
}

type ContactInfo struct {
	ID              int64
	CustomerID      int64
	Email           string
	EmailVerifiedAt sql.NullString
	Phone           sql.NullString
	PhoneVerifiedAt sql.NullString
	CreatedAt       string
	UpdatedAt       string
}

type Address struct {
	ID          int64
	CustomerID  int64
	Label       sql.NullString
	AddressLine string
	City        string
	State       string
	Pincode     string
	IsDefault   bool
	Active      bool
	CreatedAt   string
	UpdatedAt   string
}

type CustomerSession struct {
	ID         int64
	CustomerID int64
	TokenHash  string
	ExpiresAt  string
	UserAgent  sql.NullString
	IPAddress  sql.NullString
	CreatedAt  string
	LastUsedAt string
}

type CustomerOTPCode struct {
	ID           int64
	CustomerID   int64
	Purpose      string
	Destination  string
	CodeHash     string
	AttemptCount int
	ConsumedAt   sql.NullString
	ExpiresAt    string
	CreatedAt    string
}
