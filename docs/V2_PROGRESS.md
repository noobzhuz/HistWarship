# V2 technical handoff

Start at [project status](PROJECT_STATUS.md) and [roadmap](ROADMAP.md). Local main includes V2.0.4-A (105e72e) and B (d780927). V2.5 is in planning. Image uploads are a candidate only.

The entries below preserve evidence at each checkpoint. V2.1–V2.3 are V2.0 work packages. Earlier pending tasks, environment observations and test results describe their original review only.

## V2.0.4-B · Basemap reliability and tile requests

- Auto still starts on OSM. Initial layers wait for the fitted viewport. Leaflet transforms the existing grid during fractional zoom, reconciles after 105 ms of inactivity and fills edges during drags. Waiting until pan end exposed large gaps in local Chrome. Keep the Leaflet 1.9 grid event tests when upgrading.
- OSM uses one credential-free, normally cached CORS GET per in-flight URL, checks HTTP status and decodes the blob. Cancellation releases requests and object URLs. ArcGIS retains native 512px images and existing attribution. The site needs OSM in connect-src and blob: in img-src if a CSP is added. Valid but misleading HTTP 200 images cannot be identified. CORS can hide the status and Retry-After.
- Visible grid area controls readiness (90%), early failure (50% failed) and the 5 s deadline (8 s at 80–89%). The watchdog pauses while hidden. Confirmed 403/429 stop the queue and apply a tab cooldown (5 min/1 min by default or Retry-After). Auto tries one alternate. Explicit choices offer Retry and the other available provider.
- Chrome loopback comparison against `105e72e`, 99-site fixture, Explore 1366×836, cluster then 20 steps of +0.1. OSM HTTP requests 94 → 18 and tile elements 592 → 18. ArcGIS requests 35 → 6 and elements 201 → 6. Following pan added 9/6 requests previously covered by intermediate loads. Re-selecting the current healthy layer added no mounts. First 90% coverage in a cold sample was slower on Explore (332 → 537 ms OSM, 31 → 76 ms ArcGIS). These are local timings, not service benchmarks.
- Run `npm run test:basemap` and `npm run test:translation` with Chrome or CHROME_PATH. Local scenario checks included phone touch emulation, full/compact maps, partial stalls, zero tracking, hidden/resumed views, late responses, missing ArcGIS and repeated switching. No live provider performance tests. Check real devices and hosting CSP during release review.

## V2.0.4-A · Browser translation compatibility

- Follow-up on Full view → Favorites. Chrome reproduced four `_source` errors when closing a museum card after zooming across the label threshold. Leaflet 1.9 retains focus callbacks after unbinding hover tooltips. Site markers now own focus and hover state and mount their hints only when visible. The translation regression checks popup focus restoration, hint content and cleanup on blur.
- Reproduced the Explore and home map crash in Chrome by replacing the two top-level cluster tooltip text nodes with translated font elements before clicking. React attempted to remove detached nodes during portal deletion (`NotFoundError` in `commitDeletionEffectsOnFiber`) and unmounted the map. Stable element children now protect cluster, location and permanent label portals. Translation stays enabled. Clustering, zoom animation and provider fallback are unchanged.
- The same mutation exposed insertion and removal failures in the mobile map filter, pending Auth submit button, collection controls, profile cards and pagination. Visit and community counters could keep stale values. Run `npm run test:translation` with local Chrome or Chromium (`CHROME_PATH` if needed). It uses synthetic data and replaces actual DOM text before updates. No live translation service is required.
- Desktop and touch emulation passed on OSM and ArcGIS with local tile responses. Explore, home, the compact variant and embedded/full owner, public and preview maps covered 24 cluster clicks and 72 hover/zoom cycles. Personal markers stay unclustered. Retest with native Chinese browser translation on the affected device. V2.0.4-B subsequently addressed HTTP failures.

## V2.0.3 E - Production preparation

