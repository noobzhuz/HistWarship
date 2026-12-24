# V2 handoff · 2026-12-23

Branch **v2**. **V2.2 is complete and accepted**, including the targeted F1 and F2 improvements. **V2.3 Personalized Map** is the next phase. Broader optimization and F3 implementation remain deferred pending authorized same-region Preview measurements. Read [project instructions](../AGENTS.md), the [environment guide](DEVELOPMENT_ENVIRONMENT.md) and the [English](PRD_V2_EN.md) or [Chinese](PRD_V2_CN.md) PRD.

## V2.2-F · Regional latency and focused changes

- Prior audit and samples remain local in `.local/V2_2_F_PERFORMANCE.md` and `.local/V2_2_F_samples.csv`. US East → development us-west-2 pooler TCP median 83 ms (9 connections), warm Prisma SELECT 1 about 395 ms including transaction commands. Sampled PostgreSQL grouping/history execution medians were below 0.4 ms. Warm auth showed a viewer DB read and no recurring remote Auth call in the trace.
- Estimate only. Subtract about 30 serial exchanges × (75 − 5) ms from the original instrumented Overview / Favorites traces and 24 from Timeline. This gives 420 / 520 / 479 ms versus measured 2520 / 2620 / 2159 ms. At 20 ms RTT the estimates become 870 / 970 / 839 ms. Counts are inferred from command durations. Retain non-network costs and count overlapping activity only once.
- **F1** compares the completed detail write with an opaque owner snapshot from the existing read. Chrome Account → My profile after removal dropped from two substantial RSC requests to one. Visible time was essentially unchanged (~2.75 s). Stale Back, late writes, preview and bfcache still invalidate. **F2** limits catalog reads to the grid category and scope, shares one museum lookup across cards and current ship locations, and skips unused grid statistics. The median for a full 231-favorite snapshot (five warm samples per version) went from 1652 to 1432 ms and 11 to 10 SQL statements including transaction commands. Network timing also varied.
- TypeScript, focused ESLint, production build, collection and activity suites passed (38 tests, two opt-in skips). Chrome verified completed and late returns, preview and the fresh profile. Both development fixtures were removed and cleanup verified.
- **Deferred** pending an authorized region-near Preview. Recheck app-to-pooler RTT, warm owner/visitor routes, return navigation, private detail state and writes, concurrency and payloads before considering broader F2 consolidation or F3. No pooling, auth, transaction, shared cache or deployment changes. Personalized maps and visit photos remain out of scope.

## V2.2-E · Timeline and collection privacy

- [Visited → Timeline](../components/account/visit-timeline.tsx) uses `?tab=collection&category=visited&view=timeline`, optional `q`, `page` and public preview. Collection remains the default. [History](../lib/collections/read.ts) matches catalog names before paging 12 events. Public history without dates uses museum name and public tie-breakers. Notes, event IDs and [editing](../components/collections/timeline-actions.tsx) stay owner-only.
- [Settings → Privacy](../app/settings/privacy/page.tsx) saves Collections & Visits separately through the existing revision-checked command. Making Visited private retains the two dependent preferences. No schema or Storage changes.
- TypeScript, targeted lint and one local production build passed. The collection, activity, identity, avatar and image suites passed 66 tests with four opt-in skips. Offline checks include all 32 privacy combinations. Development Chrome checks covered repeats, shared events, merging, editing, deletion, grouping, unknown dates, search, paging, settings, preview and signed-out access. Checked HTML and RSC responses with a stored private note. Disposable fixtures removed. Desktop and emulated mobile screenshots are ignored under `.local/timeline-shots/`.

## V2.2-D · My Collection and Overview

- [Profile collection reads](../lib/collections/profile.ts) reuse the verified profile identity, permissions and grouped sources. Visitor flags and rows share a repeatable-read snapshot. Recently added is owner-only. Recent visits require both dates and history. No notes are selected.
- [Overview and cards](../components/account/profile-collections.tsx) link to `/u/[username]?tab=collection` with `category`, `scope`, `q`, `sort`, `page` and optional `preview=public`. Pages hold 24 distinct objects. Detail writes signal a profile refresh even when Back precedes save completion.
- Offline checks cover all 32 privacy combinations. Headless Chrome on development covered a disposable owner, 231 favorites, repeat visits, mobile layout, long names, filters, paging, detail changes, preview and guests. Screenshots are ignored in `.local/overview-shots/`. Warm dev requests typically took 3–4 seconds. No physical device testing.
- [Museum and ship icons](../components/collections/visit-object.tsx) distinguish Recent visits and detail history entries. Cards qualify mixed dates and dates-only sharing with "Latest known". Filter and history screenshots are in `.local/refined-collection-shots/`.

## V2.2-C · Detail actions

- [Shared controls and dialogs](../components/collections/) on ship and museum pages use the [private collection endpoint](../app/api/account/collection/route.ts). Guest sign-in returns only to validated detail paths. Owner reads refresh on mount and tab restoration. Writes use the observed owner revision. Public catalog caches stay independent.
- Chrome checks on development used disposable Auth users and real visits. Covered guest redirects and token-hash callback, eight states, cascades, repeat and shared visits, merge decisions, history edits, removal, deletion, reload, Back/Forward, account isolation and private no-store responses. Screenshots are local and ignored under `.local/collection-shots/`. No email delivery or physical mobile devices tested.
- Run `npm run test:collections` offline by default.

