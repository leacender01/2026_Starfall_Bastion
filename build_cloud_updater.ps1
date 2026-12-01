param(
    [string]$Repo = ''
)

$ErrorActionPreference = 'Continue'
$packRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$charterPath = Join-Path $packRoot '00_pack_charter.json'
if ([string]::IsNullOrWhiteSpace($Repo) -and (Test-Path -LiteralPath $charterPath)) {
    $charter = ([System.IO.File]::ReadAllText($charterPath, [System.Text.Encoding]::UTF8)) | ConvertFrom-Json
    $Repo = [string]$charter.github_repo
}

$py = (Get-Command 'python' -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $py) {
    $blenderPy = 'C:\Program Files (x86)\Steam\steamapps\common\Blender\5.3\python\bin\python.exe'
    if (Test-Path -LiteralPath $blenderPy) { $py = $blenderPy }
}
if (-not $py) {
    Write-Error 'Python 3 not found.'
    exit 1
}

Push-Location -LiteralPath $packRoot
try {
    & $py (Join-Path $packRoot 'tools\export_github_release.py') --repo $Repo --out (Join-Path $packRoot '04_releases')
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
