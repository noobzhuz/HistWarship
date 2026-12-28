-- B1. Removes four direct privileges for both browser roles. No function edits.
-- Project ddsyfvmbxowseykvyozf only. Check the Dashboard project before running.
-- Use a fresh postgres session during a DDL freeze. Run the entire file together.
BEGIN;
SET LOCAL search_path = pg_catalog;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $b1$
DECLARE
  original constant text[] := ARRAY['anon=Dxtm/postgres','authenticated=Dxtm/postgres',
      'postgres=arwdDxtm/postgres','service_role=Dxtm/postgres'];
  hardened constant text[] := ARRAY['postgres=arwdDxtm/postgres','service_role=Dxtm/postgres'];
  wanted text[];
  expected_access boolean;
BEGIN
  IF current_database() <> 'postgres' OR current_user <> 'postgres'
     OR current_setting('server_version_num')::int / 10000 <> 17
     OR (SELECT count(*) FROM public."_prisma_migrations") <> 1
     OR NOT EXISTS (
       SELECT FROM public."_prisma_migrations"
       WHERE migration_name = '20260623002754_init' AND applied_steps_count = 1
         AND finished_at IS NOT NULL AND rolled_back_at IS NULL
         AND checksum = '9eb48aa43899bb779ad4a933d38792a4204df5046d033b912ce4180e9aed2d21'
     ) THEN
    RAISE EXCEPTION 'Expected postgres and the reviewed V1 baseline';
  END IF;

  -- Validate both sides of the change. Dxtm = TRUNCATE, REFERENCES, TRIGGER, MAINTAIN.
  FOR phase IN 1..2 LOOP
    expected_access := phase = 1;
    wanted := CASE WHEN expected_access THEN original ELSE hardened END;
    IF (SELECT count(*) FROM pg_class
        WHERE relnamespace='public'::regnamespace AND relkind IN ('r','p')) <> 9
      OR (SELECT count(*) FROM pg_class c
          WHERE c.relnamespace='public'::regnamespace AND c.relkind='r'
            AND c.relname IN ('Comment', 'EditProposal', 'MuseumSite', 'Post', 'PostTag', 'Ship', 'UserProfile', '_PostToPostTag', '_prisma_migrations')
            AND c.relowner='postgres'::regrole AND c.relrowsecurity AND NOT c.relforcerowsecurity
            AND ARRAY(SELECT x::text FROM unnest(c.relacl) x ORDER BY x::text COLLATE "C") = wanted) <> 9
      OR EXISTS (SELECT FROM pg_policies WHERE schemaname='public')
      OR EXISTS (SELECT FROM pg_attribute a JOIN pg_class c ON a.attrelid=c.oid
                 WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attacl IS NOT NULL)
      OR EXISTS (SELECT FROM pg_default_acl WHERE defaclrole='postgres'::regrole
                 AND defaclobjtype='r' AND defaclnamespace=0)
      OR NOT EXISTS (SELECT FROM pg_default_acl d WHERE d.defaclrole='postgres'::regrole
                     AND d.defaclobjtype='r' AND d.defaclnamespace='public'::regnamespace
                     AND ARRAY(SELECT x::text FROM unnest(d.defaclacl) x ORDER BY x::text COLLATE "C") = wanted)
      OR EXISTS (SELECT FROM pg_auth_members WHERE member IN ('anon'::regrole,'authenticated'::regrole))
      OR EXISTS (
        SELECT FROM pg_class c CROSS JOIN pg_roles r
        WHERE c.relnamespace='public'::regnamespace AND c.relkind='r'
          AND r.rolname IN ('anon','authenticated')
          AND (r.rolsuper OR r.rolbypassrls OR has_schema_privilege(r.oid,'public','CREATE')
            OR has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE')
            OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE')
            OR has_any_column_privilege(r.oid,c.oid,'REFERENCES') <> expected_access
            OR EXISTS (SELECT FROM unnest(ARRAY['TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p
                       WHERE has_table_privilege(r.oid,c.oid,p) <> expected_access))
      ) THEN
      RAISE EXCEPTION 'B1 grant or security mismatch, phase %. Roll back and review.', phase;
    END IF;

    IF phase = 1 THEN
      REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE
        public."Comment",
        public."EditProposal",
        public."MuseumSite",
        public."Post",
        public."PostTag",
        public."Ship",
        public."UserProfile",
        public."_PostToPostTag",
        public."_prisma_migrations"
      FROM anon, authenticated RESTRICT;

      ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
        REVOKE TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES
        FROM anon, authenticated RESTRICT;
    END IF;
  END LOOP;
END
$b1$;
COMMIT;
