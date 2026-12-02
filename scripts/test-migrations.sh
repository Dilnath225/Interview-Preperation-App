#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL to a disposable empty database}"
: "${DIRECT_URL:?Set DIRECT_URL to the same disposable database}"
: "${ROLLBACK_DATABASE_URL:?Set ROLLBACK_DATABASE_URL to a second disposable database}"

npm run db:migrate
npx prisma migrate status

DATABASE_URL="$ROLLBACK_DATABASE_URL" DIRECT_URL="$ROLLBACK_DATABASE_URL" npm run db:migrate
psql "$ROLLBACK_DATABASE_URL" --set ON_ERROR_STOP=1 --file prisma/migrations/20261202000000_init/rollback.sql

remaining_tables="$(psql "$ROLLBACK_DATABASE_URL" --tuples-only --no-align --set ON_ERROR_STOP=1 --command \
  "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name <> '_prisma_migrations'")"

if [[ "$remaining_tables" != "0" ]]; then
  echo "Migration rollback left application tables behind." >&2
  exit 1
fi