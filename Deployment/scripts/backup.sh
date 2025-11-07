#!/bin/bash

# MERS Database Backup Script
# This script creates automated backups of the MySQL database

set -e

# Configuration
BACKUP_DIR="/backup"
DB_HOST="${MYSQL_HOST:-mysql}"
DB_NAME="${MYSQL_DATABASE:-mers_db}"
DB_USER="${MYSQL_USER:-mers_user}"
DB_PASS="${MYSQL_PASSWORD:-mers_password}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="mers_backup_${TIMESTAMP}.sql"
RETENTION_DAYS=30

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

echo "Starting database backup at $(date)"

# Create database backup
mysqldump -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" \
    --single-transaction \
    --routines \
    --triggers \
    --events \
    --add-drop-database \
    --databases "$DB_NAME" > "$BACKUP_DIR/$BACKUP_FILE"

# Compress the backup
gzip "$BACKUP_DIR/$BACKUP_FILE"
COMPRESSED_FILE="${BACKUP_FILE}.gz"

echo "Database backup completed: $COMPRESSED_FILE"

# Verify backup integrity
if gunzip -t "$BACKUP_DIR/$COMPRESSED_FILE"; then
    echo "Backup integrity verified successfully"
else
    echo "ERROR: Backup integrity check failed!"
    exit 1
fi

# Clean up old backups (keep only last 30 days)
find "$BACKUP_DIR" -name "mers_backup_*.sql.gz" -type f -mtime +$RETENTION_DAYS -delete

# Log backup information
echo "Backup completed at $(date)" >> "$BACKUP_DIR/backup.log"
echo "File: $COMPRESSED_FILE" >> "$BACKUP_DIR/backup.log"
echo "Size: $(du -h "$BACKUP_DIR/$COMPRESSED_FILE" | cut -f1)" >> "$BACKUP_DIR/backup.log"
echo "---" >> "$BACKUP_DIR/backup.log"

# Optional: Upload to cloud storage (uncomment and configure as needed)
# aws s3 cp "$BACKUP_DIR/$COMPRESSED_FILE" s3://your-backup-bucket/mers/
# gsutil cp "$BACKUP_DIR/$COMPRESSED_FILE" gs://your-backup-bucket/mers/

echo "Backup process completed successfully"
