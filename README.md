# FILLO PLAYSTATION — Gaming Arena Rental Management System

Aplikasi manajemen operasional rental PlayStation berbasis **Single-Origin SPA + REST API** dalam satu repository Laravel. Backend menyediakan REST API terautentikasi token, sedangkan frontend React dirender melalui satu halaman induk Laravel (`resources/views/app.blade.php`) sehingga seluruh navigasi berjalan cepat tanpa perlu konfigurasi CORS.

---

## 1. Arsitektur Aplikasi

```text
Browser (React 18 + React Router + Tailwind CSS 4)
        │
        ├── Halaman Web (/, /login, /rentals, /customers, ...)
        │     └── routes/web.php -> resources/views/app.blade.php (@vite)
        │
        └── Request Data (/api/* via Axios + Bearer Token)
              └── routes/api.php -> Sanctum Auth + RoleMiddleware -> Controllers -> Eloquent ORM
                                                                                          │
                                                                                          ▼
                                                                      SQLite (Aktif: database/database.sqlite)
                                                                      MySQL XAMPP (Pendamping: fillo_playstation)
```

- **Single-Origin**: Frontend dan API dilayani dari host yang sama (`http://127.0.0.1:8000` / `http://localhost:8000`), sehingga `VITE_API_URL` default ke `/api` dan tidak memerlukan CORS.
- **Asset Bundling**: Vite mengompilasi React dan Tailwind CSS ke `public/build/` untuk mode produksi (`npm run build`), atau via hot-reload (`npm run dev`) saat pengembangan.

---

## 2. Tech Stack & Framework

### Backend
| Kategori | Teknologi / Versi | Peran |
|---|---|---|
| Bahasa | **PHP 8.3.1** (`^8.2`) | Runtime server (ekstensi `pdo_sqlite`, `sqlite3`, `pdo_mysql`, `mbstring`, `openssl`, `gd`, `fileinfo`, `zip`, `curl`) |
| Framework | **Laravel 12.74.0** | Routing, Eloquent ORM, validasi, migrasi, seeder, DB transaction, storage |
| Autentikasi API | **Laravel Sanctum 4.5.0** | Penerbitan & verifikasi `Bearer Token` (`personal_access_tokens`) |
| Utilitas CLI | **Laravel Tinker 2.11.1** | REPL interaktif untuk inspeksi model/database |

### Frontend
| Kategori | Teknologi / Versi | Peran |
|---|---|---|
| Framework UI | **React 18.3.1** | Komponen antarmuka reaktif dan manajemen state |
| Routing SPA | **React Router DOM 6.30.6** | Routing halaman sisi klien + proteksi route berdasarkan login & role |
| Styling | **Tailwind CSS 4.3.5** | Utility styling dengan tema dark neon gaming HUD (`Chakra Petch` + `Barlow`) |
| HTTP Client | **Axios 1.21.1** | Komunikasi ke `/api`, injeksi header token otomatis, dan redirect saat `401` |
| Ikon | **Lucide React 1.85.0** | Ikon konsisten pada sidebar, tabel, modal, dan kartu metrik |
| Bundler | **Vite 5.4.21** + `laravel-vite-plugin` | Kompilasi modul JSX/CSS ke `public/build/manifest.json` |

---

## 3. Database & Skema Tabel

### Koneksi Database
- **Database Utama (Aktif)**: **SQLite 3.40.0** pada `database/database.sqlite` (`DB_CONNECTION=sqlite` di `.env`).
- **Database Pendamping (MySQL XAMPP)**: Database `fillo_playstation` (`utf8mb4_unicode_ci` di `127.0.0.1:3306`) memiliki skema tabel dan data awal yang sama. Untuk berpindah ke MySQL, cukup ubah `DB_CONNECTION=mysql` di `.env`.

### Daftar Tabel (16 Tabel)

