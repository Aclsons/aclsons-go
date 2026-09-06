package models

import "database/sql"

type Order struct {
	ID          int64
	OrderNumber string
	OrderType   string // pickup, delivery
	OrderStatus string
	ShopperName string
	PhoneNumber string
	Address     sql.NullString
	City        sql.NullString
	State       sql.NullString
	Pincode     sql.NullString
	Subtotal    int // paise
	DeliveryFee int // paise
	Total       int // paise
	Notes       sql.NullString
	AdminNotes  sql.NullString
	Active      bool
	OrderDate   string
	CreatedAt   string
	UpdatedAt   string
	UpdatedBy   sql.NullInt64
	CustomerID  sql.NullInt64
	Email       sql.NullString
	AddressID   sql.NullInt64

	// Joined fields
	Items []OrderItem
}

type OrderItem struct {
	ID           int64
	OrderID      int64
	ProductID    sql.NullInt64
	ProductTitle string
	PacketSize   sql.NullString
	Quantity     int
	Price        int // paise
	CreatedAt    string
}

type OrderStatusHistory struct {
	ID         int64
	OrderID    int64
	FromStatus sql.NullString
	ToStatus   string
	ChangedBy  sql.NullInt64
	Notes      sql.NullString
	CreatedAt  string
}
