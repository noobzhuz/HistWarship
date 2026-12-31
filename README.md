# Warship Explorer

A Next.js discovery experience for preserved naval vessels and the museum sites that care for them.

The app uses the Next.js App Router with Prisma-backed data from Supabase/PostgreSQL. Application data goes through server-side Prisma. Supabase handles Auth and avatar Storage.

**Start development** with [AGENTS](AGENTS.md), then [Project status](docs/PROJECT_STATUS.md) and [Roadmap](docs/ROADMAP.md). See [English requirements](docs/PRD_V2_EN.md) or [中文需求](docs/PRD_V2_CN.md) for product decisions.

## Included routes

- `/` - home, featured content, and combined site/ship search
- `/map` - full Leaflet map with museum-site POI markers
- `/sites/[slug]` - museum site details, ships present, and directly related community posts
- `/ships/[slug]` - individual preserved ship details and directly related community posts
- `/community` - unified searchable feed of discussions and Trip Reports, including validated ship/site filtered views
- `/community/posts/[id]` - published post details with visible comment threads
- `/community/posts/new` - authenticated discussion creation
- `/community/posts/[id]/edit` - author-only editing for eligible published discussions
- `/u/[username]` - profile, collection, Timeline, map and activity subject to privacy
- `/account/complete` - username setup. Legacy `/account/activity` redirects
- `/settings/profile`, `/settings/privacy`, `/settings/account` - profile, sharing and password management

Map markers represent museum sites. Search includes sites, ships and alternate names.

## Local setup

Use Node.js 22+ and npm ci. Follow [development isolation](docs/DEVELOPMENT_ENVIRONMENT.md) to configure the ignored root environment for Development only. Use the existing verified schema. Startup requires no seed or migration. Configure [Auth and email](docs/V2_0_3_AUTH.md) separately, including the private flow secret, code templates, sender and redirects. The offline target check does not verify delivery.

```powershell
npm run dev:check
npx --no-install prisma generate
npm run dev
```

Open http://localhost:3000. Email and password are primary at `/auth/login`. Email OTP is available for existing accounts, including former Magic Link users. Registration verifies the mailbox before password setup. Recovery and password changes require fresh verification.

## Checks

Use `npm run lint` and `npx --no-install tsc --noEmit`. Run relevant suites with `npm run test:<name>` from [package.json](package.json).

- Discovery and content use discovery, prelaunch-polish, images, seed-content and catalog-expansion.
- Account and Community use identity, avatars, collections, auth, activity, comments, integration and moderation.
- Browser regressions use translation and basemap with Chrome or CHROME_PATH and controlled fixtures. Release checks use release.

Leave live integration flags unset unless separately authorized for verified Development. Use `npm run build` for application release validation. See [release guidance](docs/V2_RELEASE.md) before any operational work.

Useful manual checks:

- Search for `USS Salem`, `USS Lionfish`, `Balao`, `Boston`, or `HMS Belfast`.
- Confirm Battleship Cove has one map marker and links to both USS Massachusetts and USS Lionfish.
- Open every marker and verify that its popup links to a museum site.
- Check the layouts at mobile and desktop widths.
