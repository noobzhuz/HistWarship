# Project Instructions

This is a Next.js + TypeScript project.

Use:
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Leaflet for maps
- PostgreSQL
- Prisma
- Supabase Auth
- Supabase Storage

Project goal:
Build Warship Explorer, a global discovery and community platform for preserved historic naval vessels and museum ships.

Important product rules:
- Map markers represent museum sites / POIs, not individual ships.
- Search must support both museum sites and ships.
- Guests can browse and search.
- Users must log in to post, comment, upload, or submit edits.
- V1 should focus on discovery, map browsing, ship/site pages, and basic discussions.
- Do not implement ratings.
- Do not implement check-in / visited tracking in V1.
- Do not implement AI translation in V1.
- Keep UI friendly to casual visitors, not only military enthusiasts.

## Development Efficiency

- Prefer targeted file reads and searches where practical.
- Avoid unnecessarily re-reading unchanged files or producing excessively large, irrelevant tool outputs.
- Reuse established project documentation and implementation patterns.
- Maintain a concise docs/V2_PROGRESS.md for session handoffs.

Development quality, correctness, security and appropriate verification take precedence over token efficiency.

Use professional judgment to determine the necessary scope of investigation, testing and browser verification.

## Credential protection

- Never write real credentials to tracked files or print passwords, API secrets, tokens or database URLs. Keep environment files and database backups out of Git.
- Before finishing changes or recommending a commit, automatically scan modified, staged and new files for secrets. Check staged blobs directly from the Git index and scan working-tree contents separately, including untracked files and unstaged edits to staged files.
- Report suspected exposure by file, location and credential type only. Never show matching values. Block release on confirmed exposure until the credentials are revoked or rotated and the exposure is remediated.

## Environment and Git

- Default to Development Supabase. Verify the target before connecting. Preserve authentication, authorization and privacy safeguards.
- Require explicit authorization for production changes. Never automatically reset, reseed or migrate production.
- Preserve unrelated uncommitted work, including staged changes. Access GitHub, commit, push, merge, rewrite history or deploy only when the user explicitly requests that action.

## Development and release checks

- Resolve routine local implementation and testing issues independently within the authorized scope. Avoid repeated approval requests, unnecessary dependencies and infrastructure changes.
- Run appropriate regression tests, TypeScript checks and ESLint. Report failures and skipped checks. Update relevant documentation and progress records.
- Provide a reviewed list of intended commit paths. Confirm it excludes credentials, environment files, backups, local screenshots, temporary scripts and development artifacts.

## Browser translation compatibility

- Account for automatic browser translation replacing text nodes when building dynamic React UI. Avoid bare conditional text among siblings. Prefer stable element wrappers, especially for portals, changing labels and counters.
- Keep ordinary user-facing content translatable. Use `translate="no"` only on narrowly justified elements. Never disable translation globally, patch native DOM APIs or suppress errors as a workaround.
- When changing vulnerable interactions, add or update regression tests that simulate translation replacing text nodes before React updates or unmounts them.

## Map and basemap reliability

- Follow official tile usage and attribution policies. Preserve browser HTTP caching, avoid unnecessary requests and layer remounts, and never expose provider credentials in diagnostics.
- Where HTTP status matters, validate the response before accepting a decoded image. Preserve provider preferences, map state and browser translation compatibility during fallback.
- Measure request efficiency and test failures, cancellation and recovery with controlled tile services. Never load-test public providers.

## Documentation maintenance

- Before substantial development start with [project status](docs/PROJECT_STATUS.md) and [roadmap](docs/ROADMAP.md). Consult the relevant PRD before implementation and preserve approved decisions.
- Update the relevant source when features, architecture, requirements or version boundaries change. Record scope changes and deferrals explicitly. Keep proposals separate and synchronize both PRD languages for shared requirements.
- Update the feature ledger after implementation and verification. Distinguish local code, tests, deployment and production verification. Link existing guidance to avoid duplicate or contradictory instructions.
- Never include real credentials in documentation, examples or templates.
