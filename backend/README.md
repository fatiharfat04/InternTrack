# InternTrack — Backend (Laravel 13)

REST API InternTrack. Seluruh aturan bisnis, otorisasi, validasi, penyimpanan CV,
notifikasi, dan ekspor PDF dijalankan di sini. Frontend hanya mengonsumsi API.

## Menjalankan

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

API tersedia di `http://localhost:8000/api`. Autentikasi memakai Sanctum
stateful SPA (cookie sesi + CSRF), bukan token bearer.

## Struktur utama

| Folder | Isi |
|---|---|
| `app/Enums` | enum domain (role, jenjang, status) |
| `app/Http/Controllers/Api` | controller per kelompok endpoint |
| `app/Http/Requests` | validasi Form Request |
| `app/Http/Resources` | bentuk respons API |
| `app/Models` | model Eloquent |
| `app/Policies` | otorisasi kepemilikan & peran |
| `app/Services` | transaksi bisnis (lamaran, status, wawancara, verifikasi) |
| `app/Notifications` | notifikasi database |
| `routes/api.php` | definisi endpoint |
| `database/migrations` | skema 9 tabel domain |
| `database/seeders` | Admin, kategori, data demo |

## Pengujian

```bash
php artisan test
```

Dokumentasi lengkap ada di `../README.md` dan `../docs/`.