#### A. Tabel Inti Bisnis (7 Tabel)
| Tabel | Kolom Utama | Fungsi |
|---|---|---|
| `users` | `id`, `name`, `email` (unique), `password`, `role` (`admin` \| `petugas`) | Akun admin dan petugas kasir |
| `customers` | `id`, `customer_code` (`CUS-0001`), `name`, `phone`, `address` | Data master pelanggan |
| `playstations` | `id`, `ps_code` (`PS-001`), `name`, `type` (`PS3`\|`PS4`\|`PS5`), `price_per_hour`, `status` (`available`\|`rented`\|`maintenance`), `description`, `image` | Inventaris unit PlayStation dan tarif per jam |
| `rentals` | `id`, `rental_code` (`RNT-YYYYMMDD-0001`), `customer_id`, `user_id`, `rental_date`, `start_time`, `planned_end_time`, `actual_end_time`, `total_hours`, `total_price`, `status` (`ongoing`\|`completed`\|`late`\|`cancelled`) | Header transaksi penyewaan |
| `rental_details` | `id`, `rental_id`, `playstation_id`, `price_per_hour`, `duration`, `subtotal` | Item unit yang disewa (mendukung multi-unit dalam 1 transaksi) |
| `payments` | `id`, `rental_id`, `received_by`, `amount`, `payment_method` (`cash`\|`transfer`\|`qris`), `payment_status` (`unpaid`\|`paid`\|`partial`), `payment_date`, `proof_image` | Catatan pembayaran penuh maupun cicilan + bukti bayar |
| `maintenance` | `id`, `playstation_id`, `description`, `maintenance_date`, `completed_date`, `cost`, `status` (`scheduled`\|`in_progress`\|`completed`) | Riwayat perawatan dan perbaikan unit |

#### B. Tabel Sistem Laravel (9 Tabel)
`personal_access_tokens`, `sessions`, `password_reset_tokens`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, dan `migrations`.

### Relasi Utama
- `customers` `1 ──< N` `rentals` (`restrictOnDelete`: pelanggan yang memiliki riwayat sewa tidak dapat dihapus).
- `users` `1 ──< N` `rentals` (`restrictOnDelete`) dan `users` `1 ──< N` `payments` melalui `received_by` (`nullOnDelete`).
- `rentals` `1 ──< N` `rental_details` (`cascadeOnDelete`) dan `rentals` `1 ──< N` `payments` (`cascadeOnDelete`).
- `playstations` `1 ──< N` `rental_details` (`restrictOnDelete`) dan `playstations` `1 ──< N` `maintenance` (`cascadeOnDelete`).

---

## 4. Autentikasi & Hak Akses (RBAC)

- **Login Berbasis Token**: `POST /api/login` dibatasi rate limiter `throttle:10,1` (maks. 10 kali/menit) dan mengembalikan Sanctum token (`fillo-spa`). Token disimpan di `localStorage` (`fillo_token`) dan dikirim sebagai `Authorization: Bearer <token>`.
- **Role Middleware (`role:admin`)**: Didefinisikan di `app/Http/Middleware/RoleMiddleware.php`.

| Modul | Admin | Petugas |
|---|:---:|:---:|
| Dashboard, Pelanggan, Rental/Pengembalian, Pembayaran | ✔ | ✔ |
| Unit PS | CRUD penuh | Hanya lihat |
| Maintenance, Laporan, Akun Petugas | ✔ | ✖ |

---

## 5. Dokumentasi API (`/api/*`)

Semua endpoint (kecuali `/api/login`) wajib menggunakan middleware `auth:sanctum` dan header `Accept: application/json`. Error pada `/api/*` selalu dirender sebagai JSON (`bootstrap/app.php`).

### Auth & Dashboard
| Method | Endpoint | Keterangan |
|---|---|---|
| `POST` | `/api/login` | Validasi kredensial & terbitkan token |
| `POST` | `/api/logout` | Hapus token yang sedang dipakai |
| `GET` | `/api/me` | Ambil profil user yang sedang login |
| `GET` | `/api/dashboard` | Statistik unit, pendapatan hari/bulan ini, grafik 7 hari, rental aktif, aktivitas terbaru |

