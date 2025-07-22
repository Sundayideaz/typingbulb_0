@echo off
echo 🔍 TypingBulb 6.0 Migration Verification
echo =====================================
echo.

echo 📋 Checking Node.js and dependencies...
node --version
if %errorlevel% neq 0 (
    echo ❌ Node.js not found. Please install Node.js first.
    pause
    exit /b 1
)

echo.
echo 🔄 Running migration verification...
echo.

npx tsx scripts/verifyMigration.ts

echo.
echo ✅ Verification complete!
echo.
pause
