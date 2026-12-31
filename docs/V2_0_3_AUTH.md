# V2.0.3 authentication

> See [project status](PROJECT_STATUS.md) for the current baseline and [release archive](release-v203/README.md) for the original cutover. The development checks below do not verify production.

## Phase D development checks · 2026-12-29

The local server ran on `http://localhost:3000` with hosted development project `djxhoinbjqwrksgguvnz`. Auth settings returned email enabled, signup enabled and automatic email confirmation disabled. The pooled and direct database checks passed. No configuration change, migration or production request was made.

**Inbox verification.** The owner confirmed all five manual development workflows, including registration, password sign-in, email OTP, recovery and Settings password changes. The owner controls this account and its credentials. See the [production runbook](release-v203/README.md) for the separate release checks.

**Automation.** Disposable identities used reserved non-deliverable addresses. For positive code tests, the harness generated native codes without SMTP and initialized the app's encrypted challenge in isolated Chrome contexts. The running app and hosted Supabase handled verification, new passwords, sessions and profile writes. This exercises the flow after requesting a code. Delivery and template selection require inbox tests. The unknown-address test used the actual code-login request form.

| Check | Development observation |
|---|---|
| Registration | A pending account with a pre-existing password could not sign in or access Settings. No profile or app login cookie existed before enrollment. Password login stayed blocked even after confirmation without enrollment. Completing enrollment replaced the original password and created one profile for the same UUID. |
| OTP login | An unknown address received the neutral response and remained absent from Auth after requesting and resending. The UI locked after five sequential incorrect submissions. Early resend was rejected on the server. Resend at 61 seconds issued a new challenge and reset the counter. |
| Code lifecycle | The service rejected a used code and a code superseded by a fresh one. The replacement worked. A separate unused native OTP returned `otp_expired` with no session after 605 seconds of real elapsed time. An expired app challenge redirected to sign-in. |
| Existing account | A new disposable Magic Link identity signed in by OTP, then established a password in Settings. The UUID, username, display name, avatar path, ADMIN role, collection and favorite matched their original snapshot after recovery. |
| Password management | Changing an existing password invalidated the old password and consumed the verified grant. Recovery returned to password login without an application session. The old password failed, the new password worked and a separate browser lost access after reset. |
| Session isolation | Chrome desktop (1366 × 900) and emulated mobile touch (390 × 844) covered account reload, private caching, HttpOnly cookies, logout and switching users. Another account could use neither the Settings challenge nor the verified password form. Native refresh succeeded and sign-out revoked access. |
| Regression | 299 tests passed, four opt-in tests skipped, no failures. TypeScript passed. |

Cleanup checks found no disposable Auth identities or temporary administrator profiles left. The harness checked the removal of each test profile and collection. The owner's new inbox test account was left in place.

The five-attempt limit applies to a single browser challenge. Provider throttling remains necessary. Live provider quotas were not exhausted. No real mailbox, password, code or token is recorded here.

## Scope and boundaries

The default form at `/auth/login` uses Supabase `signInWithPassword`. The secondary form at `/auth/login?method=code` calls `signInWithOtp` with account creation disabled. Registration at `/auth/register` asks only for an email, then a code, then a password. Only registration enables creation of an Auth identity. Supabase may create a pending Auth record when sending the first code. The application creates no profile and issues no login cookie at this point.

Users who previously used a magic link can sign in by code and select **Settings > Account > Set or change password**. They can also use **Set a password** on the login page. Both paths require fresh mailbox verification. A password change affects the verified Auth UUID. No identities are matched by profile names or merged by email. The existing profile upsert has an empty update clause. Roles, names, avatars, collections, posts, comments and audit history are left intact. There is no migration, seed or new password column.

### Security model

