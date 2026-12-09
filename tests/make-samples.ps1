# Generate 16 kHz mono 16-bit PCM WAV speech samples with Windows built-in TTS (System.Speech).
# Usage: powershell -ExecutionPolicy Bypass -File tests/make-samples.ps1
Add-Type -AssemblyName System.Speech
$outDir = Join-Path $PSScriptRoot 'samples'
New-Item -ItemType Directory -Force $outDir | Out-Null

$samples = @{
  'en-meeting' = 'Good morning everyone. The release is scheduled for March fifteenth, and we still need to fix three critical bugs in the payment module before then.'
  'en-numbers' = 'Our revenue grew by twelve point five percent to four point two million dollars in the third quarter of twenty twenty six.'
  'en-tech'    = 'Please restart the Kubernetes pod, then check the API gateway logs for any timeout errors from the authentication service.'
}

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
foreach ($name in $samples.Keys) {
  $path = Join-Path $outDir "$name.wav"
  $synth.SetOutputToWaveFile($path, $fmt)
  $synth.Speak($samples[$name])
  $synth.SetOutputToNull()
  Set-Content -Encoding utf8 -Path (Join-Path $outDir "$name.txt") -Value $samples[$name]
  Write-Output "wrote $path"
}
$synth.Dispose()
