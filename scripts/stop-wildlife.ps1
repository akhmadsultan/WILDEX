$ErrorActionPreference = "Continue"
$Port = 8000

$cloud = Get-Process cloudflared -ErrorAction SilentlyContinue
if ($cloud) { $cloud | Stop-Process -Force; Write-Host "cloudflared dihentikan." } else { Write-Host "cloudflared tidak berjalan." }

$owners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
if ($owners) {
  foreach ($ownerPid in $owners) { Stop-Process -Id $ownerPid -Force -ErrorAction SilentlyContinue }
  Write-Host "Proses pemilik port $Port dihentikan: $($owners -join ', ')"
} else {
  Write-Host "Tidak ada server di port $Port."
}

Start-Sleep -Seconds 1
$still = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($still) { Write-Host "Port $Port masih terbuka!" } else { Write-Host "Port $Port tertutup. Semua OFF." }
