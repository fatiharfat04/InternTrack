# InternTrack — Laporan Pengujian & QA (Phase 16)

**Tanggal:** 23 Desember 2026
**Acuan:** `SRS_InternTrack_v0.7.docx` (FR-01…FR-29, BR-01…BR-11, UI-01…UI-21, NFR-01…NFR-30)
**Lingkungan uji:** Windows 10/11 x64, Laragon, PHP 8.4.12 (NTS; `php_opcache.dll` tersedia dan dimuat eksplisit pada pengukuran ulang NFR-18), MySQL 8.4.3, Node.js 24.22.1, Chrome 159, Edge 159, Firefox 162.

---

## 1. Ringkasan hasil

| Area | Hasil |
|---|---|
| Test backend (PHPUnit) | **194 test / 1855 assertion — lulus** |
| Test frontend (Vitest + RTL) | **205 test / 27 file — lulus** |
| Type-check frontend (`tsc --noEmit`) | Lulus |
| Build produksi frontend | Lulus; bundle utama 461,88 kB (gzip 118,66 kB); halaman Admin dipecah lazy termasuk `AdminStatisticsPage` 209,85 kB (gzip 72,77 kB); tidak ada peringatan Vite > 500 kB |
| Pint (`--dirty --format agent`) | Lulus |
| UI-19 (halaman 403/404/419/429/500) | Selesai; 10 test frontend baru; rute publik `/403`…`/500` |
| Mode pemeliharaan (NFR-03) | Terverifikasi: `php artisan down --retry=60` → halaman 503 khusus; data tidak berubah; `php artisan up` → 200 |
| Responsif 360/768/1280 px (NFR-08) | **102 tampilan halaman** (34 rute × 3 lebar) — **0 overflow horizontal** |
| Kontras WCAG 2.1 AA (NFR-11) | Lulus; tombol utama diperbaiki dari 3,83:1 menjadi 5,58:1 |
| Performa dataset 1.000 lowongan / 5.000 lamaran (NFR-15…17) | Lulus pada lingkungan uji terisolasi (batas memori 128 MB, SQLite) |
| UI-18 dengan Chart.js (NFR-18) | Lulus setelah aset statis + OPcache: API p95 670 ms (awal), muat dingin pertama ulang **0,84 dtk**, hangat **0,61–0,68 dtk**; tanpa OPcache/aset statis 4,09 dtk — lihat §5.4 |
| Backup/restore (NFR-07) | Dump terverifikasi dan restore ke MySQL kosong berhasil: 13 tabel, seluruh jumlah baris cocok, endpoint aplikasi 200 — lihat §6 |
| Multi-browser (NFR-12) / instalasi bersih (NFR-13) | Chrome 159 & Edge 159: **UC-01…UC-07 lengkap lulus, 0 exception runtime**; Firefox 162 headless gagal lingkungan grafis; Safari tidak tersedia; NFR-13 belum — lihat §7 |

---

## 2. Pengujian otomatis

### 2.1 Backend

```bash
cd backend
php artisan test --compact
php vendor/bin/pint --dirty --format agent
```

- **194 test lulus, 1855 assertion**.
- Cakupan utama yang sudah teruji sebelumnya tetap hijau: autentikasi &
  rate limit (6 percobaan gagal → 429), CSRF tanpa token → 419, otorisasi
  peran (401/403/404), BR-01…BR-11, unggah CV PDF ≤ 2 MB, transisi status
  dan riwayat, notifikasi, manajemen pengguna/verifikasi/kategori Admin,
  pemantauan tanpa CV, statistik & ekspor PDF, serta seluruh endpoint 405
  untuk metode tidak sah.
- Tambahan tindak lanjut NFR-12: `test_registrasi_langsung_membuat_sesi_login`
  memastikan AUTH-01 membuat sesi server sehingga `GET /api/user` setelah
  registrasi mengembalikan 200. Perbaikan `AuthController@register` memanggil
  `Auth::login($user)` dan `$request->session()->regenerate()`.
