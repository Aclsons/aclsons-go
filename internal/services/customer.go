package services

import (
	"database/sql"
	"fmt"
	"strings"

	"github.com/daisonth/aclsons-go/internal/models"
)

const (
	CustomerStatusShadow = "shadow"
	CustomerStatusActive = "active"
)

type CustomerService struct {
	db *sql.DB
}

func NewCustomerService(db *sql.DB) *CustomerService {
	return &CustomerService{db: db}
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

// FindOrCreateByEmail looks up a customer by their contact_info.email. If
// found, it fills in name/phone only where the existing record is blank —
// a later guest checkout must never clobber a real profile with stale
// data. If not found, it creates a new "shadow" customer (no password yet)
// plus its contact_info row. Runs against q so callers (e.g.
// OrderService.Create) can include it in an existing transaction.
func (s *CustomerService) FindOrCreateByEmail(q dbtx, email, phone, name string) (*models.Customer, error) {
	email = normalizeEmail(email)

	var customerID int64
	var existingPhone sql.NullString
	err := q.QueryRow(`SELECT customer_id, phone FROM contact_info WHERE email = ?`, email).
		Scan(&customerID, &existingPhone)

	if err == nil {
		customer, err := s.getByIDWith(q, customerID)
		if err != nil {
			return nil, err
		}

		if !customer.Name.Valid && strings.TrimSpace(name) != "" {
			if _, err := q.Exec(`UPDATE customers SET name = ? WHERE id = ?`, name, customerID); err != nil {
				return nil, err
			}
			customer.Name = nullString(name)
		}
		if !existingPhone.Valid && strings.TrimSpace(phone) != "" {
			if _, err := q.Exec(`UPDATE contact_info SET phone = ? WHERE customer_id = ?`, phone, customerID); err != nil {
				return nil, err
			}
		}

		return customer, nil
	}
	if err != sql.ErrNoRows {
		return nil, err
	}

	result, err := q.Exec(`INSERT INTO customers (name, status) VALUES (?, ?)`, nullString(name), CustomerStatusShadow)
	if err != nil {
		return nil, err
	}
	customerID, err = result.LastInsertId()
	if err != nil {
		return nil, err
	}

	if _, err := q.Exec(`
		INSERT INTO contact_info (customer_id, email, phone) VALUES (?, ?, ?)
	`, customerID, email, nullString(phone)); err != nil {
		return nil, err
	}

	return s.getByIDWith(q, customerID)
}

// FindOrCreate is the standalone (non-transactional) entry point for
// FindOrCreateByEmail, for callers outside an existing transaction (e.g.
// the signup handler) — see FindOrCreateByEmail for the actual logic.
func (s *CustomerService) FindOrCreate(email, phone, name string) (*models.Customer, error) {
	return s.FindOrCreateByEmail(s.db, email, phone, name)
}

const customerColumns = `id, name, password_hash, status, claimed_at, last_login_at, is_active, created_at, updated_at`

func scanCustomer(row rowScanner) (*models.Customer, error) {
	var c models.Customer
	err := row.Scan(&c.ID, &c.Name, &c.PasswordHash, &c.Status, &c.ClaimedAt,
		&c.LastLoginAt, &c.IsActive, &c.CreatedAt, &c.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func (s *CustomerService) getByIDWith(q dbtx, id int64) (*models.Customer, error) {
	return scanCustomer(q.QueryRow("SELECT "+customerColumns+" FROM customers WHERE id = ?", id))
}

func (s *CustomerService) GetByID(id int64) (*models.Customer, error) {
	return s.getByIDWith(s.db, id)
}

func (s *CustomerService) GetByEmail(email string) (*models.Customer, error) {
	email = normalizeEmail(email)
	var customerID int64
	err := s.db.QueryRow(`SELECT customer_id FROM contact_info WHERE email = ?`, email).Scan(&customerID)
	if err != nil {
		return nil, err
	}
	return s.GetByID(customerID)
}

// GetContactInfoWith runs against q, so callers already inside a
// transaction (e.g. OrderService.Create) don't reach for a second
// connection from the underlying *sql.DB pool — this SQLite setup is
// capped at a single connection (see database.Open), so doing so would
// deadlock against the caller's own open transaction.
func (s *CustomerService) GetContactInfoWith(q dbtx, customerID int64) (*models.ContactInfo, error) {
	var ci models.ContactInfo
	err := q.QueryRow(`
		SELECT id, customer_id, email, email_verified_at, phone, phone_verified_at, created_at, updated_at
		FROM contact_info WHERE customer_id = ?
	`, customerID).Scan(&ci.ID, &ci.CustomerID, &ci.Email, &ci.EmailVerifiedAt,
		&ci.Phone, &ci.PhoneVerifiedAt, &ci.CreatedAt, &ci.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &ci, nil
}

func (s *CustomerService) GetContactInfo(customerID int64) (*models.ContactInfo, error) {
	return s.GetContactInfoWith(s.db, customerID)
}

// EmailInUse reports whether email belongs to a customer other than
// excludingCustomerID (0 to check against all customers).
func (s *CustomerService) EmailInUse(email string, excludingCustomerID int64) (bool, error) {
	email = normalizeEmail(email)
	var count int
	err := s.db.QueryRow(`
		SELECT COUNT(*) FROM contact_info WHERE email = ? AND customer_id != ?
	`, email, excludingCustomerID).Scan(&count)
	return count > 0, err
}

// SetPassword attaches a pre-hashed password to a customer, claiming a
// shadow account. Callers must have already verified the customer's email
// via OTP and hashed the password (see CustomerAuthService.HashPassword).
func (s *CustomerService) SetPassword(customerID int64, passwordHash string) error {
	_, err := s.db.Exec(`
		UPDATE customers SET password_hash = ?, status = ?, claimed_at = datetime('now')
		WHERE id = ?
	`, passwordHash, CustomerStatusActive, customerID)
	return err
}

// UpdatePhone updates a customer's phone number. No OTP verification in v1
// — see the plan's deferred-phone-OTP scope decision.
func (s *CustomerService) UpdatePhone(customerID int64, phone string) error {
	_, err := s.db.Exec(`UPDATE contact_info SET phone = ? WHERE customer_id = ?`, phone, customerID)
	return err
}

// UpdateName updates a customer's display name — not a verified identity
// field like email/phone, so no OTP gating.
func (s *CustomerService) UpdateName(customerID int64, name string) error {
	_, err := s.db.Exec(`UPDATE customers SET name = ? WHERE id = ?`, nullString(name), customerID)
	return err
}

// UpdateEmail changes a customer's login email and marks it verified.
// Callers must have already verified the new email via OTP.
func (s *CustomerService) UpdateEmail(customerID int64, newEmail string) error {
	newEmail = normalizeEmail(newEmail)
	_, err := s.db.Exec(`
		UPDATE contact_info SET email = ?, email_verified_at = datetime('now') WHERE customer_id = ?
	`, newEmail, customerID)
	return err
}

// MarkEmailVerified sets email_verified_at without changing the email —
// used at signup-verify time, where the email doesn't change but its
// verification status does.
func (s *CustomerService) MarkEmailVerified(customerID int64) error {
	_, err := s.db.Exec(`
		UPDATE contact_info SET email_verified_at = datetime('now') WHERE customer_id = ?
	`, customerID)
	return err
}

func (s *CustomerService) TouchLastLogin(customerID int64) error {
	_, err := s.db.Exec(`UPDATE customers SET last_login_at = datetime('now') WHERE id = ?`, customerID)
	return err
}

var ErrCustomerNotFound = fmt.Errorf("customer not found")

// --- Admin list/detail ---

type CustomerListItem struct {
	ID          int64
	Name        sql.NullString
	Email       string
	Phone       sql.NullString
	Status      string
	CreatedAt   string
	LastLoginAt sql.NullString
	IsActive    bool
	OrderCount  int
	TotalSpent  int // paise
}

type CustomerListParams struct {
	Page   int
	Limit  int
	Search string
	Sort   string // newest (default), oldest, name-asc, name-desc, orders-desc, spent-desc
}

type CustomerListResult struct {
	Customers  []CustomerListItem
	Total      int
	Page       int
	Limit      int
	TotalPages int
}

const customerListFrom = `
	FROM customers c
	JOIN contact_info ci ON ci.customer_id = c.id
	LEFT JOIN (
		SELECT customer_id, COUNT(*) AS order_count, SUM(total) AS total_spent
		FROM orders WHERE active = 1
		GROUP BY customer_id
	) stats ON stats.customer_id = c.id
`

func customerSortClause(sort string) string {
	switch sort {
	case "oldest":
		return "c.created_at ASC"
	case "name-asc":
		return "COALESCE(c.name, '') ASC"
	case "name-desc":
		return "COALESCE(c.name, '') DESC"
	case "orders-desc":
		return "order_count DESC"
	case "spent-desc":
		return "total_spent DESC"
	default: // "newest"
		return "c.created_at DESC"
	}
}

func (s *CustomerService) List(params CustomerListParams) (*CustomerListResult, error) {
	if params.Page < 1 {
		params.Page = 1
	}
	if params.Limit < 1 || params.Limit > 100 {
		params.Limit = 25
	}

	var where string
	var args []any
	if params.Search != "" {
		where = "WHERE (c.name LIKE ? OR ci.email LIKE ? OR ci.phone LIKE ?)"
		q := "%" + params.Search + "%"
		args = append(args, q, q, q)
	}

	var total int
	countQuery := "SELECT COUNT(*) " + customerListFrom + where
	if err := s.db.QueryRow(countQuery, args...).Scan(&total); err != nil {
		return nil, err
	}

	offset := (params.Page - 1) * params.Limit
	query := `SELECT c.id, c.name, ci.email, ci.phone, c.status, c.created_at, c.last_login_at, c.is_active,
		       COALESCE(stats.order_count, 0) AS order_count, COALESCE(stats.total_spent, 0) AS total_spent ` +
		customerListFrom + where + " ORDER BY " + customerSortClause(params.Sort) + " LIMIT ? OFFSET ?"

	rows, err := s.db.Query(query, append(args, params.Limit, offset)...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var customers []CustomerListItem
	for rows.Next() {
		var item CustomerListItem
		if err := rows.Scan(&item.ID, &item.Name, &item.Email, &item.Phone, &item.Status,
			&item.CreatedAt, &item.LastLoginAt, &item.IsActive, &item.OrderCount, &item.TotalSpent); err != nil {
			return nil, err
		}
		customers = append(customers, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	totalPages := total / params.Limit
	if total%params.Limit > 0 {
		totalPages++
	}

	return &CustomerListResult{
		Customers: customers, Total: total, Page: params.Page, Limit: params.Limit, TotalPages: totalPages,
	}, nil
}

// GetStats returns the order count and lifetime spend (paise, active orders
// only) for one customer — the same aggregate List computes per row, used
// on the detail page header.
func (s *CustomerService) GetStats(customerID int64) (orderCount int, totalSpent int, err error) {
	err = s.db.QueryRow(`
		SELECT COUNT(*), COALESCE(SUM(total), 0) FROM orders WHERE customer_id = ? AND active = 1
	`, customerID).Scan(&orderCount, &totalSpent)
	return orderCount, totalSpent, err
}
