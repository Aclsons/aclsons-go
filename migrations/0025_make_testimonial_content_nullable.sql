-- SQLite can't drop a NOT NULL constraint via ALTER TABLE, so rebuild the
-- table. Needed to support "star only" reviews (real Google reviews often
-- have no text, just a rating) instead of forcing empty-string content.
CREATE TABLE cms_testimonials_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    content TEXT,
    rating INTEGER NOT NULL DEFAULT 5 CHECK(rating >= 1 AND rating <= 5),
    avatar_url TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    created_by INTEGER REFERENCES admin_users(id),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_by INTEGER REFERENCES admin_users(id)
);

INSERT INTO cms_testimonials_new (id, name, content, rating, avatar_url, is_active, display_order, created_at, created_by, updated_at, updated_by)
SELECT id, name, content, rating, avatar_url, is_active, display_order, created_at, created_by, updated_at, updated_by
FROM cms_testimonials;

DROP TABLE cms_testimonials;
ALTER TABLE cms_testimonials_new RENAME TO cms_testimonials;

CREATE TRIGGER IF NOT EXISTS trg_cms_testimonials_updated_at
AFTER UPDATE ON cms_testimonials
FOR EACH ROW
BEGIN
    UPDATE cms_testimonials SET updated_at = datetime('now') WHERE id = OLD.id;
END;
