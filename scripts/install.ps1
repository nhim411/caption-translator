<#
  Caption Translator - install / update script (Windows, no admin needed).

  Install (PowerShell):
    irm https://raw.githubusercontent.com/nhim411/caption-translator/main/scripts/install.ps1 | iex

  What it does:
    1. Downloads the latest GitHub release zip and checks it twice: the SHA-256 digest GitHub publishes, and an
       ECDSA signature made with the maintainer's offline key (public key below). Either failing = nothing installed.
    2. Unpacks it to %LOCALAPPDATA%\CaptionTranslator\extension (the folder you "Load unpacked" once in Chrome).
    3. Saves this script as update.ps1 and registers a daily scheduled task (current user) running it with -Update.
       The updater never replaces itself: a newer updater only arrives when you re-run the install command.
  After an update the extension shows "new version ready" - click it to reload.

  Options: -Update (quiet, only if newer)  -Force (reinstall)  -NoTask  -Uninstall  -Root <dir>
#>
[CmdletBinding()]
param(
  [switch]$Update,
  [switch]$Force,
  [switch]$NoTask,
  [switch]$Uninstall,
  [string]$Root = (Join-Path $env:LOCALAPPDATA 'CaptionTranslator')
)

$ErrorActionPreference = 'Stop'
$Repo = 'nhim411/caption-translator'
$TaskName = 'CaptionTranslatorUpdate'
# ECDSA P-256 public key (CNG EccPublicBlob) of the release signing key; see scripts/sign-release.ps1.
$ReleasePublicKey = 'RUNTMSAAAAA2ZD/m+dtQytMo/CHsLJlfxV47sl4xlMCPeUk8wPoTlc1LERoQfNYVrKirZ/H0PNgaVAOUQdjNt7S3sG9yYR1U'
$ExtDir = Join-Path $Root 'extension'
$BackupDir = Join-Path $Root 'extension.bak'
$Updater = Join-Path $Root 'update.ps1'
$LogFile = Join-Path $Root 'update.log'
$ExtFiles = @('manifest.json', 'panel.html', 'app.js', 'LICENSE', 'NOTICE')
$ApiHeaders = @{ 'User-Agent' = 'caption-translator-installer'; 'Accept' = 'application/vnd.github+json' }