- The 32-file release list includes [AGENTS.md](../AGENTS.md). Follow its credential checks for both the Git index and working tree before recommending a commit.
- [Release runbook and commit list](release-v203/README.md) · [Development evidence](V2_0_3_AUTH.md). Owner confirmed all five real inbox workflows. Disposable development tests preserved a Magic Link administrator and favorite. No migration required. Regression 299 passed, 4 skipped. TypeScript and optimized build passed. ESLint reported three existing warnings and no errors.
- Production read-only verification is pending after a connector OAuth refresh failure. Check project, aggregates, administrator linkage, email settings and rollback credentials before switching. No production configuration or deployment was performed.

## V2.0.2 - Minimal Community Moderation

- Development applied 20261228000100_community_moderation and passed live moderation, rollback, cache and revocation checks. Final UI fixes verified on local Chrome fixtures with compiled CSS. White destructive text measured 6.42:1 normal and 8.36:1 hover. Six captures in ignored .local/mod202/V2.0.2-final-ui.zip. Optimized build, Prisma, TypeScript and 281 offline tests passed, four opt-in skips, ESLint zero errors and three existing warnings.
- [V2.0.2 release commands and production findings](V2_0_2_RELEASE.md). Read-only supabase-prod preflight passed five checksum matches, 14 RLS tables and 21 FK orphan checks. Zero hidden items or admins. Reconcile the demo profile and one never-signed-in Auth account lacking a profile. Later OAuth refresh failed on a redundant final check. Refresh preflight at release time. No production writes, backup, role assignments, deployment or GitHub activity. Only moderation may be pending. Private backup, independent verification and offline rehearsal still required before migration.
- Both disposable Auth accounts removed. No admins left. Audit IDs 6-11 remain unchanged with two anonymous USER profile shells and three scrubbed DELETED content rows required by FKs. Account for those development-only profiles in Auth reconciliation. All original data fingerprints across 13 application tables matched after cleanup.

## V2.0.1 · Basemap switching

- The homepage, Explore and profile maps share a Leaflet tile switcher. At V2.0.1 Auto started with OSM and tried one alternate after at least three errors affecting a majority of visible tiles or five seconds without a visible success. V2.0.4-B replaced that threshold with visible area. Retry starts a new attempt. ArcGIS Streets uses the existing optional public key.
- A successful automatic switch to ArcGIS lasts for the tab session. Manual choices persist locally. A single `?basemap=osm` or `?basemap=arcgis` overrides storage until a deliberate selection exits the override. Selecting Auto clears both preferences.
- Local Chrome on `localhost:3000` covered real tiles, simulated failures, timeout, partial loads, retry, keyboard controls and responsive maps with cached catalog and fixture profiles. The temporary port 3179 failed to load ArcGIS. Prelaunch and collection suites passed 56 tests. Two opt-in database tests stayed disabled. Screenshots are in ignored `.local/basemap-qa/shots/`. No database, infrastructure or release changes.

## V2 release checkpoint · 2026-12-27

**Feature freeze accepted.** Production hardening on `v2` follows `e4cc4d6`. Preview collection latency improvement accepted. All remaining P1 work and further optimization are deferred to V2.5. See [release runbook](V2_RELEASE.md), [environment guide](DEVELOPMENT_ENVIRONMENT.md) and [V2 PRD](PRD_V2_EN.md).

- Implemented explicit production/development avatar targeting, project-bound object retirement, guarded production Prisma status/deploy with SQL checksums, account-bound identity/profile/privacy forms and conditional writes. No migration SQL changed.
- Pinned Next.js 15.5.31. Builds generate Prisma Client first. SSR cookie responses, callback redirects and logout POSTs receive private cache protections. Canonical OSM tiles remain default, with optional ArcGIS on Explore.
- TypeScript and optimized build passed. ESLint has three existing warnings. All 12 offline suites passed (261 tests, four opt-in skips), including mocked production targets and session refresh. Two additional development integrations passed with disposable profiles and simulated Storage. Optimized local callback, private map API and settings denial responses returned private/no-store. No production access, migration, Storage changes or deployment.
- **Remaining manual gates** include focused Preview verification (stale tabs, login/logout and cache headers, avatar lifecycle, privacy revocation and maps), production preflight and recoverable backup, environment and Auth checks, avatar bucket/permissions and monitoring, migrations, merge, deployment and smoke tests. Follow the runbook in order. Watch for intermittent hydration warning #418 on logout and Back. Test mainland China access after release.

