# Manual V2 database backup on Windows

> [Release context](V2_RELEASE.md) · The V1 dump, counts and rehearsal apply only to that snapshot. Revalidate tooling, schema, triggers, access and recovery coverage for each release.

For V2.0.2 follow the [release instructions](V2_0_2_RELEASE.md) for commands, backup selection and expected results. The December 27 counts, paths and V1-only SQL are historical. Never use the old archive for this release.

## Before approval

Install the latest patched PostgreSQL 17 x64 Windows clients from the [PostgreSQL Windows page](https://www.postgresql.org/download/windows/). Select Command Line Tools in the EDB installer or extract the complete binary ZIP, keeping its libraries. Keep 16 installed. No Docker or production-connected local server is needed. Prefer 17 for restore compatibility. Use a matching or newer isolated server if using newer tools.

From the checkout in Windows PowerShell 5.1, this **offline** command only checks client versions. Override -Bin for a different installation.

~~~powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\production-backup.ps1 -Bin 'C:\Program Files\PostgreSQL\17\bin'
~~~

## Only after authorization

1. Confirm project ddsyfvmbxowseykvyozf in Supabase Connect. Copy just the Session pooler hostname for port 5432. The regional hostname is shared. The script fixes the project-specific login and database. Never paste a URI or password into a command. Have the production database password available in a password manager. Do not reset it as part of backup.
2. Use an interactive private terminal without logging or transcription, an encrypted disk and sufficient free space. Confirm LocalApplicationData is local, private, outside Git and not synced. Treat the whole directory as sensitive Auth data. A custom archive is compressed, not encrypted.
3. Schedule quiet traffic before any permission or migration changes. Avoid concurrent DDL. Record UTC start/end and fresh aggregate baseline counts privately including Auth identities. Pause writes if exact reconciliation is required. The dump takes a consistent snapshot and brief shared locks. It requests TLS with sslmode=require, which does not guarantee hostname verification. Use only the provider-confirmed host on a trusted network.
4. Run once from the checkout. Type the password only at the two native hidden prompts for the read-only baseline check and dump.

~~~powershell
$pooler = Read-Host 'Production session pooler hostname only'
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\production-backup.ps1 -SessionHost $pooler
if ($LASTEXITCODE -ne 0) { throw 'Backup failed' }
~~~

5. Stop on errors, unexpected warnings, incomplete files or permission failures. Do not relax permissions, skip Auth, or count a partial dump as recovery. Output goes under %LOCALAPPDATA%\WarshipExplorer-backup-<UTC> with a private directory ACL. Keep release.dump and release.dump.sha256 together on encrypted offline storage. Retain an independent trusted copy of the digest and record recovery owner, access and expiry. Check the copy before relying on it.

~~~powershell
$copy = Read-Host 'Absolute path to copied backup directory'
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\production-backup.ps1 -VerifyDirectory $copy
if ($LASTEXITCODE -ne 0) { throw 'Archive check failed' }
~~~

Verification compares SHA-256, requires all 14 pre-moderation public tables and both critical Auth tables with definitions and data sections, checks all three application triggers and rejects an already migrated backup, checks representative ACL, FK and function entries, then extracts the entire archive to the Windows null device offline. Compare the digest with the independent record too. An empty table can still have a data section.

## Rehearse the December 27 V1 backup in a disposable cluster

**Manual procedure only.** The archive was created by pg_dump 17.12 from 17.6. The installed command-line package has server executables but lacks share\postgres.bki and the configuration templates needed by initdb. Use the [EDB Windows x64 binary ZIP](https://www.enterprisedb.com/download-postgresql-binaries) for 17.12 or a later patched **17.x** release. Verify the vendor checksum. Extract the entire pgsql folder under %LOCALAPPDATA%\WarshipPG17 so the path below works. Keep bin, lib and share together. Leave Program Files, installed services, PATH and existing clusters alone.

Use a private, encrypted, non-synced disk with sufficient space for uncompressed data, indexes and WAL. Use only the trusted, independently verified archive. PostgreSQL can execute code during restore. This ephemeral cluster isolates database files and connections but shares the Windows user account. Use an offline disposable VM instead if the host is shared, the archive is untrusted or stronger isolation is required. Do not restore an untrusted archive on this workstation.

Disconnect networking after downloading. Close the app, database clients and screen sharing. Use a private, non-administrator Windows PowerShell 5.1 console (powershell.exe -NoProfile) without transcripts. Run one block at a time in the same shell, stopping on any error. All password prompts below are for a new throwaway **local** password. Never use the Supabase password. Keep diagnostics private as restore errors can include row contents.

### 1. Check paths and start an empty server

~~~powershell
$ErrorActionPreference = 'Stop'
$base = Join-Path $env:LOCALAPPDATA 'WarshipPG17\pgsql'
$bin = Join-Path $base 'bin'
$archive = Join-Path (Read-Host 'Absolute path to verified independent backup directory') 'release.dump'
if (Get-ChildItem Env:PG*) { throw 'Use a clean shell without PG overrides.' }
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne
    (Get-Content -LiteralPath ($archive+'.sha256') -Raw).Trim()) { throw 'Digest mismatch' }
foreach ($item in 'share\postgres.bki','share\postgresql.conf.sample','lib\plpgsql.dll',
         'bin\initdb.exe','bin\postgres.exe','bin\pg_ctl.exe','bin\createdb.exe',
         'bin\pg_restore.exe','bin\psql.exe') {
    if (!(Test-Path -LiteralPath (Join-Path $base $item) -PathType Leaf)) { throw "Missing $item" }
}
$version = & "$bin\postgres.exe" --version
if ($LASTEXITCODE -or $version -notmatch 'PostgreSQL\) 17\.') { throw 'Require PostgreSQL 17' }
if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() |
    Where-Object Port -eq 55432) { throw 'Port in use. Leave that server alone.' }
