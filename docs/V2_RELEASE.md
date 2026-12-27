# Warship Explorer V2 release runbook

The branch contains the release fixes. All production steps below remain manual. Keep V1 serving until the database passes verification. Never load production secrets in the development checkout or Preview.

## 1. Freeze and verify the candidate

- Record the reviewed v2 SHA, current main SHA and working V1 deployment ID. Confirm the production alias and rollback access. Stop if main has diverged or the reviewed files change.
- Run final Preview against development `djxhoinbjqwrksgguvnz` only, at `https://warship-explorer-git-v2-warship-explorer.vercel.app` with `VERCEL_ENV=preview`. Use the smoke checks below, including two tabs and two accounts. Local development retains `http://localhost:3000`.
- Use a clean, protected checkout of the reviewed SHA for the release job. Install the lockfile with `npm ci` including development dependencies, using Node 22+ and Prisma 6.19.3. Do not use this machine's ignored env files, development scripts, seed, db push, reset or migrate dev.

## 2. Read-only production preflight and backup

1. Independently confirm the production dashboard reference `ddsyfvmbxowseykvyozf`, region, pooler endpoints, database `postgres`, schema `public` and deployment environment. Stop on any mixed target.
2. In a read-only transaction inspect `public."_prisma_migrations"` for exactly one completed `20260623002754_init`, no failures, rollback or checksum mismatch. Compare the actual V1 schema with the initial SQL. Stop on drift or conflicting V2 objects. The release guard pins the local SQL files, not the remote starting state.
3. Retain private baseline counts and integrity checks for Auth users and profile UUID mapping, roles, legacy Bio and avatar presence, post authors/status, comments and reply parents, tags, proposals, ship/site counts and associations. Record anomalies separately. Avoid logging personal content.
4. Check RLS, policies, views, RPCs and effective table/column privileges including inherited grants for `PUBLIC`, `anon` and `authenticated`. Include UserProfile, Ship, MuseumSite, Post, Comment, PostTag, _PostToPostTag, EditProposal and _prisma_migrations. Development hardening was separate from V1 SQL. Require direct client denial and working server Prisma access. Inspect Storage policies and grants separately. Stop for reviewed remediation on unexpected access.
5. Schedule low traffic. Confirm a recoverable backup or PITR point covering application data, Auth and migration history. Record timestamp, retention, recovery owner and tested restore procedure. Preserve Storage files separately because database backups contain only object metadata. Capture bucket settings, policies and deployment settings securely. Do not proceed without recovery readiness.

## 3. Production configuration

Configure Vercel Production only. Use the exact provider-issued project credentials and hosts. Never infer the production region from development.

| Setting | Purpose and required value |
|---|---|
| `VERCEL_ENV` | Vercel system variable, must be `production` for production avatars |
| `NEXT_PUBLIC_SITE_URL` | `https://warshipexplorer.com` without trailing slash |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://ddsyfvmbxowseykvyozf.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production publishable key for Auth |
| `DATABASE_URL` | Runtime Supavisor transaction pooler, port 6543, `/postgres?pgbouncer=true&sslmode=require` |
| `DIRECT_URL` | Same project's session pooler on 5432 or native database on 5432, `/postgres?sslmode=require`. Required by avatar target checks and migration job |
| `AVATAR_STORAGE_SECRET_KEY` | New dedicated production Supabase secret, server only. Bypasses RLS. Never use for Auth or expose to a browser |
| `NEXT_PUBLIC_ARCGIS_API_KEY` | Public production key for optional Streets evaluation. Restrict to `https://warshipexplorer.com` and `premium:user:staticbasemaptiles`. Monitor use and expiry |

The [connection validator](../lib/supabase/targets.ts) expects `postgresql://`, a once-encoded password, pooler username `postgres.ddsyfvmbxowseykvyozf` and an AWS regional Supabase pooler hostname. Native direct connections use `postgres` at `db.ddsyfvmbxowseykvyozf.supabase.co`. Only positive integer `connection_limit` and `pool_timeout` are optional runtime parameters. Review unexpected formats before proceeding. Opaque keys cannot be attributed to a project by syntax alone. Confirm their source in the dashboard.

Set Supabase Auth Site URL to the canonical production origin and allow `https://warshipexplorer.com/auth/callback`. Keep Preview and localhost out of production. Verify email delivery, PKCE and return links with validated `next` parameters. Redirect alternate domains to the canonical host before sign-in. Preserve Origin, Host, cookie and private cache headers through any proxy. Never cache auth redirects or personalized HTML, RSC and API responses at a shared edge.

### Avatar Storage

