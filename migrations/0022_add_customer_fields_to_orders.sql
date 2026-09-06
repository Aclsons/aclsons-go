-- Nullable at the DB level since historical orders have none; mandatory-ness
-- of email for new orders is enforced in Go (OrderService.Create), same
-- convention as roles being enforced in app code rather than a constraint.
ALTER TABLE orders ADD COLUMN customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN email TEXT;
ALTER TABLE orders ADD COLUMN address_id INTEGER REFERENCES addresses(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