- Perubahan Phase 16 di backend: rute penyajian SPA + MIME aset di
  `routes/web.php`, halaman `resources/views/errors/503.blade.php`, dan
  `PerformanceSeeder` opsional. Pint bersih.

### 2.2 Frontend

```bash
cd frontend
npx vitest run
npx tsc --noEmit
npm run build
```

- **205 test lulus pada 27 file** (191 → 201 test/26 file pada Phase 16; +2 test tindak lanjut NFR-10; +2 test tindak lanjut NFR-12).
- `ErrorPages.test.tsx` (10 test): memeriksa kode, judul, tombol/tautan
  untuk 403, 404, 419, 429, 500, serta akses publik rute `/403`, `/404`,
  `/419`, `/429`, `/500` melalui `<App />`.
- `CompanyApplicantDetailPage.test.tsx` (+2 test): pintasan `?schedule=1`
  membuka formulir **Tambah Jadwal Wawancara** untuk lamaran Interview dan
  tidak membukanya untuk lamaran berstatus akhir.
- `redirect.test.ts` (+2 test): `resolvePostAuthPath` menolak `from` yang
  berada di area role lain (`/student`, `/company`, `/admin`) dan kembali ke
  beranda role, sehingga login Admin/Company setelah logout tidak diarahkan
  ke halaman role lain yang berujung 403.
- Code splitting: semua halaman Admin (`AdminUsersPage`, `AdminCompaniesPage`,
  `AdminCategoriesPage`, `AdminMonitoringPage`, `AdminStatisticsPage`)
  dimuat dengan `React.lazy` + `<Suspense>`; fallback memakai `PageLoader`.
  Bundle utama turun dari 719,63 kB menjadi 461,88 kB dan peringatan chunk
  > 500 kB hilang (N-37 ditutup).
- Build final: `dist/assets/index-BjfIPenM.js` 461,88 kB (gzip 118,66 kB),
  `dist/assets/index-CHZ-Gu8-.css` 34,15 kB (gzip 7,14 kB),
  `dist/assets/AdminStatisticsPage-DxOTjix3.js` 209,85 kB (gzip 72,77 kB),
  ditambah chunk kecil halaman Admin lain.

### 2.5 Pintasan penjadwalan wawancara Company (NFR-10)

Agar formulir jadwal wawancara Company dapat dicapai dalam **3 klik dari
dashboard** (Dashboard → Kelola Pelamar → Lihat Pelamar → Jadwalkan/Tambah
Jadwal), tautan **Jadwalkan Wawancara** (Shortlisted) atau **Tambah Jadwal**
(Interview) ditambahkan pada kartu pelamar di `CompanyApplicantsPage`, dengan
tujuan `/company/applicants/:id?schedule=1`. `CompanyApplicantDetailPage`
membaca parameter tersebut satu kali setelah data pertama dimuat dan membuka
formulir tambah jadwal hanya bila status Shortlisted atau Interview; setelah
submit/reload parameter tidak membuka ulang formulir. Diverifikasi lewat
Vitest (2 test baru) dan smoke test Chrome headless nyata (3 klik dari
dashboard membuka formulir; halaman daftar & detail pada 360 px tanpa
overflow horizontal).

### 2.3 UI-19 — halaman galat

- `ForbiddenPage.tsx` menyediakan 403, 404, 419, 429, dan 500 dalam satu
  modul dengan tampilan konsisten; 419 memiliki tombol **Muat Ulang Halaman**
  dan tautan **Masuk Kembali**; 429 memiliki **Coba Lagi**; 500 memiliki
  **Muat Ulang Halaman**; 403/404 memiliki tautan beranda/login.
- Rute publik `/403`, `/404`, `/419`, `/429`, `/500` ditambahkan di
  `App.tsx`; catch-all `*` menampilkan 404.
