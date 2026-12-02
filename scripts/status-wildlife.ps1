$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $PSScriptRoot
$Port = 8000

$cloud = Get-Process cloudflared -ErrorAction SilentlyContinue
if ($cloud) { Write-Host ("cloudflared: JALAN (PID " + (($cloud | Select-Object -ExpandProperty Id) -join ", ") + ")") } else { Write-Host "cloudflared: MATI" }

$listen = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($listen) { Write-Host ("Server port ${Port}: LISTEN (PID " + (($listen | Select-Object -ExpandProperty OwningProcess) -join ", ") + ")") } else { Write-Host "Server port ${Port}: MATI" }

try {
  $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/health" -UseBasicParsing -TimeoutSec 3
  Write-Host ("Health /api/health: " + $r.StatusCode)
} catch { Write-Host "Health /api/health: GAGAL ($($_.Exception.Message))" }

$tunnelConfig = Join-Path $env:USERPROFILE ".cloudflared\config.yml"
if (Test-Path -LiteralPath $tunnelConfig) {
  Write-Host "URL tunnel tetap: https://wildex.my.id"
} else {
  $tunnelErr = Join-Path $Root "tunnel.err.log"
  if (Test-Path -LiteralPath $tunnelErr) {
    $m = Select-String -Path $tunnelErr -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" -AllMatches | Select-Object -Last 1
    if ($m) { Write-Host ("URL tunnel terakhir: " + $m.Matches[0].Value) }
  }
}

if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
  Write-Host ""
  nvidia-smi --query-gpu=name,memory.used,memory.total --format=csv
}
