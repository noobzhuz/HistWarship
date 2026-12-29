# Windows PowerShell. Run in a new STA process on a trusted desktop.
# No environment files, network operations or command-line secret arguments.
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if ([Threading.Thread]::CurrentThread.GetApartmentState() -ne 'STA') {
    throw 'Run powershell.exe with -STA.'
}
Add-Type -AssemblyName System.Windows.Forms
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$value = $null
$copied = $false
$payload = New-Object System.Windows.Forms.DataObject
$marker = [IO.MemoryStream]::new([byte[]](1,0,0,0))
try {
    $rng.GetBytes($bytes)
    $value = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    if ($value -cnotmatch '\A[0-9a-f]{64}\z') { throw 'Unexpected format.' }
    $payload.SetData('ExcludeClipboardContentFromMonitorProcessing', $false, $marker)
    $payload.SetText($value, [Windows.Forms.TextDataFormat]::UnicodeText)
    [Windows.Forms.Clipboard]::SetDataObject($payload, $true, 5, 100)
    $copied = $true
    if ([Windows.Forms.Clipboard]::GetText() -cne $value) { throw 'Clipboard unavailable.' }
    Write-Host 'Paste once into the Production AUTH_FLOW_SECRET field. Clipboard expires here in 90 seconds.'
    Start-Sleep -Seconds 90
} catch {
    throw 'Could not complete the copy. Clear the clipboard privately before retrying.'
} finally {
    try {
        if ($copied -and [Windows.Forms.Clipboard]::GetText() -ceq $value) {
            [Windows.Forms.Clipboard]::Clear()
        }
    } catch {
        Write-Warning 'Clipboard cleanup failed. Clear it manually now.'
    } finally {
        [Array]::Clear($bytes, 0, $bytes.Length)
        $rng.Dispose()
        $marker.Dispose()
        $payload = $null
        $value = $null
    }
}
