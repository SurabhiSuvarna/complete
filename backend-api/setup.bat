@echo off
REM Quick setup script for integrated backend

echo ===================================
echo Backend Integration Setup
echo ===================================
echo.

REM Check if in backend directory
if not exist "package.json" (
    echo Error: Please run this script from the backend directory
    pause
    exit /b 1
)

echo [1/4] Installing dependencies...
call npm install
if errorlevel 1 (
    echo Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [2/4] Checking ethers installation...
call npm ls ethers
if errorlevel 1 (
    echo Installing ethers...
    call npm install ethers@^6.16.0
)

echo.
echo [3/4] Building backend...
call npm run build
if errorlevel 1 (
    echo Failed to build backend
    pause
    exit /b 1
)

echo.
echo [4/4] Setup complete!
echo.
echo ===================================
echo Quick Start Commands:
echo ===================================
echo.
echo Development mode:
echo   npm run start:dev
echo.
echo Production mode:
echo   npm run start
echo.
echo Debug mode:
echo   npm run start:debug
echo.
echo ===================================
echo Important: Set up .env file with:
echo   - POSTGRES_URL
echo   - JWT_SECRET
echo   - RPC_URL (default: http://localhost:8545)
echo   - PRIVATE_KEY (optional)
echo ===================================
echo.
pause
