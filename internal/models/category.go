package models

import "database/sql"

type Category struct {
	ID           int64
	Slug         string
	Name         string
	Description  sql.NullString
	ImageURL     sql.NullString
	DisplayOrder int
	IsActive     bool
	CreatedAt    string
	CreatedBy    sql.NullInt64
	UpdatedAt    string
	UpdatedBy    sql.NullInt64
}
