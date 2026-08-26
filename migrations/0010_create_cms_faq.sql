CREATE TABLE IF NOT EXISTS cms_faq (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    created_by INTEGER REFERENCES admin_users(id),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_by INTEGER REFERENCES admin_users(id)
);

CREATE TRIGGER IF NOT EXISTS trg_cms_faq_updated_at
AFTER UPDATE ON cms_faq
FOR EACH ROW
BEGIN
    UPDATE cms_faq SET updated_at = datetime('now') WHERE id = OLD.id;
END;
