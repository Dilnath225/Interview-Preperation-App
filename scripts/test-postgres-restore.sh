#!/usr/bin/env bash
set -euo pipefail

: "${BACKUP_DATABASE_URL:?Set the source PostgreSQL URL}"
: "${RESTORE_DATABASE_URL:?Set the empty restore PostgreSQL URL}"

umask 077
source_database="$(psql "$BACKUP_DATABASE_URL" --tuples-only --no-align --set ON_ERROR_STOP=1 --command \
  "SELECT current_database() || '@' || coalesce(inet_server_addr()::text, 'local') || ':' || inet_server_port()")"
target_database="$(psql "$RESTORE_DATABASE_URL" --tuples-only --no-align --set ON_ERROR_STOP=1 --command \
  "SELECT current_database() || '@' || coalesce(inet_server_addr()::text, 'local') || ':' || inet_server_port()")"

if [[ "$source_database" == "$target_database" ]]; then
  echo "Backup and restore URLs resolve to the same database; refusing to continue." >&2
  exit 1
fi

backup_file="$(mktemp)"
trap 'rm -f "$backup_file"' EXIT

pg_dump --format=custom --no-owner --no-acl --file="$backup_file" "$BACKUP_DATABASE_URL"
pg_restore --clean --if-exists --no-owner --no-acl --dbname="$RESTORE_DATABASE_URL" "$backup_file"
psql "$RESTORE_DATABASE_URL" --set ON_ERROR_STOP=1 --file scripts/sanitize-staging.sql

unsanitized_count="$(psql "$RESTORE_DATABASE_URL" --tuples-only --no-align --set ON_ERROR_STOP=1 --command \
  "SELECT (SELECT count(*) FROM \"User\" WHERE email NOT LIKE 'user-%@example.invalid' OR password <> '!disabled-staging-account!' OR name <> 'Staging User') + (SELECT count(*) FROM \"Company\" WHERE email NOT LIKE 'company-%@example.invalid' OR password <> '!disabled-staging-account!' OR name <> 'Staging Company')")"

if [[ "$unsanitized_count" != "0" ]]; then
  echo "Restore contains unsanitized user or company records." >&2
  exit 1
fi

echo "PostgreSQL backup restored and staging data sanitized successfully."