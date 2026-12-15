# PHASE 6 — LOWONGAN PUBLIK & PENGAJUAN LAMARAN

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 FR-07, FR-08, FR-09, FR-10, BR-03, BR-04, BR-05, BR-11, JOB-01, JOB-02, CAT-00, APP-01, UI-06, UI-07, UI-21, D-04, D-05, K-10, O-04
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan penomoran: roadmap pada `docs/PHASE-0-PROJECT-AUDIT.md` memakai penomoran
> fase yang berbeda. Dalam urutan pengerjaan aktual (Phase 0–5 telah selesai),
> Phase 6 mencakup modul lowongan publik, kategori, dan pengajuan lamaran
> end-to-end (backend + frontend).

---

## 1. Tujuan

Menyediakan modul lowongan publik (FR-07–FR-09; JOB-01, JOB-02, CAT-00) dan
pengajuan lamaran Student (FR-10; APP-01) yang terhubung ke API nyata, lengkap
dengan halaman daftar/detail lowongan (UI-06, UI-07), ajakan Login/Register
untuk Pengunjung yang ingin melamar (UI-21), unggah CV PDF privat, riwayat
status awal, dan notifikasi database ke Company.

---

## 2. Analisis & Keputusan

- **Akses publik (FR-07/FR-08)**:
  - `GET /api/jobs` dan `GET /api/jobs/{job}` serta `GET /api/categories`
    dapat diakses tanpa sesi.
  - Hanya lowongan berstatus `published` **dan** `deadline >= tanggal hari ini
    (Asia/Jakarta)** yang tampil (D-04, D-05). Batas lamaran berlaku sampai
    pukul 23:59 WIB pada tanggal deadline; lowongan `draft`, `closed`, atau
    kedaluwarsa tidak muncul di daftar dan menghasilkan **404** pada detail.
  - Urutan daftar: terbaru lebih dulu (`created_at` lalu `id` menurun), 10
    lowongan per halaman (K-10), dengan meta paginasi yang membawa query string
    filter.
  - Filter `q` mencari pada judul lowongan **atau** nama perusahaan;
    `category_id` menyaring kategori; `location` menyaring lokasi (pencocokan
    sebagian). Parameter tidak valid menghasilkan **422** dengan pesan Indonesia
    (`q`/`location` maks. 100 karakter, `category_id` harus ada di tabel
    `categories`, `page` ≥ 1).
- **Bentuk resource publik**:
  - `JobResource`: `id`, `title`, `description`, `requirements`, `location`,
    `quota`, `duration_months`, `deadline` (`YYYY-MM-DD`), `status`,
    `category{id,name}`, `company{id,name}`. ID internal pengguna/relasi
    perusahaan dan data lamaran tidak diekspos.
  - `CategoryResource`: `id`, `name`, `slug`; daftar diurutkan nama.
- **Pengajuan lamaran (FR-10 / APP-01)**:
  - Hanya untuk sesi aktif dengan role **Student** (tamu 401, role lain 403).
  - Urutan pemeriksaan server:
    1. Profil pendidikan belum ada → **404**.
    2. Lowongan tidak Published atau deadline lewat → **409** (BR-03/BR-04).
    3. Student sudah pernah melamar lowongan yang sama → **409** (BR-05).
    4. Profil pendidikan belum lengkap (`is_complete = false`) → **409**
       (BR-11).
    5. Validasi berkas: `cv` wajib, berupa file PDF, ukuran maks. 2 MB
       (`max:2048` KB) → **422** dengan pesan Indonesia.
  - CV disimpan di disk `local` **privat** (`storage/app/private`) dengan nama
    acak `cvs/{uuid}.pdf`; path tidak pernah dikembalikan API.
  - Dalam satu transaksi database: baris `applications`, entri pertama
    `application_status_histories` (`old_status = null`, `new_status =
    submitted`, `changed_by = user`, `changed_at = now()`), lalu notifikasi
    database `ApplicationSubmitted` ke pengguna Company pemilik lowongan.
  - Bila penyimpanan berkas/transaksi gagal, berkas CV dihapus kembali. Balapan
    duplikat ditangani melalui `UniqueConstraintViolationException` → **409**.
  - Respons sukses **201** `{data: {id, job: Job, status: "submitted",
    applied_at: ISO-8601 UTC}}`.
- **Notifikasi (O-04)**: `ApplicationSubmitted` dikirim via kanal `database`
  kepada pengguna Company pemilik lowongan dengan payload:
  `title = "Lamaran baru"`, `message = "{Nama Student} melamar posisi {Judul
  Lowongan}."`, `action_url = "/company/applicants/{application_id}"`.
