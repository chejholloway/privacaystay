@echo off
echo === Setting up Local Supabase with Docker ===
echo.

echo 1. Checking Docker...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Docker is not running or not installed
    echo Please start Docker Desktop and try again
    pause
    exit /b 1
)

echo Docker is running ✓
echo.

echo 2. Installing Supabase CLI...
npm install -g supabase
echo.

echo 3. Initializing Supabase project...
if not exist "supabase" (
    supabase init
) else (
    echo Supabase already initialized ✓
)
echo.

echo 4. Starting local Supabase stack...
supabase start
echo.

echo 5. Getting local environment variables...
echo.
echo === COPY THESE VALUES TO YOUR .env.local FILE ===
supabase status
echo.

echo 6. Setting up database schema...
echo Applying migrations...
supabase db push
echo.

echo 7. Running demo data setup...
supabase db reset --linked
echo.

echo === Setup Complete! ===
echo.
echo NEXT STEPS:
echo 1. Update your .env.local with the API URL and keys shown above
echo 2. Run: npm run dev
echo 3. Visit: http://localhost:3000
echo 4. Supabase Studio: http://localhost:54323
echo.
echo Available invite codes:
echo - ADMIN2024 (admin privileges)
echo - HOST2024 (host privileges)
echo - DEMO2024 (guest accounts)
echo.
pause