# V2.0.2 production release procedure

> [Release context](V2_RELEASE.md) · The pending migration, baseline and role checks below are historical.

**Status on December 28, 2026.** The read-only production preflight passed for the moderation migration. Backup, independent copy, restore rehearsal, migration, deployment and role assignment have not occurred in this procedure. The connector later failed OAuth refresh on an additional read-only check. Refresh the preflight in the release window. Treat each live phase as a separate authorization. Never paste credentials into commands, output or chat.

## Recorded preflight

The read-only supabase-prod connector reported PostgreSQL 17.6, database postgres and schema public. All 254 sampled project log entries contained ddsyfvmbxowseykvyozf, none contained the development reference. Independently check the dashboard reference and poolers immediately before execution.

- Final verification passed 281 offline tests with four opt-in skips, TypeScript, Prisma validation, optimized build and ESLint with three existing warnings. Chrome fixtures used the compiled CSS on desktop and emulated mobile. White destructive confirmation text measured 6.42:1 on #c10007 and 8.36:1 on hover #9f0712. Both exceed the [WCAG AA text minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Six SQL files are pinned. The [exact production checksums](../scripts/release-v202-baseline.sql) match the five completed rows, one step each and no rolled back entries. Init used LF and migrations two through five used CRLF. Local SQL is verified against the reviewed normalized SHA-256 pins. Only `20261228000100_community_moderation` is pending. The new recorded checksum must match the release checkout bytes. Keep that checkout unchanged through verification.
- All 14 public tables are owned by postgres with RLS enabled and no policies. Both browser roles have zero effective table or column rights and no schema creation, inherited, role switching or RLS bypass privileges. No public views. Only the existing RLS event trigger function is executable by browser roles. No postgres default table grants to browser roles. Storage objects and buckets have RLS and no policies. One avatar object, no missing managed avatars.
- 21 validated application FKs, zero orphans, malformed replies or invalid indexes. The required PKs, types, enum labels and postgres privileges exist. No conflicting moderation table, indexes, sequence, type or function. The migration requires brief locks on referenced tables. Keep the previous build serving and avoid concurrent DDL.
- 4 Auth users, 4 identities, 4 USER profiles, 3 linked pairs. The known seeded demo profile lacks an Auth row. One confirmed Auth user has an identity, no prior sign-in and no profile. Review the exception privately before release. No automatic repair or promotion. Zero orphan identities, administrators or moderators.
- 18 posts (3 published, 15 deleted), 20 comments including 10 replies (15 published, 5 deleted), zero HIDDEN. 99 sites, 132 ships, 6 tags, 6 links. No proposals, collections, intents or visits. Refresh counts before backup. Explain differences before proceeding.

## 1. Prepare an isolated release checkout

Follow [the release runbook](V2_RELEASE.md) for approvals, protected checkout, environment separation, Storage preservation and rollback. Use a private Windows PowerShell 5.1 console without transcription on an encrypted, non-synced disk. Run from the root of the clean approved release copy with no dotenv files except .env.example. Use Node 22+ with the locked dependencies and PostgreSQL 17 clients. Confirm both pooler modes use the same dashboard hostname, transaction port 6543 and session port 5432. If different, stop for review. Use the raw DB password only at hidden prompts. RemoteSigned below is process-scoped. Do not bypass organizational restrictions.

~~~powershell
$ErrorActionPreference = 'Stop'
$ps = @('-NoProfile','-ExecutionPolicy','RemoteSigned','-File')
$pooler = Read-Host 'Session pooler hostname for ddsyfvmbxowseykvyozf only'
npm.cmd ci
if ($LASTEXITCODE) { throw 'Dependency install failed' }
npm.cmd run prisma:generate
if ($LASTEXITCODE) { throw 'Prisma generation failed' }
npm.cmd run test:release
if ($LASTEXITCODE) { throw 'Release checks failed' }
powershell.exe @ps .\scripts\production-backup.ps1
if ($LASTEXITCODE) { throw 'Client check failed' }
~~~

## 2. Authorized preflight and backup

Refresh the [aggregate checks](../scripts/release-v202-integrity.sql) using read-only production access. Record the output privately. Investigate changes to grants, roles, hidden counts or identity mapping. Freeze changes during backup and migration. Preserve Storage files separately using the approved private process. The database archive includes public and auth only. The backup procedure reads the exact baseline before starting pg_dump, so expect two password prompts for that step. No connection strings go on the command line.

