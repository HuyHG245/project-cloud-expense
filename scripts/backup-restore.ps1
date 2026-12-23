# Cach dung:
# $env:SOURCE_DB_URL = "postgresql://...neon-direct.../neondb?sslmode=verify-full"
# $env:RESTORE_DB_URL = "postgresql://expense:expense@localhost:5432/expense_restore_test"
# .\scripts\backup-restore.ps1
param(
  [string]$SourceUrl = $env:SOURCE_DB_URL,
  [string]$RestoreUrl = $env:RESTORE_DB_URL
)

if (-not $SourceUrl) { Write-Error "Thieu SOURCE_DB_URL (Direct connection Neon)."; exit 1 }
if (-not $RestoreUrl) { Write-Error "Thieu RESTORE_DB_URL (DB/branch TEST de khong ghi de prod!)."; exit 1 }
if ($SourceUrl -eq $RestoreUrl) { Write-Error "Tu choi restore de len dung DB nguon!"; exit 1 }

New-Item -ItemType Directory -Force -Path "backups" | Out-Null
$ts = Get-Date -Format "yyyyMMdd-HHmmss"
$file = "backups\expense-backup-$ts.sql"

Write-Host "1) Dang backup tu Neon -> $file ..."
pg_dump "$SourceUrl" --no-owner --no-privileges --clean --if-exists -f "$file"
if ($LASTEXITCODE -ne 0) { Write-Error "pg_dump that bai"; exit 1 }

Write-Host "2) Dang restore thu vao RESTORE_DB_URL ..."
psql "$RestoreUrl" -v ON_ERROR_STOP=1 -f "$file"
if ($LASTEXITCODE -ne 0) { Write-Error "psql restore that bai"; exit 1 }

Write-Host "3) Doi chieu so dong 4 bang giua NGUON va RESTORE:"
$sql = "SELECT 'users' AS tbl, count(*) FROM users UNION ALL SELECT 'categories', count(*) FROM categories UNION ALL SELECT 'transactions', count(*) FROM transactions UNION ALL SELECT 'budgets', count(*) FROM budgets ORDER BY tbl;"
Write-Host "--- SOURCE ---"
psql "$SourceUrl" -c "$sql"
Write-Host "--- RESTORED ---"
psql "$RestoreUrl" -c "$sql"