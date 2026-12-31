# Warship Explorer development environment

## Active target

Local V2 development uses the separate **hosted** Supabase project `djxhoinbjqwrksgguvnz` in `us-west-2`. Production is `ddsyfvmbxowseykvyozf`. Keep production secrets out of the checkout, developer shell and previews. Vercel production uses its own deployment settings. Switching Git branches does not switch ignored files.

Configure the five base values in the ignored root `.env`. There is no tracked environment template. Check shell and local overrides before startup. For code and password flows configure the separate server-only `AUTH_FLOW_SECRET` and [development email settings](V2_0_3_AUTH.md). Avatar publishing has its own server credential below. Optional ArcGIS Streets uses a restricted development `NEXT_PUBLIC_ARCGIS_API_KEY`. Never reuse production values.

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
- After verifying the current development schema, run `npm run dev`. Confirm local callback allowlisting in development Auth before testing sign-in. Use synthetic accounts. Avoid stale builds or browser sessions from another project.

## Database safeguards

Next development and Prisma CLI commands use the same validator. The production Next build/runtime and ordinary Prisma client generation do not require the local file. Existing database scripts check their targets even when Node explicitly reads `.env`. For a new database script, import `../scripts/require-development` before constructing any client. Raw database tools, alternate CLI configs and arbitrary scripts can bypass repository checks.

## V1 schema and development access

Historical bootstrap and identity rollout notes follow. Check all current migrations against the target before considering any separately authorized schema work.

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

## V2.1-C avatar development

For development use only the Development project above. Production has separate target checks. Keep the existing five required settings. Avatar publishing also needs a dedicated [Supabase secret key](https://supabase.com/docs/guides/getting-started/api-keys) from that development project as `AVATAR_STORAGE_SECRET_KEY` in the ignored root `.env`. The key bypasses RLS across the project. Never give it a public prefix, send it in chat, copy it to a browser, or reuse it for SSR Auth. The server checks the API origin, site URL and development database target. The SDK checks the bucket before publishing. Missing or invalid configuration blocks publication without clearing existing avatars.

### Approved development setup

1. Run `npm run dev:check` and `node --import tsx scripts/inspect-avatar-storage.ts`. The inspection uses a read-only transaction. Review RLS on Storage tables and any policies before making changes.
2. Once the dedicated secret is present, run `npm run dev:avatars -- --create`. This creates only a missing public `avatars` bucket and verifies a 524,288-byte maximum and only `image/webp`. It refuses unexpected policies or disabled RLS and does not update existing buckets. No staging bucket, policy changes or migrations are needed. Keep direct listing and client writes, overwrite, move and delete denied. Only public object downloads should work.
3. Reinspect Storage and restart the local server. Sign in with disposable development accounts. Test both entry points, stale tabs and replacement/removal. Check anonymous and authenticated direct Storage denial separately. Verify public profile and Community updates with a guest session. Allow time for public caches to expire. A previously downloaded public image may outlive removal.

### Upload and recovery

The client checks JPEG, PNG and WebP headers before decoding, limits sources to 5 MiB, 24 MP and 8,192 pixels per side, applies orientation, and draws the square crop. Only a 512 × 512 PNG of at most 1.25 MiB goes to the same-origin Node handler. This stays below the [Vercel Functions body limit](https://vercel.com/docs/functions/limitations). The server validates the supplied crop independently, decodes it with Sharp and publishes only a new metadata-free 512 × 512 WebP. No original or upload receipt is stored. The server cannot attest to properties of a source file it never receives.

The verified viewer and existing profile determine ownership. A revision derived from the owner, current URL and update time protects against stale edits. The conditional database write touches only the avatar and update time. Each file has a random, non-overwritten key under `v1/` with a five-minute cache lifetime. Only public bylines share the 60-second Community cache. A committed change invalidates its tag. The editor refreshes independently of profile drafts.

Old and losing objects are checked for remaining references before removal. Never delete a legacy URL. After a timeout, unconfirmed commit or cleanup error, use `npm run dev:avatars -- --check` to count unreferenced managed objects older than 24 hours. After reviewing the target, `npm run dev:avatars -- --sweep` rechecks references and deletes up to 50 through the Storage API. Repeat the read-only check. This is manual. The current per-owner limit of two simultaneous changes and 30 attempts per 24 hours is in-process. Review durable throttling, scheduled cleanup, monitoring and deployment-specific access controls before any separate release.

### Tests

`npm run test:avatars` is offline by default. For an authorized development test only, set `RUN_DEV_AVATARS=database` for that invocation to use real Prisma and simulated Storage, or `RUN_DEV_AVATARS=storage` to exercise real Storage too. Both create and remove two disposable profiles, inject viewer identities, race two replacements, reject stale and cross-account edits, and verify that public initials return after removal.

Storage mode also decodes both public images, checks anonymous list and modification attempts, checks authenticated-role restrictions in a read-only database transaction and compares the test keys with `storage.objects` after each change and cleanup. It expects no Storage policies and no direct client access to profile edits. The test does not create Auth users or exercise browser sessions. Real signed-in browser tests need separate disposable accounts and cleanup. Never point these tests at production.