- The SSR client retains the existing Supabase cookie names, PKCE verifier handling and refresh middleware. The server enforces HttpOnly, SameSite Lax and Secure on HTTPS. The app uses server-side clients. Middleware refresh alone never authorizes requests. The shared identity check asks Auth for a live, confirmed, non-anonymous user. Existing ownership checks, transactional ADMIN lookup, private response headers and validated local `next` destinations still apply.
- Code requests use generic outward results for unknown email, individual suppression and rate limiting. The ten-minute challenge binds email, purpose, return destination and a random form ID. Each challenge allows five submitted six-digit attempts and a 60-second resend cooldown. A resend replaces the form ID. Supabase enforces OTP validity, single use and rate limits across clients. A browser cookie alone cannot enforce a global limit. Keep provider protections enabled. The app cannot guarantee uniform timing or prevent enumeration through direct provider endpoints.
- Temporary verification and password recovery use an isolated Supabase client with automatic refresh and persistence disabled. After verification, a five-minute encrypted and authenticated HttpOnly cookie carries only the pending flow and temporary Auth grant. Passwords and OTP values are never saved in this cookie or Prisma. The cookie is bound to the project and site. A changed account, stale form, missing key, expired grant or failed live identity check stops the operation. Use separate random keys per environment and keep them stable across instances. Rotation expires pending flows only.
- A pre-existing Auth password cannot initialize a profile through password login. An OTP that first confirms the email, or a code login without an enrolled profile, requires setting a new password before normal sign-in. The server replaces the password on the proven identity and requests revocation of earlier sessions. Verify direct Supabase signup behavior separately before release.
- Forgot password uses `resetPasswordForEmail` then `verifyOtp` with `recovery`. Normal registration and login use `email` verification. Settings derives the email from the currently verified account and checks the owner again at verification and password submission. Recovery and registration request global revocation after the password update. Settings closes the temporary grant and reauthenticates the same user. Supabase can also revoke other sessions on password change. An ordinary app upgrade does not deliberately invalidate existing sessions. A successful reset returns to password login. A revocation failure needs separate investigation.
- Old PKCE callbacks and `token_hash` with `type=email` remain supported. Mixed callbacks and recovery link handling through the normal callback are rejected. The old check-email page directs users to code login. Switch the development email templates before testing new requests.

## Development setup reference

Use **only** project `djxhoinbjqwrksgguvnz`. Leave production and its Resend configuration alone. These are manual instructions. No Dashboard configuration is applied by this release.

1. Stop local Next processes. Follow [development environment safeguards](DEVELOPMENT_ENVIRONMENT.md). Check that the ignored root `.env` uses the development publishable key and the following public values. Run `npm.cmd run dev:check` from a clean shell. This checks the existing project guard offline. Keep secrets out of public variables, scripts, screenshots and chat.

