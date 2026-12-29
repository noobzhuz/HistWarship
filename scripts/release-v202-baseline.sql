-- Also usable on an isolated restore. Require exactly one matching row per migration.
WITH expected(name, digest) AS (VALUES
  ('20260623002754_init', '9eb48aa43899bb779ad4a933d38792a4204df5046d033b912ce4180e9aed2d21'),
  ('20261221000100_user_identity', '681d67e76195091fad0c5f0326b525accb54be947b675792595ab3da821eb300'),
  ('20261221000200_profile_cover', 'e95a749e69397b18f0e61aeece4c991e39d91a448f9c8964388f94ad22596243'),
  ('20261223000100_personal_collections', 'f25cfd5e0b8cd15e5f536b9c7cfc4587ea20cf6dfdd8237d14f8bbaa5a9b2160'),
  ('20261225000100_personal_map_visibility', '8ed27cc2d53ac4198460449fd4bd932845ee431dc810a101dbf18259ee53bebe')
), actual AS (
  SELECT migration_name AS name, checksum, finished_at, rolled_back_at, applied_steps_count
  FROM public."_prisma_migrations"
)
SELECT CASE WHEN count(*) = 5 AND count(a.name) = 5 AND count(e.name) = 5
  AND bool_and(a.checksum = e.digest AND a.finished_at IS NOT NULL
    AND a.rolled_back_at IS NULL AND a.applied_steps_count = 1)
  AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace='public'::regnamespace AND relname LIKE 'ModerationAction%')
  AND to_regtype('public."ModerationAction"') IS NULL
  AND to_regprocedure('public.protect_moderation_history()') IS NULL
  THEN 'V202_BASELINE_OK' ELSE 'STOP' END AS result
FROM expected e FULL JOIN actual a USING (name);
