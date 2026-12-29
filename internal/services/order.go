package services

import (
	"crypto/rand"
	"database/sql"
	"fmt"
	"math/big"
	"strings"
	"time"

	"github.com/daisonth/aclsons-go/internal/models"
	"github.com/daisonth/aclsons-go/internal/utils"
)

type OrderService struct {
	db        *sql.DB
	customers *CustomerService
	addresses *AddressService
}

func NewOrderService(db *sql.DB, customers *CustomerService, addresses *AddressService) *OrderService {
	return &OrderService{db: db, customers: customers, addresses: addresses}
}

const maxOrderNumberAttempts = 20

// MaxQuantityPerProduct is the most of one product a single order may
// contain. The storefront's cart stops at the same number (MAX_QUANTITY in
// storefront/src/stores/cartStore.ts).
const MaxQuantityPerProduct = 100

// checkItems refuses empty orders and quantities no real customer would send.
// The same product on several lines counts together. Without the limit, a huge
// quantity overflows the total and makes it negative.
func checkItems(items []OrderItemInput) error {
	if len(items) == 0 {
		return fmt.Errorf("cart is empty")
	}
	perProduct := map[int64]int{}
	for _, item := range items {
		if item.Quantity < 1 || item.Quantity > MaxQuantityPerProduct ||
			perProduct[item.ProductID]+item.Quantity > MaxQuantityPerProduct {
			return fmt.Errorf("you can order between 1 and %d of each product", MaxQuantityPerProduct)
		}
		perProduct[item.ProductID] += item.Quantity
	}
	return nil
}

// generateUniqueOrderNumber produces ORD-yymmdd-NNNNNN — digits only, no
// letters, a fresh random 6-digit suffix per attempt. Collisions are checked
// against the in-progress transaction so a same-day repeat is regenerated
// rather than violating the orders.order_number UNIQUE constraint.
func generateUniqueOrderNumber(tx *sql.Tx) (string, error) {
	datePart := time.Now().Format("060102")
	for i := 0; i < maxOrderNumberAttempts; i++ {
		n, err := rand.Int(rand.Reader, big.NewInt(1000000))
		if err != nil {
			return "", err
		}
		candidate := fmt.Sprintf("ORD-%s-%06d", datePart, n.Int64())

		var exists int
		if err := tx.QueryRow("SELECT COUNT(*) FROM orders WHERE order_number = ?", candidate).Scan(&exists); err != nil {
			return "", err
		}
		if exists == 0 {
			return candidate, nil
		}
	}
	return "", fmt.Errorf("failed to generate a unique order number")
}

type CreateOrderInput struct {
	OrderType   string // pickup, delivery
	ShopperName string
	PhoneNumber string
	Email       string
	Address     string
	City        string
	State       string
	Pincode     string
	Notes       string
	Items       []OrderItemInput

	// CustomerID is set by the checkout handler from an optional customer
	// session (middleware.OptionalCustomerAuth). 0 means guest checkout —
	// Create will find-or-create a customer by Email in that case.
	CustomerID int64
}

type OrderItemInput struct {
	ProductID int64
	Quantity  int
}