## V2.3-E · Integrated acceptance and performance

- Accepted locally on `v2`. Fixed one privacy defect in [map loading](../components/map/use-map-marks.ts). Back could restore cached public markers after sharing was revoked. The client now withholds a reused snapshot until the server rechecks access. In Chrome, open a shared map, follow a museum link, then go Back. With permission the popup returns. Revoke sharing while on the detail page and repeat. The page should return 404 with no marker flash. Both cases passed, including DOM observation during restoration.
- Desktop and 390 px Chrome covered home, Explore, embedded/full My Map, museum and ship details, Overview, all collection grids and Timeline. Counts and combinations matched through favorites, wish lists, repeat visits, merge, edit, deletion, confirmed cascades, dismissal during a delayed write, refresh, Back/Forward and full-map return. Visitor changes stayed with the viewer. Logout, account switching, guest and preview checks reuse the V2.3-D privacy matrix and denial evidence.
- All seven personalized styles and ordinary clustering passed. The dense fixture showed 99 distinct markers and zero clusters globally and at European zoom. Filters showed 99 / 99 / 57 / 56 / 56 and made zero additional app fetches. One owner overlay per normal map entry. The popup used one state request for three ships and normal saves updated markers locally. One set query per overlay or popup projection, independent of marker and ship counts. The shared catalog stays public. Account endpoints use private, no-store responses.
- Optimized build, TypeScript, focused lint and 250 tests passed, including both development collection tests. Two opt-in identity and avatar integrations skipped. Full ESLint retained three existing warnings. All five migration files matched development history. No stray generated files, debugging code or credentials identified in the candidate diff. Development Auth, profiles and collection fixtures removed and checked.
- Local optimized Next.js 15.5.19 build with `next start`, development Supabase us-west-2. Sequential HTTP requests with keep-alive. Each row excludes one warm-up and gives five-sample medians in milliseconds. Times cover headers and the full decoded response. They exclude tile downloads, rendering and client interaction. Owner pages load the overlay separately. A guest viewed the shared 21-museum profile. Timings preceded the client-only history fix and exclude revalidation on Back. Samples are in ignored `.local/v23e-warm.json`.

| Request | Headers | Complete | Prior warm headers |
| --- | ---: | ---: | --- |
| Home, guest | 31 | 50 | 30 (V2.2-F) |
| Home, signed in | 428 | 444 | 413 (V2.2-F) |
| Explore, guest | 22 | 28 | 19 (V2.2-F), 35–43 (V2.3-A) |
| Explore, signed in | 417 | 424 | 404 (V2.2-F), 430–504 (V2.3-A) |
| Owner overlay, 21 museums | 560 | 561 | 586–720 (V2.3-A) |
| Owner embedded map | 819 | 834 | — |
| Owner full map | 809 | 824 | — |
| Public embedded map | 1585 | 1593 | — |
| Popup, one ship | 960 | 961 | — |
| Popup, three ships | 963 | 964 | — |
| Museum Want to visit toggle | 1988 | 1988 | — |
| Ship favorite toggle | 2068 | 2068 | — |
| Add museum visit | 2057 | 2057 | — |

- Mutation POSTs included the returned popup state. Each changed the revision and expected state. The V2.2-F detail-state and removal traces (~935 and 1983 ms) are context only. Pooler `SELECT 1` measured 383 ms vs ~395 in F and 512 in A. Different runs and fixtures limit comparisons. Several sequential database exchanges remain visible over this cross-region connection. Recheck public and private maps, popup reads, writes and return navigation in an authorized same-region Preview before optimizing. No connection changes.

