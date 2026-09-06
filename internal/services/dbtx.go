package services

import "database/sql"

// dbtx is satisfied by both *sql.DB and *sql.Tx, letting a handful of
// customer/address methods run either standalone or inside another
// service's existing transaction (see OrderService.Create, which needs
// customer find-or-create and address upsert to happen atomically with
// the order insert).
type dbtx interface {
	QueryRow(query string, args ...any) *sql.Row
	Query(query string, args ...any) (*sql.Rows, error)
	Exec(query string, args ...any) (sql.Result, error)
}
