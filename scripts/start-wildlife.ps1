param(
  [switch]$Quick
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Port = 8000
$Python = Join-Path $Root ".venv-gpu\Scripts\python.exe"
$CloudflaredLocal = Join-Path $Root "cloudflared.exe"
$ServerOut = Join-Path $Root "server-gpu.log"
$ServerErr = Join-Path $Root "server-gpu.err.log"
$TunnelOut = Join-Path $Root "tunnel.log"
$TunnelErr = Join-Path $Root "tunnel.err.log"

if (-not (Test-Path -LiteralPath $Python)) { throw "Python GPU tidak ditemukan: $Python" }
if (Test-Path -LiteralPath $CloudflaredLocal) {
  $Cloudflared = $CloudflaredLocal
} else {
  $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
  if ($cmd) {
    $Cloudflared = $cmd.Source
  } else {
    throw "cloudflared tidak ditemukan di root proyek atau PATH. Pasang dengan: winget install Cloudflare.cloudflared"
  }
}

Write-Host "Membersihkan proses lama (jika ada)..."
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
$owners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($ownerPid in $owners) { Stop-Process -Id $ownerPid -Force -ErrorAction SilentlyContinue }
Start-Sleep -Seconds 1

$env:DEVICE = "cuda"
$env:HOST = "0.0.0.0"
$env:PORT = "$Port"
$env:APP_ENV = "development"

Write-Host "Menyalakan server GPU (uvicorn, DEVICE=cuda) di port $Port..."
$server = Start-Process -FilePath $Python -ArgumentList "-m","uvicorn","main:app","--host","0.0.0.0","--port","$Port" -WorkingDirectory $Root -RedirectStandardOutput $ServerOut -RedirectStandardError $ServerErr -WindowStyle Hidden -PassThru
Write-Host ("Server PID: " + $server.Id)

$healthy = $false
for ($i = 1; $i -le 60; $i++) {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/health" -UseBasicParsing -TimeoutSec 3
    if ($r.StatusCode -eq 200) { $healthy = $true; break }
  } catch { Start-Sleep -Seconds 2 }
}
if (-not $healthy) {
  Write-Host "Server gagal sehat. Log terakhir:"
  Get-Content $ServerErr -Tail 20 -ErrorAction SilentlyContinue
  throw "Health-check /api/health gagal dalam 120 detik."
}
Write-Host "Server sehat: http://127.0.0.1:$Port/api/health"

$TunnelConfig = Join-Path $env:USERPROFILE ".cloudflared\config.yml"
if (-not $Quick -and (Test-Path -LiteralPath $TunnelConfig)) {
  Write-Host "Menyalakan Cloudflare Named Tunnel (wildex.my.id)..."
  $tunnel = Start-Process -FilePath $Cloudflared -ArgumentList "tunnel","--config",$TunnelConfig,"run","wildex" -WorkingDirectory $Root -RedirectStandardOutput $TunnelOut -RedirectStandardError $TunnelErr -WindowStyle Hidden -PassThru
  Write-Host ("Tunnel PID: " + $tunnel.Id)
  Write-Host ""
  Write-Host "URL publik tetap: https://wildex.my.id"
  Write-Host "Tes dari HP: https://wildex.my.id/api/health"
} else {
  Write-Host "Menyalakan Cloudflare Quick Tunnel..."
  $tunnel = Start-Process -FilePath $Cloudflared -ArgumentList "tunnel","--url","http://localhost:$Port" -WorkingDirectory $Root -RedirectStandardOutput $TunnelOut -RedirectStandardError $TunnelErr -WindowStyle Hidden -PassThru
  Write-Host ("Tunnel PID: " + $tunnel.Id)

  $url = $null
  for ($i = 1; $i -le 15; $i++) {
    Start-Sleep -Seconds 2
    if (Test-Path -LiteralPath $TunnelErr) {
      $m = Select-String -Path $TunnelErr -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" -AllMatches | Select-Object -Last 1
      if ($m) { $url = $m.Matches[0].Value; break }
    }
  }
  if ($url) {
    Write-Host ""
    Write-Host "URL publik baru: $url"
    Write-Host "Tes dari HP: $url/api/health"
  } else {
    Write-Host "Tunnel jalan, tapi URL belum ter-parse. Lihat $TunnelErr"
  }
}
Write-Host "Alternatif Quick Tunnel: .\scripts\start-wildlife.ps1 -Quick"
Write-Host "Matikan dengan: .\scripts\stop-wildlife.ps1"
