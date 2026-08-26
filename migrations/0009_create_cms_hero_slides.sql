CREATE TABLE IF NOT EXISTS cms_hero_slides (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    subtitle TEXT,
    image_url TEXT,
    video_url TEXT,
    link_url TEXT,
    link_text TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    created_by INTEGER REFERENCES admin_users(id),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_by INTEGER REFERENCES admin_users(id)
);

CREATE TRIGGER IF NOT EXISTS trg_cms_hero_slides_updated_at
AFTER UPDATE ON cms_hero_slides
FOR EACH ROW
BEGIN
    UPDATE cms_hero_slides SET updated_at = datetime('now') WHERE id = OLD.id;
END;
