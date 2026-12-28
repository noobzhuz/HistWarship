-- OPTIONAL, separate approval. PUBLIC affects all roles. No change to ensure_rls.
-- Project ddsyfvmbxowseykvyozf only. Check the Dashboard project before running.
-- Use a fresh postgres session during a DDL freeze. Run the entire file together.
BEGIN;
SET LOCAL search_path = pg_catalog;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '20s';

DO $fn$
DECLARE
  fn constant oid := 'public.rls_auto_enable()'::regprocedure;
  public_exec boolean;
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

  FOR phase IN 1..2 LOOP
    public_exec := phase = 1;
    IF NOT EXISTS (
      SELECT FROM pg_proc p JOIN pg_event_trigger e ON e.evtfoid=p.oid
      WHERE p.oid=fn AND p.prosecdef AND p.proowner='postgres'::regrole
        AND p.prorettype='event_trigger'::regtype
        AND md5(p.prosrc)='99be20677b456ea8d3be47bdd44fb369'
        AND e.evtname='ensure_rls' AND e.evtowner=p.proowner AND e.evtenabled='O'
        AND e.evtevent='ddl_command_end' AND current_setting('event_triggers')='on'
        AND e.evttags::text[]=ARRAY['CREATE TABLE','CREATE TABLE AS','SELECT INTO']
        AND ARRAY(SELECT x::text FROM unnest(coalesce(p.proacl,acldefault('f',p.proowner))) x
                  ORDER BY x::text COLLATE "C") =
            CASE WHEN public_exec THEN ARRAY['=X/postgres','postgres=X/postgres']
                 ELSE ARRAY['postgres=X/postgres'] END
    ) OR NOT has_function_privilege('postgres',fn,'EXECUTE')
      OR has_function_privilege('anon',fn,'EXECUTE') <> public_exec
      OR has_function_privilege('authenticated',fn,'EXECUTE') <> public_exec THEN
      RAISE EXCEPTION 'Unexpected function, event registration or grants, phase %', phase;
    END IF;

    IF phase = 1 THEN
      REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC RESTRICT;
    END IF;
  END LOOP;
END
$fn$;
COMMIT;
