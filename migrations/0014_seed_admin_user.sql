-- Seed admin user (password: changeme)
-- bcrypt hash of "changeme": $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
INSERT OR IGNORE INTO admin_users (email, password_hash, name, role, auth_provider)
VALUES ('admin@aclsons.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Admin', 'super_admin', 'local');
