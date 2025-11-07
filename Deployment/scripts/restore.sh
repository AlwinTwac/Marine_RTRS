#!/bin/bash

# MERS Database Restore Script
# This script restores the MySQL database from a backup file

set -e

# Configuration
BACKUP_DIR="/backup"
DB_HOST="${MYSQL_HOST:-mysql}"
DB_NAME="${MYSQL_DATABASE:-mers_db}"
DB_USER="${MYSQL_USER:-mers_user}"
DB_PASS="${MYSQL_PASSWORD:-mers_password}"

# Function to display usage
usage() {
    echo "Usage: $0 <backup_file>"
    echo "Example: $0 mers_backup_20231022_143000.sql.gz"
    echo ""
    echo "Available backups:"
    ls -la "$BACKUP_DIR"/mers_backup_*.sql.gz 2>/dev/null || echo "No backups found"
    exit 1
}

# Check if backup file is provided
if [ $# -eq 0 ]; then
    usage
fi

BACKUP_FILE="$1"
FULL_PATH="$BACKUP_DIR/$BACKUP_FILE"

# Check if backup file exists
if [ ! -f "$FULL_PATH" ]; then
    echo "ERROR: Backup file not found: $FULL_PATH"
    usage
fi

echo "Starting database restore from: $BACKUP_FILE"
echo "WARNING: This will overwrite the existing database!"
read -p "Are you sure you want to continue? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Restore cancelled"
    exit 1
fi

# Create temporary directory for extraction
TEMP_DIR=$(mktemp -d)
trap "rm -rf $TEMP_DIR" EXIT

# Extract backup file
if [[ "$BACKUP_FILE" == *.gz ]]; then
    echo "Extracting compressed backup..."
    gunzip -c "$FULL_PATH" > "$TEMP_DIR/restore.sql"
    SQL_FILE="$TEMP_DIR/restore.sql"
else
    SQL_FILE="$FULL_PATH"
fi

# Verify SQL file
if [ ! -s "$SQL_FILE" ]; then
    echo "ERROR: SQL file is empty or corrupted"
    exit 1
fi

echo "Restoring database..."

# Drop and recreate database (optional - uncomment if needed)
# mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" -e "DROP DATABASE IF EXISTS $DB_NAME;"
# mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" -e "CREATE DATABASE $DB_NAME;"

# Restore database
mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" < "$SQL_FILE"

echo "Database restore completed successfully"

# Verify restore by checking table count
TABLE_COUNT=$(mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" -D "$DB_NAME" -e "SHOW TABLES;" | wc -l)
echo "Restored database contains $((TABLE_COUNT - 1)) tables"

# Log restore information
echo "Restore completed at $(date)" >> "$BACKUP_DIR/restore.log"
echo "Source file: $BACKUP_FILE" >> "$BACKUP_DIR/restore.log"
echo "Tables restored: $((TABLE_COUNT - 1))" >> "$BACKUP_DIR/restore.log"
echo "---" >> "$BACKUP_DIR/restore.log"

echo "Restore process completed successfully"
