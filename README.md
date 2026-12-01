# FILLO PLAYSTATION — Gaming Arena Rental Management System

Satu project **Laravel 12** (REST API + Sanctum) dengan antarmuka **React 18 + Tailwind 4** yang
dibundel oleh Vite di dalam project yang sama. Database MySQL.

```
fillo-playstation/
├── app/                 Models, Controllers/Api, Middleware
├── bootstrap/ config/ routes/ database/ (migrations + seeder)
├── resources/
│   ├── js/              Aplikasi React (pages, components, context, services, ...)
│   └── views/app.blade.php   Halaman induk yang memuat React via @vite
├── routes/web.php       Catch-all -> app.blade.php (React Router yang menangani halaman)
├── routes/api.php       Endpoint API (/api/...)
└── public/
```

Frontend dan API kini satu origin (`http://localhost:8000`), jadi **CORS tidak diperlukan lagi**
dan `VITE_API_URL` tidak perlu diatur (default `/api`).

## Prasyarat
PHP 8.2+ (ekstensi pdo_mysql), Composer, Node.js 18+, MySQL (XAMPP boleh).

## Instalasi cepat
1. Start **MySQL** (XAMPP Control Panel).
2. Jalankan script setup:
   - Windows: klik dua kali `setup.bat`
   - Linux/macOS: `bash setup.sh`
3. Jalankan aplikasi:
   ```
   php artisan serve
   ```
   Buka http://localhost:8000

### Instalasi manual
```
composer install
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
# buat database `fillo_playstation` (utf8mb4_unicode_ci) di phpMyAdmin
php artisan migrate:fresh --seed
php artisan storage:link
npm install
npm run build                 # produksi/sekali jalan
```
Jika MySQL memakai password, ubah `DB_PASSWORD` di `.env`.

### Mode pengembangan (hot reload)
Jalankan dua terminal: `php artisan serve` dan `npm run dev`. (Hapus `public/hot` bila
beralih kembali ke hasil `npm run build` dan halaman tampil kosong.)

> Disarankan memakai `php artisan serve`. Jika memakai Apache XAMPP, arahkan DocumentRoot/VirtualHost
> ke folder `public/`.

## Akun demo (dari seeder)
| Role | Email | Password |
|---|---|---|
| Admin | admin@fillo.test | password |
| Petugas | petugas@fillo.test | password |

## Hak akses
| Modul | Admin | Petugas |
|---|---|---|
| Dashboard, Pelanggan, Rental/Pengembalian, Pembayaran | ✔ | ✔ |
| Unit PS | CRUD | hanya lihat |
| Maintenance, Laporan, Akun Petugas | ✔ | ✖ |

## Endpoint utama (`Authorization: Bearer <token>`)
POST `/api/login`, `/api/logout`, GET `/api/me`, GET `/api/dashboard`, CRUD `/api/customers`,
`/api/playstations`, `/api/rentals` (+ `PUT /{id}/return`, `/cancel`), `/api/payments`,
`/api/maintenance`, `/api/users`, GET `/api/reports?from=&to=`.

## Catatan
- Zona waktu `Asia/Jakarta`. Upload gambar di `storage/app/public` (butuh `php artisan storage:link`).
- Aturan bisnis (anti transaksi ganda, pembulatan jam, maintenance, status pembayaran) tidak berubah dari versi sebelumnya.
