-- One row per admin user that has customized their notification settings.
-- A missing row means "not subscribed to anything" — unlike permissions,
-- notifications default to OFF so a newly invited user isn't silently
-- opted into order/contact-form emails.
CREATE TABLE IF NOT EXISTS admin_user_notification_prefs (
    admin_user_id INTEGER PRIMARY KEY REFERENCES admin_users(id) ON DELETE CASCADE,
    notify_new_order INTEGER NOT NULL DEFAULT 0,
    notify_contact_submission INTEGER NOT NULL DEFAULT 0,
    channel_email INTEGER NOT NULL DEFAULT 1,
    channel_phone INTEGER NOT NULL DEFAULT 0,
    channel_whatsapp INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_by INTEGER REFERENCES admin_users(id)
);