- Warna tombol utama diubah dari `#678983` ke `#4F6E68` (hover `#3F5A55`)
  di 26 berkas sumber agar memenuhi NFR-11.

### 2.4 Mode pemeliharaan (NFR-03)

```bash
cd backend
php artisan down --retry=60
# akses http://localhost:8000/ dan /api/jobs
php artisan up
```

Hasil yang terverifikasi sebelumnya:

- `/` mengembalikan **503** dengan halaman Blade kustom berjudul
  **Sistem Sedang Dalam Pemeliharaan** (tanpa aset eksternal);
- `/api/jobs` mengembalikan **503**;
- jumlah baris tabel utama (`users`, `jobs`, `applications`) tidak berubah
  selama pemeliharaan;
- setelah `up`, `/` kembali **200**.

### 2.6 Lintas peramban (NFR-12) — UC-01…UC-07

Metode: skrip E2E CDP memakai WebSocket native Node 24 terhadap Chrome 159
dan Edge 159 headless, dengan sesi Sanctum nyata pada server Laravel +
SQLite sementara `localhost:8012` (basis data pengembangan MySQL tidak
disentuh). Data uji: dataset performa `PerformanceSeeder` ditambah akun
perusahaan pending khusus per peramban. Setiap langkah diverifikasi lewat
UI nyata dan respons API:

| UC | Langkah terverifikasi | Chrome 159 | Edge 159 |
|---|---|---|---|
| UC-01 | Registrasi Student → dashboard → logout → login akun terdaftar | ✅ | ✅ |
| UC-02 | Admin menyetujui verifikasi perusahaan pending | ✅ | ✅ |
| UC-03 | Company membuat lowongan Draft → mempublikasikan | ✅ | ✅ |
| UC-04 | Pencarian/filter lowongan publik → buka detail | ✅ | ✅ |
| UC-05 | Student melamar dengan unggah CV PDF | ✅ | ✅ |
| UC-06 | Company mengubah status Submitted → Reviewing → Shortlisted | ✅ | ✅ |
| UC-07 | Pintasan `?schedule=1`, simpan wawancara, verifikasi halaman Student | ✅ | ✅ |

Kedua peramban menyelesaikan seluruh langkah dengan **0 exception runtime**.
Temuan yang langsung diperbaiki selama pengujian:

1. **Registrasi tidak membuat sesi server** — `POST /api/register` sekarang
   memanggil `Auth::login` + regenerate session; sebelumnya dashboard tampil
   di klien tetapi logout/reload mendapat 401. Ditambah 1 test backend.
2. **Redirect pasca-login lintas role** — state `from` `/student` yang
   tersisa setelah logout membuat Admin yang login diarahkan ke `/student`
   dan menerima 403. `resolvePostAuthPath` kini memvalidasi prefiks area
   role; ditambah 2 test frontend.

Firefox 162 headless tetap gagal render karena batasan lingkungan
`RenderCompositorSWGL failed mapping default framebuffer`; Safari tidak
tersedia di Windows. NFR-12 tetap **sebagian** (2 dari 4 peramban).

---

## 3. Audit responsif (NFR-08)

Metode: Chrome headless 159 via CDP, `Emulation.setDeviceMetricsOverride`
pada lebar **360 px, 768 px, dan 1280 px** (tinggi 800 px), login per peran
memakai sesi Sanctum nyata, lalu mengukur
`document.documentElement.scrollWidth` dan `document.body.scrollWidth`
terhadap `window.innerWidth`.

**34 rute × 3 lebar = 102 tampilan; 0 kegagalan overflow/redirect.**

Rute yang diperiksa:

- Publik: `/login`, `/register`, `/`, `/jobs/1`, `/403`, `/404`, `/419`,
  `/429`, `/500`
- Student: `/student`, `/student/education`, `/student/applications`,
  `/student/applications/1`, `/student/interviews`, `/notifications`,
  `/account`
