-- Admin user invites + forced password reset on first login.
-- Roles are enforced in application code (services/auth.go), not a DB CHECK
-- constraint, since SQLite ALTER TABLE can't add one without a table rebuild.
ALTER TABLE admin_users ADD COLUMN must_reset_password INTEGER NOT NULL DEFAULT 0;
ALTER TABLE admin_users ADD COLUMN invited_by INTEGER REFERENCES admin_users(id);
ALTER TABLE admin_users ADD COLUMN invited_at TEXT;

-- Fix the seed admin's bcrypt hash — the one baked into migration 0014 does not
-- actually match "changeme" (a pre-existing bug in that migration). Only
-- updates rows still holding that exact wrong hash, so a real admin who has
-- since changed their password is left untouched.
UPDATE admin_users
SET password_hash = '$2a$10$Hij1/sZajT3mnXpd8uWQUuFJSKqwpg3Ty5vwG.TxOEvpMUiSYRNre'
WHERE email = 'admin@aclsons.com'
  AND password_hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
