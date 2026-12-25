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
| PDF | DomPDF (server-side; Blade untuk laporan PDF dan halaman pemeliharaan 503) |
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

Untuk menjalankan seluruh aplikasi dari satu origin di `http://localhost:8000`
tanpa server Vite, bangun frontend lalu jalankan Laravel:

```bash
cd frontend && npm run build
cd ../backend && php artisan serve --host=localhost --port=8000
```

Laravel menyajikan `frontend/dist` untuk semua route non-API (termasuk route
SPA seperti `/login` dan `/admin/statistics`).

## Perintah penting

| Perintah | Lokasi | Fungsi |
|---|---|---|
| `php artisan migrate:fresh --seed` | backend | bangun ulang skema + data awal |
| `php artisan test` | backend | menjalankan PHPUnit |
| `php artisan route:list` | backend | daftar endpoint API |
| `npm run dev` | frontend | server pengembangan Vite |
| `npm run build` | frontend | type-check + build produksi |
| `npm test` | frontend | Vitest (sekali jalan) |
| `php artisan db:seed --class=PerformanceSeeder` | backend | isi dataset uji 1.000 lowongan & 5.000 lamaran (hanya basis data uji) |

## Mode pemeliharaan

Aktifkan mode pemeliharaan agar pengunjung melihat halaman 503 khusus
(`backend/resources/views/errors/503.blade.php`) tanpa mengubah data:

```bash
cd backend
php artisan down --retry=60
# ... pekerjaan pemeliharaan ...
php artisan up
```

Selama mode aktif, halaman web dan endpoint API mengembalikan 503; klien
menerima header `Retry-After`. Data tidak diubah oleh perintah `down`/`up`.

## Pencadangan dan pemulihan basis data

Prosedur memakai utilitas MySQL/MariaDB (`mysqldump` dan `mysql`). Pada
Laragon, binary berada di `C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\`;
tambahkan ke `PATH` atau sebutkan path lengkap. Contoh di bawah memakai
`127.0.0.1:3306`, user `root`, dan database `interntrack`; sesuaikan dengan
`DB_*` pada `backend/.env`.

### Cadangan

```bash
cd backend
mysqldump -h 127.0.0.1 -P 3306 -u root -p \
  --single-transaction --routines --triggers --no-tablespaces \
  interntrack > backup-interntrack-YYYYMMDD-HHmmss.sql
```

Berkas SQL memuat skema dan data seluruh tabel domain. Berkas CV yang
diunggah berada di `backend/storage/app/private/cvs/` dan **tidak** termasuk
dump basis data; cadangkan direktori tersebut terpisah bila diperlukan.

### Pemulihan ke basis data kosong

1. Buat basis data tujuan yang masih kosong:

   ```sql
   CREATE DATABASE interntrack_restore
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

2. Impor cadangan:

   ```bash
   mysql -h 127.0.0.1 -P 3306 -u root -p interntrack_restore < backup-interntrack-YYYYMMDD-HHmmss.sql
   ```

3. Verifikasi seluruh tabel dapat dibaca:

   ```bash
   mysql -h 127.0.0.1 -P 3306 -u root -p interntrack_restore -e "SHOW TABLES; SELECT COUNT(*) AS users FROM users; SELECT COUNT(*) AS jobs FROM jobs; SELECT COUNT(*) AS applications FROM applications;"
   ```

4. Arahkan `DB_DATABASE` pada `.env` ke basis data hasil pemulihan, lalu
   jalankan `php artisan config:clear` dan periksa aplikasi.

Sebagai alternatif pada lingkungan pengembangan, pulihkan ke database baru
lalu bandingkan jumlah baris tabel utama (`users`, `companies`, `jobs`,
`applications`) dengan sumber sebelum mengganti database aktif.

## Dataset uji performa

`PerformanceSeeder` bersifat opsional dan menolak berjalan bila data
`perf-*@interntrack.test` sudah ada. Jalankan **hanya** pada basis data uji:

```bash
cd backend
php artisan migrate --force
php artisan db:seed --class=PerformanceSeeder
```

Dataset berisi 20 perusahaan, 500 mahasiswa, 1.000 lowongan (700 Published),
dan 5.000 lamaran; semua akun memakai password `Password#123`. Jangan
menjalankan seeder ini pada basis data pengembangan/produksi yang berisi data
nyata.

## Dokumentasi

- `docs/PHASE.md` — riwayat lengkap pengembangan Phase 0–16 (keputusan teknis, kontrak API, file, pengujian, catatan tiap fase)
- `docs/PROGRESS.md` — ringkasan kemajuan pengembangan, checklist FR/UI/API, dan persentase penyelesaian
- `docs/DATABASE.md` — referensi skema & kamus data
- `docs/TESTING-REPORT.md` — laporan pengujian & QA: hasil otomatis, NFR, audit responsif, performa, dan risiko tersisa

## Status pengembangan

Fase 0–16 selesai: seluruh fitur fungsional SRS (FR-01…FR-29, UI-01…UI-21,
BR-01…BR-11, 48 endpoint API) telah diimplementasikan dan diuji otomatis, dan
Phase 16 (Pengujian & QA) telah menjalankan verifikasi otomatis, melengkapi
halaman galat UI-19 (403/404/419/429/500), mode pemeliharaan 503, audit
kontras WCAG, code-splitting halaman Admin, audit responsif 360/768/1280 px
(102 tampilan halaman tanpa overflow horizontal), serta pengukuran NFR
performa pada dataset 1.000 lowongan/5.000 lamaran. Tindak lanjut QA menutup
restore dump ke MySQL kosong (NFR-07), pintasan 3 klik jadwal wawancara
Company (NFR-10), UC-01…UC-07 lintas peramban pada Chrome 159 dan Edge 159
(NFR-12, 0 exception runtime), dan muat UI-18 **0,84 dtk** dingin /
0,61–0,68 dtk hangat dengan aset statis + OPcache (NFR-18). Untuk produksi,
sajikan `frontend/dist/assets` langsung dari web server, aktifkan OPcache PHP,
dan setel `APP_DEBUG=false`. Hasil lengkap, termasuk verifikasi manual yang
belum dapat dijalankan di lingkungan ini (NFR-12 Firefox/Safari, instalasi
mesin bersih, dan pengukuran pada MySQL/web server produksi aktual), ada di
`docs/TESTING-REPORT.md`.

Akun Admin awal dibuat oleh `AdminSeeder` dengan kredensial dari `.env`
(`ADMIN_EMAIL`/`ADMIN_PASSWORD`; default pengembangan
`admin@interntrack.local` / `Admin#12345`). Ganti sebelum produksi.