$work = Join-Path $env:LOCALAPPDATA ('WarshipRehearsal-' + [guid]::NewGuid().ToString('N'))
$acl = New-Object System.Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true,$false)
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
    $sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
$null = [IO.Directory]::CreateDirectory($work,$acl)
$data = Join-Path $work 'data'
$log = Join-Path $work 'server.log'
Write-Output "Keep this private scratch path for cleanup: $work"
& "$bin\initdb.exe" -D $data -U postgres -W --auth=scram-sha-256 --encoding=UTF8 --locale=C
if ($LASTEXITCODE) { throw 'Initialization failed' }
& "$bin\pg_ctl.exe" -D $data -l $log -o '-h 127.0.0.1 -p 55432' -w start
if ($LASTEXITCODE) { throw 'Start failed. Check only the scratch log.' }
~~~

Expected result is a successful startup on loopback only. Once started, always perform step 4 even if a later step fails. No service registration is needed. The C locale is sufficient for a data rehearsal. Production collation equivalence is outside this test.

### 2. Verify the instance before any database creation or restore

~~~powershell
$target = @('-h','127.0.0.1','-p','55432','-U','postgres','-W')
function Assert-RehearsalInstance([string]$Database) {
    $actual = & "$bin\psql.exe" @target -X -A -t -v ON_ERROR_STOP=1 -d $Database -c 'SHOW data_directory'
    if ($LASTEXITCODE -or !$actual -or [IO.Path]::GetFullPath($actual) -ne [IO.Path]::GetFullPath($data)) {
        throw 'Unexpected server. Stop immediately.'
    }
}
Assert-RehearsalInstance postgres
& "$bin\createdb.exe" @target -T template0 warship_rehearsal
if ($LASTEXITCODE) { throw 'Database creation failed' }
Assert-RehearsalInstance warship_rehearsal
& "$bin\pg_restore.exe" @target -d warship_rehearsal --no-owner --no-privileges --single-transaction --exit-on-error $archive
if ($LASTEXITCODE) { throw 'Restore failed. Stop here and follow the dependency notes.' }
~~~