- **UI-06 daftar lowongan (`/`)**:
  - Navbar Pengunjung menampilkan logo, menu **Lowongan**, **Login**,
    **Register**; Student yang login mendapat menu **Lowongan** dan **Profil
    Pendidikan**.
  - Form pencarian (`q`), pilih kategori (dimuat dari CAT-00), filter lokasi,
    tombol **Cari** dan **Reset Filter**. Menampilkan jumlah lowongan,
    paginasi Sebelumnya/Berikutnya, keadaan memuat, kosong (tanpa filter /
    filter tanpa hasil), dan galat dengan tombol **Coba Lagi**.
  - Tombol **Lamar** untuk tamu membuka dialog UI-21 (**Masuk untuk Melamar**)
    dengan pilihan Login/Register; pilihan diteruskan lewat `location.state`
    `{ from: "/jobs/{id}?apply=1" }` sehingga setelah masuk/daftar pengguna
    kembali ke lowongan yang sama dengan formulir lamaran terbuka.
  - Student yang menekan **Lamar** dari daftar langsung diarahkan ke
    `/jobs/{id}?apply=1`.
- **UI-07 detail lowongan & formulir lamaran (`/jobs/:id`)**:
  - Menampilkan judul, perusahaan, kategori, lokasi, deadline (format tanggal
    Indonesia), durasi, kuota, deskripsi, dan persyaratan (atau keterangan bila
    kosong), plus ringkasan lowongan. Keadaan 404 menampilkan pesan khusus dan
    tautan kembali ke daftar; galat lain dapat dicoba lagi.
  - Tamu yang menekan **Lamar** di detail juga melihat ajakan UI-21.
  - Student melihat bagian **Formulir Lamaran** saat menekan **Lamar** atau saat
    URL memuat `?apply=1`.
  - Server memeriksa kelengkapan profil pendidikan (EDU-01) sebelum unggah:
    profil belum lengkap/terdeteksi dari respons 409 menampilkan peringatan dan
    tautan **Lengkapi Profil Pendidikan** (`/student/education`) tanpa formulir
    unggah.
  - Validasi klien: CV wajib dipilih, harus PDF (`.pdf` / `application/pdf`),
    maks. 2 MB; tombol **Kirim Lamaran** nonaktif saat mengirim; galat 422/409
    ditampilkan; sukses menampilkan status **Submitted** dan menonaktifkan
    tombol Lamar.
  - Pengguna Company/Admin hanya mendapat pesan bahwa lamaran khusus akun
    Student.
- **Perbaikan bug pengalihan pasca-login**: pada uji browser ditemukan
  `GuestOnlyRoute` langsung mengalihkan pengguna yang baru login ke beranda
  role sebelum `LoginPage`/`RegisterPage` sempat menavigasi ke `from`.
  Ditambahkan helper `resolvePostAuthPath`/`safeRedirectPath`
  (`src/lib/redirect.ts`) yang dipakai `LoginPage`, `RegisterPage`, dan
  `GuestOnlyRoute`: mengembalikan ke path internal yang aman (mis. lowongan
  tujuan) dan menolak URL eksternal (`//...`), `/login`, `/register`, atau
  nilai non-string.
- **Client API**: `request()` mendukung body `FormData` (tidak mengatur
  `Content-Type: application/json`, tetap meminta CSRF untuk request non-GET);
  respons paginasi `{data, meta}` dipetakan menjadi `{items, meta}`.

---

## 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| CAT-00 | `GET /api/categories` | publik | 200 `{data: Category[]}` urut nama | - |
| JOB-01 | `GET /api/jobs?q=&category_id=&location=&page=` | publik | 200 `{data: Job[], meta}` 10/halaman | 422 |
| JOB-02 | `GET /api/jobs/{job}` | publik | 200 `{data: Job}` | 404 |
| APP-01 | `POST /api/jobs/{job}/applications` (multipart `cv`) | sesi, Student | 201 `{data: Application}` | 401, 403, 404, 409, 422 |

Meta paginasi:

```json
{
  "current_page": 1, "last_page": 2, "per_page": 10,
  "total": 12, "from": 1, "to": 10
}
```

Bentuk resource:

```json
// Job
{
  "id": 5,
  "title": "Magang Backend Developer",
  "description": "Membangun API ...",
  "requirements": "Menguasai PHP dan SQL.",
  "location": "Bandung",
  "quota": 2,
  "duration_months": 6,
  "deadline": "2027-01-31",
  "status": "published",
  "category": { "id": 1, "name": "Teknologi Informasi" },
  "company": { "id": 3, "name": "PT Maju Bersama" }
}

// Application (APP-01)
{
  "id": 10,
  "job": { "...": "JobResource" },
  "status": "submitted",
  "applied_at": "2026-12-15T04:00:00.000000Z"
}
```

Contoh galat 422 APP-01: `{"message": "Berkas CV harus berupa PDF.", "errors":
{"cv": ["Berkas CV harus berupa PDF."]}}`. Pesan 409: lowongan tidak tersedia /
deadline lewat, `Anda sudah pernah melamar lowongan ini.`, atau `Profil
pendidikan belum lengkap. Lengkapi profil pendidikan sebelum melamar.`

---

## 4. File

### Backend

| Path | Isi |
|---|---|
| `app/Models/Job.php` | Scope `openForApplications` (Published + deadline ≥ hari ini Asia/Jakarta), `isOpenForApplications()` |
| `app/Http/Requests/Job/IndexJobRequest.php` | Validasi `q`, `category_id`, `location`, `page` |
| `app/Http/Controllers/Api/PublicJobController.php` | JOB-01 `index`, JOB-02 `show` |
| `app/Http/Controllers/Api/CategoryController.php` | CAT-00 `index` |
| `app/Http/Resources/JobResource.php` | Bentuk data lowongan publik |
| `app/Http/Resources/CategoryResource.php` | Bentuk data kategori |
| `app/Http/Requests/Application/StoreApplicationRequest.php` | Validasi berkas CV (wajib, file, PDF, maks. 2 MB) |
| `app/Http/Controllers/Api/ApplicationController.php` | APP-01 `store` (409/422, simpan CV privat, transaksi, riwayat, notifikasi, pembersihan berkas) |
| `app/Http/Resources/ApplicationResource.php` | Bentuk data lamaran tanpa `cv_path` |
| `app/Notifications/ApplicationSubmitted.php` | Notifikasi database ke Company pemilik lowongan |
| `routes/api.php` | Route publik `/jobs`, `/jobs/{job}`, `/categories`; `POST /jobs/{job}/applications` dengan `auth:sanctum`, `active`, `role:student` |
| `lang/id/validation.php` | Atribut Indonesia `q` → kata kunci, `page` → halaman |
| `tests/Feature/PublicJobTest.php` | 9 skenario JOB-01, JOB-02, CAT-00 |
| `tests/Feature/ApplicationTest.php` | 8 skenario APP-01 |

### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | Tipe `Category`, `Job`, `JobStatus`, `JobFilters`, `PaginationMeta`, `Paginated<T>`, `ApplicationStatus`, `Application`, label status |
| `src/lib/api.ts` | Dukungan body `FormData`, helper `withQuery`/`unwrapPaginated`, grup `api.categories.list`, `api.jobs.list/get/apply` |
| `src/lib/format.ts` | `formatDate` (tanggal Indonesia zona `Asia/Jakarta`) |
| `src/lib/redirect.ts` | `safeRedirectPath`, `resolvePostAuthPath` untuk pengalihan pasca-login/register |
| `src/components/ui/GuestApplyPrompt.tsx` | UI-21 dialog ajakan Login/Register (tutup via Esc/klik luar/Batal) |
| `src/components/layout/AppLayout.tsx` | Navbar Pengunjung (Lowongan, Login, Register) dan menu Student (Lowongan, Profil Pendidikan) |
| `src/pages/jobs/JobListPage.tsx` | UI-06 daftar lowongan publik dengan pencarian, filter, paginasi, Lamar |
| `src/pages/jobs/JobDetailPage.tsx` | UI-07 detail lowongan + formulir lamaran Student |
| `src/App.tsx` | Route `/` → `JobListPage`, `/jobs/:id` → `JobDetailPage` (sebelumnya `/` mengalihkan ke login/beranda) |
| `src/pages/auth/LoginPage.tsx`, `RegisterPage.tsx` | Memakai `resolvePostAuthPath` dan meneruskan `location.state` antar tautan Login/Register |
| `src/components/RouteGuards.tsx` | `GuestOnlyRoute` menghormati tujuan `from` yang aman |
| `src/pages/jobs/JobListPage.test.tsx` | 8 test |
| `src/pages/jobs/JobDetailPage.test.tsx` | 11 test |
| `src/components/RouteGuards.test.tsx` | 6 test |
| `src/lib/redirect.test.ts` | 3 test |
| `src/lib/api.test.ts` | +4 test endpoint Phase 6 |
| `src/pages/auth/LoginPage.test.tsx`, `RegisterPage.test.tsx` | +1 test pengembalian ke lowongan tujuan |