- Create or verify a public `avatars` bucket with only `image/webp` and a 524288 byte limit. Check project upload limits. Keep RLS enabled. Public URL downloads must work. Deny browser listing, upload, overwrite, move and deletion for both anonymous and signed-in clients. No broad Storage policy is needed.
- Only the Node handler publishes new `v1/<uuid-v4>.webp` objects. Source JPEG, PNG or WebP is capped in the browser at 5 MiB, 24 MP and 8192 pixels per side. Server accepts a 512 square PNG up to 1.25 MiB and re-encodes a metadata-free 512 square WebP. Cache lifetime is 300 seconds. Previously downloaded copies may survive removal.
- Monitor request volume, 429/422/503 rates, cleanup warnings, Storage object growth, egress and billing in existing dashboards. Two concurrent changes and 30 attempts per owner per 24 hours apply per process. Investigate sustained increases or abnormal memory use. For abuse, temporarily restrict avatar writes using existing hosting controls. For suspected key disclosure, revoke and rotate the dedicated secret, redeploy and investigate. Never log tokens, bodies or private notes.

### Manual orphan review

Use the following read-only query on the verified project. Keep candidate names private.

```sql
BEGIN READ ONLY;
SELECT o.name, o.created_at
FROM storage.objects o
WHERE o.bucket_id = 'avatars'
  AND o.name ~ '^v1/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[.]webp$'
  AND o.created_at < now() - interval '24 hours'
  AND NOT EXISTS (
    SELECT 1 FROM public."UserProfile" p
    WHERE p."avatarUrl" =
      'https://ddsyfvmbxowseykvyozf.supabase.co/storage/v1/object/public/avatars/' || o.name
  )
ORDER BY o.created_at LIMIT 50;
ROLLBACK;
```

Check pending incidents, restores and ambiguous writes before cleanup. Immediately recheck each candidate by adding an exact name predicate to the query. Skip any uncertain, referenced, legacy or foreign object. Delete only confirmed keys through the production Storage dashboard or API, at most 50 per review. Never delete metadata via SQL or run `dev:avatars` against production. Repeat inspection and check active avatar delivery.

## 4. Migration window

Only in the protected job, supply the two database URLs and two public origins above plus `WARSHIP_PRODUCTION_MIGRATION=ddsyfvmbxowseykvyozf` as an explicit job-only acknowledgement. Leave `SHADOW_DATABASE_URL` and `SUPABASE_URL` unset. If present, `VERCEL_ENV` must be production. No Storage key is needed. Use the repository root and exact argument order.

```sh
npx --no-install prisma migrate status --config ./prisma.production.config.ts
```

Pending migrations can cause a nonzero status. Inspect the output before authorizing deploy. Require exactly these four pending migrations, in order.

1. `20261221000100_user_identity`
2. `20261221000200_profile_cover`
3. `20261223000100_personal_collections`
4. `20261225000100_personal_map_visibility`

Run once, monitor locks and stop on errors. The files do not form a single transaction.

```sh
npx --no-install prisma migrate deploy --config ./prisma.production.config.ts
npx --no-install prisma migrate status --config ./prisma.production.config.ts
```

Require successful status, five completed entries with expected checksums and no pending files. Reconcile baseline counts and ownership, accounting for new V1 writes. Verify legacy usernames null, legacy Bio private, new Bio default public, other profile flags public, no cover and position 50. Verify username format, unique index and immutable trigger. Check the cover FK and position constraint.

Verify the five empty tables PersonalCollection, ShipIntent, SiteIntent, Visit and VisitShip, all six privacy defaults false, five PKs, nine FKs, six secondary indexes, date/note checks and both visit triggers. Recheck RLS, denied client table/column access, enum and trigger-function grants, and Prisma access. Test V1 login and reads before releasing V2. Stop on discrepancies.

## 5. Merge, deploy and smoke test

- Recheck branch tips and approvals. Merge the verified v2 SHA into main only after database verification. If main auto-deploys, this merge starts release. Build afresh with production-scoped variables using `npm run build` (Prisma generate then Next build). Never promote a development-backed artifact. Verify deployed SHA, domain and logs.
- Check guest search for both ships and sites, museum markers, OSM attribution and tiles, and optional `/map?basemap=arcgis`. OSM stays default. Mainland China accessibility follows release.
- Use authorized test accounts. Verify new and existing magic links, return navigation, profile setup/skip, immutable claim, avatar upload/replacement/removal and guest delivery. Check original threads and create a controlled post, comment and reply. Confirm owner-only edits.
- Open forms under A, switch to B in another tab and submit. Require refresh and no writes to B. Repeat after logout. Check refresh, callback and logout responses for private/no-store and no shared cache hits. Check Back/Forward and console.
- Verify favorites, wish list, a visit, Timeline, private notes and map privacy. Test guest, owner and second viewer. Revoke sharing and check direct links and Back. Remove test records safely. Monitor errors, connections, auth delivery and Storage.

## 6. Recovery

On failed migration, keep V1 serving if healthy. Stop writes if integrity is uncertain. Inspect migration history and committed objects before retrying. Do not replay SQL blindly, change recorded checksums or mark a failed migration successful. Any corrective SQL or Prisma resolve requires separately reviewed recovery outside this guard.

On application failure, restore the retained V1 deployment and verify auth, discovery and Community. Keep the additive schema, access restrictions and V2 data. Block affected routes immediately for privacy incidents. For confirmed corruption, suspend writes, preserve post-backup changes, restore the verified recovery point under operator control and reconcile Auth, Storage files, profiles and newer contributions before reopening. Never drop collection tables as a routine rollback.
