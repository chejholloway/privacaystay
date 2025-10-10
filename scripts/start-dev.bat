@echo off
echo === Starting Private Vacation Rentals Development ===
echo.

echo Checking if Supabase is running...
supabase status >nul 2>&1
if %errorlevel% neq 0 (
    echo Starting Supabase...
    supabase start
    echo.
    echo Supabase started! ✓
    echo.
    echo === ENVIRONMENT VARIABLES ===
    supabase status
    echo.
    echo Please update your .env.local file with the values above
    echo.
) else (
    echo Supabase is already running ✓
)

echo.
echo Installing dependencies...
npm install

echo.
echo Starting Next.js development server...
npm run dev

echo.
echo === Development Ready! ===
echo App: http://localhost:3000
echo Supabase Studio: http://localhost:54323
echo.
pause