---

## 5. Implementasi Frontend

### UI-06 — Daftar Lowongan Publik (`/`)

- Memuat kategori dari CAT-00 sekali saat mount (gagal memuat kategori tidak
  memblokir daftar lowongan) dan memuat lowongan dari JOB-01 setiap filter atau
  halaman berubah.
- Form pencarian memuat kata kunci lowongan/perusahaan, pilihan kategori, dan
  lokasi; menekan **Cari** menerapkan filter dan kembali ke halaman 1; reset
  mengosongkan isian dan filter.
- Kartu lowongan menampilkan kategori, judul (tautan ke detail), perusahaan,
  lokasi, batas lamaran (format Indonesia), durasi, kuota, ringkasan deskripsi,
  tautan **Lihat Detail**, dan tombol **Lamar** (tamu & Student).
- Keadaan kosong membedakan "Belum Ada Lowongan Aktif" dan "Lowongan Tidak
  Ditemukan" (dengan tombol reset); galat jaringan/server menampilkan pesan dan
  **Coba Lagi**. Paginasi tampil bila `last_page > 1`.
- Tombol **Lamar** tamu membuka `GuestApplyPrompt`; **Login** atau **Register**
  pada dialog mengarah ke halaman auth dengan state `from=/jobs/{id}?apply=1`.

### UI-07 — Detail Lowongan & Formulir Lamaran (`/jobs/:id`)

- Memuat JOB-02 berdasarkan `:id`; menampilkan 404 khusus, galat umum dengan
  **Coba Lagi**, atau detail lengkap beserta panel ringkasan dan tombol
  **Lamar**.
- Untuk Student, kelengkapan profil diperiksa via EDU-01 saat halaman dimuat
  dan saat berganti lowongan. Bila belum lengkap, ditampilkan peringatan dan
  tautan ke `/student/education`; bila gagal memeriksa, tersedia **Coba Lagi**.
- Formulir lamaran terbuka saat Student menekan **Lamar** atau membuka URL
  dengan `?apply=1` (tujuan dari alur UI-21). Input berkas `accept=".pdf"`,
  validasi PDF & ukuran ≤ 2 MB di klien, pesan galat validasi per berkas dan
  galat umum, status mengirim pada tombol, serta umpan balik sukses berisi
  status **Submitted**. Galat 409 duplikat/lowongan tidak tersedia dan 422 dari
  server ditampilkan ke pengguna.
- Tamu yang menekan **Lamar** di detail melihat dialog UI-21 yang sama.

### Alur Pengunjung → Login/Register → Lamaran

- `GuestApplyPrompt` menutup dialog lalu `navigate('/login' | '/register',
  { state: { from: '/jobs/{id}?apply=1' } })`.
- Halaman Login/Register menampilkan informasi bahwa pengguna akan dikembalikan
  ke halaman tujuan dan meneruskan `location.state` saat berpindah antara
  tautan Login ↔ Register.
- Setelah autentikasi berhasil, `resolvePostAuthPath` mengembalikan pengguna ke
  `/jobs/{id}?apply=1`; `JobDetailPage` membaca `apply=1` dan membuka formulir
  lamaran. Untuk akun Student yang profilnya belum lengkap, halaman menampilkan
  tautan kelengkapan profil.

---

## 6. Testing

### Backend — `php artisan test`

**89 test, 533 assertion — lulus.**

Cakupan `PublicJobTest` (9 test):

- daftar hanya memuat lowongan Published yang belum lewat deadline; draft,
  closed, dan kedaluwarsa tersembunyi; meta `per_page = 10`
- urutan terbaru lebih dulu dan paginasi 10 per halaman (halaman 2)
- batas deadline berlaku sampai 23:59 Asia/Jakarta (perbandingan tanggal
  Jakarta, bukan UTC)
