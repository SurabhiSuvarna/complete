# Certisure Backend Test Script
# Simple PowerShell script to test all endpoints

$backendUrl = "http://localhost:4000/api"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Certisure Backend Test Suite" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health Check
Write-Host "[1/4] Testing Health Endpoint..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "$backendUrl/health" -Method Get
    Write-Host "OK Health check passed" -ForegroundColor Green
    Write-Host ($health | ConvertTo-Json) -ForegroundColor Gray
} catch {
    Write-Host "FAILED Health check failed: $_" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Test 2: Register or Login User
Write-Host "[2/4] Ensuring test user exists..." -ForegroundColor Yellow

$stamp = Get-Date -Format "yyyyMMddHHmmss"
$email = "demo+$stamp@certisure.com"
$password = "TestPassword123"
$token = $null
$userId = $null

# Try register first
$registerBody = @{
    full_name = "Demo Owner"
    email     = $email
    password  = $password
    role      = "OWNER"
} | ConvertTo-Json

try {
    $registerResult = Invoke-RestMethod -Uri "$backendUrl/auth/register" -Method Post -ContentType "application/json" -Body $registerBody
    $token = $registerResult.token
    $userId = $registerResult.user.user_id
    Write-Host "OK User registered successfully" -ForegroundColor Green
} catch {
    # If registration fails (likely 409), try login
    Write-Host "User exists, trying login..." -ForegroundColor Yellow
    
    $loginBody = @{
        email    = $email
        password = $password
    } | ConvertTo-Json
    
    try {
        $loginResult = Invoke-RestMethod -Uri "$backendUrl/auth/login" -Method Post -ContentType "application/json" -Body $loginBody
        $token = $loginResult.token
        $userId = $loginResult.user.user_id
        Write-Host "OK Login successful" -ForegroundColor Green
    } catch {
        Write-Host "FAILED Login failed: $_" -ForegroundColor Red
        exit 1
    }
}

if (-not $token -or -not $userId) {
    Write-Host "FAILED No JWT token or userId obtained" -ForegroundColor Red
    exit 1
}

Write-Host "Token: $($token.Substring(0,50))..." -ForegroundColor Gray
Write-Host "User ID: $userId" -ForegroundColor Gray
Write-Host ""

# Test 3: Create test file
Write-Host "[3/4] Creating test file..." -ForegroundColor Yellow
$testFile = "$env:TEMP\certisure-test-encrypted.bin"
$testContent = "This is a test document that will be encrypted client-side before upload."
[System.IO.File]::WriteAllBytes($testFile, [System.Text.Encoding]::UTF8.GetBytes($testContent))
Write-Host "OK Test file created: $testFile" -ForegroundColor Green
Write-Host ""

# Test 4: Upload to IPFS + PostgreSQL
Write-Host "[4/4] Uploading file to IPFS + PostgreSQL..." -ForegroundColor Yellow

try {
    # Windows PowerShell 5.x does NOT support Invoke-WebRequest -Form. Use curl.exe for multipart upload.
    $uploadUrl = "$backendUrl/assets"

    $curlOutput = curl.exe -s -X POST $uploadUrl `
        -F "file=@$testFile" `
        -F "title=Test Encrypted Document" `
        -F "type=application/octet-stream" `
        -F "content_hash=test-hash-12345" `
        -F "owner_id=$userId"

    if (-not $curlOutput) {
        throw "Empty response from server"
    }

    $uploadResult = $curlOutput | ConvertFrom-Json

    if (-not $uploadResult.asset) {
        Write-Host "Server response:" -ForegroundColor Yellow
        Write-Host $curlOutput
        throw "Upload response did not contain asset"
    }

    Write-Host "OK Upload successful" -ForegroundColor Green
    Write-Host "  Asset ID: $($uploadResult.asset.asset_id)" -ForegroundColor Gray
    Write-Host "  IPFS CID: $($uploadResult.asset.encrypted_cid)" -ForegroundColor Gray
    Write-Host "  Owner ID: $($uploadResult.asset.owner_id)" -ForegroundColor Gray
    Write-Host "  Title: $($uploadResult.asset.title)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Full response:" -ForegroundColor Cyan
    Write-Host ($uploadResult | ConvertTo-Json -Depth 5) -ForegroundColor Gray
} catch {
    Write-Host "FAILED Upload failed: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Summary:" -ForegroundColor Cyan
Write-Host "  OK Health endpoint working" -ForegroundColor Green
Write-Host "  OK Authentication working" -ForegroundColor Green
Write-Host "  OK JWT token generation working" -ForegroundColor Green
Write-Host "  OK IPFS + PostgreSQL integration working" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