Require exit code zero with no unexplained warnings. The [restore flags](https://www.postgresql.org/docs/17/app-pgrestore.html) skip original owners and grants including default ACLs. The restoring administrator owns the restored objects. Supabase role names such as supabase_auth_admin and supabase_admin occur in archive metadata. Do not pre-create privileged Supabase logins. No global roles, extension installations or external schemas are supplied by this archive. Do not start Supabase Auth against these records.

If a definition still needs a role, extension or external schema, record just its name and SQLSTATE privately. Stop and build a new rehearsal using only reviewed prerequisites. For a role used solely as a name, a local NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS placeholder may suffice. A genuinely required extension needs the matching implementation and schema. If a provider-only dependency is unavailable, the full rehearsal remains incomplete. Do not omit auth, skip constraints, edit the dump, disable triggers or ignore errors. No production role grants should be reproduced in this portable test.

### 3. Verify aggregate results

~~~powershell
Assert-RehearsalInstance warship_rehearsal
& "$bin\psql.exe" @target -X -v ON_ERROR_STOP=1 -P pager=off -d warship_rehearsal
~~~

Paste the following into that local psql prompt. Use only aggregate queries.

~~~sql
BEGIN READ ONLY;
SELECT (SELECT count(*) FROM auth.users) accounts,
       (SELECT count(*) FROM auth.identities) identities,
       (SELECT count(*) FROM auth.identities i LEFT JOIN auth.users u ON u.id=i.user_id WHERE u.id IS NULL) orphan_identities,
       (SELECT count(*) FROM auth.users u LEFT JOIN public."UserProfile" p ON p.id=u.id WHERE p.id IS NULL) missing_profiles;
SELECT (SELECT count(*) FROM public."UserProfile") profiles,
       (SELECT count(*) FROM public."MuseumSite") sites,
       (SELECT count(*) FROM public."Ship") ships,
       (SELECT count(*) FROM public."Post") posts,
       (SELECT count(*) FROM public."Comment" WHERE "parentId" IS NULL) roots,
       (SELECT count(*) FROM public."Comment" WHERE "parentId" IS NOT NULL) replies,
       (SELECT count(*) FROM public."PostTag") tags,
       (SELECT count(*) FROM public."_PostToPostTag") links,
       (SELECT count(*) FROM public."EditProposal") proposals;
SELECT count(*) total, count(*) FILTER (WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
  AND migration_name='20260623002754_init'
  AND checksum='9eb48aa43899bb779ad4a933d38792a4204df5046d033b912ce4180e9aed2d21') baseline
FROM public._prisma_migrations;
SELECT count(*) FILTER (WHERE convalidated) valid_fks FROM pg_constraint
WHERE connamespace='public'::regnamespace AND contype='f';
SELECT count(*) FILTER (WHERE relrowsecurity) rls_tables FROM pg_class
WHERE relnamespace='public'::regnamespace AND relkind='r';
SELECT count(*) FILTER (WHERE n.nspname='public') public_tables,
       count(*) FILTER (WHERE n.nspname='auth') auth_tables,
       count(*) FILTER (WHERE relrowsecurity) rls_tables_both
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('public','auth') AND c.relkind IN ('r','p');
SELECT count(*) fks, count(*) FILTER (WHERE NOT convalidated) unvalidated
FROM pg_constraint WHERE connamespace IN ('public'::regnamespace,'auth'::regnamespace)
AND contype='f';
SELECT count(*) bad_indexes FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid
WHERE t.relnamespace IN ('public'::regnamespace,'auth'::regnamespace)
AND NOT (i.indisvalid AND i.indisready AND i.indislive);
SELECT count(*) user_table_triggers FROM pg_trigger g JOIN pg_class t ON t.oid=g.tgrelid
WHERE t.relnamespace IN ('public'::regnamespace,'auth'::regnamespace) AND NOT g.tgisinternal;
SELECT to_regprocedure('public.rls_auto_enable()') IS NOT NULL AS function_present,
       (SELECT count(*) FROM pg_event_trigger WHERE evtfoid=to_regprocedure('public.rls_auto_enable()')) AS registrations;
SELECT count(*) AS profiles_without_account FROM public."UserProfile" p
LEFT JOIN auth.users u ON u.id=p.id WHERE u.id IS NULL;
SELECT count(*) AS wrong_thread FROM public."Comment" r
JOIN public."Comment" p ON p.id=r."parentId" WHERE p."postId"<>r."postId";
ROLLBACK;
\q
~~~

| Check | Expected |
|---|---|
| Public / Auth tables | 9 / 27 |
| Prisma total / matching completed V1 migration | 1 / 1 |
| Valid public FKs / total FKs | 11 / 35 |
| Unvalidated FKs / bad indexes / wrong-thread replies | 0 / 0 / 0 |
| RLS-enabled public tables / both schemas | 9 / 25 |
| User-defined table triggers / RLS function present / event registrations | 0 / true / 0 |
| Orphan identities / missing profiles | 0 / 0 |
| Auth accounts / profiles / profiles without accounts | 2 / 3 / 1 seeded demo |
| Sites / ships / posts | 99 / 132 / 18 |
| Root comments / replies / tags / links / proposals | 10 / 10 / 6 / 6 / 0 |

The row counts are the earlier Phase A baseline, not measured snapshot counts. Investigate differences against writes before 22:23 UTC. No independent Auth identity count was recorded. Record the restored aggregate and compare with a trusted contemporaneous count if available. Do not assume one identity per account. A TABLE DATA entry alone cannot establish a row count.

### Why there are zero triggers

The backup helper counts ordinary TRIGGER entries in public and auth. A separate directory check found zero EVENT TRIGGER entries too. V1 defines no custom application table triggers. The V2 immutable username and two visit triggers are pending. PostgreSQL regenerates internal constraint triggers when restoring foreign keys.

The [schema filter](https://www.postgresql.org/docs/17/app-pgdump.html) includes public.rls_auto_enable() but omits its database-wide event registration. During Phase A that registration was enabled at ddl_command_end for CREATE TABLE, CREATE TABLE AS and SELECT INTO. Existing table RLS flags are separately archived. New tables in this scratch database will not receive that automatic protection. Do not enable the hook during this test. Before any real recovery, independently capture the exact registration name, owner, function, event, tag filters, enabled state, security settings and grants. Check the target for a provider-managed registration before planning any recreation.

### 4. Shut down even after a failed test

~~~powershell
& "$bin\pg_ctl.exe" -D $data -m fast -w stop
if ($LASTEXITCODE) { throw 'Do not delete anything until shutdown is confirmed.' }
~~~

After confirmed shutdown, keep the aggregate report. In Explorer remove only the recorded WarshipRehearsal-<GUID> scratch directory, including private logs, under the applicable secure disposal procedure. Preserve the separate original backup directory and encrypted independent copy. Reconnect networking after cleanup. The portable rehearsal tests recoverability of the selected database objects and data. It does not certify Supabase Auth sign-in, production ownership, role grants, automatic RLS, Storage or a full platform recovery.

## Recovery limits

The single [pg_dump](https://www.postgresql.org/docs/17/app-pgdump.html) archive includes accessible public and auth schema objects and data, Prisma history, ownership metadata, ACLs, functions, policies and ordinary table triggers. It does not guarantee global roles, role memberships, database-level event triggers, external dependencies, Storage binaries, managed Auth configuration, secrets or PITR. Separately document the automatic RLS event trigger, grants and provider configuration. Storage was empty at Phase A. Recheck before release.

The portable [pg_restore](https://www.postgresql.org/docs/17/app-pgrestore.html) rehearsal skips ownership and grants. Verify them separately in a compatible isolated environment with matching role names before claiming full recovery. Never replay managed auth DDL blindly into Supabase. On incidents stop writes, preserve newer changes, restore into isolation, reconcile Auth and application data and use a separately reviewed provider-compatible recovery plan. Keep the release blocked until recovery is demonstrated.
