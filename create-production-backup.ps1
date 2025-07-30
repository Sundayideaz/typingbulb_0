# TypingBulb 3.0 Production Backup & Deployment Package Creator
# Creates a clean backup of production-ready files and deployment zip

param(
    [string]$BackupName = "TypingBulb-3.0-Production-$(Get-Date -Format 'yyyy-MM-dd-HHmm')"
)

Write-Host "🚀 Creating TypingBulb 3.0 Production Backup..." -ForegroundColor Green
Write-Host "📦 Backup Name: $BackupName" -ForegroundColor Cyan

# Create backup directory
$backupDir = ".\$BackupName"
if (Test-Path $backupDir) {
    Remove-Item $backupDir -Recurse -Force
}
New-Item -ItemType Directory -Path $backupDir | Out-Null

# Essential files and directories for production
$productionItems = @(
    # Core application
    "src",
    "public", 
    "dist",
    
    # Configuration files
    "package.json",
    "package-lock.json",
    "vite.config.ts",
    "tsconfig.json", 
    "tsconfig.app.json",
    "tsconfig.node.json",
    "tailwind.config.js",
    "postcss.config.js",
    "eslint.config.js",
    "index.html",
    
    # Environment & deployment
    ".env.example",
    ".gitignore",
    ".npmrc",
    "Dockerfile",
    "docker-compose.yml",
    "netlify.toml",
    "vercel.json", 
    "nginx.conf",
    "windsurf_deployment.yaml",
    
    # Documentation
    "README.md"
)

Write-Host "📋 Copying production files..." -ForegroundColor Yellow

$copiedCount = 0
foreach ($item in $productionItems) {
    if (Test-Path $item) {
        $destination = Join-Path $backupDir $item
        
        if (Test-Path $item -PathType Container) {
            # Copy directory
            Copy-Item $item $destination -Recurse -Force
            Write-Host "  ✅ Copied directory: $item" -ForegroundColor Gray
        } else {
            # Copy file
            $destDir = Split-Path $destination -Parent
            if (!(Test-Path $destDir)) {
                New-Item -ItemType Directory -Path $destDir -Force | Out-Null
            }
            Copy-Item $item $destination -Force
            Write-Host "  ✅ Copied file: $item" -ForegroundColor Gray
        }
        $copiedCount++
    } else {
        Write-Host "  ⚠️  Not found: $item" -ForegroundColor Yellow
    }
}

# Remove development files from src if they exist in backup
$devFilesToRemove = @(
    "$backupDir\src\components\Workspace\NetworkView.backup.tsx",
    "$backupDir\src\components\Workspace\NetworkView.fixed.tsx",
    "$backupDir\src\components\Workspace\NetworkView\NetworkControls_backup.tsx",
    "$backupDir\src\hooks\useUnifiedState.fixed.ts",
    "$backupDir\src\hooks\useUnifiedState.ts.fixed",
    "$backupDir\src\hooks\useUnifiedState.ts.bak",
    "$backupDir\src\components\CompanyManager\CompanyManager.tsx"
)

Write-Host "🧹 Cleaning development files from backup..." -ForegroundColor Yellow
$cleanedCount = 0
foreach ($file in $devFilesToRemove) {
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "  🗑️  Removed: $(Split-Path $file -Leaf)" -ForegroundColor Gray
        $cleanedCount++
    }
}

# Create deployment info file
$deploymentInfo = @"
# TypingBulb 3.0 Production Deployment Package
Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')

## 📦 Package Contents
- ✅ Source code (src/)
- ✅ Public assets (public/)
- ✅ Built application (dist/)
- ✅ All configuration files
- ✅ Deployment configurations
- ✅ Documentation

## 🚀 Deployment Instructions

### Option 1: Static Hosting (Netlify/Vercel)
1. Upload the dist/ folder contents
2. Configure environment variables from .env.example
3. Set build command: npm run build
4. Set publish directory: dist

### Option 2: Docker Deployment  
1. docker build -t typingbulb .
2. docker run -p 3000:80 typingbulb

### Option 3: Manual Build
1. npm install
2. npm run build
3. Serve dist/ folder

## 📊 Build Stats
- Total production files: $copiedCount
- Cleaned dev files: $cleanedCount
- Bundle size: ~1.07 MB (264 KB gzipped)
- CSS size: ~98 KB (13.7 KB gzipped)

## 🔧 Environment Variables
Copy .env.example to .env and configure:
- Database connection
- API keys
- Deployment settings
"@

$deploymentInfo | Out-File -FilePath "$backupDir\DEPLOYMENT-README.md" -Encoding UTF8

# Create deployment-ready zip
Write-Host "📦 Creating deployment zip..." -ForegroundColor Yellow
$zipPath = ".\$BackupName.zip"
if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

# Use PowerShell 5+ compression
Compress-Archive -Path $backupDir -DestinationPath $zipPath -Force

# Get sizes
$backupSize = (Get-ChildItem $backupDir -Recurse | Measure-Object -Property Length -Sum).Sum
$zipSize = (Get-Item $zipPath).Length

Write-Host ""
Write-Host "🎉 Production backup completed!" -ForegroundColor Green
Write-Host "📁 Backup folder: $backupDir" -ForegroundColor Cyan
Write-Host "📦 Deployment zip: $zipPath" -ForegroundColor Cyan
Write-Host "📊 Backup size: $([math]::Round($backupSize/1MB, 2)) MB" -ForegroundColor White
Write-Host "📊 Zip size: $([math]::Round($zipSize/1MB, 2)) MB" -ForegroundColor White
Write-Host "✨ Ready for deployment!" -ForegroundColor Green

Write-Host ""
Write-Host "🚀 Next steps:" -ForegroundColor Yellow
Write-Host "  1. Test the backup by running 'npm install && npm run build' in backup folder" -ForegroundColor White
Write-Host "  2. Upload $zipPath to your hosting provider" -ForegroundColor White
Write-Host "  3. Configure environment variables from .env.example" -ForegroundColor White
