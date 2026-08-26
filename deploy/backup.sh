#!/bin/bash
# SQLite backup script - run via cron every 6 hours
# Crontab: 0 */6 * * * /opt/aclsons/deploy/backup.sh

BACKUP_DIR="/opt/aclsons/backups"
DB_PATH="/opt/aclsons/data/aclsons.db"
RETAIN_DAYS=7

mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/aclsons_${TIMESTAMP}.db"

# Use SQLite's .backup command for a safe online backup
sqlite3 "$DB_PATH" ".backup '$BACKUP_FILE'"

if [ $? -eq 0 ]; then
    gzip "$BACKUP_FILE"
    echo "Backup created: ${BACKUP_FILE}.gz"
else
    echo "Backup failed" >&2
    exit 1
fi

# Remove backups older than retention period
find "$BACKUP_DIR" -name "aclsons_*.db.gz" -mtime +$RETAIN_DAYS -delete

echo "Cleanup done. Remaining backups:"
ls -lh "$BACKUP_DIR"