func (s *OrderService) Create(input CreateOrderInput) (*models.Order, error) {
	if err := checkItems(input.Items); err != nil {
		return nil, err
	}
	if !utils.ValidPhone(input.PhoneNumber) {
		return nil, fmt.Errorf("invalid phone number")
	}
	if !utils.ValidEmail(input.Email) {
		return nil, fmt.Errorf("invalid email address")
	}

	if input.OrderType == "delivery" {
		if !utils.ValidDeliveryPincode(input.Pincode) {
			return nil, fmt.Errorf("delivery not available to this pincode")
		}
	}

	tx, err := s.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var customerID int64
	var orderEmail string
	if input.CustomerID != 0 {
		// Logged-in checkout: always use the session customer's own email,
		// never whatever the client submitted in the form — otherwise a
		// logged-in shopper could type someone else's email and reassign
		// the order's identity.
		customerID = input.CustomerID
		ci, err := s.customers.GetContactInfoWith(tx, customerID)
		if err != nil {
			return nil, fmt.Errorf("customer not found")
		}
		orderEmail = ci.Email
	} else {
		customer, err := s.customers.FindOrCreateByEmail(tx, input.Email, input.PhoneNumber, input.ShopperName)
		if err != nil {
			return nil, err
		}
		customerID = customer.ID
		orderEmail = normalizeEmail(input.Email)
	}

	var addressID sql.NullInt64
	if input.OrderType == "delivery" {
		addr, err := s.addresses.UpsertFromOrder(tx, customerID, input.Address, input.City, input.State, input.Pincode)
		if err != nil {
			return nil, err
		}
		addressID = sql.NullInt64{Int64: addr.ID, Valid: true}
	}

	// Calculate subtotal from current product prices
	var subtotal int
	type itemSnapshot struct {
		ProductID    int64
		ProductTitle string
		PacketSize   string
		Price        int
		Quantity     int
	}
	var snapshots []itemSnapshot

	for _, item := range input.Items {
		var title string
		var packetSize sql.NullString
		var price int
		err := tx.QueryRow("SELECT title, packet_size, price FROM products WHERE id = ? AND active = 1",
			item.ProductID).Scan(&title, &packetSize, &price)
		if err != nil {
			return nil, fmt.Errorf("product %d not found or inactive", item.ProductID)
		}
		snapshots = append(snapshots, itemSnapshot{
			ProductID:    item.ProductID,
			ProductTitle: title,
			PacketSize:   packetSize.String,
			Price:        price,
			Quantity:     item.Quantity,
		})
		subtotal += price * item.Quantity
	}

	deliveryFee := 0
	if input.OrderType == "delivery" {
		deliveryFee = utils.DeliveryFeePaise
	}
	total := subtotal + deliveryFee

	orderNumber, err := generateUniqueOrderNumber(tx)
	if err != nil {
		return nil, err
	}

	result, err := tx.Exec(`
		INSERT INTO orders (order_number, order_type, order_status, shopper_name, phone_number,
		       address, city, state, pincode, subtotal, delivery_fee, total, notes, order_date,
		       customer_id, email, address_id)
		VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?, ?)
	`, orderNumber, input.OrderType, input.ShopperName, input.PhoneNumber,
		nullString(input.Address), nullString(input.City),
		nullString(input.State), nullString(input.Pincode),
		subtotal, deliveryFee, total, nullString(input.Notes),
		customerID, orderEmail, addressID)
	if err != nil {
		return nil, err
	}

	orderID, err := result.LastInsertId()
	if err != nil {
		return nil, err
	}

	// Insert order items
	for _, snap := range snapshots {
		_, err := tx.Exec(`
			INSERT INTO order_items (order_id, product_id, product_title, packet_size, quantity, price)
			VALUES (?, ?, ?, ?, ?, ?)
		`, orderID, snap.ProductID, snap.ProductTitle, nullString(snap.PacketSize),
			snap.Quantity, snap.Price)
		if err != nil {
			return nil, err
		}
	}

	// Insert initial status history
	_, err = tx.Exec(`
		INSERT INTO order_status_history (order_id, to_status, notes)
		VALUES (?, 'pending', 'Order placed')
	`, orderID)
	if err != nil {
		return nil, err
	}

	if err := tx.Commit(); err != nil {
		return nil, err
	}

	return s.GetByID(orderID)
}

const orderColumns = `id, order_number, order_type, order_status, shopper_name, phone_number,
	       address, city, state, pincode, subtotal, delivery_fee, total,
	       notes, admin_notes, active, order_date, created_at, updated_at, updated_by,
	       customer_id, email, address_id`

