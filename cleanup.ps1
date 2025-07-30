# TypingBulb 3.0 Project Cleanup Script
Write-Host "🧹 Starting TypingBulb 3.0 Project Cleanup..." -ForegroundColor Green

# Create archive directory
if (!(Test-Path "archive")) {
    New-Item -ItemType Directory -Name "archive"
    Write-Host "📁 Created archive directory" -ForegroundColor Yellow
}

$archivedCount = 0

# Archive test files
Get-ChildItem "test_*.js" -ErrorAction SilentlyContinue | ForEach-Object {
    Move-Item $_.Name "archive/"
    Write-Host "✅ Archived: $($_.Name)" -ForegroundColor Gray
    $archivedCount++
}

# Archive debug files  
Get-ChildItem "debug*.js" -ErrorAction SilentlyContinue | ForEach-Object {
    Move-Item $_.Name "archive/"
    Write-Host "✅ Archived: $($_.Name)" -ForegroundColor Gray
    $archivedCount++
}

# Archive development scripts
$patterns = @("add_*.js", "check_*.js", "validate*.js", "fix*.js", "clean*.js", "setup*.js", "populate*.js", "explore*.js", "investigate*.js", "diagnose*.js")
foreach ($pattern in $patterns) {
    Get-ChildItem $pattern -ErrorAction SilentlyContinue | ForEach-Object {
        Move-Item $_.Name "archive/"
        Write-Host "✅ Archived: $($_.Name)" -ForegroundColor Gray
        $archivedCount++
    }
}

# Archive SQL files (keep main ones)
$sqlPatterns = @("add-*.sql", "check-*.sql", "test-*.sql", "update-*.sql", "create_*.sql", "enhanced-*.sql", "migrate-*.sql", "cost-*.sql", "query-*.sql")
foreach ($pattern in $sqlPatterns) {
    Get-ChildItem $pattern -ErrorAction SilentlyContinue | ForEach-Object {
        Move-Item $_.Name "archive/"
        Write-Host "✅ Archived: $($_.Name)" -ForegroundColor Gray
        $archivedCount++
    }
}

# Archive other development files
$otherFiles = @("*.mjs", "*.bat", "SS.csv", "debug-*.csv", "test-*.csv", "test-*.html", "parser-*.html")
foreach ($pattern in $otherFiles) {
    Get-ChildItem $pattern -ErrorAction SilentlyContinue | ForEach-Object {
        Move-Item $_.Name "archive/"
        Write-Host "✅ Archived: $($_.Name)" -ForegroundColor Gray
        $archivedCount++
    }
}

# Archive backup files in root
if (Test-Path "NetworkView.backup.tsx") {
    Move-Item "NetworkView.backup.tsx" "archive/"
    Write-Host "✅ Archived: NetworkView.backup.tsx" -ForegroundColor Gray
    $archivedCount++
}

if (Test-Path "NetworkView.tsx") {
    Move-Item "NetworkView.tsx" "archive/"
    Write-Host "✅ Archived: NetworkView.tsx (duplicate)" -ForegroundColor Gray
    $archivedCount++
}

# Archive development directories
$dirs = @("database", "db", "migrations", "playwright", "server", "tests")
foreach ($dir in $dirs) {
    if (Test-Path $dir) {
        Move-Item $dir "archive/"
        Write-Host "✅ Archived directory: $dir" -ForegroundColor Gray
        $archivedCount++
    }
}

Write-Host ""
Write-Host "🎉 Cleanup completed!" -ForegroundColor Green
Write-Host "📦 Archived $archivedCount items" -ForegroundColor Cyan

Write-Host ""
Write-Host "📋 Clean project structure:" -ForegroundColor Yellow
Get-ChildItem -Directory | Select-Object Name | Format-Table -HideTableHeaders
