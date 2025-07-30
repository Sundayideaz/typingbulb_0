# TypingBulb 3.0 Project Cleanup Script
# This script moves development/test files to an archive directory

Write-Host "🧹 Starting TypingBulb 3.0 Project Cleanup..." -ForegroundColor Green

# Create archive directory if it doesn't exist
if (!(Test-Path "archive")) {
    New-Item -ItemType Directory -Name "archive" | Out-Null
    Write-Host "📁 Created archive directory" -ForegroundColor Yellow
}

# Define file patterns to archive
$filesToArchive = @(
    # Test files
    "test_*.js",
    "test-*.js",
    "test-*.csv",
    "test-*.html",
    
    # Debug files
    "debug*.js",
    "diagnose*.js",
    "investigate*.js",
    
    # Development scripts
    "add_*.js",
    "add-*.js",
    "check_*.js",
    "check-*.js",
    "clean*.js",
    "cleanup*.js",
    "explore*.js",
    "populate*.js",
    "setup_*.js",
    
    # Validation and fix scripts
    "validate*.js",
    "fix*.js",
    "fix-*.js",
    "direct-*.js",
    
    # SQL development files (keep main schema files)
    "add-*.sql",
    "check-*.sql",
    "cost-*.sql",
    "create_*.sql",
    "enhanced-*.sql",
    "migrate-*.sql",
    "query-*.sql",
    "test-*.sql",
    "update-*.sql",
    
    # Development artifacts
    "*.mjs",
    "*.bat",
    "parser-*.html",
    "SS.csv",
    "debug-*.csv",
    
    # Backup files
    "NetworkView.backup.tsx",
    "NetworkView.tsx" # This is a duplicate in root
)

$archivedCount = 0
$totalFiles = 0

# Count total files first
foreach ($pattern in $filesToArchive) {
    $files = Get-ChildItem -Name $pattern -ErrorAction SilentlyContinue
    $totalFiles += $files.Count
}

Write-Host "📊 Found $totalFiles files to archive" -ForegroundColor Cyan

# Archive files by pattern
foreach ($pattern in $filesToArchive) {
    $files = Get-ChildItem -Name $pattern -ErrorAction SilentlyContinue
    if ($files) {
        foreach ($file in $files) {
            try {
                Move-Item $file "archive/" -Force
                Write-Host "  ✅ Archived: $file" -ForegroundColor Gray
                $archivedCount++
            }
            catch {
                Write-Host "  ❌ Failed to archive: $file" -ForegroundColor Red
            }
        }
    }
}

# Archive specific directories that are development-only
$dirsToArchive = @(
    "database",
    "db", 
    "migrations",
    "playwright",
    "server",
    "tests"
)

foreach ($dir in $dirsToArchive) {
    if (Test-Path $dir) {
        try {
            Move-Item $dir "archive/" -Force
            Write-Host "  ✅ Archived directory: $dir" -ForegroundColor Gray
            $archivedCount++
        }
        catch {
            Write-Host "  ❌ Failed to archive directory: $dir" -ForegroundColor Red
        }
    }
}

Write-Host ""
Write-Host "🎉 Cleanup completed!" -ForegroundColor Green
Write-Host "📦 Archived $archivedCount items to ./archive/" -ForegroundColor Cyan

# Show remaining files in root
Write-Host ""
Write-Host "📋 Remaining files in root directory:" -ForegroundColor Yellow
Get-ChildItem -File | Select-Object Name, @{Name="Size";Expression={"{0:N0} bytes" -f $_.Length}} | Format-Table -AutoSize

Write-Host ""
Write-Host "✨ Project is now clean and ready for production!" -ForegroundColor Green