- Non-blocking observations include 89 of 99 hit areas overlapping another at global zoom 2.62. Zoom in for separation. One intermittent React hydration warning (#418) appeared around logout and navigation. Two focused reruns including guest reload and a second account did not reproduce it. No private data appeared after logout. Recheck with browser console monitoring in Preview and on real mobile devices, including persisted-page restoration.
- The checkpoint includes the reviewed migration, regression tests and both PRDs. Screenshots, measurements and temporary test tools remain outside Git. The former V2.4 scope now belongs to V2.5.

## V2.3-D · My Map and map privacy

- [Profile](../app/u/[username]/page.tsx) uses `?tab=map` and `&full=1`. Both sizes share the Leaflet map, Marked default, four local filters, legend, URL history and popups. The owner keeps the verified overlay. [Public access](../lib/collections/profile.ts) and [permitted states](../lib/collections/states.ts) share a repeatable-read snapshot. Only matching catalog sites reach visitors. Preview follows guest rules. Popup writes always use the viewer.
- Development preflight verified the project and exact single-column SQL. There were zero existing collections. One disposable collection created before migration retained all fields and received `mapPublic = false`. Confirmed `boolean NOT NULL DEFAULT false`, regenerated Prisma and removed the simulation. The real profile query passed all 64 stored visibility combinations including mixed ship and museum states and repeat visits.
- Chrome verified real settings saves in both directions, guest and signed-in direct-link denial after revocation, removal of the visitor tab and continued owner access. Combined V2.3-D checks used disposable development accounts. Covered owner, visitor, guest, preview, direct denial, HTML and RSC privacy, account-bound API reads, independent viewer edits, local filter requests, empty and single results, desktop and mobile layouts, reset, history, full view, return, homepage, Explore and collection navigation. Screenshots in ignored `.local/v23d-shots/`. [Visibility tests](../tests/collections/profile-map.test.ts) cover all 64 settings combinations. Confirmed visit-note replacement and a six-site intercontinental fit at 360 px. TypeScript, focused ESLint and 82 tests passed, including both live collection regressions. One unrelated opt-in identity test skipped. Used the earlier optimized build with the real database. Disposable accounts, profiles and collection rows removed and verified. See §5 of both PRDs.

## V2.3-C · Interactive map popups

- [Selected museum](../components/map/museum-popup.tsx) follows the marker on desktop and uses a scrollable sheet on narrow maps. Explore Map and home share [ActionBar](../components/collections/action-bar.tsx), visit dialogs, cascade review, revision checks and validated guest returns. Home has no filters.
- The [private collection endpoint](../app/api/account/collection/route.ts) returns a [single snapshot](../lib/collections/popup.ts) for the museum and current ships, including counts and the owner's version. History loads only on request. A normal save returns the new snapshot and patches one marker. Late saves after dismissal and corrections at former sites revalidate the overlay. Ineligible selections close and lose the URL site without refitting.
- Local build, TypeScript, focused lint, 76 offline tests and both live development collection tests passed. Chrome desktop and 360/390 px touch emulation covered guest return, isolation, stale and failed requests, single and multi-ship controls, merges, edits, deletion, cascade, filter exclusion, clustering and navigation. One popup request for either one or three ships. Screenshots are ignored in `.local/v23c-shots/`. Disposable fixtures removed.

## V2.3-B · Explore Map filters and legend

- Signed-in [controls](../components/map/map-controls.tsx) use [client-side groups](../lib/map-filters.ts) over the loaded museum catalog and owner marks. All omits the filter parameter. Other values are `marked`, `favorites`, `want` and `visited`. Filter changes add history entries. Restored viewports win over fitting, single sites cap at zoom 10 and empty groups preserve the viewport. Guests see only the public legend entries. No homepage controls.
- Chrome desktop and 390 × 844 emulation verified counts 99 / 7 / 4 / 4 / 4, combined icons, empty and single results, reset, Back/Forward, deep links, exclusion, logout, keyboard, touch, legend and home. No extra personal reads while switching filters. Development fixtures removed and verified. Screenshots in ignored `.local/v23b-shots/`. TypeScript, focused ESLint and 68 offline tests passed, two live tests skipped.
- Boundary labels may hide when space is tight.

## V2.3-A · Personalized markers

- Explore Map and home share [Leaflet](../components/map/atlas-map.tsx) and the unchanged public catalog. A [private, no-store read](../app/api/account/collection/map/route.ts) verifies the current session and account hint. One owner-scoped UNION feeds the [V2.2 resolver](../lib/collections/states.ts) with current intentions and recorded visit sites. Guests skip it. No personal cache, catalog copy, schema, Storage or Shuffle changes.
- Seven [SVG styles](../lib/map-markers.ts) remain independent of ordinary clustering at all zooms. Selected icons take priority, then personal icons. At desktop global zoom 2.78, 87 of 99 personal hit areas intersected another in the stress fixture. Nearby icons can obscure one another. Zoom in for separation. No displacement or extra clustering.
- Local build, TypeScript, 65 offline tests and both opt-in development collection tests passed. ESLint excluding ignored `.local/` artifacts had three existing warnings. Chrome desktop and 390 × 844 touch emulation verified guest and owner maps, selection, popup links, Back/Forward, collection cascade, logout and isolation. Fixed stale selection on Back after a marker click and retested with a delayed response. Stress showed 99 personal markers and zero clusters globally and in Europe and North America. Disposable users and rows removed.
- Screenshots and measurements in ignored `.local/v23-map-shots/`. Two local runs gave warm median map header times of 35–43 ms guest and 430–504 ms owner vs V2.2-F's 19 and 404 ms. The 21-site read took 586–720 ms separately, then 10–19 ms to DOM update. Warm pooler SELECT 1 was 512 ms. These runs are not controlled comparisons.

## V2.2-F · Regional latency and focused changes

- Prior audit and samples remain local in `.local/V2_2_F_PERFORMANCE.md` and `.local/V2_2_F_samples.csv`. US East → development us-west-2 pooler TCP median 83 ms (9 connections), warm Prisma SELECT 1 about 395 ms including transaction commands. Sampled PostgreSQL grouping/history execution medians were below 0.4 ms. Warm auth showed a viewer DB read and no recurring remote Auth call in the trace.
- Estimate only. Subtract about 30 serial exchanges × (75 − 5) ms from the original instrumented Overview / Favorites traces and 24 from Timeline. This gives 420 / 520 / 479 ms versus measured 2520 / 2620 / 2159 ms. At 20 ms RTT the estimates become 870 / 970 / 839 ms. Counts are inferred from command durations. Retain non-network costs and count overlapping activity only once.
- **F1** compares the completed detail write with an opaque owner snapshot from the existing read. Chrome Account → My profile after removal dropped from two substantial RSC requests to one. Visible time was essentially unchanged (~2.75 s). Stale Back, late writes, preview and bfcache still invalidate. **F2** limits catalog reads to the grid category and scope, shares one museum lookup across cards and current ship locations, and skips unused grid statistics. The median for a full 231-favorite snapshot (five warm samples per version) went from 1652 to 1432 ms and 11 to 10 SQL statements including transaction commands. Network timing also varied.
- TypeScript, focused ESLint, production build, collection and activity suites passed (38 tests, two opt-in skips). Chrome verified completed and late returns, preview and the fresh profile. Both development fixtures were removed and cleanup verified.
- **Deferred** pending an authorized region-near Preview. Recheck app-to-pooler RTT, warm owner/visitor routes, return navigation, private detail state and writes, concurrency and payloads before considering broader F2 consolidation or F3. No pooling, auth, transaction, shared cache or deployment changes. Visit photos remain out of scope.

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
  5. [20261225000100_personal_map_visibility](../prisma/migrations/20261225000100_personal_map_visibility/migration.sql) added only `PersonalCollection.mapPublic` with sharing off by default.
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

The [development avatar Storage integration](DEVELOPMENT_ENVIRONMENT.md#v21-c-avatar-development) was successfully verified. **Production Storage was pending at this development checkpoint.** The public development `avatars` bucket accepts only WebP up to 524,288 bytes. RLS is enabled with no Storage policies. Keep the dedicated secret server-side in the ignored root `.env`.

Live Storage and signed-in Chrome tests passed for public retrieval, replacement, stale and cross-owner denial, direct client restrictions, deletion and initials fallback. The real database race produced one winner. All temporary accounts and profiles were removed. Final inspection counted zero avatar objects. Keep live integration tests opt-in.
