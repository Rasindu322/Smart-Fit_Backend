@echo off
REM Backend Deployment Script for Windows
REM This script helps deploy the backend to various platforms

echo 🚀 Smart-Fit Backend Deployment Script
echo =====================================

REM Check if dist directory exists
if not exist "dist" (
    echo ❌ dist directory not found. Please run 'npm run build' first.
    exit /b 1
)

echo 📦 Preparing deployment package...

REM Create deployments directory if it doesn't exist
if not exist "deployments" mkdir deployments

REM Get timestamp for deployment name
for /f "tokens=2 delims==" %%i in ('wmic os get localdatetime /value') do set datetime=%%i
set DEPLOYMENT_NAME=smartfit-backend-%datetime:~0,8%-%datetime:~8,6%

REM Copy dist to deployments
xcopy /E /I /H /Y "dist" "deployments\%DEPLOYMENT_NAME%"

REM Create zip archive (requires 7zip or similar)
if exist "C:\Program Files\7-Zip\7z.exe" (
    "C:\Program Files\7-Zip\7z.exe" a -tzip "deployments\%DEPLOYMENT_NAME%.zip" "deployments\%DEPLOYMENT_NAME%\*"
    echo ✅ Deployment package created: deployments\%DEPLOYMENT_NAME%.zip
) else (
    echo ✅ Deployment directory created: deployments\%DEPLOYMENT_NAME%
    echo Note: Install 7-Zip for automatic zip creation
)

echo.
echo 📋 Deployment Instructions:
echo 1. Upload deployments\%DEPLOYMENT_NAME% to your server
echo 2. Extract the files
echo 3. cd %DEPLOYMENT_NAME%
echo 4. npm install --production
echo 5. Set up your .env file (see .env.example)
echo 6. npm start
echo.
echo 🔧 For PM2 (recommended for production):
echo    npm install -g pm2
echo    pm2 start server.js --name smartfit-backend
echo    pm2 save
echo    pm2 startup
echo.
pause