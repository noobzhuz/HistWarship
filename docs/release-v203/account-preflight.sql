-- Run only in a verified read-only session for project ddsyfvmbxowseykvyozf.
-- One SELECT. Returns aggregate counts only. Run before and after the cutover.
-- Expected digests use the Windows V2.0.2 release guard. Reconcile the sixth
-- digest against that release's exact checkout if line endings differ.
WITH reviewed(name, digest) AS (
  VALUES
    ('20260623002754_init', '9eb48aa43899bb779ad4a933d38792a4204df5046d033b912ce4180e9aed2d21'),
    ('20261221000100_user_identity', '681d67e76195091fad0c5f0326b525accb54be947b675792595ab3da821eb300'),
    ('20261221000200_profile_cover', 'e95a749e69397b18f0e61aeece4c991e39d91a448f9c8964388f94ad22596243'),
    ('20261223000100_personal_collections', 'f25cfd5e0b8cd15e5f536b9c7cfc4587ea20cf6dfdd8237d14f8bbaa5a9b2160'),
    ('20261225000100_personal_map_visibility', '8ed27cc2d53ac4198460449fd4bd932845ee431dc810a101dbf18259ee53bebe'),
    ('20261228000100_community_moderation', 'cd92fb00b70a4ef37cdd1fa38a025c93cb63432ab237cc2d71cfb24484f253eb')
), history AS (
  SELECT count(*) AS migration_rows,
         count(*) FILTER (WHERE r.name IS NOT NULL AND m.checksum = r.digest
            AND m.finished_at IS NOT NULL AND m.rolled_back_at IS NULL
            AND m.applied_steps_count = 1) AS matching_complete,
         count(DISTINCT r.name) AS distinct_reviewed
  FROM public._prisma_migrations m
  LEFT JOIN reviewed r ON r.name = m.migration_name
), accounts AS (
  SELECT u.id, p.id AS profile_id, u.last_sign_in_at IS NOT NULL AS signed_in,
         u.email_confirmed_at IS NOT NULL AND NULLIF(u.email,'') IS NOT NULL
         AND NOT u.is_anonymous AND u.deleted_at IS NULL AS verified_email,
         u.banned_until > now() AS blocked,
         EXISTS (SELECT 1 FROM auth.identities i
                 WHERE i.user_id = u.id AND i.provider = 'email') AS email_identity,
         NULLIF(u.encrypted_password, '') IS NULL AS no_password_field
  FROM auth.users u LEFT JOIN public."UserProfile" p ON p.id = u.id
), identity_summary AS (
  SELECT count(*) AS accounts,
         count(*) FILTER (WHERE verified_email AND email_identity AND profile_id IS NOT NULL) AS verified_linked_email,
         count(*) FILTER (WHERE no_password_field) AS empty_password_fields,
         count(*) FILTER (WHERE NOT verified_email OR NOT email_identity) AS review_identity,
         count(*) FILTER (WHERE profile_id IS NULL AND signed_in) AS signed_in_missing_profile,
         count(*) FILTER (WHERE profile_id IS NULL AND NOT signed_in) AS never_signed_in_missing_profile,
         count(*) FILTER (WHERE blocked) AS currently_blocked
  FROM accounts
), profiles AS (
  SELECT count(*) AS profiles,
         count(*) FILTER (WHERE p.role = 'ADMIN') AS admins,
         count(*) FILTER (WHERE p.role = 'ADMIN' AND
             (a.id IS NULL OR NOT a.verified_email OR NOT a.email_identity OR a.blocked IS TRUE)) AS review_admins,
         count(*) FILTER (WHERE a.id IS NULL AND p.id <> '00000000-0000-4000-8000-000000000001') AS unexpected_unlinked_profiles,
         count(*) FILTER (WHERE p.username IS NOT NULL) AS named_profiles,
         count(*) FILTER (WHERE p."avatarUrl" IS NOT NULL) AS avatar_profiles
  FROM public."UserProfile" p LEFT JOIN accounts a ON p.id = a.id
)
SELECT history.*, identity_summary.*, profiles.*,
       (SELECT count(*) FROM public."PersonalCollection") AS collections,
       (SELECT count(*) FROM public."Post") AS posts,
       (SELECT count(*) FROM public."Comment") AS comments_and_replies
FROM history CROSS JOIN identity_summary CROSS JOIN profiles;
