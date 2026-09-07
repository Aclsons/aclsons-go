package models

import "database/sql"

type Product struct {
	ID            int64
	ProductCode   int
	Title         string
	Description   sql.NullString
	PacketSize    sql.NullString
	Price         int // paise
	CategoryID    sql.NullInt64
	DisplayOrder  int
	Active        bool
	IsFeatured    bool
	FeaturedOrder sql.NullInt64
	SearchTags    sql.NullString // alternate search terms, never shown on the storefront
	CreatedAt     string
	CreatedBy     sql.NullInt64
	UpdatedAt     string
	UpdatedBy     sql.NullInt64

	// Joined fields
	CategoryName sql.NullString
	CategorySlug sql.NullString
	Images       []ProductImage
}

type ProductImage struct {
	ID           int64
	ProductID    int64
	ImageURL     string
	DisplayOrder int
	CreatedAt    string
	CreatedBy    sql.NullInt64
}
