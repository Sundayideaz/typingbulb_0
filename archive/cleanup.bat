@echo off
echo Starting TypingBulb 3.0 Project Cleanup...

REM Create archive directory
if not exist "archive" mkdir archive

echo Archiving development files...

REM Archive test files
for %%f in (test_*.js debug*.js add_*.js check_*.js validate*.js fix*.js clean*.js setup*.js populate*.js explore*.js investigate*.js diagnose*.js) do (
    if exist "%%f" (
        move "%%f" archive\
        echo Archived: %%f
    )
)

REM Archive SQL development files
for %%f in (add-*.sql check-*.sql test-*.sql update-*.sql create_*.sql enhanced-*.sql migrate-*.sql cost-*.sql query-*.sql) do (
    if exist "%%f" (
        move "%%f" archive\
        echo Archived: %%f
    )
)

REM Archive other development files
for %%f in (*.mjs *.bat SS.csv debug-*.csv test-*.csv test-*.html parser-*.html) do (
    if exist "%%f" (
        move "%%f" archive\
        echo Archived: %%f
    )
)

REM Archive backup files
if exist "NetworkView.backup.tsx" (
    move "NetworkView.backup.tsx" archive\
    echo Archived: NetworkView.backup.tsx
)

if exist "NetworkView.tsx" (
    move "NetworkView.tsx" archive\
    echo Archived: NetworkView.tsx (duplicate)
)

REM Archive development directories
for %%d in (database db migrations playwright server tests) do (
    if exist "%%d" (
        move "%%d" archive\
        echo Archived directory: %%d
    )
)

echo.
echo Cleanup completed!
echo Check the archive folder for moved files.

echo.
echo Remaining directories:
dir /AD /B

pause