```text
NEXT_PUBLIC_SUPABASE_URL=https://djxhoinbjqwrksgguvnz.supabase.co
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

2. Add a private `AUTH_FLOW_SECRET` to the ignored root `.env` once. It must contain 64 random hexadecimal characters. This local command checks for a pre-existing setting and appends a fresh key without printing it. Run it from the project root only after confirming the development environment.

```powershell
node -e "const f=require('node:fs'),p='.env',s=f.readFileSync(p,'utf8');if(require('node:util').parseEnv(s).NEXT_PUBLIC_SUPABASE_URL!=='https://djxhoinbjqwrksgguvnz.supabase.co'||/^\s*AUTH_FLOW_SECRET\s*=/m.test(s))throw Error('Check the development environment and existing key');f.appendFileSync(p,'\nAUTH_FLOW_SECRET='+require('node:crypto').randomBytes(32).toString('hex')+'\n')"
```

3. In [development Auth](https://supabase.com/dashboard/project/djxhoinbjqwrksgguvnz/auth/providers), save a private copy of current settings and templates first. Under **URL Configuration**, use `http://localhost:3000` as Site URL and allow `http://localhost:3000/auth/callback`. Open the app on this exact origin, including the port. No new recovery link redirect is needed for numeric codes.
4. Under **Sign In / Providers**, enable new signups, **Email**, **Confirm email**, secure email change and secure password change. Disable anonymous login. Set **Email OTP length** to 6, **Email OTP expiration** to 600 seconds, minimum password length to 12 and no additional character-class rule for this test. The app also rejects new passwords over 72 UTF-8 bytes. Enable leaked-password checks if available. A separate **Require current password** policy may prevent a passwordless account from creating its first password. Validate it with the recovery flow in development before enabling that additional policy. Do not turn off email confirmation.
5. Under **Authentication > Emails > SMTP Settings**, use a separate development sender and sending-only credentials. If using [Resend SMTP](https://resend.com/docs/send-with-supabase-smtp), use host `smtp.resend.com`, port `465`, username `resend`, a development-only Resend API key as the SMTP password, a verified sender address, and sender name `Warship Explorer Dev`. Set the minimum interval to 60 seconds. Disable link tracking. Keep SMTP credentials exclusively in the Dashboard. Use a test inbox or sandbox until delivery testing is authorized.
6. Under **Rate Limits**, check the actual email allowance against the provider budget. A starting value of 30 emails/hour is sufficient for a small scheduled test if allowed by the project. Retain IP-based sign-in and verification limits. Allow at least one minute between requests to the same address. If CAPTCHA is already required, stop before live tests and integrate its client token first. This build has no CAPTCHA widget.
7. Under **Emails > Templates**, use all three templates below. Keep the variable exactly as shown, with no sign-in buttons, token hashes or confirmation URLs. Supabase can use **Confirm signup** for new addresses and **Magic link or OTP** for confirmed ones. Preserve unrelated email-change, invitation and notification templates. See [email OTP behavior](https://supabase.com/docs/guides/auth/auth-email-passwordless) and [rate limits](https://supabase.com/docs/guides/auth/rate-limits).

| Template | Subject | HTML body |
|---|---|---|
| Confirm signup | Verify your Warship Explorer email | `<p>Enter this code to verify your email.</p><h2>{{ .Token }}</h2><p>It expires in 10 minutes. Never share it. Ignore this message if you did not request it.</p>` |
| Magic link or OTP | Your Warship Explorer sign-in code | `<p>Enter this code to sign in.</p><h2>{{ .Token }}</h2><p>It expires in 10 minutes. Never share it. Ignore this message if you did not request it.</p>` |
| Reset password | Set or reset your Warship Explorer password | `<p>Enter this code to set or change your password.</p><h2>{{ .Token }}</h2><p>It expires in 10 minutes. Never share it. Ignore this message if you did not request it.</p>` |

8. Restart with `npm.cmd run dev`. Use `http://localhost:3000/auth/login`. Do not reuse the offline verification build, which explicitly pointed to local test doubles. Keep both client and templates aligned when rolling back.

## Offline verification report

- The complete offline test run passed 299 of 303 tests. Four opt-in development integrations were skipped. TypeScript and the optimized Next.js build passed. ESLint reported no errors and three existing warnings in the lint configuration, PostCSS configuration and catalog hero image script.
- Headless Chrome exercised the optimized application at 1366 x 900 and emulated touch at 390 x 844. Loopback Auth responses and an in-memory profile fixture replaced remote services. Both sizes completed registration, password visibility and sign-in, OTP entry and invalid-code recovery, password reset, Settings reauthentication, logout and both legacy callback formats. Checks included private cache headers, HttpOnly cookies, isolation of temporary grants, callback origin and horizontal overflow.
- Screenshots are in the ignored local folder `.local/auth203/final-shots/`. The archive `.local/auth203/V2.0.3-auth-screenshots.zip` contains 20 PNGs verified against their source digests. All visible account details are synthetic.
- The obsolete environment template was removed from rewritten history. Confirm independent rotation of any previously exposed credentials before release. History cleanup cannot invalidate credentials.

## Additional release checks

Use controlled development inboxes and users only. The checklist includes cases for a later release retest.

- Confirm signup creates no application profile before verification. Abandon signup before and after confirmation. Revisit from another browser. Test existing confirmed and pending identities, including a pending direct password signup. Confirm the old password and any stale session cannot grant application access after enrollment. Stop if the provider retains another usable credential.
- Exercise password login, OTP login, resend, wrong codes, codes with leading zeros, timeout, stale forms, wrong-purpose and concurrent submissions. Verify exactly one OTP redemption, provider-side throttling and no recovery session on normal pages. Test provider failures and duplicate-account responses without recording addresses or credentials.
- Verify Settings with an old session, sign-out and account switches in another tab. Confirm recovery invalidates older sessions and requires normal login. Validate session refresh, cookie flags under HTTPS, private headers, legacy callbacks and safe returns.
- Compare UUID, username, role, avatar path, post and collection ownership before and after a passwordless user establishes a password. Use an existing authorized test role for role checks. Do not assign privileges or repair historical profile exceptions.
- For delivery testing, correlate redacted timestamps and provider outcomes for QQ, Gmail and Outlook. Check code formatting and actual receipt time. No real delivery, hosted SMTP quota, session revocation or direct provider behavior is proven by a local mock.
