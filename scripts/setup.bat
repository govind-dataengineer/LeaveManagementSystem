@echo off
setlocal enabledelayedexpansion

echo ======================================
echo Leave Management System Setup
echo ======================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [X] Node.js is not installed. Please install Node.js first.
  exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo [OK] Node.js %NODE_VERSION% found

REM Setup Backend
echo.
echo Setting up Backend...
cd backend

if not exist "node_modules" (
  call npm install
)

if not exist ".env" (
  copy .env.example .env
  echo [OK] Backend .env file created. Edit if needed.
)

echo Initializing database...
call npm run init-db

echo Seeding database with sample data...
call npm run seed-db

cd ..

REM Setup Frontend
echo.
echo Setting up Frontend...
cd frontend

if not exist "node_modules" (
  call npm install
)

if not exist ".env" (
  copy .env.example .env
  echo [OK] Frontend .env file created.
)

cd ..

echo.
echo ======================================
echo Setup Complete!
echo ======================================
echo.
echo To start the application:
echo.
echo Terminal 1 - Backend:
echo   cd backend
echo   npm run dev
echo.
echo Terminal 2 - Frontend:
echo   cd frontend
echo   npm start
echo.
echo Demo Credentials:
echo   Admin Username: admin
echo   Admin Password: admin123
echo   Employee Username: emp001
echo   Employee Password: emp123
echo.
echo API Documentation: http://localhost:5000/api/docs
echo Application: http://localhost:3000
echo.

pause
