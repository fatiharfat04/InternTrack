# InternTrack

Platform manajemen magang dan rekrutmen yang menghubungkan pelajar/mahasiswa,
perusahaan mitra, dan administrator platform.

Aplikasi dibangun mengikuti **SRS_InternTrack_v0.7.docx** sebagai satu-satunya
sumber kebenaran requirement (FR-01…FR-29, BR-01…BR-11, UI-01…UI-21,
NFR-01…NFR-30).

## Stack

| Lapisan | Teknologi |
|---|---|
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS 4 + React Router 7 + Chart.js |
| Backend | Laravel 13 (PHP 8.4) + Sanctum stateful SPA |
| Database | MySQL 8.4 (`interntrack`) |
| PDF | DomPDF (server-side, satu-satunya Blade) |
| Pengujian | PHPUnit (backend), Vitest + React Testing Library (frontend) |

Token autentikasi **tidak** disimpan di `localStorage`/`sessionStorage`.
Sesi memakai cookie HttpOnly + header `X-XSRF-TOKEN` (Sanctum SPA).

## Struktur repositori

```
InternTrack/
├─ backend/     Laravel 13 — REST API /api/*, policy, service, migration, seeder
├─ frontend/    React SPA — halaman, api client, auth context, route guard
├─ docs/        dokumen audit, arsitektur, API, database, laporan pengujian
│  └─ reference/frontend-demo/   arsip prototipe visual awal
├─ SRS_InternTrack_v0.7.docx
└─ README.md
```

## Prasyarat

- PHP 8.3+ (diuji pada PHP 8.4.12) dengan ekstensi `pdo_mysql`, `mbstring`,
  `openssl`, `fileinfo`, `gd`, `zip`, `curl`, `dom`
- Composer 2.x
- Node.js 20+ dan npm
- MySQL 8.x yang berjalan di `127.0.0.1:3306`

## Instalasi

### 1. Database

Jalankan MySQL (pada Laragon: menu **Start All**), lalu buat database:

```sql
CREATE DATABASE interntrack
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### 2. Backend

```bash
cd backend
composer install
cp .env.example .env        # Windows: copy .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve           # http://localhost:8000
```

Sesuaikan `DB_USERNAME` / `DB_PASSWORD` pada `backend/.env` bila perlu.
Konfigurasi bawaan: `DB_DATABASE=interntrack`, `DB_USERNAME=root`, password kosong.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Vite mem-proxy `/api` dan `/sanctum` ke `http://localhost:8000`, sehingga SPA
dan API berbagi origin `localhost:5173` dan cookie sesi Sanctum dapat dipakai
tanpa konfigurasi CORS lintas origin.

## Perintah penting

| Perintah | Lokasi | Fungsi |
|---|---|---|
| `php artisan migrate:fresh --seed` | backend | bangun ulang skema + data awal |
| `php artisan test` | backend | menjalankan PHPUnit |
| `php artisan route:list` | backend | daftar endpoint API |
| `npm run dev` | frontend | server pengembangan Vite |
| `npm run build` | frontend | type-check + build produksi |
| `npm test` | frontend | Vitest (sekali jalan) |

## Dokumentasi

- `docs/PHASE-0-PROJECT-AUDIT.md` — audit kondisi awal proyek
- `docs/PHASE-1-ARCHITECTURE.md` — arsitektur, matriks otorisasi, kontrak API
- `docs/PHASE-2-SETUP.md` — setup lingkungan & tooling
- `docs/PHASE-3-DATABASE.md` — implementasi skema basis data
- `docs/PHASE-4-AUTH.md` — autentikasi, sesi, dan profil akun
- `docs/PHASE-5-PROFILE.md` — profil pendidikan Student & profil/verifikasi perusahaan
- `docs/PHASE-6-JOBS.md` — lowongan publik, kategori, dan pengajuan lamaran
- `docs/PHASE-7-JOBS.md` — manajemen lowongan Company & penutupan otomatis
- `docs/PHASE-8-APPLICATIONS.md` — riwayat, pembatalan lamaran & jadwal wawancara Student
- `docs/PHASE-9-APPLICANTS.md` — manajemen pelamar Company, status seleksi & penjadwalan wawancara
- `docs/PHASE-10-NOTIFICATIONS.md` — notifikasi dalam aplikasi (UI-20, NTF-01/NTF-02)
- `docs/DATABASE.md` — referensi skema & kamus data
- `docs/TESTING-REPORT.md` — hasil pengujian (diisi pada fase pengujian)

## Status pengembangan

Fase 0–10 selesai: audit, arsitektur, setup, skema basis data 9 tabel,
autentikasi & akun (UI-01, UI-02, UI-04), profil pendidikan Student (UI-05),
profil/verifikasi perusahaan (UI-10), lowongan publik dan pengajuan lamaran
Student (UI-06, UI-07, UI-21), manajemen lowongan Company (UI-11), riwayat,
timeline, pembatalan lamaran, dan jadwal wawancara Student (UI-08, UI-09),
manajemen pelamar Company, perubahan status seleksi, dan penjadwalan
wawancara (UI-12, UI-13), serta notifikasi dalam aplikasi untuk semua role
(UI-20, NTF-01, NTF-02).

Modul pengelolaan Admin (pengguna, verifikasi perusahaan, kategori, pemantauan
lowongan dan lamaran, statistik) dikerjakan pada fase berikutnya.

Akun Admin awal dibuat oleh `AdminSeeder` dengan kredensial dari `.env`
(`ADMIN_EMAIL`/`ADMIN_PASSWORD`; default pengembangan
`admin@interntrack.local` / `Admin#12345`). Ganti sebelum produksi.