- pencarian `q` pada judul dan nama perusahaan, hasil kosong
- filter `category_id` dan `location` serta kombinasinya
- parameter tidak valid → 422 (`category_id` tidak ada/bukan angka, `page` < 1
  atau bukan angka, `q`/`location` > 100 karakter)
- detail lowongan menampilkan seluruh field publik yang diizinkan dan tidak
  mengekspos relasi internal
- detail draft/closed/expired/tidak ada → 404
- CAT-00 tersedia untuk tamu, terurut nama, field `id`, `name`, `slug`

Cakupan `ApplicationTest` (8 test):

- tamu 401; role Company dan Admin 403
- Student dengan profil lengkap dan CV PDF mengirim lamaran → 201, berkas
  tersimpan di disk privat `local` (`cvs/*.pdf`), baris `applications` dengan
  status `submitted` dan `applied_at`, riwayat status pertama (`old_status =
  null`, `new_status = submitted`, `changed_by` Student), notifikasi database
  ke pengguna Company dengan `title`/`message`/`action_url`
  (`/company/applicants/{id}`), tanpa `cv_path` di respons
- lamaran ke lowongan draft/closed/expired → 409 tanpa menyimpan berkas
- lamaran ganda pada lowongan sama → 409 dengan pesan Indonesia
- profil pendidikan belum lengkap → 409 tanpa menyimpan lamaran/berkas
- CV wajib, harus PDF, dan maks. 2 MB → 422 (tanpa berkas tersisa)
- dua Student berbeda dapat melamar lowongan yang sama

Pemeriksaan kualitas: `php vendor/bin/pint --format agent` lulus (0 perbaikan
tersisa), `php artisan route:list --path=api` menampilkan 15 route termasuk 4
route Phase 6.

### Frontend — `npm test`

**75 test, 10 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

- `JobListPage.test.tsx` (8 test): tampilan daftar & navbar Pengunjung, filter
  q/kategori/lokasi terkirim ke API, keadaan kosong & reset filter, galat muat +
  coba lagi, paginasi, ajakan Login/Register untuk tamu dengan tujuan lowongan,
  Student diarahkan ke detail dengan formulir terbuka.
- `JobDetailPage.test.tsx` (11 test): tampilan lengkap untuk tamu, keadaan 404,
  galat muat + coba lagi, ajakan tamu, profil belum lengkap → tautan
  `/student/education`, klik Lamar membuka formulir, unggah PDF sukses + status
  Submitted, tolak berkas bukan PDF dan > 2 MB, galat 422 per field CV, galat
  409 duplikat, Company tidak dapat melamar.
- `RouteGuards.test.tsx` (6 test) dan `redirect.test.ts` (3 test): tamu di
  halaman login, redirect ke beranda role, pengembalian ke
  `/jobs/1?apply=1`, penolakan URL eksternal / halaman login, proteksi route
  privat.
- `api.test.ts` (+4 test): `jobs.list` menyusun query & memetakan meta,
  `jobs.list` tanpa filter memanggil `/api/jobs`, `categories.list` dan
  `jobs.get` publik, `jobs.apply` multipart `FormData` tanpa `Content-Type` JSON
  dan meminta CSRF.
- `LoginPage.test.tsx` & `RegisterPage.test.tsx` (+1 test masing-masing):
  pengembalian ke lowongan tujuan dari state `from`.

### Uji integrasi nyata (server Laravel + Vite berjalan)

Skrip cURL stateful dengan cookie jar dan `Origin: http://localhost:5173`:

```
OK  GET /api/categories 200 berisi kategori
OK  GET /api/jobs 200 hanya lowongan aktif
OK  meta JOB-01 lengkap
OK  GET /api/jobs dengan q, category_id, location, page
OK  GET /api/jobs q mencari nama perusahaan
OK  GET /api/jobs tanpa hasil 200 kosong
OK  GET /api/jobs category_id tidak valid 422
OK  GET /api/jobs/{id} 200 dengan field publik
OK  GET /api/jobs/draft 404
OK  GET /api/jobs/closed 404
OK  GET /api/jobs/expired 404
OK  GET /api/jobs/{id} tidak ada 404
OK  tamu POST lamaran 401
OK  registrasi student smoke 201
OK  login student smoke 200
OK  lamaran dengan profil belum lengkap 409
OK  PUT /api/student/profile lengkap 200 is_complete=true
OK  lamaran CV bukan PDF 422
OK  POST lamaran valid 201 status submitted
OK  lamaran ganda 409
OK  lamaran ke lowongan draft 409
OK  lamaran ke lowongan closed 409
OK  lamaran ke lowongan expired 409
```

