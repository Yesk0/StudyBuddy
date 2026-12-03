<#
  Opens the locally running StudyBuddy (docker compose, port 8080) to the internet through a
  free SSH tunnel (serveo.net) and prints the public address. No account needed.

    .\scripts\public-tunnel.ps1          start (or show the running tunnel)
    .\scripts\public-tunnel.ps1 -Stop    close it

  The tunnel stays up while this computer is on and online. The address can change after a
  restart. First-time visitors see a one-click warning page of the tunnel service.
#>
param([switch]$Stop)

$dir = Join-Path $env:USERPROFILE 'studybuddy-tunnel'
$pidFile = Join-Path $dir 'tunnel.pid'
$out = Join-Path $dir 'tunnel.out'
$err = Join-Path $dir 'tunnel.err'
$address = '(https://[a-z0-9.-]+serveousercontent\.com)'

function Get-Running {
    if (Test-Path $pidFile) { Get-Process -Id (Get-Content $pidFile) -ErrorAction SilentlyContinue }
}

if ($Stop) {
    Get-Running | Stop-Process -Force
    Write-Host 'Tunnel closed.'
    return
}

New-Item -ItemType Directory -Force $dir | Out-Null
if (-not (Get-Running)) {
    Remove-Item $out, $err -ErrorAction SilentlyContinue
    $arguments = '-T', '-o', 'ServerAliveInterval=30', '-o', 'ExitOnForwardFailure=yes',
        '-o', 'StrictHostKeyChecking=accept-new', '-R', '80:localhost:8080', 'serveo.net'
    $process = Start-Process -FilePath (Get-Command ssh).Source -ArgumentList $arguments `
        -PassThru -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err
    Set-Content $pidFile $process.Id
}

for ($i = 0; $i -lt 30; $i++) {
    $text = ((Get-Content $out -ErrorAction SilentlyContinue) + (Get-Content $err -ErrorAction SilentlyContinue)) -join "`n"
    if ($text -match $address) {
        Write-Host "Public address: $($Matches[1])"
        return
    }
    Start-Sleep -Seconds 2
}
Write-Error 'The tunnel did not start. Is docker compose running (http://localhost:8080)?'
