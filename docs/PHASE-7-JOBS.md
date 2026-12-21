# PHASE 7 — MANAJEMEN LOWONGAN COMPANY & PENUTUPAN OTOMATIS

**Tanggal:** 21 Desember 2026
**Acuan:** SRS v0.7 FR-15, FR-16, BR-02, BR-06, CJOB-01…CJOB-07, UI-11, D-03, D-04, K-09, K-10, O-07
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

---

## 1. Tujuan

Menyediakan modul manajemen lowongan untuk aktor **Company** (FR-15, FR-16;
CJOB-01…CJOB-07) melalui API nyata dan halaman UI-11: daftar lowongan milik
sendiri dengan filter status dan paginasi, formulir buat/edit, publikasi,
penutupan, serta penghapusan lowongan yang belum memiliki lamaran. Fase ini juga
menambahkan perintah penutupan otomatis lowongan yang melewati deadline (D-04)
beserta penjadwalannya.

---

## 2. Analisis & Keputusan

- **Otorisasi dan kepemilikan (BR-06, D-03)**:
  - Seluruh route `/api/company/jobs*` memakai middleware `auth:sanctum`,
    `active`, dan `role:company`. Tamu → **401**, Student/Admin → **403**.
  - Kepemilikan diperiksa server-side melalui `JobPolicy::manage`: lowongan
    hanya dapat dikelola bila `jobs.company_id` sama dengan perusahaan milik
    pengguna Company yang login.
  - Lowongan milik perusahaan lain atau ID yang tidak ada diperlakukan sama
    ( **404** ) agar keberadaan data tidak bocor.
- **CJOB-01 daftar lowongan**:
  - Hanya lowongan milik Company yang login, urut `created_at` lalu `id`
    menurun, 10 per halaman, dengan meta paginasi.
  - Filter opsional `status` (`draft|published|closed`); nilai lain → **422**.
    `page` harus bilangan bulat ≥ 1.
- **CJOB-02 buat lowongan**:
  - Status selalu **Draft**; `status` dan `company_id` dari payload diabaikan.
  - Field wajib: `title` (maks. 255), `description`, `category_id` (harus ada),
    `location` (maks. 255), `deadline` (`YYYY-MM-DD`).
  - Field opsional: `requirements`, `quota` (1–65535), `duration_months`
    (1–255). Nilai kosong disimpan `null`.
  - Respons **201** `{data: Job}`.
- **CJOB-03 detail lowongan**: lowongan milik sendiri → 200; selain itu 404.
- **CJOB-04 perbarui lowongan**:
  - Aturan validasi sama dengan CJOB-02; `status` tidak pernah berubah dari
    payload (status hanya berubah lewat publikasi/penutupan/perintah otomatis).
  - Berlaku juga untuk lowongan Published/Closed yang masih dimiliki Company.
- **CJOB-05 hapus lowongan**:
  - Lowongan tanpa lamaran → **204**.
  - Lowongan yang sudah memiliki lamaran → **409** dengan pesan agar Company
    menutup lowongan (K-09); data tidak dihapus.
- **CJOB-06 publikasi (BR-02, K-10)**:
  - Hanya Company berstatus **Approved** → bila Pending/Rejected **403**.
  - Hanya lowongan berstatus **Draft** → selain itu **409**.
  - Deadline yang sudah lewat menurut tanggal **Asia/Jakarta** → **409**.
  - Sukses mengubah status menjadi `published` dan lowongan langsung tampil di
    daftar publik (bila deadline belum lewat).
- **CJOB-07 penutupan (O-07)**:
  - Hanya lowongan **Published** → selain itu **409**.
  - Status menjadi `closed` dan lowongan hilang dari daftar/detail publik.
  - Lowongan Closed **tidak dapat dibuka kembali**; publikasi ulang → 409.
- **Penutupan otomatis (D-04, K-10)**:
  - Perintah `php artisan jobs:close-expired` menutup semua lowongan `published`
    yang `deadline < tanggal hari ini (Asia/Jakarta)`.
  - Dijadwalkan harian melalui `Schedule::command('jobs:close-expired')->daily()`
    di `routes/console.php`; membutuhkan cron `php artisan schedule:run` (atau
    `php artisan schedule:work` saat pengembangan).
  - Kueri publik tetap menyaring lowongan kedaluwarsa, sehingga daftar tetap
    benar meskipun penjadwal belum berjalan.
