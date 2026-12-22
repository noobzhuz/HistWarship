# Warship Explorer development environment

## Active target

Local V2 development uses the separate **hosted** Supabase project `djxhoinbjqwrksgguvnz` in `us-west-2`. Production is `ddsyfvmbxowseykvyozf`. Keep production secrets out of the checkout, developer shell and previews. Vercel production uses its own deployment settings. Switching Git branches does not switch ignored files.

The root `.env` is the only active source for the five settings below. `.env.local` contains a comment. The original `.env.v2.local` is an inactive input file. Editing it does not change the running target. Keep all real environment files ignored. Only `.env.example` is a tracked template. Original files were archived in an owner-only, timestamped `WarshipExplorer-env-backup-*` folder under the Windows user's Local Application Data directory. Never restore production credentials into this checkout.

| Variable | Required development setting |
| --- | --- |
| `DATABASE_URL` | Development Supavisor transaction pooler, port 6543, database postgres, PgBouncer mode and required TLS |
| `DIRECT_URL` | Same project's session pooler on port 5432 with required TLS, used by Prisma CLI |
| `NEXT_PUBLIC_SUPABASE_URL` | HTTPS API origin for the development project |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Development publishable key |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |

Use Node.js 22+ and the locked Prisma 6 toolchain. Both connections use the project-qualified Postgres user and the same password, percent-encoded once. Keep the exact pooler host and options checked in [the validator](../scripts/development-env.ts). The session endpoint is distinct from the native database host. Both support session-based access. See [Supabase connection modes](https://supabase.com/docs/guides/database/connecting-to-postgres).

## Verification and startup

Run from the repository root in a clean shell. Close old development servers before switching environments. Restart after changing credentials.

```powershell
npm run dev:check
npm run dev:verify
```

- `dev:check` is offline. It rejects missing or conflicting settings, production or unknown targets, malformed credentials and unexpected overrides. Remove stale shell values and conflicting settings in Next.js override files or `prisma/.env`. Do not put credentials on the command line.
- `dev:verify` repeats validation, then checks Auth settings, REST with a zero-row request, Storage status, both Prisma connections with `SELECT 1` and the public table count. A REST `PGRST205` is expected before the MuseumSite table exists. After reconstruction investigate it as a missing table or stale schema cache. Storage status does not verify bucket policies.
- After the V1 schema is ready, run `npm run dev`. Confirm local callback allowlisting in development Auth before testing sign-in. Use synthetic accounts. Avoid stale builds or browser sessions from another project.

## Database safeguards

Next development and Prisma CLI commands use the same validator. The production Next build/runtime and ordinary Prisma client generation do not require the local file. Existing database scripts check their targets even when Node explicitly reads `.env`. For a new database script, import `../scripts/require-development` before constructing any client. Raw database tools, alternate CLI configs and arbitrary scripts can bypass repository checks.

## V1 schema and development access

The hosted development database was initialized from an empty public schema using the unchanged `20260623002754_init` migration. For an authorized fresh development setup, verify the target and empty state first, review all pending SQL, then use `npx --no-install prisma migrate deploy` and `npx --no-install prisma migrate status`. Never reset, use db push or run migrate dev on this hosted project. Plan migration authoring with a separate disposable shadow database.

**Development-only hardening** was applied separately after migration. In one guarded transaction, revoke all table privileges from PUBLIC, anon and authenticated and enable row level security without client policies on each of the following public tables.

- Ship, MuseumSite, UserProfile, Post, PostTag, Comment, EditProposal and _PostToPostTag
- _prisma_migrations

These changes are outside migration history. Reapply and check them on any fresh reconstruction, and inspect new tables separately. Verify both client roles have no effective table or column privileges. A zero-row anonymous REST probe against MuseumSite should get SQLSTATE `42501`. The application reads and writes application records through server-side Prisma. Supabase clients handle Auth and sessions separately. No Auth or Storage schema changes are required.

## V2.1-A identity

The development database also has `20261221000100_user_identity`. It adds a nullable canonical username and four visibility flags. Existing rows keep Bio private, including after a username claim. New rows default all four flags to public. The SQL CHECK and immutable username trigger supplement the Prisma model. Keep the SQL and application reserved lists aligned.

Before a separately authorized production rollout, verify V1 migration history and back up profiles. Review the new unique index and table lock, the legacy Bio default transition and the trigger. The migration assumes Supabase roles and revokes client execution of the trigger function. It adds no table grants or policies. Confirm UserProfile RLS and denied anonymous and authenticated table and column privileges independently in the target environment. Development protections do not transfer automatically. Require server-side Prisma access and verify the old UUID-based callback still provisions profiles. Apply the migration before deploying readers of the new columns.

Run `npm run test:identity` for offline checks. For an explicitly authorized development integration run, set `RUN_DEV_IDENTITY=1` for that invocation only. The guarded test creates two disposable profile UUIDs, rolls back draft Community fixtures and removes only those profiles. It creates no Supabase Auth users.

## Development catalog

Run from the root after checking the schema and access controls.

```powershell
npm run dev:catalog:init -- --dry-run
npm run dev:catalog:init -- --apply
npm run dev:catalog:init -- --dry-run
```

The default is a dry run. The development-only initializer validates the original definitions, batches 1?9, associations, files and static attribution manifest. A fresh run plans 99 sites and 132 ships. Coverage is 86 site photos and 112 ship photos, with 33 placeholders. No Auth, profile or Community data is imported. Do not run the demo seed or historical production import commands.

Apply repeats validation, inserts only into an empty catalog and verifies the result before committing one serializable transaction. A matching catalog plans zero inserts. Partial or conflicting catalogs stop for review without updates or deletion. After a failure or uncertain commit, rerun the dry run and inspect mismatches before retrying.

## Supabase MCP

Check `/mcp` or `codex mcp list` for OAuth. Verify the server URL is scoped to the development reference above, with `read_only=true` and only docs, database and debugging features. Stop if the scope is wrong. A read-only query of `current_setting('transaction_read_only')` should report on. Use MCP for inspection only. Its authentication and read-only restriction are independent of Prisma credentials, which may permit writes.
