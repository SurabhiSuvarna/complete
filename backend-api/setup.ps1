# Quick setup script for integrated backend

Write-Host "===================================" -ForegroundColor Cyan
Write-Host "Backend Integration Setup" -ForegroundColor Cyan
Write-Host "===================================" -ForegroundColor Cyan
Write-Host ""

# Check if in backend directory
if (-not (Test-Path "package.json")) {
    Write-Host "Error: Please run this script from the backend directory" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "[1/4] Installing dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to install dependencies" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "[2/4] Checking ethers installation..." -ForegroundColor Yellow
npm ls ethers
if ($LASTEXITCODE -ne 0) {
    Write-Host "Installing ethers..." -ForegroundColor Yellow
    npm install ethers@^6.16.0
}

Write-Host ""
Write-Host "[3/4] Building backend..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to build backend" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "[4/4] Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "===================================" -ForegroundColor Cyan
Write-Host "Quick Start Commands:" -ForegroundColor Cyan
Write-Host "===================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Development mode:" -ForegroundColor Green
Write-Host "  npm run start:dev" -ForegroundColor White
Write-Host ""
Write-Host "Production mode:" -ForegroundColor Green
Write-Host "  npm run start" -ForegroundColor White
Write-Host ""
Write-Host "Debug mode:" -ForegroundColor Green
Write-Host "  npm run start:debug" -ForegroundColor White
Write-Host ""
Write-Host "===================================" -ForegroundColor Cyan
Write-Host "Important: Set up .env file with:" -ForegroundColor Yellow
Write-Host "===================================" -ForegroundColor Cyan
Write-Host "  - POSTGRES_URL" -ForegroundColor White
Write-Host "  - JWT_SECRET" -ForegroundColor White
Write-Host "  - RPC_URL (default: http://localhost:8545)" -ForegroundColor White
Write-Host "  - PRIVATE_KEY (optional)" -ForegroundColor White
Write-Host ""
Read-Host "Press Enter to continue"
