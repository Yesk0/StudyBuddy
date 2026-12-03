<#
  Starts StudyBuddy on this computer (docker compose) if it is not running yet, and opens it to
  the internet through a free SSH tunnel (serveo.net). Prints the public address.

    .\scripts\public-tunnel.ps1                    start everything, print the address
    .\scripts\public-tunnel.ps1 -Name my-name      use the name you created in https://console.serveo.net
    .\scripts\public-tunnel.ps1 -Stop              close the tunnel (docker keeps running)

  The tunnel itself only forwards traffic to http://localhost:8080; the database, backend and
  frontend are the docker compose containers. See README, "Run on your own computer".
#>
param(
    [string]$Name = 'studybuddy',
    [switch]$Stop
)

$repo = Split-Path -Parent $PSScriptRoot
$dir = Join-Path $env:USERPROFILE 'studybuddy-tunnel'
$pidFile = Join-Path $dir 'tunnel.pid'
$out = Join-Path $dir 'tunnel.out'
$err = Join-Path $dir 'tunnel.err'
$key = Join-Path $env:USERPROFILE '.ssh\serveo_studybuddy'
$address = '(https://[a-z0-9.-]+serveousercontent\.com)'

function Get-Running {
    if (Test-Path $pidFile) { Get-Process -Id (Get-Content $pidFile) -ErrorAction SilentlyContinue }
}

function Test-Site {
    try { (Invoke-RestMethod 'http://localhost:8080/api/health' -TimeoutSec 5).status -eq 'ok' } catch { $false }
}

if ($Stop) {
    Get-Running | Stop-Process -Force
    Write-Host 'Tunnel closed. The site still runs on http://localhost:8080 (docker compose down stops it).'
    return
}

# 1. The application itself: database, backend, frontend and mail catcher.
if (-not (Test-Site)) {
    Write-Host 'Starting StudyBuddy (docker compose up -d)...'
    Push-Location $repo
    docker compose up -d
    Pop-Location
    for ($i = 0; $i -lt 60 -and -not (Test-Site); $i++) { Start-Sleep -Seconds 2 }
    if (-not (Test-Site)) {
        Write-Error 'StudyBuddy did not start. Is Docker Desktop running? Check: docker compose ps'
        return
    }
}
Write-Host 'StudyBuddy is running on http://localhost:8080'

# 2. The tunnel to it.
New-Item -ItemType Directory -Force $dir | Out-Null
if (-not (Get-Running)) {
    Remove-Item $out, $err -ErrorAction SilentlyContinue
    $arguments = @('-T', '-o', 'ServerAliveInterval=30', '-o', 'ExitOnForwardFailure=yes',
        '-o', 'StrictHostKeyChecking=accept-new')
    if (Test-Path $key) {
        $host_ = if ($Name -match '\.') { $Name } else { "$Name.serveousercontent.com" }
        # A registered key lets serveo give the address a fixed name; without registration
        # serveo still opens the tunnel, just with a random name.
        $arguments += @('-i', $key, '-o', 'IdentitiesOnly=yes', '-R', "${host_}:80:localhost:8080")
    } else {
        $arguments += @('-R', '80:localhost:8080')
    }
    $arguments += 'serveo.net'
    $process = Start-Process -FilePath (Get-Command ssh).Source -ArgumentList $arguments `
        -PassThru -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err
    Set-Content $pidFile $process.Id
}

for ($i = 0; $i -lt 30; $i++) {
    $text = ((Get-Content $out -ErrorAction SilentlyContinue) + (Get-Content $err -ErrorAction SilentlyContinue)) -join "`n"
    if ($text -match $address) {
        Write-Host "Public address: $($Matches[1])"
        if ($text -match 'register your SSH public key' -and $text -match '(https://console\.serveo\.net/ssh/keys\S+)') {
            Write-Host 'The name is not reserved yet. Open this link once and sign in with Google or GitHub:'
            Write-Host $Matches[1]
            Write-Host 'Then run the script again (-Stop first).'
        }
        return
    }
    Start-Sleep -Seconds 2
}
Write-Error 'The tunnel did not start. Check your internet connection and try again.'
