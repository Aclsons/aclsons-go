-- Telegram joins phone/WhatsApp as a stored-but-inert channel — the admin
-- UI shows it disabled ("Coming soon") until delivery is actually built.
ALTER TABLE admin_user_notification_prefs ADD COLUMN channel_telegram INTEGER NOT NULL DEFAULT 0;
