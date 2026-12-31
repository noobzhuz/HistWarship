# V2.0.2 moderation release checks

> [Release context](V2_RELEASE.md) · The initial rollout checks are historical. Operating rules still apply. Role changes require separate authorization.

## Before enabling this build

The sixth migration, [community_moderation](../prisma/migrations/20261228000100_community_moderation/migration.sql), is required even for public comment reads. Keep the previous build serving until verification passes. Use the [V2.0.2 Windows release procedure](V2_0_2_RELEASE.md) and obtain separate authorization for each environment. Never run a production job with local environment files.

- Check the actual project, schema, completed migration names and checksums, backup and recovery owner. For the original V2.0.2 upgrade only require exactly the first five migrations and only this addition pending. Stop on drift, partial migration, unexpected grants or an existing conflicting object.
- Record counts by status and role privately before and after. This migration changes no roles or content. Existing hidden rows stay hidden without audit entries. Never infer a removal from status alone.
- After authorized migration verify six completed migrations, no pending or failed entries, an empty ModerationAction table, its three FKs, transition check, three secondary indexes, enabled RLS and append-only trigger. Verify no browser access through policies, inherited grants, sequence, function, views or RPCs. Confirm the server connection can read the table, insert audit rows and use the sequence.
- In an isolated development environment test all three post types, comments and replies with separate authorized sessions. Verify guest and ordinary accounts cannot see removed content even with a copied URL. Check private/no-store responses, home and related previews, activity, profiles, direct links, and cache invalidation. Verify a removed parent preserves published replies without revealing its body or author. Restore the post before moderating its children. Verify independent removals survive post restoration.
- Test stale forms, concurrent edits, revocation, cancellation and audit failure. Confirm one event per successful action and no partial status updates. Check unrelated hidden records, drafts and author deletions stay ineligible. For a failed rollout revert the application, retain the additive schema and audit history, and suspend moderation pending investigation.

## Promote the existing owner later

Use a separately authorized privileged database session in the intended project. Verify account ownership and the confirmed login in Supabase Auth, protect the account with MFA, then copy its UUID privately. Cross-check the exact Auth row and profile. Never use a public handle, client metadata or a browser key to grant access.

```sql
SELECT u.id, u.email_confirmed_at, p.username, p.role
FROM auth.users u JOIN public."UserProfile" p ON p.id = u.id
WHERE u.id = '<verified-owner-uuid>'::uuid;
```

Proceed only for one confirmed, independently verified owner with role USER. Use the same verified UUID below. Run in an interactive transaction, inspect the result, then issue COMMIT only for exactly one correct returned row. Otherwise issue ROLLBACK. Keep the operator, timestamp and authorization in a private change record.

```sql
BEGIN;
UPDATE public."UserProfile" AS p
SET role = 'ADMIN', "updatedAt" = CURRENT_TIMESTAMP
FROM auth.users AS u
WHERE p.id = '<verified-owner-uuid>'::uuid
  AND u.id = p.id AND u.email_confirmed_at IS NOT NULL
  AND p.role = 'USER'
RETURNING p.id, p.role;
```

Refresh the owner session. Check **Show removed posts** on Community and **Show removed comments and replies** on a published post. Other accounts should have no controls. To revoke, repeat the controlled operation with the same verified UUID, changing ADMIN back to USER only where the current role is ADMIN. Invalidate compromised sessions separately. The next moderation transaction checks the current database role.

## Operating rules

Author deletion still sets DELETED. Administrative removal sets HIDDEN. A null audit commentId targets the post itself. For restoration the latest event by sequence ID must be REMOVE for the same target, post and exact resulting updatedAt revision. An administrator can restore an earlier administrator's removal. The server records the acting UUID and state transition, never a copy of the content. The removed filters are private and uncached. No application role management or permanent deletion is provided.
