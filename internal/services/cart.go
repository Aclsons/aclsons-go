package services

import (
	"database/sql"

	"github.com/daisonth/aclsons-go/internal/models"
)

type CartService struct {
	db *sql.DB
}

func NewCartService(db *sql.DB) *CartService {
	return &CartService{db: db}
}

type CartItemInput struct {
	ProductID int64
	Quantity  int
}

// Sync replaces a customer's stored cart with the given items — a one-way,
// push-only snapshot from the storefront (see storefront/src/stores/cartStore.ts),
// used only so admin can see what's currently in a logged-in customer's cart.
// Rows are inserted one at a time and a single bad product_id (e.g. a
// product deleted after it was added to a browser's local cart) is skipped
// rather than aborting the whole sync.
func (s *CartService) Sync(customerID int64, items []CartItemInput) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := tx.Exec(`
		INSERT INTO customer_carts (customer_id, updated_at) VALUES (?, datetime('now'))
		ON CONFLICT(customer_id) DO UPDATE SET updated_at = datetime('now')
	`, customerID); err != nil {
		return err
	}

	if _, err := tx.Exec(`DELETE FROM customer_cart_items WHERE customer_id = ?`, customerID); err != nil {
		return err
	}

	for _, item := range items {
		if item.Quantity <= 0 {
			continue
		}
		tx.Exec(`
			INSERT INTO customer_cart_items (customer_id, product_id, quantity) VALUES (?, ?, ?)
		`, customerID, item.ProductID, item.Quantity)
	}

	return tx.Commit()
}

func (s *CartService) GetCart(customerID int64) (*models.CustomerCart, error) {
	var cart models.CustomerCart

	err := s.db.QueryRow(`SELECT updated_at FROM customer_carts WHERE customer_id = ?`, customerID).
		Scan(&cart.UpdatedAt)
	if err != nil && err != sql.ErrNoRows {
		return nil, err
	}

	rows, err := s.db.Query(`
		SELECT ci.product_id, p.title, p.packet_size, p.price, ci.quantity,
		       (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY display_order LIMIT 1)
		FROM customer_cart_items ci
		JOIN products p ON p.id = ci.product_id
		WHERE ci.customer_id = ?
		ORDER BY ci.id
	`, customerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var item models.CartItemRow
		if err := rows.Scan(&item.ProductID, &item.Title, &item.PacketSize, &item.Price, &item.Quantity, &item.ImageURL); err != nil {
			return nil, err
		}
		cart.Items = append(cart.Items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return &cart, nil
}
