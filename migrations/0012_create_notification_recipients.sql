CREATE TABLE IF NOT EXISTS notification_recipients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    notify_email INTEGER NOT NULL DEFAULT 1,
    notify_whatsapp INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TRIGGER IF NOT EXISTS trg_notification_recipients_updated_at
AFTER UPDATE ON notification_recipients
FOR EACH ROW
BEGIN
    UPDATE notification_recipients SET updated_at = datetime('now') WHERE id = OLD.id;
END;
