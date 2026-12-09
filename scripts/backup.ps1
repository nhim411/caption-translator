# Snapshot the extension: git commit + tag, and a zip copy outside the repo (in ..\backups).
# Usage: powershell -ExecutionPolicy Bypass -File scripts/backup.ps1 [-Message "note"]
param([string]$Message = 'snapshot')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$tag = "backup-$stamp"

git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) { git commit -q -m "chore: $Message ($stamp)" }
git tag $tag
Write-Output "git tag: $tag  (rollback: git reset --hard $tag)"

$backupDir = Join-Path (Split-Path $root -Parent) 'backups'
New-Item -ItemType Directory -Force $backupDir | Out-Null
$zip = Join-Path $backupDir "caption-translator-$stamp.zip"
Compress-Archive -Path manifest.json, panel.html, app.js, README.md -DestinationPath $zip
Write-Output "zip: $zip"
