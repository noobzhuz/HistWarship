# Warship Explorer

A Next.js discovery experience for preserved naval vessels and the museum sites that care for them.

The app uses the Next.js App Router with Prisma-backed data from Supabase/PostgreSQL. Development seed data lives in `prisma/seed.ts` and `prisma/seed-data.ts`.

Supabase Auth provides email magic-link sign-in. Prisma remains the only application-data access layer; the browser does not write application tables through the Supabase Data API.

## Included routes

- `/` - home, featured content, and combined site/ship search
- `/map` - full Leaflet map with museum-site POI markers
- `/sites/[slug]` - museum site details, ships present, and directly related community posts
- `/ships/[slug]` - individual preserved ship details and directly related community posts
- `/community` - published community posts, including validated ship/site filtered views
- `/community/posts/[id]` - published post details with visible comment threads
- `/community/posts/new` - authenticated discussion creation
- `/community/posts/[id]/edit` - author-only editing for eligible published discussions
- `/account/activity` - authenticated discussions, comments, and responses dashboard

Map markers represent museum sites, never individual vessels. Search results include both sites and ships.

## Local setup

Install Node.js 22 or newer, then run:

```powershell
Copy-Item .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Open `http://localhost:3000`.

Configure these environment values before testing authentication:

```dotenv
NEXT_PUBLIC_SUPABASE_URL="https://your-project-ref.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="your-supabase-publishable-key"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

The publishable key is intended for public clients. Do not add a Supabase service-role key; Auth uses the signed-in user's session and application data continues to use the server-only Prisma database connection.

## Supabase Auth setup

Warship Explorer is configured to test a hosted Supabase project with the built-in email provider and unchanged default email templates. This development path does not require a custom domain, custom SMTP provider, or email-template changes, and was verified during Auth Foundation acceptance testing.

In the Supabase Dashboard:

1. Enable the Email provider.
2. Set the local Site URL to `http://localhost:3000`.
3. Add the exact redirect URL `http://localhost:3000/auth/callback`.
4. Add the exact production callback URL separately when deploying.
5. Leave the default Confirm signup and Magic Link templates unchanged. Their `{{ .ConfirmationURL }}` links verify at Supabase and return a PKCE authorization code to `/auth/callback`.

Supabase's built-in email provider is intended only for development. It sends only to email addresses belonging to members of the project's Supabase organization and is currently limited to two messages per hour per project. Use the project owner's email or another organization-member address for testing.

The Supabase project used by Auth must be the same environment addressed by `DATABASE_URL` and `DIRECT_URL`, so the verified Auth user ID can also identify its Prisma `UserProfile` record.

To test locally, open `/auth/login`, request a link, and open the email in the same browser. The PKCE verifier is stored in that browser's cookies. The callback exchanges the returned authorization code, verifies the current user, creates the `UserProfile` when missing, and redirects to Community, where signed-in members can create discussions and comment on published posts.

The callback also retains `token_hash` plus `type=email` support for a future custom-template flow.

## Checks

```powershell
npm run lint
npm run build
npm run test:integration
npm run test:activity
npm run test:comments
```

Useful manual checks:

- Search for `USS Salem`, `USS Lionfish`, `Balao`, `Boston`, or `HMS Belfast`.
- Confirm Battleship Cove has one map marker and links to both USS Massachusetts and USS Lionfish.
- Open every marker and verify that its popup links to a museum site.
- Check the layouts at mobile and desktop widths.