### Pelanggan (`CustomerController`)
| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/customers?search=` | Daftar pelanggan beserta jumlah transaksi |
| `POST` | `/api/customers` | Tambah pelanggan (`customer_code` otomatis) |
| `GET` | `/api/customers/{id}` | Detail pelanggan beserta riwayat rental |
| `PUT` | `/api/customers/{id}` | Ubah data pelanggan |
| `DELETE` | `/api/customers/{id}` | Hapus pelanggan (gagal `422` jika punya riwayat rental) |

### Unit PlayStation (`PlaystationController`)
| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| `GET` | `/api/playstations?search=&type=&status=` | Admin, Petugas | Filter daftar unit |
| `GET` | `/api/playstations/{id}` | Admin, Petugas | Detail unit |
| `POST` | `/api/playstations` | Admin | Tambah unit + upload foto opsional (`image`, maks 4 MB) |
| `PUT` | `/api/playstations/{id}` | Admin | Update unit (frontend mengirim `POST` + `_method=PUT` untuk `FormData`) |
| `DELETE` | `/api/playstations/{id}` | Admin | Hapus unit (ditolak jika `rented` atau punya riwayat rental) |

### Transaksi Rental (`RentalController`)
| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/rentals?status=&search=&from=&to=` | Daftar transaksi (otomatis sinkron status terlambat) |
| `POST` | `/api/rentals` | Buat rental baru (`customer_id`, `items[{ playstation_id, duration }]`) |
| `GET` | `/api/rentals/{id}` | Detail transaksi lengkap dengan unit & pembayaran |
| `PUT` | `/api/rentals/{id}` | Edit transaksi aktif (`customer_id`, `start_time`, daftar unit & durasi) |
| `PUT` | `/api/rentals/{id}/return` | Proses pengembalian unit & hitung ulang durasi + tagihan aktual |
| `PUT` | `/api/rentals/{id}/cancel` | Batalkan transaksi aktif (hanya jika belum ada pembayaran) |
| `DELETE` | `/api/rentals/{id}` | Hapus transaksi berstatus `cancelled` tanpa pembayaran |

