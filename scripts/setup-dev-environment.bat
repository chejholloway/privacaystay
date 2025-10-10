@echo off
echo ========================================
echo Setting up Development Environment
echo ========================================

echo.
echo 1. Starting Supabase local development server...
call supabase start

echo.
echo 2. Getting Supabase keys...
for /f "tokens=*" %%i in ('supabase status --output json') do set SUPABASE_STATUS=%%i

echo.
echo 3. Setting up demo accounts and invite codes...
call supabase db reset
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f scripts/create-demo-accounts.sql

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Go to http://localhost:3000/signup
echo 2. Use invite code: ADMIN2024
echo 3. Create admin account with email: admin@privatestays.com
echo 4. Run: npm run db:setup-admin
echo.
echo Available invite codes:
echo - ADMIN2024 (for admin accounts)
echo - HOST2024 (for host accounts) 
echo - DEMO2024 (for guest accounts)
echo.
echo Supabase Studio: http://127.0.0.1:54323
echo ========================================

pause