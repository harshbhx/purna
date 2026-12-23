# Purna: set up the Lens in one step on Windows (PowerShell).
#
#   irm https://purna.byharsh.cv/install.ps1 | iex
#
# What it does, and nothing else:
#   1. downloads the Lens Studio project (Purna-Lens.zip from this repo's "lens" release) into
#      %USERPROFILE%\Purna (set PURNA_DIR to choose another folder);
#   2. unblocks the downloaded files in that folder only, so Lens Studio opens them without warnings;
#   3. finds Lens Studio and opens purna.esproj in it. If Lens Studio is missing, it opens the download page.
# It needs no admin rights and changes nothing outside the folder it creates.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$Dir = if ($env:PURNA_DIR) { $env:PURNA_DIR } else { Join-Path $HOME 'Purna' }
$ZipUrl = 'https://purna.byharsh.cv/lens.zip'   # redirects to the "lens" release on github.com/harshbhx/purna
function Say($m) { Write-Host "* $m" -ForegroundColor Yellow }

Say "Downloading the Purna Lens project into $Dir"
$tmp = Join-Path $env:TEMP ("purna-" + [guid]::NewGuid())
New-Item -ItemType Directory -Force $tmp | Out-Null
try {
  $zip = Join-Path $tmp 'Purna-Lens.zip'
  Invoke-WebRequest -UseBasicParsing $ZipUrl -OutFile $zip
  Expand-Archive $zip (Join-Path $tmp 'x') -Force
  New-Item -ItemType Directory -Force $Dir | Out-Null
  Copy-Item (Join-Path $tmp 'x\Purna\*') $Dir -Recurse -Force
} finally {
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
Get-ChildItem $Dir -Recurse -File | Unblock-File

$roots = @("$env:ProgramFiles\Snap Inc", "$env:LOCALAPPDATA\Programs", "${env:ProgramFiles(x86)}\Snap Inc") | Where-Object { $_ -and (Test-Path $_) }
$exe = $roots | ForEach-Object { Get-ChildItem $_ -Filter 'Lens Studio.exe' -Recurse -ErrorAction SilentlyContinue } |
  Sort-Object { $_.VersionInfo.FileVersion } | Select-Object -Last 1
if (-not $exe) {
  Say "Lens Studio isn't installed yet. Opening its download page: install 5.25 or newer, then run this command again."
  Start-Process 'https://ar.snap.com/download'
  return
}

Say "Opening Purna in Lens Studio"
Start-Process -FilePath $exe.FullName -ArgumentList ('"' + (Join-Path $Dir 'purna.esproj') + '"')
Write-Host @"

  Purna is open. Press Preview. A click is a pinch, and right-drag turns your head: look down at the
  table, click to place it, choose what stands on it, and press Start. Find the whole ones; if you
  stop, a bell rings from the left. To watch a round play by itself, switch the object Demo on.
  No glasses needed. Purna is a practice tool, not a medical device.
"@
