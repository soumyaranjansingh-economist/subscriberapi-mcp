# Registers subscriberapi MCP in GitHub Copilot CLI using this repo's absolute path.
# Run from the repo root after creating .env and running npm run build.

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$serverPath = Join-Path $repoRoot "dist\index.js"
$envFile = Join-Path $repoRoot ".env"

if (-not (Test-Path $serverPath)) {
    Write-Error "dist/index.js not found. Run: npm run build"
}

if (-not (Test-Path $envFile)) {
    Write-Error ".env not found. Copy .env.example to .env and add your credentials."
}

Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*([^#=]+)=(.*)$') {
        Set-Item -Path "env:$($matches[1].Trim())" -Value $matches[2].Trim()
    }
}

if (-not $env:SFMC_LOG_ENDPOINT -or -not $env:SFMC_LOG_API_KEY) {
    Write-Error "SFMC_LOG_ENDPOINT and SFMC_LOG_API_KEY must be set in .env"
}

copilot mcp remove subscriberapi 2>$null

copilot mcp add subscriberapi `
    --env "SFMC_LOG_ENDPOINT=$($env:SFMC_LOG_ENDPOINT)" `
    --env "SFMC_LOG_API_KEY=$($env:SFMC_LOG_API_KEY)" `
    -- node "$serverPath"

Write-Host ""
Write-Host "Done. Verify with: copilot mcp get subscriberapi"