- Company: `/company`, `/company/profile`, `/company/jobs`,
  `/company/jobs/new`, `/company/jobs/1/edit`, `/company/applicants`,
  `/company/jobs/1/applicants`, `/company/applicants/1`, `/notifications`,
  `/account`
- Admin: `/admin`, `/admin/users`, `/admin/companies`, `/admin/categories`,
  `/admin/monitoring`, `/admin/statistics`, `/notifications`, `/account`

Data uji berasal dari dataset performa sementara (lihat §5.1); semua artefak
sementara telah dihapus setelah pengujian.

---

## 4. Kontras WCAG 2.1 AA (NFR-11)

Rasio dihitung dari pasangan warna palet utama (ambang 4,5:1 untuk teks
normal):

| Pasangan | Rasio | Status |
|---|---|---|
| Putih `#FFFFFF` pada tombol utama `#4F6E68` | 5,58:1 | Lulus |
| Putih pada hover `#3F5A55` | 7,49:1 | Lulus |
| Teks sekunder `#59616B` pada latar `#F0E9D2` | 5,17:1 | Lulus |
| Aksen `#4F6E68` pada latar `#F0E9D2` | 4,60:1 | Lulus |
| Teks utama `#181D31` pada latar `#F0E9D2` | 13,73:1 | Lulus |
| Badge amber / emerald / rose / blue | 4,51 / 4,84 / 5,30 / 5,49:1 | Lulus |

Sebelum perbaikan, tombol utama putih pada `#678983` hanya 3,83:1
(gagal). Seluruh kemunculan `bg-[#678983]` diganti ke `#4F6E68` dan hover
terkait ke `#3F5A55`; latar tint `/15` dan `/10` dipertahankan. Halaman
UI-02 (Login), UI-06 (Daftar Lowongan), dan UI-12 (Pelamar) memakai pasangan
warna yang sama.

---

## 5. Performa dataset uji (NFR-15…NFR-18)

### 5.1 Lingkungan dan dataset

- Dataset dihasilkan `PerformanceSeeder` ke basis data **SQLite sementara**
  di `backend/storage/app/perf-qa.sqlite` (bukan basis data pengembangan
  MySQL `interntrack`); artefak dihapus setelah pengujian.
- Isi terverifikasi: **520 user** (20 Company + 500 Student, ditambah 1 Admin
  uji), **20 perusahaan Approved**, **500 profil pendidikan**, **1.000
  lowongan** (700 Published, 150 Draft, 150 Closed), **5.000 lamaran**
  (seluruh status, pasangan job–student unik).
- Server uji: PHP built-in server dengan `-d memory_limit=128M` (batas
  memori standar yang lebih ketat dari 512M pada lingkungan pengembangan),
  tanpa OPcache, satu worker, klaim origin `localhost:8001`, dan dataset
  SQLite. Dataset dan server uji dihentikan/dihapus setelah pengukuran.
- Karena SQLite dan server built-in single-threaded, angka absolut lebih
  lambat dari MySQL/web server produksi; ini adalah batas atas konservatif
  untuk lingkungan lokal.

### 5.2 NFR-15 — memori (batas 128 MB)

Dengan `memory_limit=128M`, permintaan lintas halaman UI-06 (termasuk
halaman terakhir dari 700 lowongan Published), UI-12, UI-17, dan UI-18
selesai tanpa kehabisan memori atau galat 500. Paginasi 10 baris per halaman
mencegah pemuatan seluruh dataset sekaligus. **Lulus.**

### 5.3 NFR-16 & NFR-17 — waktu respons API

Pengukuran HTTP berurutan (fetch + cookie Sanctum) terhadap server uji:

| Pengujian | n | Median | p95 | Batas | Status |
|---|---:|---:|---:|---:|---|
| NFR-16 `GET /api/jobs?q=Lowongan&location=Bandung&category_id=1` | 100 | 618,3 ms | **724,5 ms** (maks 1051,8 ms) | 3.000 ms pada ≥95% | Lulus |
| NFR-17 `GET /api/jobs/1` (detail publik) | 20 | 599,8 ms | 695,5 ms | 3.000 ms | Lulus |
| Student `GET /api/user` | 10 | 583,4 ms | 646,5 ms | 3.000 ms | Lulus |
| Student `GET /api/student/profile` | 10 | 537,2 ms | 626,0 ms | 3.000 ms | Lulus |
| Student `GET /api/student/applications` (UI-08) | 10 | 649,3 ms | 765,5 ms | 3.000 ms | Lulus |
| Student `GET /api/student/interviews` | 10 | 578,2 ms | 660,1 ms | 3.000 ms | Lulus |
| Company `GET /api/company/profile` | 10 | 559,3 ms | 742,1 ms | 3.000 ms | Lulus |
| Company `GET /api/company/jobs` | 10 | 604,2 ms | 635,5 ms | 3.000 ms | Lulus |
| Company `GET /api/company/jobs/1/applications` (UI-12) | 10 | 655,1 ms | 819,2 ms | 3.000 ms | Lulus |
| Company `GET /api/company/jobs/1` (detail) | 10 | 555,3 ms | 682,3 ms | 3.000 ms | Lulus |
| Admin `GET /api/admin/jobs` (UI-17) | 10 | 596,1 ms | 670,9 ms | 3.000 ms | Lulus |
| Admin `GET /api/admin/applications` (UI-17) | 10 | 660,0 ms | 743,9 ms | 3.000 ms | Lulus |
| Admin `GET /api/admin/statistics` (UI-18) | 10 | 553,5 ms | 670,2 ms | 3.000 ms | Lulus |
| NFR-17 `POST /api/jobs/21/applications` dengan CV PDF **2.000.000 byte** | 1 | — | **810,0 ms** (201) | 5.000 ms | Lulus |

Catatan: lamaran uji dibuat pada basis data sementara lalu dihapus bersama
berkas CV uji; tidak ada data pengembangan yang berubah.

### 5.4 NFR-18 — UI-18 dengan Chart.js

- **API:** p95 670,2 ms (lihat tabel di atas).
- **UI headless Chrome** terhadap `/admin/statistics` pada dataset uji
  (menunggu heading **Statistik Platform** + 4 kanvas benar-benar terpaint):
  - Muat dingin pertama (setelah login, chunk statistik belum pernah
    diunduh): **4.086 ms** — melewati batas 3.000 ms.
  - Muat hangat berikutnya: **2.847 ms** dan **2.817 ms** — di bawah
    3.000 ms.
- **Rencana kueri SQLite:** `EXPLAIN QUERY PLAN` untuk 4 agregasi statistik
  memakai `companies_status_index`, `jobs_status_index`, dan
  `applications_status_index` sebagai *covering index*; `users.role` belum
  berindeks sehingga memakai `SCAN users` (520 baris, kecil).
- **Kesimpulan awal:** **sebagian** — penyebab utama overhead boot Laravel
  PHP CLI tanpa OPcache dan aset yang dilayani lewat route Laravel, bukan
  query. Rekomendasi deploy: sajikan `frontend/dist/assets` langsung dari web
  server dan aktifkan OPcache, lalu ukur ulang.
- **Pengukuran ulang setelah aset statis + OPcache (lulus):** dataset SQLite
  sementara dibuat ulang (521 user termasuk 1 Admin uji, 1.000 lowongan/700
  Published, 5.000 lamaran); Laravel dijalankan pada PHP built-in server
  `memory_limit=128M` dengan `php_opcache.dll` aktif, sedangkan `/assets/*`
  disajikan langsung oleh server statis (tanpa boot Laravel) dan `/api/*`
  diteruskan ke Laravel. Headless Chrome login Admin lalu membuka
  `/admin/statistics`; kondisi sukses = heading **Statistik Platform** + 4
  kanvas Chart.js terpaint. Hasil build final:
  - muat dingin pertama setelah login (chunk statistik belum pernah diunduh):
    **835 ms** (sebelumnya 4.086 ms);
  - muat hangat berikutnya: **606 ms** dan **678 ms**;
  - API `/api/admin/statistics` pada sesi yang sama: **101 ms** (200).
