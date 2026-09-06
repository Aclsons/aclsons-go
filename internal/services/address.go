package services

import (
	"database/sql"
	"fmt"
	"strings"

	"github.com/daisonth/aclsons-go/internal/models"
)

var ErrAddressNotFound = fmt.Errorf("address not found")

type AddressService struct {
	db *sql.DB
}

func NewAddressService(db *sql.DB) *AddressService {
	return &AddressService{db: db}
}

const addressColumns = `id, customer_id, label, address_line, city, state, pincode, is_default, active, created_at, updated_at`

func scanAddress(row rowScanner) (*models.Address, error) {
	var a models.Address
	err := row.Scan(&a.ID, &a.CustomerID, &a.Label, &a.AddressLine, &a.City,
		&a.State, &a.Pincode, &a.IsDefault, &a.Active, &a.CreatedAt, &a.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &a, nil
}

func (s *AddressService) List(customerID int64) ([]models.Address, error) {
	rows, err := s.db.Query(`
		SELECT `+addressColumns+`
		FROM addresses WHERE customer_id = ? AND active = 1
		ORDER BY is_default DESC, id DESC
	`, customerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var addresses []models.Address
	for rows.Next() {
		a, err := scanAddress(rows)
		if err != nil {
			return nil, err
		}
		addresses = append(addresses, *a)
	}
	return addresses, rows.Err()
}

// GetByID fetches one address, scoped to its owning customer so a caller
// can't be handed another customer's address by guessing an ID.
func (s *AddressService) GetByID(customerID, addressID int64) (*models.Address, error) {
	a, err := scanAddress(s.db.QueryRow(`
		SELECT `+addressColumns+` FROM addresses WHERE id = ? AND customer_id = ? AND active = 1
	`, addressID, customerID))
	if err == sql.ErrNoRows {
		return nil, ErrAddressNotFound
	}
	return a, err
}

type AddressInput struct {
	Label       string
	AddressLine string
	City        string
	State       string
	Pincode     string
}

func (s *AddressService) Create(customerID int64, input AddressInput) (*models.Address, error) {
	var count int
	s.db.QueryRow(`SELECT COUNT(*) FROM addresses WHERE customer_id = ? AND active = 1`, customerID).Scan(&count)
	isDefault := boolToInt(count == 0)

	result, err := s.db.Exec(`
		INSERT INTO addresses (customer_id, label, address_line, city, state, pincode, is_default)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`, customerID, nullString(input.Label), input.AddressLine, input.City, input.State, input.Pincode, isDefault)
	if err != nil {
		return nil, err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return nil, err
	}
	return scanAddress(s.db.QueryRow("SELECT "+addressColumns+" FROM addresses WHERE id = ?", id))
}

func (s *AddressService) Update(customerID, addressID int64, input AddressInput) error {
	result, err := s.db.Exec(`
		UPDATE addresses SET label = ?, address_line = ?, city = ?, state = ?, pincode = ?
		WHERE id = ? AND customer_id = ? AND active = 1
	`, nullString(input.Label), input.AddressLine, input.City, input.State, input.Pincode, addressID, customerID)
	if err != nil {
		return err
	}
	return checkRowsAffected(result, ErrAddressNotFound)
}

func (s *AddressService) Delete(customerID, addressID int64) error {
	result, err := s.db.Exec(`
		UPDATE addresses SET active = 0 WHERE id = ? AND customer_id = ? AND active = 1
	`, addressID, customerID)
	if err != nil {
		return err
	}
	return checkRowsAffected(result, ErrAddressNotFound)
}

func (s *AddressService) SetDefault(customerID, addressID int64) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	result, err := tx.Exec(`
		UPDATE addresses SET is_default = 1 WHERE id = ? AND customer_id = ? AND active = 1
	`, addressID, customerID)
	if err != nil {
		return err
	}
	if err := checkRowsAffected(result, ErrAddressNotFound); err != nil {
		return err
	}

	if _, err := tx.Exec(`
		UPDATE addresses SET is_default = 0 WHERE customer_id = ? AND id != ?
	`, customerID, addressID); err != nil {
		return err
	}

	return tx.Commit()
}

// UpsertFromOrder saves the delivery address used on an order into the
// customer's address book, reusing an existing entry if one already
// matches (normalized address_line/city/state, exact pincode) rather than
// creating a duplicate on every repeat order to the same place.
func (s *AddressService) UpsertFromOrder(q dbtx, customerID int64, addressLine, city, state, pincode string) (*models.Address, error) {
	rows, err := q.Query(`
		SELECT `+addressColumns+` FROM addresses WHERE customer_id = ? AND active = 1
	`, customerID)
	if err != nil {
		return nil, err
	}
	var existing []models.Address
	for rows.Next() {
		a, err := scanAddress(rows)
		if err != nil {
			rows.Close()
			return nil, err
		}
		existing = append(existing, *a)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	norm := func(s string) string { return strings.ToLower(strings.TrimSpace(s)) }
	pincode = strings.TrimSpace(pincode)

	for _, a := range existing {
		if norm(a.AddressLine) == norm(addressLine) && norm(a.City) == norm(city) &&
			norm(a.State) == norm(state) && strings.TrimSpace(a.Pincode) == pincode {
			return &a, nil
		}
	}

	isDefault := boolToInt(len(existing) == 0)
	result, err := q.Exec(`
		INSERT INTO addresses (customer_id, address_line, city, state, pincode, is_default)
		VALUES (?, ?, ?, ?, ?, ?)
	`, customerID, addressLine, city, state, pincode, isDefault)
	if err != nil {
		return nil, err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return nil, err
	}
	return scanAddress(q.QueryRow("SELECT "+addressColumns+" FROM addresses WHERE id = ?", id))
}

func checkRowsAffected(result sql.Result, notFoundErr error) error {
	n, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return notFoundErr
	}
	return nil
}
