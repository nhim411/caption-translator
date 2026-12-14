<#
  Sign a release zip for scripts/install.ps1 (maintainer only).

  The private key is an ECDSA P-256 key in the current user's Windows key store (CNG, non-exportable),
  so it never touches GitHub. install.ps1 embeds the matching public key and refuses unsigned zips.

    powershell -File scripts/sign-release.ps1 -Init            # once: create key, print public key for install.ps1
    powershell -File scripts/sign-release.ps1 -Zip <file.zip>  # writes <file.zip>.sig (base64), verifies it

  Lost key (new PC / reinstall): run -Init again, put the new public key in install.ps1, and tell users to
  re-run the install command (old installs keep refusing zips signed with the new key).
#>
param(
  [switch]$Init,
  [string]$Zip
)
$ErrorActionPreference = 'Stop'
$KeyName = 'CaptionTranslatorRelease'

function Open-SigningKey {
  if (-not [Security.Cryptography.CngKey]::Exists($KeyName)) { throw "Key '$KeyName' not found. Run with -Init first." }
  [Security.Cryptography.CngKey]::Open($KeyName)
}

function Get-PublicKeyBase64($key) {
  [Convert]::ToBase64String($key.Export([Security.Cryptography.CngKeyBlobFormat]::EccPublicBlob))
}

if ($Init) {
  if ([Security.Cryptography.CngKey]::Exists($KeyName)) {
    Write-Host "Key '$KeyName' already exists."
    $key = Open-SigningKey
  } else {
    $p = New-Object Security.Cryptography.CngKeyCreationParameters
    $p.ExportPolicy = [Security.Cryptography.CngExportPolicies]::None
    $p.KeyUsage = [Security.Cryptography.CngKeyUsages]::Signing
    $key = [Security.Cryptography.CngKey]::Create([Security.Cryptography.CngAlgorithm]::ECDsaP256, $KeyName, $p)
    Write-Host "Created key '$KeyName' (current user, non-exportable)."
  }
  Write-Host "Public key for install.ps1 (`$ReleasePublicKey):"
  Write-Output (Get-PublicKeyBase64 $key)
  return
}

if (-not $Zip) { throw 'Pass -Init or -Zip <file.zip>.' }
$zipPath = (Resolve-Path $Zip).Path
$bytes = [IO.File]::ReadAllBytes($zipPath)
$key = Open-SigningKey
$sig = (New-Object Security.Cryptography.ECDsaCng($key)).SignData($bytes)
$pub = [Security.Cryptography.CngKey]::Import($key.Export([Security.Cryptography.CngKeyBlobFormat]::EccPublicBlob), [Security.Cryptography.CngKeyBlobFormat]::EccPublicBlob)
if (-not (New-Object Security.Cryptography.ECDsaCng($pub)).VerifyData($bytes, $sig)) { throw 'Self-check failed: signature does not verify.' }
[IO.File]::WriteAllText("$zipPath.sig", [Convert]::ToBase64String($sig), (New-Object Text.UTF8Encoding($false)))
Write-Host "Signed: $zipPath.sig"
