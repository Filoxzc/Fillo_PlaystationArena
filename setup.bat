@echo off
REM FILLO PLAYSTATION - setup (Windows/XAMPP). Start MySQL di XAMPP dulu.
cd /d "%~dp0"

call composer install || goto :err
if not exist .env copy .env.example .env
call php artisan key:generate || goto :err

set MYSQL=mysql
if exist "C:\xampp\mysql\bin\mysql.exe" set MYSQL=C:\xampp\mysql\bin\mysql.exe
"%MYSQL%" -u root -e "CREATE DATABASE IF NOT EXISTS fillo_playstation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
if errorlevel 1 echo PERINGATAN: buat database fillo_playstation secara manual di phpMyAdmin.

call php artisan migrate:fresh --seed --force || goto :err
call php artisan storage:link

call npm install || goto :err
call npm run build || goto :err

echo.
echo Selesai. Jalankan: php artisan serve  ^>  http://localhost:8000
pause
exit /b 0
:err
echo Terjadi kesalahan pada langkah di atas.
pause
exit /b 1
