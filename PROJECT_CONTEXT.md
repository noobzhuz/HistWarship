# Project Context

> **Historical V1 archive.** The startup prompts, status, workflow and roadmap below are retired. Follow [AGENTS](AGENTS.md) and start at [Project status](docs/PROJECT_STATUS.md).

This document answers one question: what does a new AI coding assistant need to know to immediately continue development on Warship Explorer?

It is not a PRD, README, changelog, or complete project encyclopedia. Keep it focused on current implementation context and durable engineering decisions.

## 1. Project Overview

Warship Explorer is a Next.js + TypeScript discovery app for preserved historic naval vessels and the museum sites that care for them.

The core domain distinction is:

- Ships are the main content entities users want to discover and read about.
- Museum sites are geographic places and points of interest. Map markers represent museum sites/POIs, not individual ships.

The current app supports browsing seeded museum sites and ships, exploring them on a Leaflet map, searching across both entity types, reading published community content, creating and managing authenticated plain-text discussions, and creating or managing owned top-level comments and one-level replies.

## 2. Source Of Truth

- `prisma/schema.prisma` = database/data model truth
- `docs/PRD_EN.md` = product direction and V1/V2/V3 intent
- `docs/CONTENT_STANDARDS.md` = Step 8 launch content, research, status freshness, and curated-image standards
- `PROJECT_CONTEXT.md` = current implementation context
- `README.md` = setup, commands, and basic usage
- Git history = detailed change history

When documents disagree, prefer the schema for implemented data shape, the code for implemented behavior, the PRD for product direction, and this file for current development context.

## 3. Current Development Phase

Current milestone: Step 8 V1 content readiness.

Completed milestones:

- Database schema for users, museum sites, ships, posts, tags, comments, and edit proposals.
- Seeded development dataset for initial sites, ships, tags, demo user, and demo community posts.
- Database-backed home page, map page, ship detail pages, site detail pages, community listing, and public post detail pages.
- Combined search API and client search UI for museum sites and ships.
- Search result polish, including normalized hull-number matching and direct-match-first ordering.
- Leaflet map showing museum-site markers with ship links.
- Random Discovery enrichment with visitor-facing ship context and non-ranked daily rotation/shuffling.
- Enriched ship and museum-site detail pages using existing schema fields for visitor planning, status, deeper descriptions, and sources.
- Supabase Auth foundation with email magic-link sign-in, cookie-backed sessions, logout, auth-aware navigation, application-side `UserProfile` provisioning, and callback support for default-template PKCE codes or token hashes.
- Public community post details with published-only data access, visible comment threads, and links from community and home previews.
- Authenticated creation of immediately published plain-text discussions with optional ship or museum-site associations and basic application-level posting safeguards.
- Author-only editing and soft deletion of published discussions, with ownership and publication constraints enforced in database mutations.
- Public reading, authenticated creation, and author-only editing or soft deletion of published plain-text top-level comments and one-level replies on published posts.
- A private, server-rendered My Activity dashboard for authenticated members to review their published discussions, publicly visible comments or replies, and responses from other members.
- Bounded related-community previews on ship and museum-site pages, with validated entity-filtered Community browsing and cursor pagination.
- Contextual discussion entry links from ship and museum-site pages, with server-resolved target preselection that retains the existing mutation-time validation and posting safeguards.

Immediate next priorities:

- Continue focused UI polish where it materially improves discovery or detail pages.
- Maintain the completed factual enrichment across all existing 9 Ships and 7 MuseumSites.
- Curate launch-ready imagery for the existing catalog under the approved image and attribution policy.
- Replace placeholder images/content where better curated assets are available.

Intentionally deferred:

- Map popup polish and map filters.
- Ratings and popularity rankings.
- Check-ins, visited tracking, and public collection mechanics.
- AI translation.
- User image uploads.
- Full moderation tooling.

## 4. Current Repository Health

Current repository status:

- Builds successfully
- Lint passes
- Prisma migration complete
- Supabase database and Auth integration complete
- Database-backed pages implemented
- Mock data removed
- Seed data verified

The repository is currently considered stable. New work should build incrementally on the existing architecture rather than introducing broad refactors.

## 5. Product Principles

Keep implementation aligned with these product rules:

- Discovery comes before popularity.
- Casual visitors should feel welcome; the UI should not assume naval expertise.
- Map markers represent museum sites/POIs, never individual ships.
- Search must support both museum sites and ships.
- Ship search results should lead directly to ship pages.
- Museum-site search results should lead directly to site pages.
- Search and Random Discovery are discovery aids, not popularity rankings or recommendation systems.
- Guests can browse, search, and read.
- Users must log in before posting, commenting, uploading, or submitting edits.
- V1 should not implement ratings, check-ins, visited tracking, or AI translation.

