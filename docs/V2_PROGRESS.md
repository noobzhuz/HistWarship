# V2 handoff · 2026-12-22

Branch **v2**. V2.1 feature work is complete locally. Read [project instructions](../AGENTS.md), the [environment guide](DEVELOPMENT_ENVIRONMENT.md) and the relevant sections of the [implementation plan](V2_1_IMPLEMENTATION_PLAN.md). Product scope is in the [English](PRD_V2_EN.md) and [Chinese](PRD_V2_CN.md) PRDs.

## Environment and migration history

- Local Next.js at `http://localhost:3000` uses hosted Supabase development `djxhoinbjqwrksgguvnz` (us-west-2). Production `ddsyfvmbxowseykvyozf` is off limits. Run `npm run dev:check` offline first. The ignored root `.env` is active across branches.
- Prior development runs applied [these migrations](../prisma/migrations/) in order. Avatar checks used the guarded development connection.
  1. `20260623002754_init` established the V1 schema. The development catalog contains 132 ships and 99 MuseumSites from repository resources.
  2. `20261221000100_user_identity` added unique immutable usernames and four privacy flags.
  3. `20261221000200_profile_cover` added the optional ship reference and a single vertical position from 0 to 100.
- Development RLS and client privilege revocations were applied separately. Recheck them on reconstruction and for new tables. Use only the guarded catalog initializer when explicitly needed. Avoid demo seeds, resets and db push.
- Next dev, database scripts and Prisma CLI validate targets. Raw tools can bypass these checks. Verify MCP scope and read-only mode before inspection. Standard Next builds and Prisma generate skip local validation. Production migrations require a separately reviewed deployment path before releasing readers of the new columns.

## Completed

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

- [ ] Avatar upload rate limits currently apply per server process. Evaluate shared rate limiting before production launch.
- [ ] Deferred cleanup of orphaned avatars requires a manual sweep. Evaluate automated cleanup and retries.
- [ ] Cached public avatars may remain accessible after deletion until the cache expires. Review cache duration and deletion behavior.
