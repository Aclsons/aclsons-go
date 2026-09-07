package models

import "database/sql"

type HeroSlide struct {
	ID             int64
	Title          sql.NullString
	Subtitle       sql.NullString
	ImageURL       sql.NullString
	VideoURL       sql.NullString
	MobileVideoURL sql.NullString
	LinkURL        sql.NullString
	LinkText       sql.NullString
	DisplayOrder   int
	IsActive       bool
	CreatedAt      string
	CreatedBy      sql.NullInt64
	UpdatedAt      string
	UpdatedBy      sql.NullInt64
}

type FAQ struct {
	ID           int64
	Question     string
	Answer       string
	DisplayOrder int
	IsActive     bool
	CreatedAt    string
	CreatedBy    sql.NullInt64
	UpdatedAt    string
	UpdatedBy    sql.NullInt64
}

type Testimonial struct {
	ID           int64
	Name         string
	Content      sql.NullString
	Rating       int
	AvatarURL    sql.NullString
	IsActive     bool
	DisplayOrder int
	CreatedAt    string
	CreatedBy    sql.NullInt64
	UpdatedAt    string
	UpdatedBy    sql.NullInt64
}