## 6. Current Architecture

The app currently uses:

- Next.js App Router with server components for database-backed pages.
- TypeScript throughout the app.
- Prisma Client against PostgreSQL-compatible database configuration.
- Supabase/PostgreSQL as the target database environment.
- Leaflet/react-leaflet for map rendering.
- Tailwind CSS and shadcn-style local UI components.
- Next.js API routes for client-triggered search.

Several pages export `dynamic = "force-dynamic"` because they read live database state through Prisma.

## 7. Architecture Decisions

Prisma is server-side only.

Client Components must not import Prisma. Prisma access belongs in server pages, API routes, or server-side data helpers under `lib/`. This prevents database code from leaking into browser bundles and keeps credentials server-only.

Search uses an API route.

The search input is client-side and calls `/api/search`. The API route performs Prisma queries and returns serialized site/ship results, so Prisma remains server-side. Search covers museum sites and ships; each result links directly to its corresponding site or ship page.

Hull-number search is normalized.

Equivalent query formats such as `BB-59`, `BB59`, `bb59`, and `bb 59` can resolve the canonical ship record when applicable. Results prioritize direct entity matches and normalized hull-number matches over broad location-only matches. Ordering does not use popularity, ratings, rankings, or personalized recommendations.

Leaflet receives serialized plain data.

Map data is loaded server-side through `getMapSites()`, converted into plain values, and passed into client map components. Decimal coordinates are converted to numbers before reaching Leaflet.

Seed data lives only under `prisma/`.

Development seed records are defined in `prisma/seed-data.ts`; the mapping/upsert logic is in `prisma/seed.ts`. Avoid scattering seed fixtures through app code.

Museum site markers aggregate ships at a location.

The map uses one marker per museum site and shows linked ships in the popup. Do not add per-ship map markers unless the product model changes explicitly.

## 8. Repository Structure

Brief orientation:

- `app/`: App Router pages and API routes.
- `components/`: UI, layout, search, home, and map components.
- `lib/`: Prisma client and server-side data helpers.
- `prisma/`: schema, migrations, seed script, and seed records.
- `docs/`: product planning documents.
- `public/`: static placeholder assets.

Keep detailed setup instructions in `README.md`, not here.

## 9. Current Implementation Status

Currently implemented:

- `/`: database-backed home page with map hero, embedded combined search, Random Discovery, and community preview. Random Discovery shows up to three ships, uses `whyVisit` for visitor-facing context when available and falls back to `summary`, rotates daily without ranking, and supports Shuffle.
- `/map`: full Leaflet map showing museum-site markers and marker popups with ship links.
- `/sites/[slug]`: database-backed museum site page with hero, location, about content, visitor planning information, accessibility notes, visit duration, visit status, an external location link, ships present, sources, and a compact preview of directly associated published community posts.
- `/ships/[slug]`: database-backed ship page with hero, summary, expanded facts, overview, why-visit content, visit status, visitor notes, history, technical information, sources, museum site link, and a compact preview of directly associated published community posts.
- `/community`: database-backed listing of published discussion/trip-report posts with links to full posts and an authenticated discussion-creation entry point. Validated `ship` or `site` query filters provide exact-association chronological views with cursor pagination.
- `/community/posts/[id]`: public, server-rendered detail page for published posts and their visible comment threads; unknown and unpublished IDs return 404.
- `/community/posts/new`: authenticated discussion creation page supporting a ship, museum site, or general discussion target. Validated `ship` or `site` slug hints can preselect an existing database target without bypassing mutation-time checks.
- `/community/posts/[id]/edit`: author-only editing for published discussions.
- `/account/activity`: authenticated My Activity dashboard with cursor-paginated My Discussions, My Comments, and Responses to Me tabs.
- `/api/search`: combined museum-site and ship search endpoint.
- `/auth/login`: email magic-link sign-in request.
- `/auth/check-email`: neutral confirmation after requesting a sign-in link.
- `/auth/callback`: exchanges a default-template PKCE code or verifies a token hash, verifies the current user, provisions `UserProfile`, and establishes the cookie-backed session.

Not currently implemented:

- User uploads or edit proposal submission.
- Real moderation tools.
- Production image management through Supabase Storage.

## 10. Database Overview

Current Prisma model groups:

- `UserProfile`: app profile record keyed by Supabase-style UUID, with role.
- `MuseumSite`: geographic POI/container for one or more ships.
- `Ship`: primary vessel content entity, required to belong to a museum site.
- `Post`, `PostTag`, `Comment`: community content model.
- `EditProposal`: proposed changes/new records requiring review.