Verifikasi basis data & penyimpanan setelah pengajuan: lamaran `submitted`,
CV tersimpan di `storage/app/private/cvs/{uuid}.pdf`, 1 riwayat status, dan
notifikasi database ke pengguna Company (`title: "Lamaran baru"`, `message:
"Smoke Student melamar posisi Magang Smoke Test Backend."`, `action_url:
"/company/applicants/1"`).

Uji browser (Vite + Laravel):

- `/` sebagai tamu menampilkan navbar Lowongan/Login/Register, form pencarian,
  filter kategori (6 kategori seeder), dan kartu lowongan aktif (deadline
  terformat "15 Januari 2027").
- Menekan **Lamar** membuka dialog UI-21; **Login** mengarah ke halaman login
  dengan pemberitahuan pengembalian; login sebagai Student smoke berhasil
  membawa kembali ke `/jobs/5?apply=1` dengan **Formulir Lamaran** terbuka,
  setelah pemeriksaan profil selesai input berkas CV tersedia dan tombol
  **Kirim Lamaran** aktif.
- Akun, lowongan, lamaran, riwayat, notifikasi, dan berkas CV uji dibersihkan
  kembali dari database pengembangan dan penyimpanan privat.

---

## 7. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-07 / JOB-01: tamu dapat melihat lowongan Published aktif, terbaru dulu, 10/halaman, dengan meta | ✅ |
| JOB-01: filter pencarian judul/nama perusahaan, kategori, lokasi; parameter tidak valid 422 | ✅ |
| FR-08 / JOB-02: detail lowongan aktif; draft/closed/kedaluwarsa/tidak ada → 404 | ✅ |
| CAT-00: daftar kategori publik terurut nama | ✅ |
| D-04/D-05: deadline berlaku s.d. 23:59 Asia/Jakarta, lowongan kedaluwarsa tidak tampil | ✅ |
| UI-06: halaman daftar lowongan di `/` dengan pencarian, filter, paginasi, keadaan kosong/galat | ✅ |
| UI-07: halaman detail lowongan `/jobs/:id` menampilkan field publik lengkap | ✅ |
| UI-21: tamu yang melamar mendapat ajakan Login/Register dan kembali ke lowongan tujuan | ✅ |
| FR-09/FR-10 / APP-01: Student melamar dengan CV PDF ≤ 2 MB, tersimpan privat, status awal `submitted` | ✅ |
| BR-03/BR-04: lamaran ke lowongan tidak Published/kedaluwarsa ditolak 409 | ✅ |
| BR-05: lamaran ganda pada lowongan sama ditolak 409 | ✅ |
| BR-11: profil pendidikan belum lengkap ditolak 409 + tautan pelengkapan di UI | ✅ |
| Otorisasi: tamu 401, role selain Student 403; `cv_path` tidak pernah diekspos | ✅ |
| Riwayat status awal tercatat dan notifikasi database terkirim ke Company pemilik lowongan | ✅ |
| Test backend (89) & frontend (75) lulus; type-check, build, dan Pint bersih | ✅ |

---

## 8. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-14 | Halaman daftar `/admin/companies` belum ada; `action_url` notifikasi verifikasi mengarah ke route tersebut | Phase Admin |
| N-15 | Notifikasi belum memiliki halaman UI-20; data sudah tersimpan di tabel `notifications` | Phase Notifikasi |
| N-16 | Beranda role masih ringkas (kartu modul + akun) | disempurnakan saat modul terkait selesai |
| N-17 | `jspdf` masih ada di dependensi frontend (tidak diimpor) | dibersihkan sesuai K-5/STA-02 |
| N-18 | `action_url` notifikasi lamaran baru (`/company/applicants/{id}`) baru berupa data; halaman daftar/detail pelamar Company dan endpoint unduhan CV privat (APP-05) dikerjakan pada fase berikutnya | Phase Lamaran/Company |
| N-19 | Tombol **Lamar** di halaman detail hanya menampilkan formulir untuk Student; pengelolaan status lamaran lanjutan (reviewing, shortlisted, interview, accepted, rejected, withdrawn) belum tersedia | Phase Lamaran/Company |

**Status:** Phase 6 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.
