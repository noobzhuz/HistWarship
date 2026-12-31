# V2.2 — Personal collections and visit tracking

> **Historical V2.0 work package.** Baseline findings, environment warnings, migration steps and next tasks below describe that stage only. See [current status](PROJECT_STATUS.md) and [development safeguards](DEVELOPMENT_ENVIRONMENT.md).

**V2.2-B · 2026-12-23 · v2**
The five-model architecture is approved. See the [English](PRD_V2_EN.md) and [Chinese](PRD_V2_CN.md) PRDs, §§3–5. The migration was applied and verified on development only. No collection UI, routes or map changes.

## 1. Decision in brief

Store only direct intentions and actual visits. Compute effective museum states in the same server read layer for details, My Collection and the future map. Keep a single owner row for privacy and write coordination. No stored Visited flag, copied museum marks, trip grouping layer, counters, activity feed table or personalized cache.

| Fact | Source of truth | Museum result |
| --- | --- | --- |
| Favorite or Want to Visit on a ship | One `ShipIntent` per owner, ship and kind | Contributes to the ship’s current site for that kind |
| Direct museum intention | One `SiteIntent` per owner, site and kind | Remains until explicitly removed |
| Visit | One `Visit` at a required site, with zero or more `VisitShip` memberships | The event itself counts once, including when started on a ship |
| Visibility and concurrency | One optional `PersonalCollection` per profile | Absent means empty and private |

This fits the [current schema](../prisma/schema.prisma). `UserProfile.id` is a Supabase UUID. Ship and site IDs are text, and `Ship.siteId` is required and indexed. A dated visit can describe a trip years ago. A current ship association alone cannot establish where that trip occurred.

## 2. Prisma representation

The [Prisma schema](../prisma/schema.prisma) is authoritative. `UserProfile.collection`, `Ship.intents`, `Ship.visitShips`, `MuseumSite.intents` and `MuseumSite.visits` are inverse relations with no new columns on existing tables. See the [additive migration](../prisma/migrations/20261223000100_personal_collections/migration.sql) for SQL constraints and grants.

- **One collection per participating owner.** Create on the first accepted write, including privacy changes. Keep the row when empty. This isolates the five private defaults from V2.1's public defaults, avoids a profile backfill and leaves the [avatar revision](../lib/avatars/revision.ts) based on profile `updatedAt` undisturbed. No per-user collection names or folders.
- **Two typed intent tables.** Both foreign keys are required. Their primary keys enforce uniqueness and support owner or owner/kind scans. Each kind has its own addition time. Target indexes support reference checks. No nullable target pairs, polymorphic IDs or synchronization jobs.
- **Non-unique visit indexes.** The first supports museum history and same-day candidates, the second the owner timeline. Never make owner/site/date unique. The join key deduplicates membership, the reverse index supports ship history, and ownership is inherited exclusively through the visit. No cross-owner join on ship ID alone. Measure before adding more indexes.
- **Deletion boundaries.** Only an authorized hard deletion of a profile that succeeds under existing restrictions should cascade through its private collection. No collection-delete endpoint or deleting the parent to reset flags. Auth deletion alone is outside this FK chain. Restrict deletion of referenced catalog entities. Plan any future catalog consolidation explicitly. Deleting one visit cascades only to that visit's memberships.

### SQL integrity beyond Prisma

Make event owner and site immutable. Reject updates to membership keys, use insert/delete instead. On each **new** membership use a migration-defined PostgreSQL trigger to compare the event site and the locked current ship site, rejecting missing or mismatched rows. Hold `FOR SHARE` on the ship until commit so a concurrent site reassignment cannot cross that check. A foreign key to the ship ID alone cannot check its museum. A permanent composite FK to the current site would obstruct moves or rewrite history. Retain ordinary FKs as well. Use schema-qualified names, invoker rights, fixed search path and restricted function execution. Test trigger SQL directly in isolation. See [PostgreSQL row locks](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS).

The service counts Unicode code points and SQL checks `char_length(notes) <= 2000`. Reject overflow without truncation. Non-null days must be finite and in years 0001–9999. The migration's two triggers enforce origin and membership integrity only. All product decisions live in TypeScript.

## 3. State changes and historical associations

For each owner and each intention independently, evaluate **direct site row OR existence of a contributing ship row joined through current Ship.siteId**. Expose direct and derived provenance separately to the owner. With both present the museum appears once. A ship's own result reads only its own rows. Its Visited bit means membership in any owned event. A museum's Visited bit means any owned event at that site, including museum-only events.

