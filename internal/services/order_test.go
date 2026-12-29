package services

import (
	"database/sql"
	"errors"
	"testing"

	"github.com/daisonth/aclsons-go/internal/utils"
)

type shop struct {
	db     *sql.DB
	orders *OrderService
	rice   int64 // Rs.62.50
	pepper int64 // Rs.99.99
	hidden int64 // not for sale
}

func newShop(t *testing.T) shop {
	t.Helper()
	db := newTestDB(t)
	add := func(code int, title string, price, active int) int64 {
		return mustExec(t, db, `INSERT INTO products (product_code, title, packet_size, price, active)
			VALUES (?, ?, '1 kg', ?, ?)`, code, title, price, active)
	}
	return shop{
		db:     db,
		orders: NewOrderService(db, NewCustomerService(db), NewAddressService(db)),
		rice:   add(9001, "Matta rice", 6250, 1),
		pepper: add(9002, "Black pepper", 9999, 1),
		hidden: add(9003, "Old stock", 1000, 0),
	}
}

func pickup(email string, items ...OrderItemInput) CreateOrderInput {
	return CreateOrderInput{
		OrderType: "pickup", ShopperName: "Asha", PhoneNumber: "9876543210",
		Email: email, Items: items,
	}
}

func delivery(email, pincode string, items ...OrderItemInput) CreateOrderInput {
	in := pickup(email, items...)
	in.OrderType, in.Address, in.City, in.State, in.Pincode = "delivery", "12 Market Road", "Kochi", "Kerala", pincode
	return in
}

func TestOrderTotals(t *testing.T) {
	s := newShop(t)
	items := []OrderItemInput{{s.rice, 2}, {s.pepper, 3}}
	const subtotal = 2*6250 + 3*9999

	o, err := s.orders.Create(pickup("asha@example.com", items...))
	if err != nil {
		t.Fatal(err)
	}
	if o.Subtotal != subtotal || o.DeliveryFee != 0 || o.Total != subtotal {
		t.Errorf("pickup: got %d + %d = %d, want %d + 0", o.Subtotal, o.DeliveryFee, o.Total, subtotal)
	}

	o, err = s.orders.Create(delivery("asha@example.com", "682030", items...))
	if err != nil {
		t.Fatal(err)
	}
	if o.DeliveryFee != utils.DeliveryFeePaise || o.Total != subtotal+utils.DeliveryFeePaise {
		t.Errorf("delivery: got fee %d, total %d", o.DeliveryFee, o.Total)
	}
}

func TestLargestAllowedOrder(t *testing.T) {
	s := newShop(t)
	o, err := s.orders.Create(pickup("asha@example.com",
		OrderItemInput{s.rice, MaxQuantityPerProduct}, OrderItemInput{s.pepper, MaxQuantityPerProduct}))
	if err != nil {
		t.Fatal(err)
	}
	if want := MaxQuantityPerProduct * (6250 + 9999); o.Total != want {
		t.Errorf("got %d, want %d", o.Total, want)
	}
}

func TestOldOrdersKeepTheirPrice(t *testing.T) {
	s := newShop(t)
	placed, err := s.orders.Create(pickup("asha@example.com", OrderItemInput{s.rice, 1}))
	if err != nil {
		t.Fatal(err)
	}
	mustExec(t, s.db, `UPDATE products SET price = 9000, title = 'Renamed' WHERE id = ?`, s.rice)

	got, err := s.orders.GetByID(placed.ID)
	if err != nil {
		t.Fatal(err)
	}
	if got.Total != 6250 || got.Items[0].Price != 6250 || got.Items[0].ProductTitle != "Matta rice" {
		t.Errorf("an old order changed with the product: total %d, item %+v", got.Total, got.Items[0])
	}
}