## V2.2-B · Development verified

- The [implementation plan](V2_2_IMPLEMENTATION_PLAN.md) covers the approved architecture, five private-by-default switches, historical visits, counts, ordering and [backend services](../lib/collections/index.ts). Map UI remains deferred.
- Prisma reports all four migrations applied. PostgreSQL catalogs, trigger definitions, RLS and both client roles were checked. Anonymous REST reads were denied. The application pooler read all five new models.
- [Live tests](../tests/collections/development.test.ts) passed for relocation, constraints, concurrent submissions, merges, cascades, privacy and isolation. Two temporary profiles were removed, synthetic catalog changes rolled back and all five new tables were empty. Existing data, grants and migration history matched the preflight baseline. Keep live tests opt-in.

## Environment and migration history

- Local Next.js at `http://localhost:3000` uses hosted Supabase development `djxhoinbjqwrksgguvnz` (us-west-2). Production `ddsyfvmbxowseykvyozf` is off limits. Run `npm run dev:check` offline first. The ignored root `.env` is active across branches.
- Prior development runs applied [these migrations](../prisma/migrations/) in order. Avatar checks used the guarded development connection.
  1. `20260623002754_init` established the V1 schema. The development catalog contains 132 ships and 99 MuseumSites from repository resources.
  2. `20261221000100_user_identity` added unique immutable usernames and four privacy flags.
  3. `20261221000200_profile_cover` added the optional ship reference and a single vertical position from 0 to 100.
  4. [20261223000100_personal_collections](../prisma/migrations/20261223000100_personal_collections/migration.sql) added five tables, including RLS and client privilege restrictions.
- Earlier development RLS and client privilege revocations were applied separately. Recheck them on reconstruction and for new tables. Use only the guarded catalog initializer when explicitly needed. Avoid demo seeds, resets and db push.
- Next dev, database scripts and Prisma CLI validate targets. Raw tools can bypass these checks. Verify MCP scope and read-only mode before inspection. Standard Next builds and Prisma generate skip local validation. Production migrations require a separately reviewed deployment path before releasing readers of the new columns.

## V2.1 completed · [Implementation plan](V2_1_IMPLEMENTATION_PLAN.md)

- **V2.1-A** preserves Supabase UUID ownership and callback provisioning. Username setup is skippable and returns to Community. Existing bios remain private by default. New profiles default to public visibility.
- **V2.1-B** adds `/u/[username]`, owner settings, privacy controls and credited catalog covers. Server-side Prisma enforces visibility on direct tab requests. Hiding lists leaves published Community content accessible. Keep viewer-dependent reads out of shared caches.
- **B.1** shares the banner between public profiles and scaled desktop/mobile previews. Both use one draft position. Short profiles use a flow-based footer.
- **B.2** replaces My Activity with Profile or username setup. `/account/activity` redirects server-side. Owners keep private list access, discussion editing, comment links, Responses and Settings. View as public excludes private controls and Responses.
- **V2.1-C** adds a shared avatar editor, initials fallback, versioned Community bylines and a development-only publisher. Browser crops travel as bounded PNGs and Sharp publishes only 512 × 512 WebP derivatives. Existing `avatarUrl` and `updatedAt` support conditional replacement. No migration.

- **V2.1-D** groups My profile, Settings and Log out under the signed-in avatar. Unclaimed accounts route to username setup. Community author links use the public username from existing joins. Unclaimed authors remain unlinked. Keep viewer data outside the versioned public byline caches.

Chrome checks used local profile and session fixtures with the real logout action and a simulated Auth provider. Screenshots show the [desktop dropdown](screenshots/v2-1-d/desktop.png), [mobile dropdown](screenshots/v2-1-d/mobile.png) and [Community bylines](screenshots/v2-1-d/community.png).

## Environment status

The [development avatar Storage integration](DEVELOPMENT_ENVIRONMENT.md#v21-c-avatar-development) was successfully verified. **Production Storage configuration remains pending.** The public development `avatars` bucket accepts only WebP up to 524,288 bytes. RLS is enabled with no Storage policies. Keep the dedicated secret server-side in the ignored root `.env`.

Live Storage and signed-in Chrome tests passed for public retrieval, replacement, stale and cross-owner denial, direct client restrictions, deletion and initials fallback. The real database race produced one winner. All temporary accounts and profiles were removed. Final inspection counted zero avatar objects. Keep live integration tests opt-in.

## V2 Pre-Launch Review

- [ ] Verify authenticated performance in an authorized Preview running in the same region as its database. Compare warm profile, collection and Timeline requests with the V2.2-F baseline.
- [ ] Measure collection mutations, detail-state loading and return navigation there before deciding on F3 or broader optimization.
- [ ] Review production migration order and rollback readiness before releasing dependent code. Verify constraints, triggers, RLS, grants, client-role restrictions and owner isolation.
- [ ] Review production avatar Storage configuration, including bucket access, file limits, allowed formats, client write restrictions and server-only credentials.
- [ ] Avatar upload rate limits currently apply per server process. Evaluate shared rate limiting before production launch.
- [ ] Deferred cleanup of orphaned avatars requires a manual sweep. Evaluate automated cleanup and retries.
- [ ] Cached public avatars may remain accessible after deletion until the cache expires. Review cache duration and deletion behavior.
