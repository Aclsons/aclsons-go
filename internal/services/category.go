package services

import (
	"database/sql"
	"fmt"

	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type CategoryService struct {
	db *sql.DB
}

func NewCategoryService(db *sql.DB) *CategoryService {
	return &CategoryService{db: db}
}

func (s *CategoryService) GetAll() ([]models.Category, error) {
	rows, err := s.db.Query(`
		SELECT id, slug, name, description, image_url, display_order, is_active,
		       created_at, created_by, updated_at, updated_by
		FROM categories
		ORDER BY display_order ASC, name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var categories []models.Category
	for rows.Next() {
		var c models.Category
		if err := rows.Scan(&c.ID, &c.Slug, &c.Name, &c.Description, &c.ImageURL,
			&c.DisplayOrder, &c.IsActive, &c.CreatedAt, &c.CreatedBy,
			&c.UpdatedAt, &c.UpdatedBy); err != nil {
			return nil, err
		}
		categories = append(categories, c)
	}
	return categories, rows.Err()
}

func (s *CategoryService) GetActive() ([]models.Category, error) {
	rows, err := s.db.Query(`
		SELECT id, slug, name, description, image_url, display_order, is_active,
		       created_at, created_by, updated_at, updated_by
		FROM categories
		WHERE is_active = 1
		ORDER BY display_order ASC, name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var categories []models.Category
	for rows.Next() {
		var c models.Category
		if err := rows.Scan(&c.ID, &c.Slug, &c.Name, &c.Description, &c.ImageURL,
			&c.DisplayOrder, &c.IsActive, &c.CreatedAt, &c.CreatedBy,
			&c.UpdatedAt, &c.UpdatedBy); err != nil {
			return nil, err
		}
		categories = append(categories, c)
	}
	return categories, rows.Err()
}

func (s *CategoryService) GetByID(id int64) (*models.Category, error) {
	var c models.Category
	err := s.db.QueryRow(`
		SELECT id, slug, name, description, image_url, display_order, is_active,
		       created_at, created_by, updated_at, updated_by
		FROM categories WHERE id = ?
	`, id).Scan(&c.ID, &c.Slug, &c.Name, &c.Description, &c.ImageURL,
		&c.DisplayOrder, &c.IsActive, &c.CreatedAt, &c.CreatedBy,
		&c.UpdatedAt, &c.UpdatedBy)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *CategoryService) GetBySlug(slug string) (*models.Category, error) {
	var c models.Category
	err := s.db.QueryRow(`
		SELECT id, slug, name, description, image_url, display_order, is_active,
		       created_at, created_by, updated_at, updated_by
		FROM categories WHERE slug = ?
	`, slug).Scan(&c.ID, &c.Slug, &c.Name, &c.Description, &c.ImageURL,
		&c.DisplayOrder, &c.IsActive, &c.CreatedAt, &c.CreatedBy,
		&c.UpdatedAt, &c.UpdatedBy)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

type CreateCategoryInput struct {
	Name        string
	Description string
	ImageURL    string
	IsActive    bool
}

func (s *CategoryService) Create(input CreateCategoryInput, actorID int64) (int64, error) {
	slug := utils.Slugify(input.Name)

	// Ensure unique slug
	var count int
	s.db.QueryRow("SELECT COUNT(*) FROM categories WHERE slug = ?", slug).Scan(&count)
	if count > 0 {
		slug = fmt.Sprintf("%s-%d", slug, count+1)
	}

	result, err := s.db.Exec(`
		INSERT INTO categories (slug, name, description, image_url, is_active, created_by, updated_by)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, slug, input.Name, nullString(input.Description), nullString(input.ImageURL),
		boolToInt(input.IsActive), actorID, actorID)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

type UpdateCategoryInput struct {
	Name        string
	Description string
	ImageURL    string
	IsActive    bool
}

func (s *CategoryService) Update(id int64, input UpdateCategoryInput, actorID int64) error {
	slug := utils.Slugify(input.Name)

	var count int
	s.db.QueryRow("SELECT COUNT(*) FROM categories WHERE slug = ? AND id != ?", slug, id).Scan(&count)
	if count > 0 {
		slug = fmt.Sprintf("%s-%d", slug, count+1)
	}

	_, err := s.db.Exec(`
		UPDATE categories SET slug = ?, name = ?, description = ?, image_url = ?,
		       is_active = ?, updated_by = ?
		WHERE id = ?
	`, slug, input.Name, nullString(input.Description), nullString(input.ImageURL),
		boolToInt(input.IsActive), actorID, id)
	return err
}

func (s *CategoryService) Delete(id int64) error {
	_, err := s.db.Exec("DELETE FROM categories WHERE id = ?", id)
	return err
}

func (s *CategoryService) UpdateDisplayOrder(id int64, order int, actorID int64) error {
	_, err := s.db.Exec("UPDATE categories SET display_order = ?, updated_by = ? WHERE id = ?",
		order, actorID, id)
	return err
}

// helpers

func nullString(s string) sql.NullString {
	if s == "" {
		return sql.NullString{}
	}
	return sql.NullString{String: s, Valid: true}
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}
