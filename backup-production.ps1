# TypingBulb 3.0 Production Backup Creator
$timestamp = Get-Date -Format 'yyyy-MM-dd-HHmm'
$backupName = "TypingBulb-3.0-Production-$timestamp"

Write-Host "Creating production backup: $backupName"

# Create backup directory
New-Item -ItemType Directory -Path $backupName -Force

# Copy essential files
$files = @(
    "src",
    "public", 
    "dist",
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
    ".env.example",
    ".gitignore",
    ".npmrc",
    "Dockerfile",
    "docker-compose.yml",
    "netlify.toml",
    "vercel.json", 
    "nginx.conf",
    "windsurf_deployment.yaml",
    "README.md"
)

foreach ($file in $files) {
    if (Test-Path $file) {
        Copy-Item $file "$backupName\" -Recurse -Force
        Write-Host "Copied: $file"
    }
}

# Remove dev files from backup
$devFiles = @(
    "$backupName\src\components\Workspace\NetworkView.backup.tsx",
    "$backupName\src\components\Workspace\NetworkView.fixed.tsx",
    "$backupName\src\hooks\useUnifiedState.fixed.ts",
    "$backupName\src\hooks\useUnifiedState.ts.fixed"
)

foreach ($file in $devFiles) {
    if (Test-Path $file) {
        Remove-Item $file -Force
        Write-Host "Cleaned: $file"
    }
}

# Create deployment readme
$readme = @"
# TypingBulb 3.0 Production Package
Generated: $(Get-Date)

## Deployment Instructions:
1. npm install
2. npm run build  
3. Deploy dist/ folder

## Or use the included configurations:
- Netlify: netlify.toml
- Vercel: vercel.json
- Docker: Dockerfile
"@

$readme | Out-File "$backupName\DEPLOYMENT.md"

# Create zip
Compress-Archive -Path $backupName -DestinationPath "$backupName.zip" -Force

Write-Host ""
Write-Host "Production backup completed!"
Write-Host "Folder: $backupName"
Write-Host "Zip: $backupName.zip"
Write-Host "Ready for deployment!"
