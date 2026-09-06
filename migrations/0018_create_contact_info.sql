CREATE TABLE IF NOT EXISTS contact_info (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    email_verified_at TEXT,
    phone TEXT,
    phone_verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_contact_info_email ON contact_info(email);

CREATE TRIGGER IF NOT EXISTS trg_contact_info_updated_at
AFTER UPDATE ON contact_info
FOR EACH ROW
BEGIN
    UPDATE contact_info SET updated_at = datetime('now') WHERE id = OLD.id;
END;
