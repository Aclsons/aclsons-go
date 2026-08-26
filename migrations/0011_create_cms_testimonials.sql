CREATE TABLE IF NOT EXISTS cms_testimonials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5 CHECK(rating >= 1 AND rating <= 5),
    avatar_url TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    created_by INTEGER REFERENCES admin_users(id),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_by INTEGER REFERENCES admin_users(id)
);

CREATE TRIGGER IF NOT EXISTS trg_cms_testimonials_updated_at
AFTER UPDATE ON cms_testimonials
FOR EACH ROW
BEGIN
    UPDATE cms_testimonials SET updated_at = datetime('now') WHERE id = OLD.id;
END;
