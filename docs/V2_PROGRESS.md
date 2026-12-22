# V2 handoff · 2026-12-22

Branch **v2**. Next task **V2.1-C Avatar Upload**. Read [project instructions](../AGENTS.md), the [environment guide](DEVELOPMENT_ENVIRONMENT.md) and the relevant sections of the [implementation plan](V2_1_IMPLEMENTATION_PLAN.md). Product scope is in the [English](PRD_V2_EN.md) and [Chinese](PRD_V2_CN.md) PRDs.

## Environment and migration history

- Local Next.js at `http://localhost:3000` uses hosted Supabase development `djxhoinbjqwrksgguvnz` (us-west-2). Production `ddsyfvmbxowseykvyozf` is off limits. Run `npm run dev:check` offline first. The ignored root `.env` is active across branches.
- Prior development runs applied [these migrations](../prisma/migrations/) in order. This checkpoint used local records without reconnecting.
  1. `20260623002754_init` established the V1 schema. The development catalog contains 132 ships and 99 MuseumSites from repository resources.
  2. `20261221000100_user_identity` added unique immutable usernames and four privacy flags.
  3. `20261221000200_profile_cover` added the optional ship reference and a single vertical position from 0 to 100.
- Development RLS and client privilege revocations were applied separately. Recheck them on reconstruction and for new tables. Use only the guarded catalog initializer when explicitly needed. Avoid demo seeds, resets and db push.
- Next dev, database scripts and Prisma CLI validate targets. Raw tools can bypass these checks. Verify MCP scope and read-only mode before inspection. Standard Next builds and Prisma generate skip local validation. Production migrations require a separately reviewed deployment path before releasing readers of the new columns.

## Completed

- **V2.1-A** preserves Supabase UUID ownership and callback provisioning. Username setup is skippable and returns to Community. Existing bios remain private by default. New profiles default to public visibility.
- **V2.1-B** adds `/u/[username]`, owner settings, privacy controls and credited catalog covers. Server-side Prisma enforces visibility on direct tab requests. Hiding lists leaves published Community content accessible. Keep viewer-dependent reads out of shared caches.
- **B.1** shares the banner between public profiles and scaled desktop/mobile previews. Both use one draft position. Short profiles use a flow-based footer.
- **B.2** replaces My Activity with Profile or username setup. `/account/activity` redirects server-side. Owners keep private list access, discussion editing, comment links, Responses and Settings. View as public excludes private controls and Responses. Log out remains separate.

## Next and remaining work

Avatar upload and the avatar menu are pending. Initials remain the profile fallback. Review plan sections 7 and 11 before choosing upload transport, image validation, Storage access and cleanup. Verify cross-owner denial and removal before release. Later collection and map features remain in the PRDs.

Recent focused checks covered identity, activity, comment management and responsive browser fixtures. The database integration test is opt-in and writes disposable records. Obtain authorization before running it or making schema or Storage changes.
