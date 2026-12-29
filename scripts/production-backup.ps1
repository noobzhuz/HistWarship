# Windows PowerShell 5.1+. Run interactively, without transcription.
[CmdletBinding(DefaultParameterSetName='Tools')]
param(
    [string] $Bin = 'C:\Program Files\PostgreSQL\17\bin',
    [Parameter(Mandatory,ParameterSetName='Backup')]
    [ValidatePattern('^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$')]
    [string] $SessionHost,
    [Parameter(Mandatory,ParameterSetName='Check')]
    [string] $VerifyDirectory
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$dump = Join-Path $Bin 'pg_dump.exe'
$restore = Join-Path $Bin 'pg_restore.exe'
$versions = foreach ($exe in @($dump,$restore,(Join-Path $Bin 'psql.exe'))) {
    if (!(Test-Path -LiteralPath $exe -PathType Leaf)) { throw "Missing $exe" }
    $line = & $exe --version
    if ($LASTEXITCODE -ne 0 -or $line -notmatch 'PostgreSQL\) (\d+)\.(\d+)') {
        throw 'Cannot identify PostgreSQL client version.'
    }
    if ([int]$Matches[1] -lt 17) { throw 'PostgreSQL 17 or newer is required.' }
    $Matches[0]
}
if (@($versions | Sort-Object -Unique).Count -ne 1) { throw 'Use one matching client installation.' }
if ($PSCmdlet.ParameterSetName -eq 'Tools') { Write-Output 'Client versions OK. No connection attempted.'; return }

function Test-ReleaseArchive([string]$File) {
    $toc = & $restore --list $File 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'Unreadable archive directory.' }
    $entries = $toc -join [Environment]::NewLine
    foreach ($table in @('public UserProfile','public Ship','public MuseumSite','public Post',
        'public Comment','public PostTag','public _PostToPostTag','public EditProposal',
        'public PersonalCollection','public ShipIntent','public SiteIntent','public Visit','public VisitShip',
        'public _prisma_migrations','auth users','auth identities')) {
        foreach ($kind in @('TABLE','TABLE DATA')) {
            if (!$entries.Contains(" $kind $table ")) { throw "Missing $kind $table" }
        }
    }
    if ($entries.Contains(' TABLE public ModerationAction ')) { throw 'Expected the pre-moderation backup.' }
    foreach ($entry in @(' TRIGGER public UserProfile UserProfile_username_immutable ',
        ' TRIGGER public Visit Visit_origin ', ' TRIGGER public VisitShip VisitShip_association ',
        ' FUNCTION public rls_auto_enable(', ' ACL public TABLE ', ' FK CONSTRAINT public ')) {
        if (!$entries.Contains($entry)) { throw "Missing expected archive metadata $entry" }
    }
    # Windows null device. No database target and no SQL to the console.
    & $restore --exit-on-error --file=NUL $File 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'Full archive extraction failed.' }
    Write-Output ('Schema trigger entries: ' + @($toc | Where-Object { $_ -match ' TRIGGER (public|auth) ' }).Count)
}

if ($PSCmdlet.ParameterSetName -eq 'Check') {
    $file = Join-Path $VerifyDirectory 'release.dump'
    $expected = (Get-Content -Raw -LiteralPath "$file.sha256").Trim()
    if ($expected -notmatch '^[a-fA-F0-9]{64}$' -or
        (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $expected) {
        throw 'SHA-256 mismatch.'
    }
    Test-ReleaseArchive $file
    Write-Output 'Checksum and extraction passed. Restore rehearsal still required.'
    return
}

if ($PSVersionTable.PSEdition -ne 'Desktop') { throw 'Run backup with Windows PowerShell 5.1 (powershell.exe).' }
$root = [Environment]::GetFolderPath('LocalApplicationData')
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\') + '\'
if (!$root -or !$root.StartsWith('C:\',[StringComparison]::OrdinalIgnoreCase) -or
    ($root + '\').StartsWith($repo,[StringComparison]::OrdinalIgnoreCase)) {
    throw 'Expected local C: user storage outside the checkout.'
}
$dir = Join-Path $root ('WarshipExplorer-backup-' + [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssZ'))
$acl = New-Object System.Security.AccessControl.DirectorySecurity
$acl.SetAccessRuleProtection($true,$false)
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
    $sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
if (Test-Path -LiteralPath $dir) { throw 'Backup directory already exists.' }
$null = [IO.Directory]::CreateDirectory($dir,$acl)
$file = Join-Path $dir 'release.dump'
$partial = "$file.partial"
$old = @{}
try {
    # Prevent inherited service files, hostaddr and libpq options redirecting the connection.
    foreach ($item in @(Get-ChildItem Env:PG*)) {
        $old[$item.Name] = $item.Value
        [Environment]::SetEnvironmentVariable($item.Name,$null,'Process')
    }
    $env:PGSSLMODE = 'require'
    $env:PGGSSENCMODE = 'disable'
    $env:PGCONNECT_TIMEOUT = '15'
    $env:PGOPTIONS = '-c default_transaction_read_only=on'
    $psql = Join-Path $Bin 'psql.exe'
    $baseline = Join-Path $PSScriptRoot 'release-v202-baseline.sql'
    $check = & $psql -X -qAt -v ON_ERROR_STOP=1 --host $SessionHost --port 5432 --dbname postgres --username postgres.ddsyfvmbxowseykvyozf --password --file $baseline
    if ($LASTEXITCODE -ne 0 -or $check -cne 'V202_BASELINE_OK') { throw 'Expected the five verified production migrations before backup.' }
    $argsDump = @('--host',$SessionHost,'--port','5432','--dbname','postgres',
        '--username','postgres.ddsyfvmbxowseykvyozf','--password','--format=custom',
        '--schema=public','--schema=auth','--lock-wait-timeout=15s','--file',$partial)
    Write-Output "Private backup directory $dir"
    & $dump @argsDump
    if ($LASTEXITCODE -ne 0) { throw 'Dump failed. Do not use the partial file.' }
    Test-ReleaseArchive $partial
    $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $partial).Hash
    [IO.File]::Move($partial,$file)
    [IO.File]::WriteAllText("$file.sha256",$hash)
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash -ne $hash) { throw 'Checksum mismatch.' }
    Write-Output 'Archive checked. Isolated restore still required.'
} finally {
    foreach ($key in @('PGSSLMODE','PGGSSENCMODE','PGCONNECT_TIMEOUT','PGOPTIONS')) {
        [Environment]::SetEnvironmentVariable($key,$null,'Process')
    }
    foreach ($key in $old.Keys) { [Environment]::SetEnvironmentVariable($key,$old[$key],'Process') }
}