~~~powershell
powershell.exe @ps .\scripts\production-release.ps1 -Phase Preflight -SessionHost $pooler
if ($LASTEXITCODE) { throw 'Stop before backup' }
powershell.exe @ps .\scripts\production-backup.ps1 -SessionHost $pooler
if ($LASTEXITCODE) { throw 'Backup failed' }
~~~

Require only the moderation migration pending. Record the printed private backup directory. Use an empty, existing private directory on a separate encrypted offline volume for the copy. Preserve the digest independently and record owner, retention and UTC time. Do not use a partial archive.

~~~powershell
$source = Read-Host 'Absolute backup directory printed by the script'
$copy = Read-Host 'Absolute empty private directory on separate encrypted storage'
if (!(Test-Path -LiteralPath $copy -PathType Container) -or (Get-ChildItem -LiteralPath $copy -Force)) { throw 'Expected empty directory' }
$digest = (Get-FileHash -LiteralPath (Join-Path $source 'release.dump') -Algorithm SHA256).Hash
Write-Output $digest
foreach ($name in 'release.dump','release.dump.sha256') {
    Copy-Item -LiteralPath (Join-Path $source $name) -Destination $copy -ErrorAction Stop
}
powershell.exe @ps .\scripts\production-backup.ps1 -VerifyDirectory $copy
if ($LASTEXITCODE -or (Get-FileHash -LiteralPath (Join-Path $copy 'release.dump') -Algorithm SHA256).Hash -ne $digest) { throw 'Copy failed verification' }
~~~

## 3. Mandatory offline recovery rehearsal

Disconnect networking. Follow [Windows restore steps 1 and 2](V2_WINDOWS_BACKUP.md#1-check-paths-and-start-an-empty-server) with the verified new copy. The commands below replace the historical step 3. Use the same rehearsal shell in the release root. The instance check protects against accidental use of an existing cluster. Run [shutdown step 4](V2_WINDOWS_BACKUP.md#4-shut-down-even-after-a-failed-test) even on failure.

~~~powershell
Assert-RehearsalInstance warship_rehearsal
& "$bin\psql.exe" @target -X -qAt -v ON_ERROR_STOP=1 -d warship_rehearsal -f .\scripts\release-v202-baseline.sql
if ($LASTEXITCODE) { throw 'Baseline query failed' }
# Stop unless the result is exactly V202_BASELINE_OK.
& "$bin\psql.exe" @target -X -v ON_ERROR_STOP=1 -P pager=off -d warship_rehearsal -f .\scripts\release-v202-integrity.sql
if ($LASTEXITCODE) { throw 'Integrity query failed' }
~~~

Match the complete pre-backup aggregate report, including 14 RLS public tables, 21 valid application FKs, three enabled application triggers and zero orphaned application links. A portable restore skips ownership and ACLs. Verify production privileges independently. Do not proceed on a mismatch or incomplete rehearsal.

## 4. Only after separate migration approval

Reconnect using the same reviewed checkout. Reconfirm the target and backup digest. Run these commands individually. The Deploy phase verifies the archive again, requires the exact migration name at the interactive prompt and checks live history again inside the protected Prisma config. It runs only the database migration and postflight. It does not deploy the website.

~~~powershell
$ps = @('-NoProfile','-ExecutionPolicy','RemoteSigned','-File')
$pooler = Read-Host 'Verified session pooler hostname for ddsyfvmbxowseykvyozf'
$copy = Read-Host 'Absolute directory of the rehearsed independent backup'
powershell.exe @ps .\scripts\production-release.ps1 -Phase Preflight -SessionHost $pooler
if ($LASTEXITCODE) { throw 'Stop before migration' }
~~~

~~~powershell
powershell.exe @ps .\scripts\production-release.ps1 -Phase Deploy -SessionHost $pooler -BackupCopy $copy
if ($LASTEXITCODE) { throw 'Stop and inspect history. Do not retry automatically.' }
~~~

For an independent read-only postflight before any moderation activity, use the following.

~~~powershell
powershell.exe @ps .\scripts\production-release.ps1 -Phase Verify -SessionHost $pooler
if ($LASTEXITCODE) { throw 'Keep previous application serving' }
~~~

Require six completed checksum matches, no pending migration, 15 protected public tables, 24 validated application FKs, four enabled application triggers, intact original counts and an empty audit table. Recheck the [moderation protections](V2_MODERATION.md) and application-role access. Stop on any discrepancy. Never reset, reseed, modify recorded checksums, resolve failures automatically, or drop the audit table. Keep deployment and owner promotion separate.
