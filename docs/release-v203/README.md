# Warship Explorer V2.0.3 production runbook

> [Release context](../V2_RELEASE.md) · The hold below records the candidate review. Confirm current deployment and configuration independently before considering a new cutover.

Release candidate prepared on 2026-12-29. **Hold the production switch pending read-only verification.** No release step in this document was executed against production. The Supabase connector could not refresh OAuth. Development acceptance and a prior production baseline cannot establish the current account counts or configuration.

## Review and evidence

- The owner reported successful real development registration, password sign-in, email OTP, recovery and Settings changes. [Phase D](../V2_0_3_AUTH.md) separates manual delivery from generated-code tests. Those tests included a disposable Magic Link administrator and compared the full profile and collection before and after password establishment and recovery.
- Current release checks in an isolated local copy used locked dependencies, a regenerated Prisma Client, loopback-only service targets and no environment files. Regression results were 299 passed, 4 opt-in tests skipped and 0 failed. TypeScript and the optimized Next build passed. ESLint had no errors. Its three existing warnings concern anonymous default exports in the ESLint and PostCSS configs and one unused variable in the catalog hero-image script.
- No database migration or dependency update is needed. The schema, migration tree and lockfile are unchanged. All six existing SQL files passed the V2.0.2 checksum guard. The only package change adds the Auth test command. Do not run migrate, push a schema, seed, grant roles or backfill accounts for this release.
- Passwords and OTPs go to native Supabase Auth. Registration proves control of the address before password enrollment and application profile creation. An unconfirmed user cannot sign in. Password sign-in additionally checks for an enrolled profile. The login-code action disables automatic signup. First confirmation or a missing profile during code login requires enrollment.
- Confirmed Magic Link users with profiles can sign in by code and then use Settings, or use Set a password directly. Password changes target the verified UUID. The profile upsert has an empty update branch. ADMIN comes from the stored profile. No automatic promotion, email-based merge, profile rewrite or collection reassignment is involved. The database password field alone cannot distinguish users who have ever chosen a password.
- Existing valid Supabase sessions use the same project and cookie names. The app verifies a live, confirmed user, retains refresh middleware, sets HttpOnly, SameSite=Lax and Secure on HTTPS, and limits return destinations. A session already issued before the release may keep its previous cookie attributes until rewritten. Recovery and enrollment explicitly revoke sessions. A password change may require signing in again elsewhere.
- The normal logout action does not report a returned Supabase sign-out error. The installed SDK can clear local state even when remote revocation fails. Do not use the home-page redirect as proof of global revocation. Recovery has a separate explicit revocation error path. Treat any observed revocation failure as a release stop.
- Challenge state is encrypted and authenticated, server-only, and bound to the project and site. It lasts 10 minutes, with a 5-minute password grant. Settings checks ownership again. The five-attempt counter and 60-second cooldown are per browser flow. They do not enforce a global budget or serialize concurrent requests. Keep native verification, IP and send limits enabled. Generic app messages cannot eliminate timing differences or enumeration at direct provider endpoints.
- Residual operational checks include real HTTPS cookie flags, CDN behavior, old tabs, callback compatibility during deployment and delivery to the intended mailbox providers. Avoid recording auth query strings, codes, cookies, request bodies or SMTP credentials in observability tools.

## Production gates

1. Verify the project ID `ddsyfvmbxowseykvyozf` in the Supabase dashboard and the canonical origin `https://warshipexplorer.com` against the production deployment. Confirm that the release is based on the currently deployed application, including V2.0.2. Check that rollback builds still have valid DB credentials after any earlier credential rotation. Resolve any outstanding exposure before release.
2. Before and after switching, run [account-preflight.sql](account-preflight.sql) only against that verified project in a read-only session. It returns one aggregate row. Expect six history rows, six distinct reviewed names and six completed checksum matches. A mismatch requires investigation using the original release artifacts. It does not authorize a migration.
3. Compare counts privately. Review missing profiles, identity exceptions, bans, orphan profiles and every unexpected change in roles, usernames, avatars, collections or posts. Expect zero flagged administrators and zero signed-in users missing a profile. Independently confirm the expected number of administrators and that the intended owner has the correct linked role. A zero flagged count alone also occurs when no ADMIN exists. Never infer a role from email or user metadata.
4. The [old V2.0.2 preflight](../V2_0_2_RELEASE.md) recorded a demo profile and one never-signed-in identity without a profile. Reconcile these against today's data. A confirmed identity without a profile must complete enrollment. Do not repair or reset an existing account during release. Compare before/after totals with known test activity and organic signups. Counts alone do not verify per-user identity.
5. Privately save the previous production deployment ID, the three exact email subjects and bodies, Auth provider flags, lifetime, code length, redirects, SMTP and quota settings. Keep them outside Git. Check the current release rollback process and existing backups. No restore is part of this cutover.

