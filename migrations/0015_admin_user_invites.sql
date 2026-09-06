-- Admin user invites + forced password reset on first login.
-- Roles are enforced in application code (services/auth.go), not a DB CHECK
-- constraint, since SQLite ALTER TABLE can't add one without a table rebuild.
ALTER TABLE admin_users ADD COLUMN must_reset_password INTEGER NOT NULL DEFAULT 0;
ALTER TABLE admin_users ADD COLUMN invited_by INTEGER REFERENCES admin_users(id);
ALTER TABLE admin_users ADD COLUMN invited_at TEXT;
