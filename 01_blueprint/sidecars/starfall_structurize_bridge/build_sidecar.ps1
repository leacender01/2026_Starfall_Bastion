$ErrorActionPreference = 'Continue'
$sidecarDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$packRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $sidecarDir))
$factoryRoot = Split-Path -Parent (Split-Path -Parent $packRoot)
$venvPy = Join-Path $factoryRoot '.venv\Scripts\python.exe'
$pyExe = $null
if (Test-Path -LiteralPath $venvPy) {
    $pyExe = $venvPy
} else {
    $cmd = Get-Command 'python' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cmd) { $pyExe = $cmd.Source }
}
if (-not $pyExe) {
    Write-Error 'Python executable not found.'
    exit 1
}

$buildScript = Join-Path $sidecarDir 'build_sidecar.py'
if (-not (Test-Path -LiteralPath $buildScript)) {
    Write-Error "Missing build_sidecar.py: $buildScript"
    exit 1
}

& $pyExe $buildScript @args
exit $LASTEXITCODE
