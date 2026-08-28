-- Generic edit-history trail for admin-managed content. One row per
-- create/update/delete, with per-field diffs for updates. entity_label and
-- actor_name are denormalized snapshots so history still reads correctly
-- after the entity is renamed/deleted or the actor's account changes.
CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_type TEXT NOT NULL,
    entity_id INTEGER NOT NULL,
    entity_label TEXT NOT NULL,
    action TEXT NOT NULL,
    changes TEXT,
    actor_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_type ON audit_log(entity_type, created_at DESC);
