#!/usr/bin/env bash
set -euo pipefail

: "${SOURCE_DB_URL:?Thieu SOURCE_DB_URL (Neon Direct connection)}"
: "${RESTORE_DB_URL:?Thieu RESTORE_DB_URL (Neon branch/DB test rieng)}"
if [ "$SOURCE_DB_URL" = "$RESTORE_DB_URL" ]; then
  echo "ERROR: Khong restore ghi de len DB nguon!" >&2
  exit 1
fi

mkdir -p backups
FILE="backups/expense-backup-$(date +%Y%m%d-%H%M%S).sql"

pg_dump "$SOURCE_DB_URL" --no-owner --no-privileges --clean --if-exists -f "$FILE"
psql "$RESTORE_DB_URL" -v ON_ERROR_STOP=1 -f "$FILE"

QUERY="SELECT 'users' AS tbl, count(*) FROM users UNION ALL SELECT 'categories', count(*) FROM categories UNION ALL SELECT 'transactions', count(*) FROM transactions UNION ALL SELECT 'budgets', count(*) FROM budgets ORDER BY tbl;"
echo "--- SOURCE ---"
psql "$SOURCE_DB_URL" -c "$QUERY"
echo "--- RESTORED ---"
psql "$RESTORE_DB_URL" -c "$QUERY"