| Owner command | Atomic effect |
| --- | --- |
| Set ship or site intention on | Insert only the addressed row if absent. Preserve the original addition time on retry. Allow direct selection even when a ship already contributes. |
| Clear ship intention | Delete only that owner's matching kind and ship. The last contribution disappears automatically unless a direct selection remains. |
| Remove direct site selection only | Delete only the direct row. Explain if the museum will remain marked through ships. |
| Clear effective site intention | With no contributors, remove the direct row. Otherwise preview the exact contributing ships and any direct selection, and require separate explicit confirmation. Cancel changes nothing. On confirmation clear only those rows for this owner and kind. |
| Manage Visited | Open event history. Remove a membership or delete a specific event with its impact shown. No bulk clear through the intention command. |

**Relocation.** If ship X moves from A to B, its active intentions now contribute to B. A keeps direct choices and other ships' contributions. An earlier event at A still counts for A and X. B gains no visit until recorded there. The popup at B may show X as visited while B remains unvisited. Never OR lifetime ship visits into current museum history.

On later edits preserve old memberships by applying a set difference. Allow changes to date or notes and removal of X even after a move. Newly added ships must currently belong to the recorded museum. A removed historical membership may be impossible to recreate after a move. Warn before removal. The catalog has no dated assignment history. A backdated **new** record uses the current association, with the museum shown for review. Defer former-site additions and event relocation pending a correction policy.

## 4. Recording, merging and editing visits

