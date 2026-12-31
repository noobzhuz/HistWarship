# V2.1 implementation plan — Profiles and accounts

> **Historical V2.0 work package.** Baseline findings, environment warnings, migration steps and next tasks below describe that stage only. See [current status](PROJECT_STATUS.md) and [development safeguards](DEVELOPMENT_ENVIRONMENT.md).

Baseline `56ad1f0` · [English PRD §3](PRD_V2_EN.md#3-v21--profiles-and-accounts) · [中文需求](PRD_V2_CN.md)

This is a plan for separate implementation tasks. §§1–3 describe the checkout. §§4–10 propose engineering choices subject to the PRD. §11 lists decisions to confirm. No schema, infrastructure or runtime change is part of this document.

## 1. Development isolation comes first

**Finding — local development currently targets production.** A read-only comparison with the supplied production project reference gave the following results. No database connection, user inspection or cloud inventory was used.

| Source | Prisma runtime | Prisma direct | Supabase Auth endpoint |
| --- | --- | --- | --- |
| `.env` | Production | Production | Absent |
| `.env.local` | Production | Production | Production |

No overriding target was present in the inspected shell. No isolated local stack configuration or alternate development target was found here. This cannot rule out a separate project elsewhere or establish Vercel Preview settings. A Git branch and a localhost callback provide no data isolation. Treat the current app, magic-link flow, CLI and scripts as production-connected. Some package scripts explicitly read `.env`. Changing only one file would be unsafe.

### 1.1 Options for a later setup task

| Option | Benefits | Costs and limitations |
| --- | --- | --- |
| **Recommended** [local Supabase CLI stack](https://supabase.com/docs/guides/local-development) on Windows with Docker-compatible containers | Local Postgres, Auth, mail capture and Storage together. Reproducible, disposable fixtures without another hosted project. | Container resources, maintenance and differences from hosted redirects, pooling, delivery and CDN behavior. Bind locally. |
| Separate hosted development project | Useful for remote previews, multiple developers and hosted policy, email and upload checks. | Confirm available plan capacity, quotas, retention and cost first. Separate keys, callbacks, access controls and lifecycle. |

Use local first if the machine supports it. Choose the hosted option if containers are impractical or previews need a reachable backend. A separate schema in production still shares operational risk and Auth/Storage.

### 1.2 Readiness criteria

1. In a separately authorized setup, align `DATABASE_URL`, `DIRECT_URL`, Supabase URL, publishable key, callback origin and Storage with one development stack. Check shell, local files, Prisma CLI, explicit script inputs and preview scopes separately. Keep production values out of local and preview contexts. Use an isolated disposable shadow database if needed.
2. Add a preflight before development writes that recognizes the approved development target, rejects production, mixed or unrecognized hosts/pooler identities and checks any shadow target. Report classifications only. Recheck before CLI work and previews. Keep production deployment separate.
3. Rehearse migration history on an empty development database. Use synthetic identities, legacy profiles, posts, comments and a few public catalog fixtures. Never clone production users, mail, sessions, private content or objects. Avoid the full development seed against live data.
4. Confirm a test sign-in, UUID match, database write and subsequent Storage tests stay in isolation. Check preview configuration before deploying any preview. Until isolation is verified, restrict work to offline tasks.

## 2. Existing authentication and persistence

### 2.1 Runtime and session flow

- `package-lock.json` resolves Next.js 15.5.19, React 19.2.7, Prisma CLI and Client 6.19.3, `@supabase/ssr` 0.12.7 and `@supabase/supabase-js` 2.116.0. Keep the App Router, async cookies, Prisma 6 datasource and generated client conventions. No framework upgrade is required for this plan.
- `lib/supabase/server.ts` builds a cookie-aware client with the publishable key. Root `middleware.ts` and `lib/supabase/middleware.ts` refresh sessions with `getClaims()` and propagate cookies. Each protected handler/action still authenticates independently.
- `app/auth/actions.ts` validates email, derives a fixed callback from the configured site origin, requests an OTP magic link with account creation enabled and redirects to check-email. Logout signs out, revalidates the root layout and redirects home.
- `app/auth/callback/route.ts` exchanges the PKCE code (optional flow ID) or verifies an email token hash. It rejects mixed flows, verifies via `getUser()`, then calls `ensureUserProfile(user.id)`. Verification or provisioning failure signs out. Success goes to `/community?auth=signed-in`. No general return destination exists.
- `lib/auth.ts` derives identity from verified `claims.sub`. React `cache` memoizes `getViewer()` per request. Missing claims or profile yield null. `requireUser()` verifies identity alone. `ensureUserProfile()` upserts by UUID with an empty update and creates only the ID. Preserve this idempotence. Existing Community writes do not provision profiles.

### 2.2 Ownership invariants

`lib/prisma.ts` shares the server Prisma client. `prisma/schema.prisma` points PostgreSQL runtime and direct connections at separate configuration keys. `UserProfile.id` is the verified Supabase UUID, linked by application logic. Prisma has no Auth-user relation. Profiles already have nullable `displayName`, `avatarUrl`, `bio`, creation/update timestamps and a role defaulting to USER.

`Post.authorId`, `Comment.authorId` and `EditProposal.submittedById` reference this UUID with restricted deletion. Optional `reviewedById` uses SetNull. Both author columns are indexed. Keep roles, IDs, timestamps of creation, foreign keys, content statuses and thread links intact. Never merge accounts by name, email or avatar. Do not introduce a second profile store in Auth metadata.

## 3. Community dependencies and reusable UI

| Current code | Implication for V2.1 |
| --- | --- |
| `lib/community-data.ts`, `lib/home-data.ts`, `lib/community-comments/data.ts`, `lib/account-activity.ts` | Byline reads use the current related profile, with trimmed Display Name or “Community contributor”. The feed also selects avatar URL. Centralize the public byline projection, optionally including username for links. |
| `components/community/community-feed.tsx`, related post list, home preview, post page, comments section, profile activity and composer | Preserve existing nonempty public names and safe fallbacks across all surfaces. No profile link until a username exists. Keep deleted-parent tombstones anonymous. Avoid nested links in clickable cards. |
| `app/community/posts/[id]` pages/actions and `lib/community-comments/mutations.ts` | Author UUID drives management checks. Retain ownership, status, post type, rate and conditional-write checks. Keep management flags viewer-specific. |
| `components/account/profile-activity.tsx`, `lib/account-activity.ts` | The owner profile retains paginated Comments and Responses with exact conversation links. Posts include published Discussions and Trip Reports. Only owners see discussion edit links. |
| `components/layout/site-header.tsx`, `components/avatar.tsx`, `components/ui/*` | V2.1-B.2 keeps the Profile icon and separate Log out button. The later V2.1-D menu is in `components/layout/account-menu.tsx`. Extend the existing initials/HTTPS-image fallback with deterministic colors, Unicode handling and error reset on URL change. Reuse Button, Input and Card. |

## 4. Minimal schema proposal

Illustrative **additions inside the existing UserProfile model only**. Retain all current fields, indexes and relations.

```prisma
username           String? @unique @db.VarChar(24)
bioPublic          Boolean @default(true)
joinDatePublic     Boolean @default(true)
postListPublic     Boolean @default(true)
commentListPublic  Boolean @default(true)
```

- One nullable canonical username allows multiple incomplete accounts. With the proposed limits, add a reviewed PostgreSQL CHECK in the future migration requiring null or an exact lowercase ASCII match to `^[a-z0-9_]{3,24}$` under C collation. Canonical-only storage plus a unique index enforces case-insensitive uniqueness across writers. Prisma `@unique` alone on mixed-case input would be insufficient.
- Keep Display Name and Bio nullable and untruncated. Validate new edits in application code. Reuse `createdAt` as the profile join date subject to §11. Reuse `avatarUrl` for the trusted, versioned public derivative URL. Retain legacy values until the owner changes them. Never delete an external legacy object.
- Use typed visibility checks over these four independent flags. Until completion there is no public profile or listing. At first claim let owners review existing content and choose visibility atomically. Keep an unreviewed legacy Bio private. Add private-by-default controls for collections, dates, notes, maps and statistics with their owning phases. No collection, visit, notification or contribution tables in V2.1.

## 5. Identity lifecycle and routes

### 5.1 Claiming a username

Trim, validate the original ASCII input before lowercasing, reject disallowed or reserved names, and store lowercase. Normalize route lookups identically. Redirect valid case variants to the canonical URL. Malformed, missing and unclaimed profiles get a generic 404. No UUID or email lookup route.

Propose a one-time claim for stable links. An availability check is advisory. Inside an owner-scoped write require the verified ID and `username IS NULL`, save the reviewed fields together, and handle a zero-row update or Prisma unique conflict (`P2002`) without overwriting the winner. Let the user retry. Avoid publishing an old URL under a new owner if renames are introduced. Decide redirects, reservation duration and reuse before allowing renames.

Require a nonblank Unicode Display Name on completion. Propose counting Unicode code points after trimming, with limits from PRD §3.1. Keep existing names during read and login, including duplicates. Never silently truncate them. Render plain text and reject email-shaped public identity values. Review suspect legacy identity fields privately and fall back to “Community contributor” and generated initials where needed. Never use email, Auth metadata or a raw UUID as a public fallback.

### 5.2 Onboarding and navigation

| Proposed route | Access and behavior |
| --- | --- |
| `/account/complete` | Profile opens username setup for signed-in members without a username. Skip and successful completion lead to Community. |
| `/account/activity` | V2.1-B.2 retired My Activity. Redirect old links server-side to the same destination as Profile, or to login for guests. Discard legacy tabs, cursors and return parameters. |
| `/settings/profile`, `/settings/privacy`, `/settings/account` | Owner-only settings reached from Profile. |
| `/u/[username]` | Owners can access all their published posts and comments, Responses and Settings. Visitors and View as public see only permitted tabs and never Responses or management controls. |

Extend the viewer and provisioning selects with username. Keep verified callback failure behavior and avoid onboarding loops. For a verified session missing its row, provide explicit idempotent repair through the verified provisioning path or reauthentication. Never provision via a public lookup or post mutation. Later sign-ins must leave edits and privacy untouched.

The current callback returns to Community. For future return navigation, propose a short-lived same-browser cookie for a validated local route, consumed once after callback/completion or skip. Allowlist supported destinations and query keys, reject external, protocol-relative, encoded bypass and Auth-loop destinations, and fall back to the existing Community destination. Never replay a mutation after login. Preserve both callback formats.

Use keyboard and touch support, visible focus, Escape and focus return in the menu. Keep guest Sign in. Expose only ready profile, settings and logout actions. Add later destinations when functional.

## 6. Privacy and authorization

1. **Private reads and writes.** Resolve the viewer on the server. Require verified identity plus an existing matching profile for every edit, privacy change and avatar operation. Scope the database predicate by verified UUID. Allowlist editable fields, check origin/CSRF protections and input sizes, and rate-limit claims and uploads. Never trust submitted owner IDs, roles, URLs, object keys or visibility overrides. Reject missing sessions and cross-account requests without disclosing another member’s fields.
2. **Public reads.** Resolve the canonical username with a minimal server-only selection of identity and flags. Use guarded selects for Bio and join date and skip hidden listings entirely. Bind each detail query to the same profile and applicable public flag, or use a consistent transaction snapshot. Return an explicit public object with only username, safe name, approved avatar, permitted text/date and permitted list data. Omit hidden fields, counts, cursors, flags, UUID, role, Auth data and private activity. No spreading Prisma rows. Data errors fail closed.
3. **Listings.** Scope both queries by author. Apply `publicCommunityPostVisibility` from `lib/community-visibility.ts` alongside published status and the public Discussion/Trip Report types, including on a comment’s post. Only include published top-level comments or visible replies to published/deleted top-level parents on that post. Never return deleted parent text or hidden/demo content. Combine cursor conditions with visibility using AND and order by timestamp plus ID. Hiding listings changes no Community publication status.
4. **All outputs.** Share the anonymous loader across public Server Components, View as public, metadata and any API. Serialize only allowed fields in HTML, React Server Component payloads, JSON and action results. Avoid private values in logs, errors, social previews, cache keys and counts. Keep owner data out of the preview even in an authenticated session.
5. **Direct data access.** The tracked initial migration does not establish app-table RLS policies. Live grants are unknown. Verify [Supabase Data API exposure and least privilege](https://supabase.com/docs/guides/database/secure-data) in isolation. Block direct anonymous and authenticated reads/writes of raw profile rows through grants, exposure settings and RLS as applicable. Test the actual Prisma role independently. Retain server authorization regardless of RLS.
6. **Future phases.** Default later permissions to private. Gate record detail by every applicable permission. Explicitly public aggregate statistics can be computed server-side without exposing records. A shared map must additionally filter collections before computing any map output, including map-specific totals. Never derive a hidden state from an unrestricted count.

## 7. Avatar processing and Storage

### 7.1 Transport decision

The proposed 5 MB original exceeds the [default Vercel Function request limit](https://vercel.com/docs/functions/limitations) of 4.5 MB even before form overhead. `next.config.ts` contains no upload configuration. Prefer direct upload to private staging with a small authenticated finalize request. The locked Storage client supports signed upload URLs. Avoid depending on a larger-body beta. A lower agreed cap with multipart headroom and a tested Node Route Handler could eliminate staging. Do not silently lower the product limit.

The existing SSR client is suitable for session verification. The repo documents no implemented Storage pipeline and the [README](../README.md) advises against a service-role key for Auth. A trusted publisher is a **new operational decision**. Prefer a narrowly scoped server identity where available. If a privileged Supabase secret is necessary, require separate review, isolate its client from cookies and browser bundles, restrict operations in code and verify its project. [Privileged keys bypass RLS](https://supabase.com/docs/guides/database/secure-data). Keep the ordinary Auth client unchanged. Defer custom uploads if a safe publisher is unavailable.

### 7.2 Proposed buckets and access

No bucket or policy is assumed to exist. Rehearse the following in development before any production approval. Review all effective [Storage policies](https://supabase.com/docs/guides/storage/security/access-control) for overlapping grants.

| Proposed bucket | Contents and limits | Access policy |
| --- | --- | --- |
| `avatar-staging` (private) | Temporary JPEG/PNG/WebP originals, 5 MB proposed maximum. Random single-object path under the verified owner’s UUID. | No general client SELECT, INSERT, UPDATE or DELETE. After authentication and quota checks the server issues a path-bound, expiring signed upload without overwrite. Trusted processor alone reads and cleans up. |
| `avatars` (public) | Only re-encoded 512×512 WebP files with an enforced small output byte cap. Use opaque random versioned paths free of emails, Auth IDs and original filenames. | [Public URL downloads](https://supabase.com/docs/guides/storage/buckets/fundamentals) only. No client listing, writing, copying, moving, overwriting or deleting. Trusted publisher alone creates and removes derivatives. |

Issue an integrity-protected upload receipt binding owner, random key, expiry and the profile’s prior `updatedAt`. Reauthenticate at finalize, validate the receipt, enforce owner prefix and reject stale/replayed operations. Require the same revision in the conditional profile update and advance it on success. If the profile changed during upload, ask the owner to retry. Do not log upload tokens. Test direct Storage requests independently of the UI. Bucket MIME checks alone cannot validate image bytes.

### 7.3 Lifecycle and costs

1. Offer square crop and circular preview. Bound concurrent and daily attempts per owner. Check actual size and file signature, decode only supported static formats with dimension, pixel, memory and timeout limits. Reject corrupt, animated or oversized input and invalid crop coordinates. Apply orientation before cropping, resize, re-encode, strip metadata including GPS and verify the result. Keep originals private. Use a reusable Node image helper. The lockfile includes transitive `sharp` 0.34.5. Evaluate a direct pinned dependency and deployed runtime compatibility in the upload task.
2. Store a fresh derivative without overwrite. Compare-and-swap the trusted URL on the verified profile against its prior value/version. A failed publish preserves the old avatar. On conflict clean the losing derivative. On uncertain commit outcome reread the pointer before deleting anything.
3. After commit invalidate public bylines and refresh owner surfaces. Retire the old managed file only after verifying the trusted bucket, path, ownership through the previous stored pointer and absence of live references. Removal clears the pointer first and immediately restores initials. Never accept a delete path from a form.
4. Clear staging on success and failure. Reconcile abandoned originals and failed deletions via a bounded retry sweep with a grace period beyond upload expiry. Exclude active uploads and referenced files. Measure stored bytes, processing failures, cache hits, egress and orphan age. Keep one active derivative per member initially. Use versioned URLs and a bounded cache lifetime. Explain that previously public copies may outlive removal. Revisit smaller derivatives only if transfer measurements justify them.

## 8. Cache isolation and performance

| Existing behavior | V2.1 guardrail |
| --- | --- |
| `lib/map-data.ts` and Shuffle candidates in `lib/home-data.ts` cache public projections for 15 minutes. `app/api/search/route.ts` caches the public search catalog for 5 minutes. | Leave keys and payloads public. Later join bounded personal-state queries by site and ship IDs outside the shared cache. Preserve clustering, selection and `lib/map-navigation.ts` restoration. |
| Default Community feed and home preview use the 60-second `public-community` tag. Filtered/cursor reads bypass the default feed cache. Home streams the preview via Suspense. | Reuse `invalidatePublicCommunityCache()` after committed username, public name or avatar changes. Version changed cache payloads at rollout. Preserve post/comment invalidation and streaming. Cache only the public byline. |
| Request-scoped React caching covers viewer, post, ship and site detail reads. | Keep request memoization and responsive thumbnail sizing. Select related bylines in existing queries. Avoid per-author, per-ship and per-marker reads. |
| New owner pages, preview and visibility-dependent public profiles | Start with dynamic, request-only reads. Use private/no-store HTTP responses where applicable. Keep viewer-dependent data out of shared Next.js and CDN caches. Refresh affected profile, settings and layout paths on edits or logout. Privacy changes must apply on the next read without waiting for a TTL. |

Measure cold and warm latency, database round trips, serialized bytes and image transfer against the same development fixtures before and after. Compare one and twenty rows. Fetch only the requested visible tab with bounded cursor pagination. Investigate query growth or loss of public cache hits before rollout. Add composite indexes only if query plans justify them.

## 9. Delivery order, migration and rollback

Each row is a separate future task. Steps 1–6 and Storage work run against isolated development resources.

| Step | Requires | Deliverable and exit condition |
| --- | --- | --- |
| 1. Isolate | §1 setup approval | Confirm development-only targets, test identities and baseline checks. |
| 2. Expand | 1, agreed username rules | Review additive Prisma migration, canonical CHECK and generated client. Verify V1 reads/writes and ownership on legacy fixtures. |
| 3. Identity | 2 | Implement validators, verified completion, skip/return behavior, profile editing and generated avatars. Test competing claims. |
| 4. Privacy | 3 | Build owner settings, anonymous projection, listings and preview together. Pass negative access tests before exposing profile links. |
| 5. Navigation | 4 | Integrate header, Profile and Community links, refresh public bylines and test mobile/keyboard flows. |
| 6. Uploads | 3–5, approved transport and publisher | Rehearse bucket policies, processing, replacement, cleanup and failure recovery. Generated avatars remain functional independently. |
| 7. Release review | 1–6 and §10 | Verify isolation, compatibility, rollback and explicit production release authorization. Plan V2.2 separately. |

### 9.1 Migration safety

- The checkout contains `20260623002754_init`. Confirm migration history and drift separately before release. Rehearse from both a fresh schema and populated V1 fixtures. Inspect SQL for unintended drops, type changes or default rewrites. Budget index creation locks and check row counts, IDs, ownership and null usernames before and after.
- Generate and test the matching Prisma 6 client in development. Confirm an old V1 client can still create a profile with defaults and can read and edit existing contributions after expansion. No mass username backfill, email derivation, reseeding or Auth changes.
- For a later approved production window, verify backup and restore readiness, correct direct target and access policies. Apply only reviewed pending migrations via the production deploy workflow before enabling dependent code. Check old-version health, then enable profile reads/writes, links and uploads in stages. Keep uploads disabled until Storage policies pass. Never run reset, development migration generation or a seed in production.
- On failure stop affected writes, disable the affected surface, invalidate stale public projections and roll back to the compatible V1 app while retaining new columns, claims, privacy values and objects. Check V1 does not expose restricted fields. If necessary disable unsafe reads first. Reconcile unfinished uploads after recovery. Diagnose partial migrations and repair forward under review. Dropping columns or restoring an old backup can erase later user activity.

## 10. Focused acceptance checks

Use the existing TypeScript test patterns and targeted `test:activity`, `test:comments`, `test:integration` and discovery checks as relevant during implementation. Verify database constraints and policies on isolated services.

| Area | Must pass |
| --- | --- |
| Sessions and ownership | Both callback forms work. Mixed or invalid callbacks fail. Repeat login preserves edits. A missing profile recovers safely. Existing members can skip, post and manage exactly their own content. Logout clears owner access. Unsafe return paths fail closed. |
| Username and identity | Boundary lengths, disallowed Unicode usernames, mixed case, duplicate Unicode display names and concurrent claims behave consistently. Two null usernames coexist. Exactly one claimant wins. Invalid direct writes fail. No email-derived fallback. |
| Privacy | Exercise anonymous, owner, other member and public preview with each flag off and on. Compare public payloads, HTML, metadata, action errors, cursors and counts. Direct table access and forged owner changes fail. A warmed owner request followed by logout or another viewer leaks nothing. |
| Community | Hidden listings leave Community intact. Public listings exclude demo, hidden and deleted content. Visible replies retain safe anchors and tombstones. Trip Reports, legacy bylines, Responses and author-only controls remain correct. Renames and avatar changes refresh cached cards. |
| Avatars | Test valid formats at the cap, corrupt/oversized files, excessive pixels, GPS removal, crop bounds, expired/replayed receipts, cross-owner writes, direct listing, simultaneous replacements and failed cleanup. Removal restores initials. Originals stay private. |
| V1 and performance | Guest search, Shuffle, detail pages, image credits, streamed home preview, clustered map, deep links and Back/Forward still work. Menu and settings support small screens and keyboard use. Query count remains bounded as rows increase. Rehearsed rollback preserves V1 access. |

## 11. Decisions before implementation

- **Identity** — confirm proposed lengths, reserved handles, lowercase display, rename and retired-URL policy. Decide if completion may always be skipped and how to handle legacy names exceeding new limits.
- **Visibility** — confirm explicit review of old Bio before first publication, join-date source and precision, and treatment of legacy avatars. Maintain the approved defaults for new profiles.
- **Uploads** — choose the 5 MB staging path or smaller direct request, publishing authority, output/usage limits, removal expectations and cleanup timing.
- **Later phases** — resolve visit-history sharing granularity, country attribution, undated sorting and map statistics under filters before their respective releases. These do not require schema changes in V2.1.