- **Kesimpulan akhir:** **lulus** pada konfigurasi deployment yang
  disarankan. Deployment produksi wajib menyajikan `frontend/dist/assets`
  sebagai aset statis dan mengaktifkan OPcache PHP; tanpa itu, muat dingin
  pertama dapat melewati 3 detik (bukti 4,09 dtk pada server uji tanpa
  OPcache).

---

## 6. Backup & pemulihan (NFR-07)

Langkah didokumentasikan di `README.md` (bagian **Pencadangan dan pemulihan
basis data**). Yang terverifikasi:

```bash
cd backend
mysqldump -h 127.0.0.1 -P 3306 -u root \
  --single-transaction --routines --triggers --no-tablespaces \
  interntrack > storage/app/qa-backup.sql
```

- exit 0, ukuran 31.615 byte;
- 13 pernyataan `CREATE TABLE` (seluruh tabel domain + tabel framework);
- `INSERT INTO` untuk `users`, `jobs`, `applications` dan tabel utama lain
  ada di berkas;
- berkas dump sementara dihapus kembali.

**Restore ke MySQL kosong (lulus):** dump diimpor ke basis data baru
`interntrack_restore_qa` (`CREATE DATABASE ... utf8mb4_unicode_ci`). Hasil
verifikasi:

- 13 tabel terbentuk dan dapat dibaca;
- jumlah baris seluruh tabel cocok dengan sumber (`users` 1, `categories` 6,
  `migrations` 10, `sessions` 42; tabel lain 0);
- Laravel dijalankan dengan override `DB_DATABASE=interntrack_restore_qa`
  (tanpa mengubah `.env`): `GET /up` → 200 dan `GET /api/jobs` → 200.

Basis data uji `interntrack_restore_qa` dibuat terpisah dan tidak mengubah
basis data pengembangan `interntrack`. Langkah restore terdokumentasi di
README.

---

## 7. Verifikasi yang belum dapat dijalankan di lingkungan ini

| NFR / area | Status | Keterangan & risiko |
|---|---|---|
| NFR-12 lintas peramban penuh | **Sebagian** | Chrome 159 dan Edge 159: **UC-01…UC-07 lengkap lulus** dengan 0 exception runtime (lihat §2.6); Chrome 159 juga menjalankan audit responsif 102 tampilan dan UI-18. Firefox 162 headless gagal render karena `RenderCompositorSWGL failed mapping default framebuffer` (masalah lingkungan grafis, bukan galat aplikasi). Safari tidak tersedia di Windows. Firefox/Safari belum diverifikasi; risiko: perbedaan perilaku browser yang belum terlihat. |
| NFR-13 instalasi mesin baru | **Belum diverifikasi** | Langkah instalasi ada di README; belum dijalankan pada mesin bersih sungguhan. Risiko: prasyarat/konfigurasi lingkungan yang terlewat. |
| NFR-10 klik dari dashboard | **Lulus (diverifikasi ulang)** | Seluruh fitur utama Student, Company, dan Admin tercapai ≤ 3 klik dari dashboard; pintasan **Jadwalkan Wawancara/Tambah Jadwal** di daftar pelamar membuka formulir jadwal dalam 3 klik (smoke test Chrome headless). Catatan lama 4 klik sudah ditutup. |
| NFR-18 konfigurasi produksi | **Lulus bersyarat** | Pengukuran ulang dengan aset statis + OPcache: muat dingin 0,84 dtk, hangat 0,61–0,68 dtk. Deployment produksi wajib menyajikan `frontend/dist/assets` langsung dari web server dan mengaktifkan OPcache; tanpa itu risiko melewati 3 dtk (4,09 dtk pada server uji tanpa keduanya). |
| Performa di MySQL produksi | **Belum diverifikasi** | Pengukuran NFR-15…18 memakai SQLite sementara dan server built-in 1 worker. MySQL dengan dataset sama dan web server produksi (OPcache + aset statis) diharapkan lebih cepat; belum diukur. |
| NFR-02 `APP_DEBUG=false` | **Sebagian** | Lingkungan pengembangan memakai `APP_DEBUG=true`; pastikan `.env` produksi `APP_DEBUG=false` agar galat tidak menampilkan stack trace. |