**Calendar boundary.** Exchange a validated `YYYY-MM-DD` string or null. Reject malformed or impossible dates, including normalized overflow. Use [PostgreSQL DATE via Prisma](https://www.prisma.io/docs/orm/v6/overview/databases/postgresql) (`DateTime? @db.Date`). Construct a UTC-midnight Date only at the Prisma boundary, verify the ISO day round-trips, and return date-only strings. Render calendar components directly or explicitly in UTC. Never use local midnight, timezone conversion or creation time to infer a visit day.

1. **Prepare.** Resolve the signed-in owner, museum and selected ship IDs server-side. Starting on a ship includes that ship and resolves its museum. Starting at a museum selects no ships. Deduplicate submitted IDs and reject the entire request for an unknown or mismatched addition. Show the site's identity before saving.
2. **Find candidates.** Only for a known date, match exact owner, site and day. Show all matches with stable creation-time and ID ordering, paging if necessary. Distinguish them with ships, museum-only status and owner-only note previews. No match or no date creates a new event. Never coalesce null dates.
3. **Choose.** Default to Merge when matches exist. Preselect a sole match. For multiple matches require a choice of exactly one target, with **Record separately** always available. No write during the prompt. Separate creates a new event, even with identical ships, day and text. Recheck on save under §5. A newly discovered match requires a fresh decision.
4. **Merge.** Union memberships into the chosen target. Preserve old membership times and insert only missing ships. Keep the target ID, creation time and all other events. Empty incoming notes preserve the old text. If only one text exists or both are identical, keep it once. Otherwise preview both with an append default separated by a blank line. Require an explicit choice to replace, discard or edit text. If too long, let the owner revise or record separately. Never silently truncate or overwrite.
5. **Edit.** Target one owned event. Distinguish omitted fields from deliberate clears. Show the impact of removed memberships, note deletion and whole-event deletion. Removing the last ship retains the museum visit. Touch event update time on membership changes. A date change into a matching day offers the same choice, excluding the edited event. Keeping separate updates it in place. To merge two saved events, explicitly confirm retiring the source, preview the complete union and notes, then update the target and delete only the source in one transaction. Block the merge if a moved ship cannot be newly attached. Offer to keep both. Editing notes alone never prompts to merge existing same-day events.

## 5. Concurrent writes and retries

Use one short Prisma interactive transaction per confirmed command. The small collection is a natural per-owner serialization point. Avoid holding a connection during prompts, network calls or user input.

1. Authenticate again on submission. Carry a server-issued owner-bound precondition from the form or action, including the observed collection revision or an explicit absent-row condition. Reject an account change even on first use. Derive ownership only from verified Auth. Load revision and presented data in the same read snapshot.
2. Use a conflict-safe first insert or a conditional update matching owner and observed revision. This writes the next UUID and holds the row lock through commit at Read Committed. Exactly one affected row is required. Every writer, including privacy saves, makes this claim **before** dependent reads.
3. Lock involved ship rows `FOR SHARE` in stable ID order. Recheck current associations and compare to the presented site. For a cascade, lock all the owner's ships marked for that kind before filtering by site. Compare the exact contributor IDs and direct selection against the confirmed preview. Require explicit cascade intent and a fresh preview if the set changed, even if the count is identical. Re-read any selected merge target, source and candidates by owner/site/day. Reject stale decisions, missing targets or mismatches with no partial writes.
4. Apply the command in that transaction. Only an accepted command, including a no-op, commits the new UUID. Roll back for prompts, failed validation or conflicts. Use parameterized SQL for locks and retry Prisma P2034 at most twice with the original precondition.
5. **Idempotency by conditional write.** Each observed owner revision can commit at most once. Retain that precondition across double submissions and transport retries, including undated creates, separate visits and note appends. A replay after commit returns a stale error. Reload owner data before another decision. Never automatically retry with a fresh revision. A deliberately separate new action gets a fresh precondition. This guarantees one effect, without storing request bodies or replaying response payloads. After an uncertain outcome show the refreshed history for reconciliation.

This may require a refresh when unrelated tabs edit the same account. Preserve unsent drafts locally in that owner session for review. Prefer this trade-off over per-entity locks and a permanent operation log at current scale. Clear drafts on account change.

## 6. Authorization, privacy and output

Use server-only Prisma and [the existing verified Auth helpers](../lib/auth.ts). Resolve a public subject from the canonical username. Compare verified UUIDs for owner access and always turn it off in View as public. Use the same public projection for guests, other members and owner preview. An unclaimed account has no public profile. Keep the existing profile completion route. A missing session or profile cannot write. Moderator and admin roles convey no access to someone else's private notes.

Require same-origin, CSRF-protected writes, strict field and command allowlists, input bounds and authenticated owner predicates. Constrain child mutations through an owned parent, including both ends of a saved-event merge. Use indistinguishable missing/forbidden responses for foreign IDs. Treat notes as plain text and exclude them from logs, analytics, URLs and error messages.

| Data | Owner outside preview | Other viewers and public preview |
| --- | --- | --- |
| Favorite, Want to Visit | Own rows and contribution details | Each kind requires its own public flag. Return only allowed effective entities and ship states. |
| Visited | Entities, counts and events | Require `visitedPublic`. Return distinct entities only by default. |
| Visit dates | Exact day where supplied | Require **both** `visitedPublic` and `visitDatesPublic`. Expose the latest known day per entity. History dates also require history permission. |
| Notes | Only in deliberate owner reads | Never select, including excerpts, lengths or presence flags. |
| Favorites and Want statistics | Unique ships and museums per kind | Require the corresponding intention flag. |
| Unique visited counts | Ships and museums | Require `visitedPublic`. |
| History, event totals and per-entity frequencies | Full history | Require `visitedPublic` and `visitHistoryPublic`. Omit dates without `visitDatesPublic`. Use neutral museum and sorted ship IDs when dates are private. |
| Countries explored | Distinct countries of visited museums | Owner-only pending further review. |
| Future shared map | Own overlay | Also require map sharing permission. Apply underlying permissions before filters, markers, clusters, popups and any allowed statistics. |

- When integrating the UI, extend [profile loading](../lib/profile-page.ts) with a guarded collection branch. Skip hidden queries and reject disallowed direct tabs, filters, sort keys and cursors. Fail closed on missing settings. Use a short consistent read snapshot for flags and dependent queries or repeat every necessary flag predicate in the data query. Apply permissions **before** joins that affect inclusion, grouping, ranking, limits and pagination.
- Use separate allowlisted public and owner response shapes. Public ordering uses catalog fields, optionally permitted visit days, and stable public tie-breakers. No private recency, hidden date buckets, last-modified headers, event IDs, owner UUIDs, revisions, internal flags, activity timestamps or hidden-state placeholders in public HTML, metadata, React Server Component payloads, JSON, action results, cursors or cache keys. A visible favorite must reveal nothing about a private visit to the same ship.
- Keep [profile settings](../lib/profile-settings.ts) separate from the new revision-checked collection privacy command. Do not let an old form reset other fields. Preserve legacy Bio, join date, post and comment rules, private Responses, username setup, avatar/cover behavior and Community visibility. Keep public bylines unchanged. Hiding Visited suppresses dates even if the date preference stays on.

## 7. Read patterns and caching

**Collections and details.** Start with the permitted owner's rows. For a given kind, union direct museum IDs with ship intentions joined to current sites, group by site ID and retain separate source flags for owners. Keep ship rows independent. For Visited, group events by site and memberships joined to owned events by ship. Combine entities using a type plus ID key. Filter and sort before paging, with stable type/ID tie-breakers. Never page raw contributions and deduplicate afterwards. Scope detail reads to the selected entity and any necessary contributors. Fetch event details and notes only when needed.

**Timeline and Overview.** One parameterized query returns a bounded page of events with sorted membership ID arrays. Use public catalog data for labels. A ship filter selects matching events once. Count in two independent aggregates to prevent join multiplication or losing museum-only events.

| Measure | Computation within authorized history |
| --- | --- |
| Unique museums / total events | Distinct `Visit.siteId` / number of `Visit` rows |
| Per-museum visits / total museum visits | Count events by site / sum those counts, equal to total events |
| Unique ships / total ship visits | Distinct `VisitShip.shipId` / membership rows joined to owned events |
| Per-ship visits | Count those membership rows by ship |
| Countries explored | Distinct countries of recorded museum sites, using current catalog country |

**Example.** At A, one event includes X and Y, another includes X, and a third has no ships. This yields one museum, two ships, three events, three museum visits, two visits to X and one to Y. Removing Y changes only its membership and ship totals. Merging another ship into an existing event leaves the museum count unchanged.

**Owner ordering.** Recently added uses the latest surviving contribution's `addedAt` for an intention, latest event creation for a visited museum and latest membership addition for a visited ship. Removing a source may expose an older time. Editing text never bumps recency. Timeline and recent visits use known days newest first, then undated entries in a labeled group, with creation time and ID as stable owner-only tie-breakers. Never present an entry time as a visit date. For alphabetical and country sorts use catalog name and location, then type and ID. Use offset paging after filtering and sorting, with at most 100 results per page. Re-read after changes.

**V2.3 read contract only.** Reuse the [public map catalog](../lib/map-data.ts). For one authorized subject, target at most four grouped data queries beyond identity and permissions, skipping disallowed sources.

1. Direct site intentions by site and permitted kind.
2. Ship intentions by ship and permitted kind with the current site ID.
3. Distinct visited site IDs from owned events.
4. Distinct visited ship IDs from memberships joined to those events.

Return only the needed identifiers and states. Fold the results into independent site and ship lookups, defaulting each permitted bit to false. Use site-level OR for intentions and recorded sites for visits. Join to catalog data once. The three booleans yield all eight marker combinations from PRD §5.3. Count each matching site once. No per-marker, per-ship or per-event queries, notes or raw history transfer. Prefer explicit SQL grouping or Prisma `groupBy` for bounded results. Measure statement counts, rows, latency and bytes before optimizing further.

**Cache boundaries.** Preserve the 15-minute public map cache, search, Shuffle, Community and request-scoped detail memoization. Build overlays outside shared cached functions without modifying cached objects. Keep all collection responses dynamic and private with no shared storage, even public previews. Use `private, no-store` for personalized HTTP responses. If memoizing within a request, separate subject, viewer, preview mode, filters and projection.

After commit refresh the affected owner details, museum and contributing ships, profile Overview, collection, history, settings and future overlay as applicable. Refresh public views on their next request with current permissions. Discard stale client data on privacy, account or preview changes. Never invalidate public catalog or Community caches for personal writes. Catalog moves require separate catalog invalidation or a cache version bump. Use fresh database associations for decisions and suppress mismatched overlays until refreshed. A privacy change cannot recall previously delivered copies.

## 8. Development migration and access review

**Completed on development.** The procedure below records the rollout on `djxhoinbjqwrksgguvnz`. Follow the [environment guide](DEVELOPMENT_ENVIRONMENT.md). No production access, Auth schema, Storage, seed, reset, catalog import or application backfill is needed.

1. Run the offline `npm run dev:check` first. Before authorized live work verify the guarded runtime and direct targets, migration status and existing hardening. Expect V1 init, user identity and profile cover in order. Stop on drift. New scripts must load the development guard before constructing clients.
2. Review `20261223000100_personal_collections` as the only pending migration. One transaction adds the enum, five tables, six secondary indexes, nine foreign keys, two checks and two trigger functions. Existing catalog and profile rows are untouched. FK creation can briefly lock the referenced tables. Plan for restricted catalog deletes and cascading private data deletion on profile removal. The SQL assumes Supabase roles. Do not apply if the migration set or target differs.
3. Enable [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) with no client policies on all five tables. Revoke all table privileges from PUBLIC, anon and authenticated. Revoke trigger function execution from those principals. Verify effective table and column privileges including inherited grants, no exposing views or RPCs, and the intended server Prisma role's access. Keep the existing separate development hardening of core tables and migration history. A server role can have broader access, so application owner checks remain mandatory.
4. After explicit development authorization and SQL review, use the repository's guarded `npx --no-install prisma migrate deploy` and `migrate status` against the validated development session endpoint. Never run hosted `migrate dev` or `db push`. Verify constraints, RLS, both client roles, anonymous REST denial and the matching Prisma client before enabling readers or writers.
5. Roll back application use first on failure. Keep data and access restrictions intact. Investigate a failed migration before retrying and use reviewed corrective SQL where necessary. No automatic table drops. Any production rollout requires separate review and authorization.

## 9. Focused verification for implementation

| Layer | Cases and expected results |
| --- | --- |
| Pure state and counting tests | Enumerate eight combinations for both targets. Exercise direct only, derived only, multiple sources, both, last removal, cancel and confirmed cascade. Assert other owners, kinds and history remain unchanged. Check §7 totals after merges, edits and deletions. |
| Visit and date tests | Museum-only, ship entry, repeats, duplicate inputs, multiple matches, separate choice, null dates, leap days, invalid days, DST and opposite timezone extremes. Preserve both notes on conflicts and overflow. Verify date edits, membership removal and moved ships. |
| Offline authorization and projection tests | All 32 privacy combinations for guest, other user, owner and preview. Compare public output before and after hidden mutations, including order, pagination, statistics, direct requests, HTML, serialized data and headers. Exercise mixed viewers against warm caches and rerun identity, avatar and activity regressions. |
| Isolated database tests | Reject invalid FKs, duplicate memberships, mismatched sites and key rewrites. Allow repeat same-day events. Race first writes, double submissions, merge vs delete, note changes, privacy saves, ship moves and stale cascade confirmations. Inject failure after the first write and verify full rollback. Check actual client denial and server access. |
| Later browser and query checks | Verify one profile entry, guest sign-in, both detail actions, empty ship defaults, keyboard/mobile confirmation, preview parity, privacy revocation and account switching. Compare query counts with more ships, markers and repeat visits. Test the overlay contract without building V2.3 UI. |

Keep ordinary tests offline. Gate live integration separately with disposable development-only fixtures and targeted cleanup. Never use real member histories or production resources.

## 10. Backend integration and remaining work

Import only the [server entry points](../lib/collections/index.ts) from application code. Internal modules accept injected Prisma and identity dependencies for testing. Never accept a client-provided authentication function, owner ID or access policy.

- `getCollection(subject, query)` returns visible entities, filtered total and whole-collection statistics. Use `{ self: true }` for private reads, `{ username }` for profiles and `{ username, preview: "public" }` for preview. The verified owner's response also carries settings and a version. Query by category, scope, search text, country, ship type, sort, offset and limit. Fetch catalog labels in batches for the small set of matching IDs.
- `getVisitHistory(subject, query)` pages events, optionally by site or ship. Public ties with identical visible fields are indistinguishable. `getMyMapStates()` returns the owner's sparse state lookup. Shared maps need an additional permission in V2.3.
- `changeCollection(version, command)` verifies Auth again. Use `intent` for an explicit set or clear and `clearSite` for an effective clear. Echo the exact `confirmCascade` impact in `confirm` only after consent. The separate `privacy` command takes all five booleans.
- Use `visit` with a museum or a ship, `edit` with an owned event ID and only the fields being changed, or `delete`. The optional `shipIds` list replaces membership on edit. A `choose` response offers merge or separate. For merge, specify one target and optionally resolved notes. A `review` or `confirmDelete` requires explicit confirmation. An overflowing note requires revision or separate recording. Cancel by discarding the prompt. Only `saved` advances the version.
- All reads opt out of Next shared caching. Future consumers must enforce transport-level protections and map safe service errors to appropriate responses. No browser routes or client controls ship in B.

**Offline verification.** Run `npm run test:collections` for pure rules, query projections, service tests with transactional doubles and migration text assertions. These tests cannot establish real PostgreSQL lock behavior, effective access grants, trigger execution or Prisma query compatibility against a migrated database.

**Development verification.** Only the reviewed migration was pending. The integrity rehearsal used temporary relations and rolled back. Prisma status and PostgreSQL catalog inspection confirmed the installed schema. Both client roles lacked table and column privileges and direct reads were denied. Each anonymous REST probe returned SQLSTATE 42501. The application pooler verified the checksum and read all five models.

For an authorized rerun only, set `RUN_DEV_COLLECTIONS=1` for one invocation of `npm run test:collections`. The [integration tests](../tests/collections/development.test.ts) use the guarded development session connection with injected identities. They test actual PostgreSQL transactions, including first-write, repeat-write and merge races. The relocation test rolls back temporary catalog fixtures. The service test references existing catalog IDs and removes only its two new profiles and their private rows. On the verified run, pre-existing data and grants matched baseline fingerprints, migration history was preserved and no test data remained.

**Next steps.** Review historical corrections, country attribution and recency before UI integration. Verify real Auth, browser preview and HTTP cache boundaries once routes exist. Defer the map UI to V2.3.