func scanOrder(row rowScanner) (*models.Order, error) {
	var o models.Order
	err := row.Scan(&o.ID, &o.OrderNumber, &o.OrderType, &o.OrderStatus,
		&o.ShopperName, &o.PhoneNumber, &o.Address, &o.City, &o.State, &o.Pincode,
		&o.Subtotal, &o.DeliveryFee, &o.Total,
		&o.Notes, &o.AdminNotes, &o.Active, &o.OrderDate,
		&o.CreatedAt, &o.UpdatedAt, &o.UpdatedBy,
		&o.CustomerID, &o.Email, &o.AddressID)
	if err != nil {
		return nil, err
	}
	return &o, nil
}

func (s *OrderService) GetByID(id int64) (*models.Order, error) {
	o, err := scanOrder(s.db.QueryRow("SELECT "+orderColumns+" FROM orders WHERE id = ?", id))
	if err != nil {
		return nil, err
	}

	items, err := s.GetItems(o.ID)
	if err != nil {
		return nil, err
	}
	o.Items = items

	return o, nil
}

func (s *OrderService) GetByOrderNumber(orderNumber string) (*models.Order, error) {
	var id int64
	err := s.db.QueryRow("SELECT id FROM orders WHERE order_number = ?", orderNumber).Scan(&id)
	if err != nil {
		return nil, err
	}
	return s.GetByID(id)
}

// GetByOrderNumberForCustomer scopes the lookup to a specific customer, so
// one customer can never fetch another's order by guessing an order
// number — a mismatch returns sql.ErrNoRows just like a genuinely unknown
// order number (no existence-leaking distinction between "not yours" and
// "doesn't exist").
func (s *OrderService) GetByOrderNumberForCustomer(orderNumber string, customerID int64) (*models.Order, error) {
	var id int64
	err := s.db.QueryRow(`
		SELECT id FROM orders WHERE order_number = ? AND customer_id = ?
	`, orderNumber, customerID).Scan(&id)
	if err != nil {
		return nil, err
	}
	return s.GetByID(id)
}