---

## 8. Perubahan Phase 16 yang relevan

- `backend/routes/web.php` — penyajian SPA `frontend/dist`, route aset
  `/assets/{path}` dengan MIME eksplisit dan proteksi traversal.
- `backend/.env.example` — `SANCTUM_STATEFUL_DOMAINS` mencakup `localhost:8000`
  dan `127.0.0.1:8000`.
- `backend/resources/views/errors/503.blade.php` — halaman pemeliharaan.
- `backend/database/seeders/PerformanceSeeder.php` — dataset performa.
- `frontend/src/pages/errors/ForbiddenPage.tsx` + `ErrorPages.test.tsx` —
  UI-19 lengkap.
- `frontend/src/App.tsx` — rute galat publik, lazy loading semua halaman
  Admin, `LazyPage`.
- 26 berkas frontend — perbaikan kontras tombol utama (`#4F6E68` /
  `#3F5A55`).
- `frontend/src/pages/company/CompanyApplicantsPage.tsx` — tautan pintasan
  **Jadwalkan Wawancara/Tambah Jadwal** untuk pelamar Shortlisted/Interview.
- `frontend/src/pages/company/CompanyApplicantDetailPage.tsx` —
  `?schedule=1` membuka formulir jadwal setelah data pertama dimuat.
- Test terkait: `CompanyApplicantsPage.test.tsx`,
  `CompanyApplicantDetailPage.test.tsx` (+2 test).
- `backend/app/Http/Controllers/Api/AuthController.php` — registrasi kini
  membuat sesi login server (`Auth::login` + regenerasi sesi) agar AUTH-01
  bertahan setelah muat ulang/logout.
- `backend/tests/Feature/AuthTest.php` — test sesi pasca-registrasi (+1 test).
- `frontend/src/lib/redirect.ts` — `resolvePostAuthPath` menolak tujuan
  `from` milik area role lain (mis. admin diarahkan ke `/student`).
- `frontend/src/lib/redirect.test.ts` — test lintas role (+2 test).
- `README.md`, `docs/PHASE.md`, `docs/PROGRESS.md`, `docs/TESTING-REPORT.md`
  — dokumentasi Phase 16, prosedur backup, mode pemeliharaan, dataset uji,
  serta tindak lanjut QA (NFR-07/10/12/18).

---

## 9. Perintah verifikasi ulang

```bash
# Backend
cd backend
php artisan test --compact
php vendor/bin/pint --dirty --format agent
php artisan route:list --path=api

# Frontend
cd frontend
npx vitest run
npx tsc --noEmit
npm run build
```

**Kesimpulan:** seluruh pengujian otomatis lulus; NFR yang dapat diukur di
lingkungan lokal lulus, termasuk NFR-07 (restore ke MySQL kosong), NFR-10
(pintasan 3 klik), NFR-12 pada Chrome 159 dan Edge 159 (UC-01…UC-07 lengkap,
0 exception runtime), dan NFR-18 (0,84 dtk pada aset statis + OPcache).
Sisa verifikasi manual non-blokir: NFR-12 untuk Firefox/Safari, instalasi
mesin bersih NFR-13, pengukuran pada MySQL/web server produksi aktual, dan
`APP_DEBUG=false` di produksi — dicatat pada §7. Tidak ada test yang
dilemahkan, dilewati, atau dihapus.
