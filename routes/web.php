<?php

use Illuminate\Support\Facades\Route;

// Semua halaman (/, /login, /rentals, dst.) dilayani oleh aplikasi React.
// Jalur /api, /storage, /build dan /up tidak ikut ditangkap.
Route::view('/{any?}', 'app')->where('any', '^(?!api|storage|build|up).*$');
