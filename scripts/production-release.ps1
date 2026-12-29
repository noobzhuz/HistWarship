# Run in a fresh private Windows PowerShell process from a protected release checkout.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateSet('Preflight','Deploy','Verify')][string]$Phase,
    [Parameter(Mandatory)][ValidatePattern('\Aaws-[0-9]+-[a-z]{2}-[a-z]+-[0-9]+\.pooler\.supabase\.com\z')][string]$SessionHost,
    [string]$BackupCopy
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
if ((Get-Location).Path -ne $root) { throw 'Run from the release checkout root.' }
foreach ($dir in @($root,(Join-Path $root 'prisma'))) {
    if (Get-ChildItem -LiteralPath $dir -Force -Filter '.env*' | Where-Object Name -ne '.env.example') {
        throw 'Use an isolated checkout without dotenv files.'
    }
}
if (Get-ChildItem Env: | Where-Object Name -Match '^(PG|PRISMA_|NODE_OPTIONS$|VERCEL_ENV$|WARSHIP_|DATABASE_URL$|DIRECT_URL$|SHADOW_DATABASE_URL$|SUPABASE_|NEXT_PUBLIC_|AVATAR_STORAGE_)') {
    throw 'Start a clean process without environment overrides.'
}
$cli = Join-Path $root 'node_modules\prisma\build\index.js'
if (!(Test-Path -LiteralPath $cli -PathType Leaf)) { throw 'Install locked dependencies first.' }
& node --import tsx -e "require('./scripts/production-migrations.ts').checkMigrationFiles('prisma/migrations')"
if ($LASTEXITCODE) { throw 'Local migration verification failed.' }

if ($Phase -eq 'Deploy') {
    if (!$BackupCopy) { throw 'Provide the verified independent backup copy.' }
    & "$PSScriptRoot\production-backup.ps1" -VerifyDirectory $BackupCopy
    $answer = Read-Host 'After approval, backup rehearsal and preflight, type 20261228000100_community_moderation'
    if ($answer -cne '20261228000100_community_moderation') { throw 'Cancelled.' }
}

$project = 'ddsyfvmbxowseykvyozf'
$password = Read-Host "Database password for $project" -AsSecureString
if (!$password.Length) { throw 'Password required.' }
try {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
    try {
        $encoded = [Uri]::EscapeDataString([Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr))
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
    $prefix = 'postgresql://postgres.' + $project + ':' + $encoded + '@' + $SessionHost
    $env:DATABASE_URL = $prefix + ':6543/postgres?pgbouncer=true&sslmode=require'
    $env:DIRECT_URL = $prefix + ':5432/postgres?sslmode=require'
    $env:NEXT_PUBLIC_SITE_URL = 'https://warshipexplorer.com'
    $env:NEXT_PUBLIC_SUPABASE_URL = 'https://' + $project + '.supabase.co'
    $env:WARSHIP_PRODUCTION_MIGRATION = $project
    $config = './prisma.production.config.ts'
    if ($Phase -eq 'Preflight') {
        & node --import tsx scripts/check-production-history.ts before
        if ($LASTEXITCODE) { throw 'Preflight failed.' }
        return
    }
    if ($Phase -eq 'Deploy') {
        # The config runs the live five-entry check again before invoking the engine.
        & node $cli migrate deploy --config $config
        if ($LASTEXITCODE) { throw 'Migration stopped. Inspect history before any retry.' }
    }
    & node --import tsx scripts/check-production-history.ts after
    if ($LASTEXITCODE) { throw 'Postflight failed. Keep the previous app serving.' }
    & node $cli migrate status --config $config
    if ($LASTEXITCODE) { throw 'Unexpected final migration status.' }
} finally {
    $password.Dispose()
    $prefix = $encoded = $null
    foreach ($key in 'DATABASE_URL','DIRECT_URL','NEXT_PUBLIC_SITE_URL','NEXT_PUBLIC_SUPABASE_URL','WARSHIP_PRODUCTION_MIGRATION') {
        [Environment]::SetEnvironmentVariable($key,$null,'Process')
    }
}
