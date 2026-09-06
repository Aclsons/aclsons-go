-- purpose ('signup' | 'password_reset' | 'email_change') is enforced in Go
-- (services/customer_otp.go), not a CHECK constraint, same reasoning as
-- admin roles in 0015_admin_user_invites.sql.
CREATE TABLE IF NOT EXISTS customer_otp_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL,
    destination TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    consumed_at TEXT,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_otp_codes_lookup ON customer_otp_codes(customer_id, purpose, created_at DESC);