[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

function Write-Log([string]$msg) {
  $line = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg
  if (-not $Update) { Write-Host $msg }
  try {
    New-Item -ItemType Directory -Force -Path $Root | Out-Null
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
  } catch { }
}

function Get-InstalledVersion {
  $mf = Join-Path $ExtDir 'manifest.json'
  if (-not (Test-Path -LiteralPath $mf)) { return $null }
  try { return [version]((Get-Content -LiteralPath $mf -Raw -Encoding UTF8 | ConvertFrom-Json).version) } catch { return $null }
}

function Get-LatestRelease {
  $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -Headers $ApiHeaders -TimeoutSec 30
  $asset = $rel.assets | Where-Object { $_.name -like 'caption-translator-*.zip' } | Select-Object -First 1
  if (-not $asset) { throw "Release $($rel.tag_name) has no caption-translator-*.zip asset." }
  $sigAsset = $rel.assets | Where-Object { $_.name -eq "$($asset.name).sig" } | Select-Object -First 1
  if (-not $sigAsset) { throw "Release $($rel.tag_name) is not signed ($($asset.name).sig missing); refusing to install." }
  if (-not ($asset.digest -match '^sha256:([0-9a-fA-F]{64})$')) { throw 'Release asset has no SHA-256 digest; refusing to install.' }
  [pscustomobject]@{
    Tag     = $rel.tag_name
    Version = [version]($rel.tag_name.TrimStart('v'))
    Url     = $asset.browser_download_url
    SigUrl  = $sigAsset.browser_download_url
    Sha256  = $Matches[1].ToLower()
  }
}

function Test-ReleaseSignature([byte[]]$bytes, [string]$sigBase64) {
  try {
    $pub = [Security.Cryptography.CngKey]::Import([Convert]::FromBase64String($ReleasePublicKey), [Security.Cryptography.CngKeyBlobFormat]::EccPublicBlob)
    $ecdsa = New-Object Security.Cryptography.ECDsaCng($pub)
    return $ecdsa.VerifyData($bytes, [Convert]::FromBase64String($sigBase64.Trim()))
  } catch {
    return $false
  }
}

function Assert-ZipEntries([string]$zip) {
  # Exactly the expected flat file names: no folders, no "..", nothing extra.
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $z = [IO.Compression.ZipFile]::OpenRead($zip)
  try {
    $names = @($z.Entries | ForEach-Object { $_.FullName }) | Sort-Object
    $want = @($ExtFiles) | Sort-Object
    if (($names -join '|') -ne ($want -join '|')) { throw "Unexpected zip contents: $($names -join ', ')" }
  } finally { $z.Dispose() }
}

function Copy-ExtFiles([string]$from, [string]$to) {
  New-Item -ItemType Directory -Force -Path $to | Out-Null
  # manifest.json last: Chrome only sees the new version once every other file is in place.
  foreach ($f in @($ExtFiles | Where-Object { $_ -ne 'manifest.json' }) + 'manifest.json') {
    $src = Join-Path $from $f
    if (Test-Path -LiteralPath $src) { Copy-Item -LiteralPath $src -Destination (Join-Path $to $f) -Force }
  }
}

function Install-Release($rel) {
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('ct-' + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Force -Path $tmp | Out-Null
  try {
    $zip = Join-Path $tmp 'ext.zip'
    Invoke-WebRequest -Uri $rel.Url -OutFile $zip -UseBasicParsing -TimeoutSec 120
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLower()
    if ($hash -ne $rel.Sha256) { throw "SHA-256 mismatch (expected $($rel.Sha256), got $hash). Download discarded." }
    $sig = (Invoke-WebRequest -Uri $rel.SigUrl -UseBasicParsing -TimeoutSec 30).Content
    if ($sig -is [byte[]]) { $sig = [Text.Encoding]::ASCII.GetString($sig) }
    if (-not (Test-ReleaseSignature ([IO.File]::ReadAllBytes($zip)) $sig)) { throw 'Signature check FAILED: this zip was not signed by the maintainer key. Nothing installed.' }
    Assert-ZipEntries $zip
    $unz = Join-Path $tmp 'x'
    Expand-Archive -LiteralPath $zip -DestinationPath $unz -Force
    $mfVer = [version]((Get-Content -LiteralPath (Join-Path $unz 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version)
    if ($mfVer -ne $rel.Version) { throw "manifest.json version $mfVer does not match release $($rel.Tag)." }

    $hadOld = Test-Path -LiteralPath (Join-Path $ExtDir 'manifest.json')
    if ($hadOld) {
      Remove-Item -Recurse -Force -LiteralPath $BackupDir -ErrorAction SilentlyContinue
      Copy-ExtFiles $ExtDir $BackupDir
    }
    try {
      Copy-ExtFiles $unz $ExtDir
    } catch {
      if ($hadOld) { Copy-ExtFiles $BackupDir $ExtDir; Write-Log 'Update failed midway; previous version restored.' }
      throw
    }
    # Marker read by the extension: tells it updates are handled by this script.
    $marker = @{ installer = 'install.ps1'; version = $rel.Version.ToString(); updatedAt = (Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json -Compress
    [IO.File]::WriteAllText((Join-Path $ExtDir 'install.json'), $marker, (New-Object Text.UTF8Encoding($false)))
  } finally {
    Remove-Item -Recurse -Force -LiteralPath $tmp -ErrorAction SilentlyContinue
  }
}

function Save-Updater($tag) {
  # Interactive runs only. Source: the file being run, else this release's script pinned by commit SHA.
  $text = $null
  if ($PSCommandPath -and (Test-Path -LiteralPath $PSCommandPath)) {
    if ((Resolve-Path -LiteralPath $PSCommandPath).Path -eq (Resolve-Path -LiteralPath $Updater -ErrorAction SilentlyContinue).Path) { return }
    $text = [IO.File]::ReadAllText($PSCommandPath)
  } else {
    try {
      $sha = (Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/commits/$tag" -Headers $ApiHeaders -TimeoutSec 30).sha
      if ($sha -notmatch '^[0-9a-f]{40}$') { throw "bad commit sha for $tag" }
      $resp = Invoke-WebRequest -Uri "https://raw.githubusercontent.com/$Repo/$sha/scripts/install.ps1" -UseBasicParsing -TimeoutSec 30
      $text = $resp.Content
      if ($text -is [byte[]]) { $text = [Text.Encoding]::UTF8.GetString($text) }
    } catch {
      Write-Log "Could not fetch updater script: $($_.Exception.Message)"
      return
    }
  }
  if ($text -notmatch [regex]::Escape($ReleasePublicKey)) { Write-Log 'Updater script uses a different signing key; not saved. Auto-update stays on the old updater.'; return }
  [IO.File]::WriteAllText($Updater, $text, (New-Object Text.UTF8Encoding($true)))
}

function Register-UpdateTask {
  if (-not (Test-Path -LiteralPath $Updater)) { Write-Log 'No updater script saved; auto-update not registered.'; return }
  try {
    $ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $taskArgs = "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$Updater`" -Update -Root `"$Root`""
    $action = New-ScheduledTaskAction -Execute $ps -Argument $taskArgs
    $trigger = New-ScheduledTaskTrigger -Daily -At '09:30'
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description 'Caption Translator: download signed updates daily' -Force | Out-Null
    Write-Log "Daily auto-update task '$TaskName' registered (09:30, or at next logon if missed)."
  } catch {
    Write-Log "Could not register scheduled task: $($_.Exception.Message)"
  }
}

function Uninstall-All {
  try { Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction Stop } catch { }
  Remove-Item -Recurse -Force -LiteralPath $Root -ErrorAction SilentlyContinue
  Write-Host "Removed $Root and the scheduled task."
  Write-Host 'Now remove the extension in chrome://extensions (Remove button).'
}

if ($Uninstall) { Uninstall-All; return }

try {
  $installed = Get-InstalledVersion
  $rel = Get-LatestRelease
  if ($installed -and $installed -ge $rel.Version -and -not $Force) {
    Write-Log "Up to date ($installed)."
    if (-not $Update) { Save-Updater $rel.Tag; if (-not $NoTask) { Register-UpdateTask } }
    return
  }
  Write-Log ('Installing {0} (was {1})...' -f $rel.Tag, $(if ($installed) { $installed } else { 'none' }))
  Install-Release $rel
  Write-Log "Installed $($rel.Tag) to $ExtDir"
  if ($Update) { return }
  Save-Updater $rel.Tag
  if (-not $NoTask) { Register-UpdateTask }
  if (-not $installed) {
    try { Set-Clipboard -Value $ExtDir } catch { }
    Write-Host ''
    Write-Host 'One-time setup in Chrome:'
    Write-Host '  1. Open chrome://extensions  (paste it in the address bar)'
    Write-Host '  2. Turn on "Developer mode" (top right)'
    Write-Host '  3. Click "Load unpacked" and choose this folder (already copied to clipboard):'
    Write-Host "     $ExtDir"
    Write-Host 'Updates then arrive automatically; the extension asks you to reload when one is ready.'
  } else {
    Write-Host 'Open the extension and click "Reload" in its update notice (or reload it in chrome://extensions).'
  }
} catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  if (-not $Update) { throw }
  exit 1
}
