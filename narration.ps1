# Run from the repository root in PowerShell on Windows. Uses a local stock voice.
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Add-Type -AssemblyName System.Speech
$folder = New-Item -ItemType Directory -Path "private/narration" -Force
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Female,
    [System.Speech.Synthesis.VoiceAge]::Adult, 0, [cultureinfo]'en-US')
$inputs = @()
$filters = @()
$labels = ''
$index = 0
try {
  foreach ($cue in ((Get-Content -Raw submission/captions.srt).Trim() -split '\r?\n\r?\n')) {
    $lines = $cue -split '\r?\n'
    $times = $lines[1].Replace(',', '.') -split ' --> '
    $start = [timespan]::Parse($times[0]).TotalMilliseconds
    $end = [timespan]::Parse($times[1]).TotalMilliseconds
    $speech = ($lines[2..($lines.Count - 1)] -join ' ').Replace('RecoverIQ', 'Recover I Q')
    $file = Join-Path $folder.FullName "cue-$index.wav"
    $synth.SetOutputToWaveFile($file)
    $synth.Speak($speech)
    $synth.SetOutputToNull()
    $duration = [double](ffprobe -v error -show_entries format=duration -of csv=p=0 $file)
    if ($duration -lt 0.5) { throw "Empty cue $index" }
    $speed = [Math]::Max(0.93, $duration * 1000 / ($end - $start - 250))
    if ($speed -gt 1.6) { throw "Narration too long for cue $index" }
    $tempo = $speed.ToString('0.000', [cultureinfo]::InvariantCulture)
    $inputs += @('-i', $file)
    $filters += "[${index}:a]atempo=$tempo,adelay=${start}:all=1[c$index]"
    $labels += "[c$index]"
    $index++
  }
} finally { $synth.Dispose() }
$filters += "${labels}amix=inputs=${index}:normalize=0,apad=whole_dur=210,loudnorm=I=-16:TP=-1.5:LRA=8[out]"
ffmpeg -loglevel error -y @inputs -filter_complex ($filters -join ';') -map '[out]' -ar 48000 -t 210 -c:a pcm_s16le private/narration/guide.wav
ffmpeg -loglevel error -y -i evidence/walkthrough-silent.mp4 -i private/narration/guide.wav -i submission/captions.srt -map 0:v -map 1:a -map 2:s -c:v copy -c:a aac -b:a 160k -c:s mov_text -metadata 'title=RecoverIQ - synthetic voice rehearsal' -metadata:s:a:0 'title=Computer-generated narration' -metadata:s:s:0 language=eng -movflags +faststart evidence/rehearsal-synthetic-voice.mp4
Write-Output "Rendered $index cues with stock synthetic speech."
