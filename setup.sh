#!/usr/bin/env bash
# FILLO PLAYSTATION - setup (Linux/macOS). Pastikan MySQL sudah berjalan.
set -e
cd "$(dirname "$0")"
command -v composer >/dev/null || { echo "Composer belum terpasang"; exit 1; }
command -v npm >/dev/null || { echo "Node.js/npm belum terpasang"; exit 1; }

composer install
[ -f .env ] || cp .env.example .env
php artisan key:generate

mysql -u root -e "CREATE DATABASE IF NOT EXISTS fillo_playstation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" \
  || echo "PERINGATAN: buat database fillo_playstation secara manual (phpMyAdmin)."

php artisan migrate:fresh --seed --force
php artisan storage:link || true

npm install
npm run build
echo "Selesai. Jalankan: php artisan serve  ->  http://localhost:8000"
