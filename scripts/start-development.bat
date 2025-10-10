@echo off
echo === Starting Private Vacation Rentals Development ===
echo.

echo Checking if Docker is running...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Docker is not running or not installed
    echo Please start Docker Desktop and try again
    pause
    exit /b 1
)

echo.
echo Checking if PostgreSQL container is running...
docker ps | findstr postgres-db >nul
if %errorlevel% neq 0 (
    echo Starting PostgreSQL container...
    docker run -d --name postgres-db -e POSTGRES_USER=myuser -e POSTGRES_PASSWORD=yourpassword -e POSTGRES_DB=postgres-db -p 5432:5432 postgres:15
    echo Waiting for PostgreSQL to start...
    timeout /t 10 /nobreak >nul
) else (
    echo PostgreSQL container is already running
)

echo.
echo Installing dependencies...
npm install

echo.
echo Setting up database schema...
psql "postgresql://myuser:yourpassword@localhost:5432/postgres-db" -f scripts/setup-direct-postgres.sql

echo.
echo Starting Next.js development server...
npm run dev

echo.
echo === Development server started ===
echo Visit: http://localhost:3000
echo Database: postgresql://myuser:yourpassword@localhost:5432/postgres-db
echo.
pause