// ListForCustomer returns a customer's own order history, newest first.
func (s *OrderService) ListForCustomer(customerID int64, page, limit int) (*OrderListResult, error) {
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 20
	}

	var total int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM orders WHERE customer_id = ? AND active = 1`, customerID).Scan(&total); err != nil {
		return nil, err
	}

	offset := (page - 1) * limit
	rows, err := s.db.Query(`
		SELECT `+orderColumns+`
		FROM orders WHERE customer_id = ? AND active = 1
		ORDER BY created_at DESC
		LIMIT ? OFFSET ?
	`, customerID, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []models.Order
	for rows.Next() {
		o, err := scanOrder(rows)
		if err != nil {
			return nil, err
		}
		orders = append(orders, *o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	totalPages := total / limit
	if total%limit > 0 {
		totalPages++
	}

	return &OrderListResult{Orders: orders, Total: total, Page: page, Limit: limit, TotalPages: totalPages}, nil
}

func (s *OrderService) GetItems(orderID int64) ([]models.OrderItem, error) {
	rows, err := s.db.Query(`
		SELECT id, order_id, product_id, product_title, packet_size, quantity, price, created_at
		FROM order_items WHERE order_id = ?
	`, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []models.OrderItem
	for rows.Next() {
		var item models.OrderItem
		if err := rows.Scan(&item.ID, &item.OrderID, &item.ProductID,
			&item.ProductTitle, &item.PacketSize, &item.Quantity, &item.Price,
			&item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

type OrderListParams struct {
	Page   int
	Limit  int
	Status string
	Search string
}

type OrderListResult struct {
	Orders     []models.Order
	Total      int
	Page       int
	Limit      int
	TotalPages int
}

func (s *OrderService) List(params OrderListParams) (*OrderListResult, error) {
	if params.Page < 1 {
		params.Page = 1
	}
	if params.Limit < 1 || params.Limit > 100 {
		params.Limit = 20
	}

	var where []string
	var args []any

	where = append(where, "active = 1")

	if params.Status != "" {
		where = append(where, "order_status = ?")
		args = append(args, params.Status)
	}

	if params.Search != "" {
		where = append(where, "(order_number LIKE ? OR shopper_name LIKE ? OR phone_number LIKE ?)")
		q := "%" + params.Search + "%"
		args = append(args, q, q, q)
	}

	whereClause := "WHERE " + strings.Join(where, " AND ")

	var total int
	countQuery := fmt.Sprintf("SELECT COUNT(*) FROM orders %s", whereClause)
	if err := s.db.QueryRow(countQuery, args...).Scan(&total); err != nil {
		return nil, err
	}

	offset := (params.Page - 1) * params.Limit
	query := fmt.Sprintf(`
		SELECT %s
		FROM orders %s
		ORDER BY created_at DESC
		LIMIT ? OFFSET ?
	`, orderColumns, whereClause)

	args = append(args, params.Limit, offset)
	rows, err := s.db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []models.Order
	for rows.Next() {
		o, err := scanOrder(rows)
		if err != nil {
			return nil, err
		}
		orders = append(orders, *o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	totalPages := total / params.Limit
	if total%params.Limit > 0 {
		totalPages++
	}

	return &OrderListResult{
		Orders:     orders,
		Total:      total,
		Page:       params.Page,
		Limit:      params.Limit,
		TotalPages: totalPages,
	}, nil
}

// ListForExport returns every non-deleted order created on or after since —
// no pagination — for building a spreadsheet export.
func (s *OrderService) ListForExport(since time.Time) ([]models.Order, error) {
	rows, err := s.db.Query(`
		SELECT `+orderColumns+`
		FROM orders
		WHERE active = 1 AND created_at >= ?
		ORDER BY created_at DESC
	`, since.Format("2006-01-02 15:04:05"))
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []models.Order
	for rows.Next() {
		o, err := scanOrder(rows)
		if err != nil {
			return nil, err
		}
		orders = append(orders, *o)
	}
	return orders, rows.Err()
}

func (s *OrderService) UpdateStatus(id int64, newStatus string, actorID int64, notes string) error {
	var currentStatus string
	if err := s.db.QueryRow("SELECT order_status FROM orders WHERE id = ?", id).Scan(&currentStatus); err != nil {
		return err
	}

	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	_, err = tx.Exec("UPDATE orders SET order_status = ?, updated_by = ? WHERE id = ?",
		newStatus, actorID, id)
	if err != nil {
		return err
	}

	_, err = tx.Exec(`
		INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, notes)
		VALUES (?, ?, ?, ?, ?)
	`, id, currentStatus, newStatus, actorID, nullString(notes))
	if err != nil {
		return err
	}

	return tx.Commit()
}

func (s *OrderService) SoftDelete(id int64, actorID int64) error {
	_, err := s.db.Exec("UPDATE orders SET active = 0, updated_by = ? WHERE id = ?", actorID, id)
	return err
}

func (s *OrderService) UpdateAdminNotes(id int64, notes string, actorID int64) error {
	_, err := s.db.Exec("UPDATE orders SET admin_notes = ?, updated_by = ? WHERE id = ?",
		nullString(notes), actorID, id)
	return err
}

func (s *OrderService) GetStatusHistory(orderID int64) ([]models.OrderStatusHistory, error) {
	rows, err := s.db.Query(`
		SELECT h.id, h.order_id, h.from_status, h.to_status, h.changed_by, h.notes, h.created_at
		FROM order_status_history h
		WHERE h.order_id = ?
		ORDER BY h.created_at ASC
	`, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var history []models.OrderStatusHistory
	for rows.Next() {
		var h models.OrderStatusHistory
		if err := rows.Scan(&h.ID, &h.OrderID, &h.FromStatus, &h.ToStatus,
			&h.ChangedBy, &h.Notes, &h.CreatedAt); err != nil {
			return nil, err
		}
		history = append(history, h)
	}
	return history, rows.Err()
}
