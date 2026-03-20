Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Write-Host "Booting TruthLens..." -ForegroundColor Green

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

function Start-ServiceWindow {
  param(
    [Parameter(Mandatory = $true)][string]$Title,
    [Parameter(Mandatory = $true)][string]$Command
  )

  Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "`$host.UI.RawUI.WindowTitle = '$Title'; $Command"
  )
}

# 1) Database
if (Get-Command docker -ErrorAction SilentlyContinue) {
  Write-Host "Starting PostgreSQL container..." -ForegroundColor Cyan
  Start-ServiceWindow -Title "TruthLens DB" -Command @"
docker start truthlens-postgres *> `$null
if (`$LASTEXITCODE -ne 0) {
  docker run --name truthlens-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=truthlens -p 5432:5432 -d postgres:16
}
Write-Host 'DB ready on localhost:5432'
"@
} else {
  Write-Host "Docker not found. Install Docker Desktop or run Postgres another way." -ForegroundColor Yellow
}

# 2) Python AI service
Write-Host "Starting AI service..." -ForegroundColor Cyan
Start-ServiceWindow -Title "TruthLens AI" -Command @"
Set-Location '$root\truthlens-ai-service'
if (-not (Test-Path '.venv\Scripts\Activate.ps1')) { Write-Host 'Missing .venv. Run: python -m venv .venv; pip install -r requirements.txt' -ForegroundColor Yellow }
if (Test-Path '.venv\Scripts\Activate.ps1') { .\.venv\Scripts\Activate.ps1 }
uvicorn main:app --host 0.0.0.0 --port 8001
"@

# 3) Node backend
Write-Host "Starting backend..." -ForegroundColor Cyan
Start-ServiceWindow -Title "TruthLens Backend" -Command @"
Set-Location '$root\truthlens-backend'
npm run dev
"@

# 4) Next.js frontend
Write-Host "Starting frontend..." -ForegroundColor Cyan
Start-ServiceWindow -Title "TruthLens Frontend" -Command @"
Set-Location '$root\estel-quaesitor'
npm run dev
"@

Write-Host "All services launched." -ForegroundColor Green