Important enums include user roles, ship types, open status, preservation status, post type, content status, review status, and edit target type.

The schema already anticipates more product surface than the UI currently exposes.

## 11. Frontend Overview

The frontend is organized around App Router pages and reusable components.

Current notable components:

- `components/home/map-hero.tsx`: home-page map/search/discovery experience.
- `components/home/hero-search.tsx`: search input wrapper.
- `components/search/search-results.tsx`: client search results UI backed by `/api/search`.
- `components/map/map-loader.tsx`: client-only dynamic Leaflet loader.
- `components/map/atlas-map.tsx`: Leaflet map, markers, popups, labels, zoom behavior.
- `components/ui/*`: local shadcn-style primitives.

The design direction should stay friendly, readable, and useful for casual visitors.

## 12. Backend Overview

Current backend behavior is mostly server-rendered data access plus one API route:

- `lib/prisma.ts` creates/reuses the Prisma client.
- `lib/map-data.ts` loads serialized map site data.
- `lib/home-data.ts` loads random discovery ships and community preview posts.
- `lib/community-data.ts` loads published community listings, exact ship/site previews, validated filtered listings, and published-only post details.
- `lib/community-comments/data.ts` loads visible comment threads only when their post is published, including neutral tombstones for deleted parents that retain visible replies.
- `lib/account-activity.ts` loads viewer-scoped published discussions, publicly visible comments or replies, and published responses from other members with validated cursor pagination.
- `app/community/posts/[id]/comments/actions.ts` authenticates, validates, creates, authorizes edits, and soft-deletes top-level comments or one-level replies through Server Actions.
- `app/community/posts/new/actions.ts` authenticates, validates, rate-checks, and creates public discussions through a Server Action.
- `app/community/posts/[id]/actions.ts` authorizes conditional edits and soft deletion of published discussions through Server Actions.
- `app/api/search/route.ts` handles combined site/ship search.
- Ship and site detail pages query Prisma directly in server components.
- `lib/supabase/server.ts` creates cookie-aware Supabase clients for server code.
- `lib/supabase/middleware.ts` and root `middleware.ts` refresh Auth cookies without performing authorization or Prisma queries.
- `lib/auth.ts` verifies identities and maps verified Supabase user IDs to Prisma profiles.

Supabase Auth is implemented for email magic-link sign-in and logout. The hosted default `ConfirmationURL` flow returns a PKCE code to the server callback, while token-hash callbacks remain supported for future custom templates. Authenticated identity uses the invariant `UserProfile.id === Supabase Auth user.id`; profiles are provisioned application-side using only the verified user ID. Supabase Storage remains unimplemented. The hosted default-template flow passed manual Auth Foundation acceptance testing.

## 13. Community State

The database schema supports broader community content, while the current write surface is limited to discussions, top-level comments, and one-level replies.

Currently implemented:

- Posts can be associated with ships, museum sites, or neither.
- Posts support `DISCUSSION`, `ARTICLE`, and `TRIP_REPORT` types.
- Comments and nested replies exist in the schema.
- Seeded demo posts appear in home/community previews and can be read in full.
- Guests and authenticated users can read published post detail pages.
- Guests can create an account or sign in, and authenticated state appears in the header and community messaging.
- Authenticated users can publish plain-text discussions associated with one ship, one museum site, or neither.
- Post authors, type, and publication status are set server-side from verified identity and application rules.
- Authors can edit the title, body, and association of their own published discussions or soft-delete them from public view.
- Everyone can read visible comment threads on published posts, and authenticated users with an existing profile can publish plain-text top-level comments or reply to published top-level comments.
- Comment authors can edit the body or soft-delete their own published top-level comments and replies while their parent post remains published.
- Authenticated members with an existing profile can review their published discussions, publicly visible comments or replies, and published responses from other members from the private My Activity dashboard. Comment and response items deep-link to stable anchors in the public conversation.

Not currently implemented:

- Creating articles or trip reports.
- Restoring or permanently deleting comments.
- Restoring or permanently deleting community content in the UI.
- Moderation interfaces.
- Other deferred community write actions.

Demo-labeled posts are development preview content, not real community activity.

## 14. Seed Strategy

Seed data is for local/development preview only.

- `prisma/seed-data.ts` contains the canonical seed records for current development.
- `prisma/seed.ts` maps those records into Prisma models using upserts.
- Seed data currently includes 7 museum sites and 9 ships.
- All existing 9 Ships and 7 MuseumSites have received Step 8.3 factual enrichment and meet the approved essential content standard.
- Seed logic also creates tags, one demo user, and demo community posts.
- Placeholder images currently point to `/placeholder-site.svg` and `/placeholder-ship.svg`.

