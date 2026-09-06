-- One row per customer, upserted on every cart sync — kept even when the
-- cart empties out, so "last synced" stays distinct from "never synced"
-- (a DELETE-only design would lose that signal once a cart clears).
CREATE TABLE IF NOT EXISTS customer_carts (
    customer_id INTEGER PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
