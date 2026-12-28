-- Run before and after each authorized operation, project ddsyfvmbxowseykvyozf.
-- SELECT only. Use before V2 migrations. Inspect each result grid.
-- Expect 9 per role. After B1 both browser roles have empty arrays for both columns.
-- postgres keeps all eight table privileges and service_role keeps the four maintenance grants.
WITH effective AS (
  SELECT r.rolname, c.relname,
    ARRAY(SELECT p FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p
          WHERE has_table_privilege(r.oid,c.oid,p)) AS table_rights,
    ARRAY(SELECT p FROM unnest(ARRAY['SELECT','INSERT','UPDATE','REFERENCES']) p
          WHERE has_any_column_privilege(r.oid,c.oid,p)) AS column_rights
  FROM pg_class c CROSS JOIN pg_roles r
  WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p')
    AND r.rolname IN ('anon','authenticated','postgres','service_role')
)
SELECT rolname, count(*) AS tables, table_rights, column_rights
FROM effective GROUP BY 1,3,4 ORDER BY 1;

-- Each table must remain postgres-owned, RLS on, not forced. Compare grants to defaults below.
SELECT c.relname, pg_get_userbyid(c.relowner) AS owner, c.relrowsecurity, c.relforcerowsecurity,
       c.relacl::text AS direct_acl,
       (SELECT count(*) FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attacl IS NOT NULL) AS column_acls,
       (SELECT count(*) FROM pg_policy p WHERE p.polrelid=c.oid) AS policies
FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relkind IN ('r','p')
ORDER BY 1;

-- Existing grants come from postgres. Inspect all creator-specific defaults including global scope.
SELECT pg_get_userbyid(d.defaclrole) AS creator, coalesce(n.nspname,'(global)') AS scope,
       pg_get_userbyid(a.grantor) AS grantor,
       CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS recipient,
       array_agg(a.privilege_type ORDER BY a.privilege_type) AS privileges, bool_or(a.is_grantable) AS grant_option
FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
CROSS JOIN LATERAL aclexplode(d.defaclacl) a
WHERE d.defaclobjtype='r' AND (n.nspname='public' OR d.defaclnamespace=0)
GROUP BY 1,2,3,4 ORDER BY 1,2,4;

-- Browser roles should have no inbound source of grants, no bypass, no CREATE or SET ROLE path.
SELECT r.rolname, r.rolsuper, r.rolbypassrls, has_schema_privilege(r.oid,'public','CREATE') AS can_create,
       ARRAY(SELECT m.rolname::text FROM pg_roles m WHERE m.oid<>r.oid AND pg_has_role(r.oid,m.oid,'USAGE')) AS inherited,
       ARRAY(SELECT m.rolname::text FROM pg_roles m WHERE m.oid<>r.oid AND pg_has_role(r.oid,m.oid,'SET')) AS can_set
FROM pg_roles r WHERE r.rolname IN ('anon','authenticated');

-- Membership direction matters. postgres and authenticator are members of the client roles.
SELECT m.rolname AS member, g.rolname AS granted_role, a.inherit_option, a.set_option, a.admin_option
FROM pg_auth_members a JOIN pg_roles m ON m.oid=a.member JOIN pg_roles g ON g.oid=a.roleid
WHERE g.rolname IN ('anon','authenticated') OR m.rolname IN ('anon','authenticated');

-- Confirm ensure_rls is enabled (O), same owner, function, event and filters.
-- Default function ACL includes PUBLIC (=X). Only the optional change removes it.
SELECT e.evtname, e.evtenabled, e.evtevent, e.evttags, current_setting('event_triggers') AS session_events,
       pg_get_userbyid(e.evtowner) AS event_owner, pg_get_userbyid(p.proowner) AS function_owner,
       p.prosecdef, p.prorettype::regtype, md5(p.prosrc) AS body_version,
       coalesce(p.proacl,acldefault('f',p.proowner))::text AS function_acl,
       has_function_privilege('postgres',p.oid,'EXECUTE') AS owner_exec,
       has_function_privilege('anon',p.oid,'EXECUTE') AS anon_exec,
       has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_exec,
       has_function_privilege('service_role',p.oid,'EXECUTE') AS service_exec
FROM pg_proc p JOIN pg_event_trigger e ON e.evtfoid=p.oid
WHERE p.oid='public.rls_auto_enable()'::regprocedure;

-- Confirm only the reviewed V1 migration.
SELECT count(*) AS total, count(*) FILTER (
  WHERE migration_name='20260623002754_init' AND finished_at IS NOT NULL AND rolled_back_at IS NULL
    AND applied_steps_count=1 AND checksum='9eb48aa43899bb779ad4a933d38792a4204df5046d033b912ce4180e9aed2d21'
) AS completed_baseline FROM public."_prisma_migrations";
