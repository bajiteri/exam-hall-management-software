@echo off
title ExamMS - Installation
echo =============================================
echo   Exam Management Software - Installation
echo =============================================
echo.
echo Installing dependencies (this may take a few minutes)...
echo.
npm install --production
echo.
echo =============================================
echo   Installation Complete!
echo =============================================
echo.
echo Next steps:
echo   1. Copy .env.example to .env
echo   2. Edit .env with your PostgreSQL password
echo   3. Run db-setup.bat to create database tables
echo   4. Run start.bat to start the application
echo.
pause