## Server secret

Use a trusted Windows desktop. Close clipboard managers and remote clipboard sharing. Start with the Production variable field ready. Run the following **once** from the repository root.

```powershell
powershell.exe -NoProfile -STA -ExecutionPolicy RemoteSigned -File ".\docs\release-v203\Copy-AuthFlowSecret.ps1"
```

[Copy-AuthFlowSecret.ps1](Copy-AuthFlowSecret.ps1) uses a [cryptographic random generator](https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.randomnumbergenerator.getbytes) for 32 bytes, encodes 64 lowercase hex characters and requests [Windows clipboard history and sync exclusion](https://learn.microsoft.com/en-us/windows/win32/dataxchg/clipboard-formats). It prints no key and writes no file. Paste into the project's Vercel **Production** environment as a [Secret](https://vercel.com/docs/environment-variables/sensitive-environment-variables) named `AUTH_FLOW_SECRET`. Save before promoting the new build. Leave the shell open. After 90 seconds it clears the clipboard if the contents still match. If interrupted, clear it manually. Other local processes could read the live clipboard.

Do not reuse the development value, add a public prefix, put it in Supabase SMTP, or generate a different key per instance. Keep the same value on redeploys. Rotation invalidates pending flows. Keep the existing production URL, publishable key, storage and database variables in their proper scopes. Verify `NEXT_PUBLIC_SITE_URL` equals the canonical origin with no trailing slash. The app checks the exact Origin on POST. Route alternate hosts to the canonical origin before form entry.

## Supabase production configuration

Apply only during a separately authorized release window. Retain the working production Resend sender and credentials. Confirm the sender displays Warship Explorer and does not rewrite authentication links. Preserve unrelated invitation, email-change, notification and reauthentication templates.

| Dashboard area | Required state |
|---|---|
| Authentication → URL Configuration | Site URL `https://warshipexplorer.com`. Keep the existing approved production callback entries, including `https://warshipexplorer.com/auth/callback` and any reviewed legacy return paths. No new wildcard or recovery redirect is needed. |
| Sign In / Providers | Email and new signups enabled. Confirm email, secure email change and secure password change enabled. Anonymous sign-in disabled. |
| Password | Minimum 12 characters. App maximum 72 UTF-8 bytes. Match the tested development policy. The additional Require current password setting is incompatible with this UI's first-password flow. If already enforced, stop and resolve the conflict before proceeding. |
| Email OTP | 6 digits, 600 seconds. Set the per-address send interval to 60 seconds. Preserve native verification and IP throttles. |
| Emails / SMTP and Rate Limits | Verify delivery capacity against the actual Resend plan and Auth limits. Avoid increasing quotas blindly. If CAPTCHA or other new requirements are already mandatory, pause for compatibility review. This build has no CAPTCHA widget. |

See [Supabase email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless), [templates](https://supabase.com/docs/guides/auth/auth-email-templates), [password policy](https://supabase.com/docs/guides/auth/password-security) and [rate limits](https://supabase.com/docs/guides/auth/rate-limits).

### Email templates

Paste each subject and the corresponding file's **complete raw HTML** into Authentication → Emails → Templates. Keep the literal `{{ .Token }}` once per body. The files match the tested development HTML. There are no sample digits, remote images, scripts or login links.

| Template | Subject | Body |
|---|---|---|
| Confirm signup | Verify your Warship Explorer email | [confirm-signup.html](confirm-signup.html) |
| Magic Link / OTP | Your Warship Explorer sign-in code | [magic-link-otp.html](magic-link-otp.html) |
| Reset password | Set or reset your Warship Explorer password | [reset-password.html](reset-password.html) |

Settings uses a fresh recovery code and verifies the current account at both steps. No separate reauthentication email is required.

## Cutover order

1. Use a low-traffic window. Prepare the new production build with its final server secret and public origin before directing traffic to it. Keep the previous deployment available. Verify that production variables have not leaked to Preview. Do not send test emails from a staging hostname against production.
2. Prepare changes in separate dashboard tabs. The old app requests Magic Links with a PKCE callback. The new one asks for numeric codes without a link redirect. The two versions share provider templates. Avoid a rolling split between them. Do not add both a link and a code to enrollment email, which could bypass the intended password step.
3. Announce a short pause for new sign-in, signup and recovery requests. If an existing traffic control is available, briefly hold new Auth form submissions while allowing callbacks, normal browsing and session refresh. Let outstanding links finish where possible before shortening expiry. Supabase's email OTP expiry also affects existing email-link workflows. Record the exact transition time.
4. Apply reviewed provider settings and the Reset password template first. Change Confirm signup and Magic Link / OTP together immediately before switching all traffic to the prepared deployment. Release the hold promptly. Without a traffic hold, acknowledge a short mismatch window. Ask affected users to reload the canonical login page, wait for cooldown, and request a fresh code in the same browser.
5. Keep the legacy PKCE and email-token-hash callback available for valid outstanding links. Do not rotate Supabase signing keys or force account-wide logouts. Check guest browsing, existing sessions, private cache headers, redacted error rates, Auth 429s and delivery latency. When separately authorized, smoke-test signup, code and password login, recovery, Settings and logout with a controlled mailbox. Verify administrator access using an existing authorized session without changing its password. Repeat the read-only aggregate checks.

## Rollback

Stop the release for unexpected account or role changes, unauthorized access, repeated confirmation failures, invalid callback origins, missing secret errors, failed session revocation or widespread delivery failures. Hold new Auth submissions if available. Preserve redacted timing and failure categories.

- For a template-only error, restore the reviewed OTP subject and HTML that match the active application. Recheck the code length and expiry before resuming.
- For an application rollback, restore the prior Confirm signup and Magic Link subjects and bodies alongside switching to the recorded known-good deployment using [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback). Restore the previous Reset password template and any intentionally changed provider settings from the private snapshot. Confirm that email verification remains enforced. A Vercel rollback does not restore the Supabase dashboard or rebuild with newer environment values.
- In-flight codes and stale tabs may need a new request. Keep the production flow key private and stable for a subsequent retry. Preserve all created users, passwords, roles and application data. Do not restore a database, reverse migrations, reset users or reapply revoked sessions. The old UI can resume Magic Link access for verified addresses.
- Confirm the old sign-in page and callbacks work, existing sessions still resolve correctly and account counts reconcile. Resume new requests and monitor delivery. If an authorization issue is suspected, keep affected flows unavailable until investigated.

## Commit scope

The 32 reviewed paths include the [project instructions](../../AGENTS.md) and previously uncommitted V2.0.3 work. The content scan found no embedded live credentials or private mailbox values. Reviewed matches included synthetic test values, placeholder addresses, public project references and migration checksums. The list excludes credentials, environment files, clipboard contents, backups, local screenshots, temporary scripts and development artifacts. The PowerShell and SQL files are maintained release tools.

```text
AGENTS.md
app/auth/actions.ts
app/auth/auth-ui.tsx
app/auth/callback/route.ts
app/auth/check-email/page.tsx
app/auth/entry.tsx
app/auth/fields.tsx
app/auth/forgot-password/page.tsx
app/auth/layout.tsx
app/auth/login/page.tsx
app/auth/register/page.tsx
app/auth/set-password/page.tsx
app/auth/verify/page.tsx
app/settings/account/page.tsx
docs/V2_0_3_AUTH.md
docs/V2_PROGRESS.md
docs/release-v203/Copy-AuthFlowSecret.ps1
docs/release-v203/README.md
docs/release-v203/account-preflight.sql
docs/release-v203/confirm-signup.html
docs/release-v203/magic-link-otp.html
docs/release-v203/reset-password.html
lib/auth.ts
lib/auth/flow.ts
lib/auth/service.ts
lib/auth/state.ts
lib/supabase/middleware.ts
lib/supabase/server.ts
package.json
tests/auth/auth.test.ts
tests/auth/callback.test.ts
tests/release/cache.test.ts
```
