# Weeping Angel doctor for Windows. Options: .\doctor.ps1 --help
# If scripts are blocked: powershell -ExecutionPolicy Bypass -File .\doctor.ps1
$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host 'Node.js 18 or newer is required: https://nodejs.org'; exit 1 }
if ([int](node -p "process.versions.node.split('.')[0]") -lt 18) { Write-Host "Node.js 18 or newer is required. Found $(node -v)."; exit 1 }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Write-Host 'Git is required: https://git-scm.com'; exit 1 }
& node (Join-Path $PSScriptRoot '.weeping-angel/wa.mjs') doctor @args
exit $LASTEXITCODE