- **UI-11**:
  - `/company/jobs` — daftar lowongan dengan filter status, paginasi, badge
    status, aksi **Edit**, **Publikasikan** (Draft), **Tutup** (Published), dan
    **Hapus** (dialog konfirmasi).
  - `/company/jobs/new` — formulir buat lowongan; tombol **Simpan sebagai
    Draft**.
  - `/company/jobs/:id/edit` — formulir edit; status saat ini ditampilkan dan
    tidak dapat diubah dari form.
  - Setelah simpan berhasil, pengguna kembali ke daftar dengan pesan flash.
    Galat 403/409/422 dari server ditampilkan; galat validasi 422 dipetakan ke
    field terkait.

---

## 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| CJOB-01 | `GET /api/company/jobs?status=&page=` | sesi, Company | 200 `{data: Job[], meta}` 10/halaman | 401, 403, 422 |
| CJOB-02 | `POST /api/company/jobs` | sesi, Company | 201 `{data: Job}` status `draft` | 401, 403, 422 |
| CJOB-03 | `GET /api/company/jobs/{job}` | sesi, Company (pemilik) | 200 `{data: Job}` | 401, 403, 404 |
| CJOB-04 | `PUT /api/company/jobs/{job}` | sesi, Company (pemilik) | 200 `{data: Job}` | 401, 403, 404, 422 |
| CJOB-05 | `DELETE /api/company/jobs/{job}` | sesi, Company (pemilik) | 204 | 401, 403, 404, 409 |
| CJOB-06 | `POST /api/company/jobs/{job}/publish` | sesi, Company (pemilik) | 200 `{data: Job}` status `published` | 401, 403, 404, 409 |
| CJOB-07 | `POST /api/company/jobs/{job}/close` | sesi, Company (pemilik) | 200 `{data: Job}` status `closed` | 401, 403, 404, 409 |

Bentuk resource memakai `JobResource` yang sama dengan JOB-01/JOB-02:

```json
{
  "id": 5,
  "title": "Magang Backend Developer",
  "description": "Membangun API ...",
  "requirements": "Menguasai PHP dan SQL.",
  "location": "Bandung",
  "quota": 2,
  "duration_months": 6,
  "deadline": "2027-01-31",
  "status": "draft",
  "category": { "id": 1, "name": "Teknologi Informasi" },
  "company": { "id": 3, "name": "PT Maju Bersama" }
}
```

Pesan galat utama:

- Publikasi perusahaan belum Approved (403): `Hanya perusahaan berstatus Approved
  yang dapat mempublikasikan lowongan.`
- Transisi status tidak sah (409): `Hanya lowongan berstatus Draft yang dapat
  dipublikasikan.` / `Hanya lowongan berstatus Published yang dapat ditutup.`
- Deadline lewat (409): `Lowongan tidak dapat dipublikasikan karena deadline
  telah lewat.`
- Hapus lowongan berlamaran (409): `Lowongan sudah memiliki lamaran dan tidak
  dapat dihapus. Tutup lowongan untuk menghentikan penerimaan lamaran.`
- Lowongan bukan milik sendiri (404): `Lowongan tidak ditemukan.`

---

## 4. File

### Backend

| Path | Isi |
|---|---|
| `app/Policies/JobPolicy.php` | `manage()` — hanya Company pemilik lowongan (BR-06) |
| `app/Http/Requests/CompanyJob/IndexCompanyJobRequest.php` | Validasi filter `status` dan `page` |
| `app/Http/Requests/CompanyJob/SaveCompanyJobRequest.php` | Validasi CJOB-02/CJOB-04 + pesan Indonesia |
| `app/Http/Controllers/Api/CompanyJobController.php` | `index`, `store`, `show`, `update`, `destroy`, `publish`, `close`; otorisasi kepemilikan dan aturan transisi |
| `app/Console/Commands/CloseExpiredJobs.php` | Perintah `jobs:close-expired` (D-04) |
| `app/Models/Job.php` | `isDeadlinePassed()` dan `isOpenForApplications()` memakai tanggal Asia/Jakarta |
| `routes/api.php` | 7 route `/company/jobs` pada grup Company |
| `routes/console.php` | Penjadwalan harian `jobs:close-expired` |
| `tests/Feature/CompanyJobTest.php` | 13 skenario CJOB-01…CJOB-07 |
| `tests/Feature/CloseExpiredJobsTest.php` | 2 skenario perintah & dampak publik |

### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `JOB_STATUS_LABEL`, `JobPayload`, `CompanyJobFilters` |
| `src/lib/api.ts` | Grup `api.companyJobs` (`list`, `get`, `create`, `update`, `remove`, `publish`, `close`) |
| `src/components/ui/ConfirmDialog.tsx` | Dialog konfirmasi aksi destruktif (Esc/klik luar/Batal, status memproses) |
| `src/pages/company/CompanyJobsPage.tsx` | UI-11 daftar lowongan, filter status, paginasi, publikasi, penutupan, hapus, pesan flash/galat |
| `src/pages/company/CompanyJobFormPage.tsx` | UI-11 formulir buat/edit lowongan dengan validasi klien dan pemetaan galat 422 |
| `src/App.tsx` | Route `/company/jobs`, `/company/jobs/new`, `/company/jobs/:id/edit` (khusus Company) |
| `src/components/layout/AppLayout.tsx` | Menu **Lowongan Saya** untuk Company |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Lowongan Saya** dan tautan pengelolaan |
| `src/pages/company/CompanyJobsPage.test.tsx` | 11 test |
| `src/pages/company/CompanyJobFormPage.test.tsx` | 6 test |

---

## 5. Implementasi Frontend

### UI-11 — Daftar Lowongan Saya (`/company/jobs`)

- Memuat CJOB-01 setiap filter/halaman berubah. Kartu menampilkan badge status,
  kategori, judul, lokasi, deadline (format Indonesia), kuota, durasi, dan
  ringkasan deskripsi.
- Filter status **Semua/Draft/Published/Closed**; jumlah data dan paginasi
  Sebelumnya/Berikutnya ditampilkan sesuai meta.
- Aksi per kartu:
  - **Edit** → `/company/jobs/{id}/edit`.
  - **Publikasikan** hanya untuk Draft; status kartu berubah menjadi Published
    setelah sukses.
  - **Tutup** hanya untuk Published; status berubah menjadi Closed.
  - **Hapus** membuka dialog konfirmasi; 409 dari server ditampilkan sebagai
    galat dan lowongan tetap ada.
- Saat filter aktif dan status lowongan berubah sehingga tidak lagi cocok,
  kartu dihapus dari daftar dan total meta disesuaikan; bila halaman menjadi
  kosong, pengguna mundur satu halaman.
- Keadaan memuat, kosong (tanpa filter / filter tanpa hasil), galat muat dengan
  **Coba Lagi**, serta pesan sukses/gagal aksi ditampilkan.

### Formulir Buat/Edit (`/company/jobs/new`, `/company/jobs/:id/edit`)

- Kategori dimuat dari CAT-00; mode edit memuat detail CJOB-03 dan mengisi form.
- Validasi klien: field wajib, panjang judul/lokasi, format deadline
  `YYYY-MM-DD`, kuota 1–65535, durasi 1–255 bulan.
- Payload mengirim `requirements`, `quota`, dan `duration_months` sebagai `null`
  bila kosong; `status`/`company_id` tidak pernah dikirim.
- Tombol **Simpan sebagai Draft** / **Simpan Perubahan** nonaktif saat menyimpan;
  galat 422 server dipetakan ke field, galat lain ditampilkan sebagai alert.
- Sukses mengalihkan ke `/company/jobs` dengan pesan flash.

---

## 6. Testing

### Backend — `php artisan test`

**104 test, 669 assertion — lulus.**

Cakupan `CompanyJobTest` (13 test):

- tamu 401 dan role Student/Admin 403 pada daftar dan pembuatan.
- daftar hanya memuat lowongan milik Company, dapat difilter status, dan
  mengekspos kategori/perusahaan.
