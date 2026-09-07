package services

import (
	"database/sql"
	"fmt"
	"strings"

	"github.com/daisonth/aclsons-go/internal/models"
)

type ProductService struct {
	db *sql.DB
}

func NewProductService(db *sql.DB) *ProductService {
	return &ProductService{db: db}
}

type ProductListParams struct {
	Page       int
	Limit      int
	Search     string
	CategoryID int64
	Active     *bool // nil = all, true = active, false = inactive
	SortBy     string
	SortDir    string
}

type ProductListResult struct {
	Products   []models.Product
	Total      int
	Page       int
	Limit      int
	TotalPages int
}

func (s *ProductService) List(params ProductListParams) (*ProductListResult, error) {
	if params.Page < 1 {
		params.Page = 1
	}
	if params.Limit < 1 || params.Limit > 100 {
		params.Limit = 20
	}

	var where []string
	var args []any

	if params.Search != "" {
		where = append(where, "(p.title LIKE ? OR p.description LIKE ? OR CAST(p.product_code AS TEXT) LIKE ? OR p.search_tags LIKE ?)")
		q := "%" + params.Search + "%"
		args = append(args, q, q, q, q)
	}
	if params.CategoryID > 0 {
		where = append(where, "p.category_id = ?")
		args = append(args, params.CategoryID)
	}
	if params.Active != nil {
		where = append(where, "p.active = ?")
		args = append(args, boolToInt(*params.Active))
	}

	whereClause := ""
	if len(where) > 0 {
		whereClause = "WHERE " + strings.Join(where, " AND ")
	}

	// Count total
	var total int
	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM products p %s", whereClause)
	if err := s.db.QueryRow(countQuery, args...).Scan(&total); err != nil {
		return nil, err
	}

	// Sort
	sortCol := "p.display_order"
	switch params.SortBy {
	case "title":
		sortCol = "p.title"
	case "price":
		sortCol = "p.price"
	case "product_code":
		sortCol = "p.product_code"
	case "created_at":
		sortCol = "p.created_at"
	}
	sortDir := "ASC"
	if strings.EqualFold(params.SortDir, "desc") {
		sortDir = "DESC"
	}

	offset := (params.Page - 1) * params.Limit
	query := fmt.Sprintf(`
		SELECT p.id, p.product_code, p.title, p.description, p.packet_size,
		       p.price, p.category_id, p.display_order, p.active,
		       p.is_featured, p.featured_order, p.search_tags,
		       p.created_at, p.created_by, p.updated_at, p.updated_by,
		       c.name, c.slug
		FROM products p
		LEFT JOIN categories c ON p.category_id = c.id
		%s
		ORDER BY %s %s
		LIMIT ? OFFSET ?
	`, whereClause, sortCol, sortDir)

	args = append(args, params.Limit, offset)
	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []models.Product
	for rows.Next() {
		var p models.Product
		if err := rows.Scan(&p.ID, &p.ProductCode, &p.Title, &p.Description,
			&p.PacketSize, &p.Price, &p.CategoryID, &p.DisplayOrder, &p.Active,
			&p.IsFeatured, &p.FeaturedOrder, &p.SearchTags,
			&p.CreatedAt, &p.CreatedBy, &p.UpdatedAt, &p.UpdatedBy,
			&p.CategoryName, &p.CategorySlug); err != nil {
			return nil, err
		}
		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Load images for each product
	for i := range products {
		images, err := s.GetImages(products[i].ID)
		if err != nil {
			return nil, err
		}
		products[i].Images = images
	}

	totalPages := total / params.Limit
	if total%params.Limit > 0 {
		totalPages++
	}

	return &ProductListResult{
		Products:   products,
		Total:      total,
		Page:       params.Page,
		Limit:      params.Limit,
		TotalPages: totalPages,
	}, nil
}

// ListForExport returns every product matching the given filters/sort — no
// pagination — for building a spreadsheet export. Mirrors List's WHERE/ORDER
// BY construction but skips the LIMIT/OFFSET and the per-product image load
// (not needed for a spreadsheet row).
func (s *ProductService) ListForExport(params ProductListParams) ([]models.Product, error) {
	var where []string
	var args []any

	if params.Search != "" {
		where = append(where, "(p.title LIKE ? OR p.description LIKE ? OR CAST(p.product_code AS TEXT) LIKE ? OR p.search_tags LIKE ?)")
		q := "%" + params.Search + "%"
		args = append(args, q, q, q, q)
	}
	if params.CategoryID > 0 {
		where = append(where, "p.category_id = ?")
		args = append(args, params.CategoryID)
	}
	if params.Active != nil {
		where = append(where, "p.active = ?")
		args = append(args, boolToInt(*params.Active))
	}

	whereClause := ""
	if len(where) > 0 {
		whereClause = "WHERE " + strings.Join(where, " AND ")
	}

	sortCol := "p.display_order"
	switch params.SortBy {
	case "title":
		sortCol = "p.title"
	case "price":
		sortCol = "p.price"
	case "product_code":
		sortCol = "p.product_code"
	case "created_at":
		sortCol = "p.created_at"
	}
	sortDir := "ASC"
	if strings.EqualFold(params.SortDir, "desc") {
		sortDir = "DESC"
	}

	query := fmt.Sprintf(`
		SELECT p.id, p.product_code, p.title, p.description, p.packet_size,
		       p.price, p.category_id, p.display_order, p.active,
		       p.is_featured, p.featured_order, p.search_tags,
		       p.created_at, p.created_by, p.updated_at, p.updated_by,
		       c.name, c.slug
		FROM products p
		LEFT JOIN categories c ON p.category_id = c.id
		%s
		ORDER BY %s %s
	`, whereClause, sortCol, sortDir)

	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []models.Product
	for rows.Next() {
		var p models.Product
		if err := rows.Scan(&p.ID, &p.ProductCode, &p.Title, &p.Description,
			&p.PacketSize, &p.Price, &p.CategoryID, &p.DisplayOrder, &p.Active,
			&p.IsFeatured, &p.FeaturedOrder, &p.SearchTags,
			&p.CreatedAt, &p.CreatedBy, &p.UpdatedAt, &p.UpdatedBy,
			&p.CategoryName, &p.CategorySlug); err != nil {
			return nil, err
		}
		products = append(products, p)
	}
	return products, rows.Err()
}

func (s *ProductService) GetByID(id int64) (*models.Product, error) {
	var p models.Product
	err := s.db.QueryRow(`
		SELECT p.id, p.product_code, p.title, p.description, p.packet_size,
		       p.price, p.category_id, p.display_order, p.active,
		       p.is_featured, p.featured_order, p.search_tags,
		       p.created_at, p.created_by, p.updated_at, p.updated_by,
		       c.name, c.slug
		FROM products p
		LEFT JOIN categories c ON p.category_id = c.id
		WHERE p.id = ?
	`, id).Scan(&p.ID, &p.ProductCode, &p.Title, &p.Description,
		&p.PacketSize, &p.Price, &p.CategoryID, &p.DisplayOrder, &p.Active,
		&p.IsFeatured, &p.FeaturedOrder, &p.SearchTags,
		&p.CreatedAt, &p.CreatedBy, &p.UpdatedAt, &p.UpdatedBy,
		&p.CategoryName, &p.CategorySlug)
	if err != nil {
		return nil, err
	}

	images, err := s.GetImages(p.ID)
	if err != nil {
		return nil, err
	}
	p.Images = images

	return &p, nil
}

func (s *ProductService) GetFeatured() ([]models.Product, error) {
	rows, err := s.db.Query(`
		SELECT p.id, p.product_code, p.title, p.description, p.packet_size,
		       p.price, p.category_id, p.display_order, p.active,
		       p.is_featured, p.featured_order, p.search_tags,
		       p.created_at, p.created_by, p.updated_at, p.updated_by,
		       c.name, c.slug
		FROM products p
		LEFT JOIN categories c ON p.category_id = c.id
		WHERE p.is_featured = 1 AND p.active = 1
		ORDER BY p.featured_order ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []models.Product
	for rows.Next() {
		var p models.Product
		if err := rows.Scan(&p.ID, &p.ProductCode, &p.Title, &p.Description,
			&p.PacketSize, &p.Price, &p.CategoryID, &p.DisplayOrder, &p.Active,
			&p.IsFeatured, &p.FeaturedOrder, &p.SearchTags,
			&p.CreatedAt, &p.CreatedBy, &p.UpdatedAt, &p.UpdatedBy,
			&p.CategoryName, &p.CategorySlug); err != nil {
			return nil, err
		}
		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range products {
		images, err := s.GetImages(products[i].ID)
		if err != nil {
			return nil, err
		}
		products[i].Images = images
	}

	return products, nil
}

func (s *ProductService) GetImages(productID int64) ([]models.ProductImage, error) {
	rows, err := s.db.Query(`
		SELECT id, product_id, image_url, display_order, created_at, created_by
		FROM product_images
		WHERE product_id = ?
		ORDER BY display_order ASC
	`, productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var images []models.ProductImage
	for rows.Next() {
		var img models.ProductImage
		if err := rows.Scan(&img.ID, &img.ProductID, &img.ImageURL, &img.DisplayOrder,
			&img.CreatedAt, &img.CreatedBy); err != nil {
			return nil, err
		}
		images = append(images, img)
	}
	return images, rows.Err()
}

type CreateProductInput struct {
	Title       string
	Description string
	PacketSize  string
	Price       int // paise
	CategoryID  int64
	Active      bool
	IsFeatured  bool
	SearchTags  string
}

func (s *ProductService) Create(input CreateProductInput, actorID int64) (int64, error) {
	// Auto-generate product_code
	var maxCode sql.NullInt64
	s.db.QueryRow("SELECT MAX(product_code) FROM products").Scan(&maxCode)
	nextCode := 100
	if maxCode.Valid && int(maxCode.Int64) >= 100 {
		nextCode = int(maxCode.Int64) + 1
	}

	var categoryID any
	if input.CategoryID > 0 {
		categoryID = input.CategoryID
	}

	result, err := s.db.Exec(`
		INSERT INTO products (product_code, title, description, packet_size, price,
		       category_id, active, is_featured, search_tags, created_by, updated_by)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, nextCode, input.Title, nullString(input.Description), nullString(input.PacketSize),
		input.Price, categoryID, boolToInt(input.Active), boolToInt(input.IsFeatured),
		nullString(input.SearchTags), actorID, actorID)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

type UpdateProductInput struct {
	Title       string
	Description string
	PacketSize  string
	Price       int
	CategoryID  int64
	Active      bool
	IsFeatured  bool
	SearchTags  string
}

func (s *ProductService) Update(id int64, input UpdateProductInput, actorID int64) error {
	var categoryID any
	if input.CategoryID > 0 {
		categoryID = input.CategoryID
	}

	_, err := s.db.Exec(`
		UPDATE products SET title = ?, description = ?, packet_size = ?, price = ?,
		       category_id = ?, active = ?, is_featured = ?, search_tags = ?, updated_by = ?
		WHERE id = ?
	`, input.Title, nullString(input.Description), nullString(input.PacketSize),
		input.Price, categoryID, boolToInt(input.Active), boolToInt(input.IsFeatured),
		nullString(input.SearchTags), actorID, id)
	return err
}

func (s *ProductService) Delete(id int64) error {
	_, err := s.db.Exec("DELETE FROM products WHERE id = ?", id)
	return err
}

func (s *ProductService) ToggleFeatured(id int64, actorID int64) error {
	_, err := s.db.Exec(`
		UPDATE products SET is_featured = CASE WHEN is_featured = 1 THEN 0 ELSE 1 END,
		       updated_by = ?
		WHERE id = ?
	`, actorID, id)
	return err
}

func (s *ProductService) AddImage(productID int64, imageURL string, actorID int64) (int64, error) {
	var maxOrder sql.NullInt64
	s.db.QueryRow("SELECT MAX(display_order) FROM product_images WHERE product_id = ?", productID).Scan(&maxOrder)
	nextOrder := 0
	if maxOrder.Valid {
		nextOrder = int(maxOrder.Int64) + 1
	}

	result, err := s.db.Exec(`
		INSERT INTO product_images (product_id, image_url, display_order, created_by)
		VALUES (?, ?, ?, ?)
	`, productID, imageURL, nextOrder, actorID)
	if err != nil {
		return 0, err
	}
	return result.LastInsertId()
}

func (s *ProductService) DeleteImage(imageID int64) error {
	_, err := s.db.Exec("DELETE FROM product_images WHERE id = ?", imageID)
	return err
}

func (s *ProductService) ReorderImages(productID int64, imageOrders map[int64]int) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	for imageID, order := range imageOrders {
		if _, err := tx.Exec("UPDATE product_images SET display_order = ? WHERE id = ? AND product_id = ?",
			order, imageID, productID); err != nil {
			tx.Rollback()
			return err
		}
	}
	return tx.Commit()
}
