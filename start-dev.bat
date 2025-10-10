@echo off
echo ========================================
echo Starting Development Environment
echo ========================================

echo.
echo 1. Starting Supabase...
start /B supabase start

echo.
echo 2. Waiting for Supabase to be ready...
timeout /t 10 /nobreak > nul

echo.
echo 3. Setting up invite codes...
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f scripts/create-demo-accounts.sql

echo.
echo 4. Starting Next.js...
npm run next:dev

echo.
echo ========================================
echo Development servers started!
echo ========================================
echo.
echo 🌐 App: http://localhost:3000
echo 🗄️  Supabase Studio: http://127.0.0.1:54323
echo 📧 Email Testing: http://127.0.0.1:54324
echo.
echo 🔑 Use invite code: ADMIN2024
echo 📧 Register with: admin@privatestays.com
echo.
echo After registering, run: npm run db:setup-admin
echo ========================================