func TestRefusedOrdersLeaveNothingBehind(t *testing.T) {
	s := newShop(t)
	rice := OrderItemInput{s.rice, 1}
	badPhone := pickup("asha@example.com", rice)
	badPhone.PhoneNumber = "12345"
	badType := pickup("asha@example.com", rice)
	badType.OrderType = "teleport"

	for name, in := range map[string]CreateOrderInput{
		"product not for sale":          pickup("asha@example.com", rice, OrderItemInput{s.hidden, 1}),
		"unknown product":               pickup("asha@example.com", rice, OrderItemInput{999999, 1}),
		"pincode outside delivery area": delivery("asha@example.com", "110001", rice),
		"bad email":                     pickup("not-an-email", rice),
		"bad phone":                     badPhone,
		"unknown order type":            badType,
		"empty cart":                    pickup("asha@example.com"),
		"zero of a product":             pickup("asha@example.com", OrderItemInput{s.rice, 0}),
		"negative quantity":             pickup("asha@example.com", rice, OrderItemInput{s.pepper, -1}),
		"too many of one product":       pickup("asha@example.com", OrderItemInput{s.rice, MaxQuantityPerProduct + 1}),
		"too many, split over lines":    pickup("asha@example.com", OrderItemInput{s.rice, MaxQuantityPerProduct}, rice),
		"quantity that overflows":       pickup("asha@example.com", OrderItemInput{s.rice, 1 << 60}),
	} {
		t.Run(name, func(t *testing.T) {
			if _, err := s.orders.Create(in); err == nil {
				t.Error("the order was accepted")
			}
			// A new customer and address are written before the items are
			// checked, so this is also a test of the rollback.
			for _, table := range []string{"orders", "order_items", "customers", "addresses"} {
				if n := count(t, s.db, table); n != 0 {
					t.Errorf("%d row(s) left in %s", n, table)
				}
			}
		})
	}
}

func TestCustomersCannotReadEachOthersOrders(t *testing.T) {
	s := newShop(t)
	mine, err := s.orders.Create(pickup("asha@example.com", OrderItemInput{s.rice, 1}))
	if err != nil {
		t.Fatal(err)
	}
	theirs, err := s.orders.Create(pickup("binu@example.com", OrderItemInput{s.rice, 1}))
	if err != nil {
		t.Fatal(err)
	}

	if _, err := s.orders.GetByOrderNumberForCustomer(mine.OrderNumber, mine.CustomerID.Int64); err != nil {
		t.Errorf("could not read own order: %v", err)
	}
	_, err = s.orders.GetByOrderNumberForCustomer(theirs.OrderNumber, mine.CustomerID.Int64)
	if !errors.Is(err, sql.ErrNoRows) {
		t.Errorf("someone else's order: got %v, want the same answer as for an unknown order", err)
	}
}

func TestLoggedInOrderUsesTheAccountsEmail(t *testing.T) {
	s := newShop(t)
	first, err := s.orders.Create(pickup("asha@example.com", OrderItemInput{s.rice, 1}))
	if err != nil {
		t.Fatal(err)
	}
	in := pickup("someone-else@example.com", OrderItemInput{s.rice, 1})
	in.CustomerID = first.CustomerID.Int64

	o, err := s.orders.Create(in)
	if err != nil {
		t.Fatal(err)
	}
	if o.Email.String != "asha@example.com" || o.CustomerID != first.CustomerID {
		t.Errorf("order went to %s (customer %d)", o.Email.String, o.CustomerID.Int64)
	}
}

func TestRepeatGuestIsOneCustomerWithOneAddress(t *testing.T) {
	s := newShop(t)
	for _, email := range []string{"asha@example.com", " Asha@Example.com "} {
		if _, err := s.orders.Create(delivery(email, "682030", OrderItemInput{s.rice, 1})); err != nil {
			t.Fatal(err)
		}
	}
	if c, a := count(t, s.db, "customers"), count(t, s.db, "addresses"); c != 1 || a != 1 {
		t.Errorf("got %d customers and %d addresses, want 1 and 1", c, a)
	}
}
