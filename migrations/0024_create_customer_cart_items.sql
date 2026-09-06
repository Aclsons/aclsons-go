-- Stores only product_id + quantity, never title/price — a cart is a
-- current view, not a historical record, so it's joined against products
-- live at read time (see services/cart.go). ON DELETE CASCADE on product_id
-- means a deleted product just disappears from the cart view for free.
CREATE TABLE IF NOT EXISTS customer_cart_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL,
    UNIQUE(customer_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_cart_items_customer ON customer_cart_items(customer_id);