- paginasi 10 per halaman, urutan terbaru lebih dulu (halaman 1 dan 2).
- filter `status`/`page` tidak valid → 422.
- pembuatan selalu Draft; `status`/`company_id` payload diabaikan.
- field opsional kosong tersimpan `null`.
- validasi wajib/format/rentang → 422.
- detail/ubah/hapus/publikasi/penutupan lowongan perusahaan lain → 404.
- update tidak mengubah status dan tetap mempertahankan pemilik.
- hapus lowongan tanpa lamaran → 204; dengan lamaran → 409.
- publikasi Pending/Rejected → 403.
- transisi Draft → Published → Closed, publikasi/penutupan ganda → 409, lowongan
  Closed tidak dapat dibuka kembali.
- publikasi ditolak 409 bila deadline sudah lewat menurut Asia/Jakarta, tetapi
  deadline hari ini masih boleh dipublikasikan.

Cakupan `CloseExpiredJobsTest` (2 test):

- perintah menutup hanya lowongan Published yang deadline-nya sudah lewat
  (tanggal Asia/Jakarta), tidak menyentuh Draft/Closed/deadline hari ini.
- lowongan kedaluwarsa tidak tampil publik dan menjadi 404 setelah ditutup.

Pemeriksaan kualitas: `php vendor/bin/pint --format agent` lulus;
`php artisan schedule:list` menampilkan `jobs:close-expired` harian pukul 00:00.

### Frontend — `npm test`

**92 test, 12 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

- `CompanyJobsPage.test.tsx` (11 test): tampilan daftar & aksi sesuai status,
  filter status + keadaan kosong, publikasi, galat 403, penutupan, hapus dengan
  konfirmasi, batal hapus, galat 409 hapus, pesan flash, galat muat + coba lagi,
  navigasi ke form buat/edit.
- `CompanyJobFormPage.test.tsx` (6 test): buat lowongan + payload + flash,
  field opsional `null`, validasi wajib tanpa API, edit memuat data & menyimpan,
  pemetaan galat 422 ke field, lowongan tidak ditemukan (404).

---

## 7. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-15 / CJOB-01: Company melihat lowongan miliknya, 10/halaman, filter status, meta paginasi | ✅ |
| CJOB-02: Company membuat lowongan; status awal selalu Draft | ✅ |
| CJOB-03/CJOB-04: detail dan edit hanya untuk lowongan milik sendiri; status tidak berubah dari payload | ✅ |
| CJOB-05 / K-09: hapus hanya bila belum ada lamaran; jika ada → 409 | ✅ |
| CJOB-06 / BR-02: publikasi hanya oleh Company Approved dan hanya dari Draft | ✅ |
| CJOB-06: publikasi ditolak 409 bila deadline sudah lewat (Asia/Jakarta) | ✅ |
| CJOB-07 / O-07: hanya Published → Closed; Closed tidak dapat dibuka kembali | ✅ |
| BR-06 / D-03: lowongan milik perusahaan lain/tidak ada → 404; role salah → 403; tamu → 401 | ✅ |
| D-04: perintah `jobs:close-expired` menutup lowongan kedaluwarsa dan terjadwal harian | ✅ |
| UI-11: daftar, form buat/edit, publikasi, penutupan, hapus dengan konfirmasi, keadaan memuat/kosong/galat | ✅ |
| Test backend (104) & frontend (92) lulus; type-check, build, dan Pint bersih | ✅ |

---

## 8. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-18 | Halaman pelamar Company dan endpoint unduhan CV privat (APP-05) belum ada; `action_url` notifikasi lamaran masih menunjuk route tersebut | Phase Lamaran/Company |
| N-20 | Penutupan otomatis bergantung pada cron `php artisan schedule:run`; kueri publik tetap aman bila penjadwal belum aktif | konfigurasi produksi |
| N-21 | Kuota lowongan bersifat informasional (Q-9); belum membatasi jumlah lamaran yang diterima | sesuai SRS |
| N-22 | Form edit tidak menampilkan pratinjau publik; verifikasi tampilan dilakukan lewat halaman `/jobs/{id}` | opsional |

**Status:** Phase 7 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.