Do not treat seed data as production truth. It exists to keep development screens populated and test the current domain model.

## 15. Development Roadmap

Near-term V1 work should focus on completing discovery rather than expanding into social features too early:

- Maintain factual accuracy and source freshness across the enriched 9-Ship, 7-MuseumSite launch catalog without expanding its scope during Step 8.
- Improve mobile and detail-page polish where needed; map popup polish and map filters remain deferred.
- Refine practical visitor information as reliable source material becomes available.
- Complete curated imagery and the separately deferred coordinate QA before expanding catalog scope.
- Add source attribution and official links where available.

Deferred V2+ items include user image uploads, AI translation, edit proposal UI, larger moderation tools, and personal collections. Personal collections should not become public rankings.

## 16. Known Technical Debt

Current known gaps to remember:

- `heroImageUrl` is used, but most seed records still point to placeholder SVGs.
- All 9 Ship and 7 MuseumSite seed records have completed factual enrichment; curated imagery and separate coordinate QA remain outstanding.
- `galleryImages` exists in the schema but is not surfaced in the UI.
- Ship technical information renders supported scalar values, including year-like numbers without thousands separators.
- Map popup polish is intentionally deferred; the current popup remains acceptable for this milestone.
- Map filters are not implemented.
- Search remains lightweight rather than full-text or fuzzy search; alternate-name array matching remains exact.
- Community writing is limited to plain-text discussions, top-level comments, and one-level replies; authors may edit or soft-delete their own published content, while recovery, permanent deletion, uploads, and moderation UI remain unavailable.
- Comment creation uses basic application-level safeguards: one comment per 15 seconds, twenty per hour, fifty per day, and exact normalized duplicate rejection within ten minutes for the same author, post, and parent context. Serializable transactions reduce common races but do not guarantee distributed or concurrency-proof enforcement.
- Discussion creation uses basic per-user application-level safeguards: one post per 60 seconds, five per hour, twenty per day, and duplicate title/body rejection within ten minutes. Without a dedicated rate-limit store or schema support, these safeguards do not guarantee distributed or concurrency-proof enforcement.
- `Post.status` defaults to `PUBLISHED` in the schema; the current creation action explicitly sets `PUBLISHED` rather than relying on that default.
- Callback-time `UserProfile` provisioning remains separate from mutation-time authorization; post creation requires an existing profile and never provisions one.
- The built-in Supabase email provider remains development-only, with organization-member recipient restrictions and a low email rate.
- Ratings, rankings, visited tracking, AI translation, and per-ship map markers remain intentionally excluded.
- `docs/PRD_CN.md` appears encoding-corrupted/mojibake in the current checkout.

Mention these gaps when relevant, but do not fix them opportunistically unless they are in scope for the current task.

## 17. AI Collaboration Workflow
Before starting any feature:

1. Read PROJECT_CONTEXT.md.
2. Read the relevant PRD section.
3. Inspect the existing implementation.
4. Produce an implementation plan.
5. Wait for approval before editing.

Preferred workflow:

Plan -> Review -> Implement -> Verify -> Accept -> Commit

Guidelines for AI coding assistants:

- Prefer small, reviewable changes.
- Preserve existing behavior unless the user asks to change it.
- Avoid unnecessary refactoring.
- Keep implementation scope tied to the current task.
- Read the relevant files before editing.
- Use existing project patterns before introducing new abstractions.
- Distinguish implemented behavior from roadmap intent.
- Update this file when architecture, implementation state, or durable workflow assumptions change.

Do not commit unless the user explicitly asks for a commit.

## 18. Maintenance Policy

Keep this document concise and current-state focused.

Update this file when:

- The current development phase changes.
- Routes or major user flows are added/removed.
- The Prisma schema changes in a way future work must understand.
- Important architecture decisions are made or reversed.
- Known technical debt is resolved or new durable debt is introduced.
- The AI collaboration workflow changes.

When uncertain:

- Prefer preserving existing architecture over introducing a theoretically better abstraction.
- Incremental consistency is preferred over large-scale rewrites.
- Solve the current task without expanding scope unnecessarily.

Do not duplicate:

- Setup commands from `README.md`.
- Dependency/version details from `package.json`.
- Full product requirements from the PRD.
- Detailed historical changes from Git history.



When a note becomes stale, remove or rewrite it. This file should stay useful for the next assistant, not accumulate archaeological layers.
