#!/usr/bin/env sh
set -eu

SQLCMD="/opt/mssql-tools18/bin/sqlcmd"
if [ ! -x "$SQLCMD" ]; then SQLCMD="/opt/mssql-tools/bin/sqlcmd"; fi

echo "Waiting for SQL Server..."
until "$SQLCMD" -S "${DB_HOST:-mssql},${DB_PORT:-1433}" -U sa -P "$MSSQL_SA_PASSWORD" -C -Q "SELECT 1" >/dev/null 2>&1; do
  sleep 5
done

run_sql() {
  file="$1"
  echo "Applying ${file}"
  "$SQLCMD" -S "${DB_HOST:-mssql},${DB_PORT:-1433}" -U sa -P "$MSSQL_SA_PASSWORD" -C -b -i "/migrations/${file}" \
    -v HASURA_DB_PASSWORD="$MSSQL_HASURA_PASSWORD" AUTH_DB_PASSWORD="$MSSQL_AUTH_PASSWORD"
}

run_sql 00-create-database.sql
run_sql 01-schema.sql
run_sql 02-triggers.sql
run_sql 03-security.sql

if [ "${SEED_DEMO_DATA:-false}" = "true" ]; then
  run_sql 90-seed-demo.sql
fi

echo "Database migrations completed successfully."
