-- One row per admin user that has been customized away from their role's
-- default feature set. A missing row means "use the role's full default set"
-- — see services.PermissionService, which treats absence and all-1s the same.
CREATE TABLE IF NOT EXISTS admin_user_permissions (
    admin_user_id INTEGER PRIMARY KEY REFERENCES admin_users(id) ON DELETE CASCADE,
    can_dashboard INTEGER NOT NULL DEFAULT 1,
    can_products INTEGER NOT NULL DEFAULT 1,
    can_categories INTEGER NOT NULL DEFAULT 1,
    can_orders INTEGER NOT NULL DEFAULT 1,
    can_customers INTEGER NOT NULL DEFAULT 1,
    can_contact INTEGER NOT NULL DEFAULT 1,
    can_cms INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_by INTEGER REFERENCES admin_users(id)
);
