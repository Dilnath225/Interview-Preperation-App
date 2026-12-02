# Operations Reliability

## CI Gates

CI runs backend lint, type-check, unit tests, PostgreSQL-backed migration and integration tests, Docker builds for all services, and a production-backend-image health smoke. A weekly scheduled workflow also tests PostgreSQL backup, restore, and sanitization using disposable data. Failed checks are blocking.

## Supabase And Environment Isolation

Use a separate Supabase project for development, staging, and production. Keep each project's database credentials, JWT secret, AI/SMTP API keys, and storage bucket isolated. Do not separate environments only by schema inside one production project. Create `ai-mentor-secrets` independently in each Kubernetes namespace with `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, and only that environment's provider credentials. Keep non-secret settings in that namespace's ConfigMap. Provision a separate `ai-mentor-uploads` PVC per namespace, or a unique bucket and access policy per environment.

For Supabase, use a transaction-pooler URL for application traffic only when its pooler settings are compatible with Prisma. Set `DIRECT_URL` to the project's direct connection or session pooler for Prisma migrations; transaction poolers are not suitable for migration DDL. Keep the two URLs pointed at the same environment's project. The migration job must receive the staging URLs in staging and production URLs only in production. Preserve any existing `backend/.env`; never replace it with an example file without reviewing its URLs first.

The checked-in `k8s/postgres.yaml` is for isolated development only. Staging and production use their separate Supabase projects. Apply manifests to the intended Kubernetes namespace, for example `kubectl apply -n staging -f k8s/`. Replace `SET_IMMUTABLE_TAG` with the full commit SHA tag emitted by CD. Do not deploy `latest`.

Generate a distinct random JWT secret for each environment (at least 32 characters). AI provider keys are optional only if the corresponding feature is intentionally disabled. If SMTP is configured, set both `SMTP_USER` and `SMTP_PASS`. Required runtime settings are validated before the backend connects or listens.

Credentials were present in repository-side configuration before this hardening. Treat affected database, mail, JWT, and provider credentials as exposed: rotate them, invalidate old tokens, and review access logs. Removing a literal does not remove it from existing Git history or deployed secret stores. No Supabase connection or write operation was performed during this work.

## Database Changes

`backend/prisma/migrations` is the authoritative schema history. Fresh databases use `npm run db:migrate`. Production deployment runs that command from the exact immutable backend image before rolling out API replicas. Kubernetes uses `k8s/migration-job.yaml`; delete the completed Job before recreating it for a later release, wait for successful completion, then roll out the backend.

The initial migration is a baseline generated from the current Prisma schema. Before adopting it on an existing Supabase database, take and verify a backup and compare the live schema with `backend/prisma/schema.prisma`. If they match, mark the baseline as applied with `npx prisma migrate resolve --applied 20261202000000_init`, then check `npx prisma migrate status`. Do not run the initial create migration against tables that already exist. If the schema differs, reconcile it in a reviewed migration first. A production backup restored with its `_prisma_migrations` history already has the baseline recorded.

Create schema changes in a local/disposable development database with `npx prisma migrate dev --name <description>`. Review the generated forward SQL and add a matching `rollback.sql` in the same migration directory. Prisma does not execute down migrations automatically; verify apply and rollback behavior against disposable databases from `backend/` with `bash ../scripts/test-migrations.sh`. Prefer a new forward migration for production recovery when data has been written. Never run rollback SQL against production without an approved backup and recovery plan.

The coding challenge catalog is version-controlled and loaded only by the explicit `npm run db:seed` command. Run it only against the intended local/development database. Server startup and API requests do not create or mutate seed data. Demo credentials are not seeded.

## Backup And Restore

Take encrypted, access-controlled PostgreSQL custom-format backups on a schedule appropriate to the recovery-point objective. Retain them outside the database failure domain, use a dedicated read-only backup identity, and record backup age and restore duration. Use a Supabase direct/session-pooler URL for `pg_dump`, without Prisma-only query parameters such as `schema`.

To test a backup, provision an empty, isolated restore database and run this from a trusted host. The dump contains production data until sanitization completes, so protect the runner's temporary storage and keep the staging app offline during the operation.

```bash
BACKUP_DATABASE_URL='postgresql://backup-user:...@production-host/app' \
RESTORE_DATABASE_URL='postgresql://restore-user:...@staging-host/app_restore' \
bash scripts/test-postgres-restore.sh
```

The script dumps the source, restores to the target, applies `scripts/sanitize-staging.sql`, and fails if user or company emails, names, or passwords remain unsanitized. It removes location history, chat, interview, assessment, resume, submission, and job application data. Validate staging workflows after restore, then record the backup identifier, migration status, restore date, and elapsed recovery time. Never use a production destination as the restore target.

The weekly CI restore test uses disposable PostgreSQL fixtures, not production data. Operators must also complete a real staging refresh from an approved sanitized production backup and inspect the staging database before the stated acceptance criterion is met. CI cannot perform that production operation until protected backup/staging credentials, storage, and approval policies are provisioned.

## Local Compose

Copy `.env.example` to `.env`, replace the local-only placeholders, and run `docker compose up --build`. Compose uses project-scoped PostgreSQL and uploads volumes, runs migrations before the backend, and rejects missing database/JWT settings. Use a separate environment file and Compose project name per local environment.