### Pembayaran (`PaymentController`)
| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/payments?method=&rental_id=&from=&to=` | Daftar pembayaran |
| `POST` | `/api/payments` | Catat pembayaran (`cash`/`transfer`/`qris`) + bukti gambar opsional (`proof`) |
| `GET` | `/api/payments/{id}` | Detail pembayaran |
| `PUT` | `/api/payments/{id}` | Update pembayaran (via `POST` + `_method=PUT` untuk `FormData`) |
| `DELETE` | `/api/payments/{id}` | Hapus pembayaran & hitung ulang status tagihan rental |

### Modul Khusus Admin (`role:admin`)
| Method | Endpoint | Keterangan |
|---|---|---|
| `GET/POST/PUT/DELETE` | `/api/maintenance` | CRUD perawatan unit (`MaintenanceController`) |
| `GET/POST/PUT/DELETE` | `/api/users` | CRUD akun admin & petugas (`UserController`) |
| `GET` | `/api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD` | Ringkasan pendapatan, piutang, rekap harian/mingguan/bulanan, top unit & pelanggan (`ReportController`) |

---

## 6. Aturan Bisnis Penting

1. **Anti Transaksi Ganda**: Pembuatan & pengeditan rental membungkus proses dalam `DB::transaction()` dan mengunci unit memakai `lockForUpdate()`, memastikan status unit `available` dan tidak terikat transaksi `ongoing`/`late`.
2. **Toleransi & Pembulatan Jam (`GRACE_MINUTES = 5`)**: Saat pengembalian, durasi aktual dalam menit dikurangi 5 menit toleransi lalu dibulatkan ke atas per jam (minimal 1 jam).
3. **Deteksi Terlambat Otomatis**: `Rental::syncLate()` menandai transaksi `ongoing` yang melewati `planned_end_time` menjadi `late`.
4. **Sinkronisasi Status Pembayaran**: `Payment::resync()` menghitung akumulasi pembayaran secara kronologis (`unpaid`, `partial`, `paid`) dan menolak nominal yang melebihi sisa tagihan.
5. **Sinkronisasi Status Unit & Maintenance**: `Maintenance::syncUnit()` otomatis mengubah status unit menjadi `maintenance` saat berstatus `in_progress` dan mengembalikannya ke `available` setelah `completed`/dihapus. Unit yang sedang `rented` tidak boleh masuk maintenance sebelum dikembalikan.

---

## 7. Struktur Direktori

```text
Fillo_PlaystationArena/
├── app/
│   ├── Http/Controllers/Api/   # Auth, Customer, Dashboard, Maintenance, Payment, Playstation, Rental, Report, User
│   ├── Http/Middleware/        # RoleMiddleware
│   └── Models/                 # Customer, Maintenance, Payment, Playstation, Rental, RentalDetail, User
├── config/                     # database.php, filesystems.php, sanctum.php, app.php, ...
├── database/
│   ├── database.sqlite         # File database SQLite aktif
│   ├── migrations/             # Skema users, sanctum, cache, jobs, dan tabel bisnis Fillo
│   └── seeders/                # DatabaseSeeder (akun demo, 10 unit PS, 15 pelanggan, riwayat transaksi)
├── public/
│   ├── build/                  # Hasil kompilasi Vite (manifest.json, JS, CSS)
│   └── storage/                # Symlink ke storage/app/public (foto unit & bukti bayar)
├── resources/
│   ├── js/
│   │   ├── components/         # DataTable, Modal, Navbar, Sidebar, StatCard, PaymentFormModal, ui
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── hooks/              # useFetch, useNow
│   │   ├── layouts/            # DashboardLayout
│   │   ├── pages/              # Dashboard, Login, Customers, Playstations, Rentals, Payments, Maintenance, Reports, Users
│   │   ├── services/           # api.js (Axios + helper FormData & errMsg)
│   │   └── utils/              # format.js (Rupiah, tanggal ID, countdown)
│   └── views/app.blade.php     # Entry HTML untuk React SPA
└── routes/
    ├── api.php                 # Seluruh endpoint REST API
    └── web.php                 # Catch-all route -> app.blade.php
```

---

## 8. Prasyarat, Instalasi & Menjalankan Aplikasi

### Prasyarat
- **PHP 8.2+** (ekstensi `pdo_sqlite`, `sqlite3`, dan `pdo_mysql` aktif di `php.ini`)
- **Composer**, **Node.js 18+**, dan **MySQL** (XAMPP opsional jika ingin memakai koneksi MySQL)

### Instalasi Manual
```bash
composer install
copy .env.example .env         # Linux/macOS: cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan storage:link
npm install
npm run build
```

> Project ini dikonfigurasi memakai **SQLite** (`DB_CONNECTION=sqlite` pada `.env`). Untuk berpindah ke **MySQL XAMPP**, ubah `DB_CONNECTION=mysql` di `.env` dan pastikan database `fillo_playstation` tersedia.

### Menjalankan Aplikasi
- **Mode Normal (Produksi / Build)**:
  ```bash
  php artisan serve
  ```
  Buka `http://127.0.0.1:8000` atau `http://localhost:8000`.
- **Mode Pengembangan (Hot Reload)**:
  Jalankan dua terminal terpisah: `php artisan serve` dan `npm run dev`. *(Hapus `public/hot` bila kembali menggunakan hasil `npm run build`.)*

### Akun Demo (Seeder)
| Role | Email | Password |
|---|---|---|
| Admin | `admin@fillo.test` | `password` |
| Petugas | `petugas@fillo.test` | `password` |

---

## 9. Catatan Operasional
- **Zona Waktu & Bahasa**: `Asia/Jakarta` (`APP_LOCALE=id`).
- **Media Upload**: Gambar unit disimpan di `storage/app/public/playstations` dan bukti pembayaran di `storage/app/public/proofs`, diakses melalui `/storage/...` (memerlukan `php artisan storage:link`).
