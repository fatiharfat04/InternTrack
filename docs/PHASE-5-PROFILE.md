# PHASE 5 — PROFIL STUDENT & PROFIL/VERIFIKASI PERUSAHAAN

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 FR-06, FR-14, BR-11, EDU-01…EDU-02, CMP-01…CMP-02, VER-01, UI-05, UI-10, Tabel 13–14
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

---

## 1. Tujuan

Menyediakan pengelolaan profil pendidikan Student (EDU-01/EDU-02, UI-05) dan
profil perusahaan beserta pengajuan verifikasi (CMP-01/CMP-02/VER-01, UI-10),
lengkap dengan validasi kondisional, kelengkapan profil, otorisasi role, dan
notifikasi database ke Admin.

---

## 2. Analisis

- **Profil pendidikan (FR-06)** bersifat satu baris per Student
  (`student_profiles.user_id` unik). Bila belum ada, `GET` membuat baris kosong
  agar respons selalu berbentuk `Profile`.
- **Kelengkapan profil** ditentukan server (`is_complete`) dengan aturan K-2:
  `education_level`, `education_status`, `institution`, `major` terisi **dan**
  (`current_term` terisi saat `studying` atau `graduation_year` terisi saat
  `graduated`). `student_number`, `grade_average`, dan `phone` opsional.
- **Validasi kondisional** (Form Request):
  - `studying` → `current_term` wajib, bilangan bulat dalam rentang jenjang
    sesuai Tabel 13 SRS: SMA/MA kelas 10–12, SMK kelas 10–13, Diploma semester
    1–8, Sarjana semester 1–14. (Rentang SMA/MA diperbaiki dari 10–13 menjadi
    10–12 agar sesuai SRS.)
  - `graduated` → `graduation_year` wajib, 4 digit, tidak melebihi tahun
    berjalan.
  - `grade_average` opsional: 0–100 untuk SMA/SMK, 0–4 untuk Diploma/Sarjana.
  - `student_number` maks 50 karakter, `phone` maks 30 karakter.
  - Isian yang tidak relevan dengan status (`graduation_year` saat `studying`,
    `current_term` saat `graduated`) diosongkan otomatis di server.
- **Profil perusahaan (FR-14)** dibuat saat registrasi dengan `name` = nama PIC
  dan `status = pending`. `GET`/`PUT` tidak pernah mengubah `status`,
  `submitted_at`, atau `rejection_reason`; perubahan profil setelah `approved`
  diizinkan tanpa verifikasi ulang (O-06).
- **Verifikasi (VER-01)**:
  - Gagal 422 dengan `errors` pada field wajib yang kosong
    (`name`/`description`/`address`) sebagai syarat kelengkapan profil.
  - `approved` → 409.
  - `pending` dengan `submitted_at` terisi (sedang menunggu peninjauan) → 409.
  - `pending` dengan `submitted_at = null` → mengisi `submitted_at = now()`.
  - `rejected` → mengajukan ulang: `status = pending`, `submitted_at = now()`,
    `rejection_reason = null`.
  - Dalam satu transaksi database: status disimpan lalu notifikasi database
    `CompanyVerificationSubmitted` dikirim ke **semua** Admin.
- **Otorisasi**: route `student/profile` hanya role Student; route
  `company/profile` dan `company/verification` hanya role Company. Role lain
  ditolak 403 oleh middleware `role`; tamu 401. Tidak ada akses lintas akun
  karena data selalu diambil dari pengguna terautentikasi.
- **Waktu**: `submitted_at` disimpan UTC dan diformat ke `Asia/Jakarta` di
  frontend (T-14).

---

## 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| EDU-01 | `GET /api/student/profile` | sesi, Student | 200 `{data:Profile, is_complete}` | 401, 403 |
| EDU-02 | `PUT /api/student/profile` | sesi, Student | 200 `{data:Profile, is_complete}` | 401, 403, 422 |
| CMP-01 | `GET /api/company/profile` | sesi, Company | 200 `data:Company` | 401, 403 |
| CMP-02 | `PUT /api/company/profile` | sesi, Company | 200 `data:Company` | 401, 403, 422 |
| VER-01 | `POST /api/company/verification` | sesi, Company | 200 `data:Company` | 401, 403, 409, 422 |

Bentuk resource:

```json
// Student Profile
{
  "education_level": "sarjana", "education_status": "studying",
  "institution": "Universitas Indonesia", "major": "Teknik Informatika",
  "student_number": "2106123456", "current_term": 4, "graduation_year": null,
  "grade_average": 3.75, "phone": "081234567890"
}

// Company
{
  "id": 3, "name": "PT Maju Bersama", "description": "...", "address": "...",
  "website": "https://majubersama.test", "status": "pending",
  "rejection_reason": null, "submitted_at": "2026-12-15T12:00:00.000000Z",
  "is_profile_complete": true
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `education_level` | wajib, `sma`/`smk`/`diploma`/`sarjana` |
| `education_status` | wajib, `studying`/`graduated` |
| `institution`, `major` | wajib, string, maks 255 |
| `current_term` | wajib & bilangan bulat dalam rentang jenjang saat `studying`; selain itu diabaikan/dikosongkan |
| `graduation_year` | wajib & 4 digit ≤ tahun berjalan saat `graduated`; selain itu diabaikan/dikosongkan |
| `student_number` | opsional, string, maks 50 |
| `grade_average` | opsional, numerik; 0–100 (SMA/SMK) atau 0–4 (Diploma/Sarjana) |
| `phone` | opsional, string, maks 30 |
| `name` (Company) | wajib, string, maks 255 |
| `description`, `address` | opsional saat simpan profil, wajib saat ajukan verifikasi; maks 255 untuk `address` |
| `website` | opsional, URL valid, maks 255 |

Notifikasi database `CompanyVerificationSubmitted` (tabel `notifications`):

```json
{
  "title": "Pengajuan verifikasi perusahaan",
  "message": "Perusahaan {name} mengajukan verifikasi dan menunggu peninjauan.",
  "action_url": "/admin/companies"
}
```

---

## 4. File

### Backend

| Path | Isi |
|---|---|
| `app/Enums/EducationLevel.php` | `termRange()` diperbaiki sesuai Tabel 13: SMA/MA 10–12, SMK 10–13, Diploma 1–8, Sarjana 1–14 |
| `app/Http/Requests/StudentProfile/UpdateStudentProfileRequest.php` | validasi kondisional EDU-02 + pesan Indonesia |
| `app/Http/Requests/CompanyProfile/UpdateCompanyProfileRequest.php` | validasi CMP-02 |
| `app/Http/Resources/StudentProfileResource.php` | bentuk `Profile` |
| `app/Http/Resources/CompanyResource.php` | bentuk `Company` + `is_profile_complete` |
| `app/Http/Controllers/Api/StudentProfileController.php` | EDU-01 `show`, EDU-02 `update` |
| `app/Http/Controllers/Api/CompanyProfileController.php` | CMP-01 `show`, CMP-02 `update` |
| `app/Http/Controllers/Api/CompanyVerificationController.php` | VER-01 `store` (409/422, transaksi, notifikasi Admin) |
| `app/Notifications/CompanyVerificationSubmitted.php` | notifikasi database ke Admin |
| `routes/api.php` | route EDU-01/02, CMP-01/02, VER-01 dengan middleware `active`, `role` |
| `tests/Feature/StudentProfileTest.php` | 17 skenario profil pendidikan |
| `tests/Feature/CompanyProfileTest.php` | 14 skenario profil & verifikasi perusahaan |

### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | tipe `EducationLevel`, `EducationStatus`, `StudentProfile`, `CompanyProfile`, payload, label |
| `src/lib/api.ts` | grup `api.studentProfile` (get/update) dan `api.companyProfile` (get/update/submitVerification) |
| `src/lib/format.ts` | `formatDateTime` ke `Asia/Jakarta` (`id-ID`) |
| `src/pages/student/StudentEducationPage.tsx` | UI-05 Profil Pendidikan |
| `src/pages/company/CompanyProfilePage.tsx` | UI-10 Profil Perusahaan & pengajuan verifikasi |
| `src/App.tsx` | route `/student/education` (student) dan `/company/profile` (company) |
| `src/components/layout/AppLayout.tsx` | navigasi sadar role (Profil Pendidikan / Profil Perusahaan) |
| `src/pages/dashboard/DashboardPage.tsx` | kartu tautan ke modul profil sesuai role |
| `src/pages/student/StudentEducationPage.test.tsx` | 11 test |
| `src/pages/company/CompanyProfilePage.test.tsx` | 9 test |
| `src/lib/api.test.ts` | +3 test endpoint Phase 5 |

---

## 5. Implementasi Frontend

### UI-05 — Profil Pendidikan (`/student/education`)

- Memuat EDU-01 saat mount; menampilkan loader, lencana **Profil lengkap /
  belum lengkap**, dan tombol **Coba Lagi** bila gagal memuat.
- Label dinamis mengikuti jenjang (Tabel 13–14): SMA/SMK → Sekolah, Jurusan /
  Program Keahlian, Kelas, Nilai Rata-rata Rapor (0–100); Diploma/Sarjana →
  Perguruan Tinggi, Program Studi, Semester (1–8 / 1–14), IPK (0–4).
- Status `studying` menampilkan periode berjalan; `graduated` menampilkan Tahun
  Lulus. Validasi klien mencerminkan aturan server sebelum PUT.
- Payload mengirim `null` untuk isian tidak relevan/kosong; pesan sukses
  membedakan profil lengkap dan belum lengkap; galat 422 dipetakan per field.

### UI-10 — Profil Perusahaan (`/company/profile`)

- Memuat CMP-01; menampilkan lencana status **Pending / Approved / Rejected**,
  deskripsi status, alasan penolakan (bila `rejected`), dan waktu pengajuan
  dengan format Indonesia zona Asia/Jakarta.
- Daftar kelengkapan (nama, deskripsi, alamat) diperbarui dari data server
  setelah simpan.
- Form nama/deskripsi/alamat/situs web dengan validasi wajib nama dan format
  URL; `PUT` CMP-02 tidak pernah mengubah status.
- Tombol **Ajukan Verifikasi / Ajukan Ulang Verifikasi** aktif hanya bila profil
  lengkap, belum `approved`, belum menunggu peninjauan, dan tidak ada perubahan
  yang belum disimpan. Tombol menampilkan status menunggu setelah `POST`
  VER-01 sukses. Galat 409/422 ditampilkan sebagai pesan/alert.

---

## 6. Testing

### Backend — `php artisan test`

**72 test, 381 assertion — lulus.**

Cakupan `StudentProfileTest` (17 test):

- tamu 401; role Company/Admin 403 pada GET dan PUT
- profil baru kosong, `is_complete = false`
- simpan profil `studying` dan `graduated` → `is_complete = true`
- isian tidak relevan dikosongkan otomatis (`graduation_year`/`current_term`)
- batas atas periode tiap jenjang diterima (SMA 12, SMK 13, Diploma 8, Sarjana 14)
- periode di luar rentang jenjang ditolak 422
- `current_term` wajib saat `studying`; `graduation_year` wajib saat `graduated`
- tahun lulus harus 4 digit dan tidak melebihi tahun berjalan
- rentang `grade_average` per jenjang (0–100 / 0–4) dan nilai non-numerik
- field wajib jenjang/status/institusi/jurusan divalidasi
- isian opsional boleh kosong dan profil tetap lengkap
- nilai enum tidak valid ditolak
- pesan validasi berbahasa Indonesia
- `EducationLevel::termRange()` sesuai Tabel 13 SRS (regresi batas SMA 10–12)

Cakupan `CompanyProfileTest` (14 test):

- tamu 401; role Student/Admin 403 pada CMP-01, CMP-02, VER-01
- profil awal `pending`, `submitted_at = null`, `is_profile_complete = false`
- perbarui profil (termasuk `website` opsional dan url tidak valid → 422)
- `PUT` tidak dapat mengubah `status`/`submitted_at`/`rejection_reason`
- edit profil `approved` tetap `approved` tanpa verifikasi ulang
- VER-01 profil belum lengkap → 422 (errors `description`, `address`), tanpa
  `submitted_at` dan tanpa notifikasi
- VER-01 sukses → `submitted_at` terisi, notifikasi database ke semua Admin
  dengan `title`/`message`/`action_url`, bukan ke Student
- pengajuan kedua saat menunggu → 409, `submitted_at` tidak berubah
- perusahaan `approved` → 409
- perusahaan `rejected` mengajukan ulang → `pending`, `rejection_reason = null`,
  `submitted_at` diperbarui, Admin dinotifikasi
- pesan galat verifikasi berbahasa Indonesia

Pemeriksaan kualitas: `vendor/bin/pint` pada file Phase 5 (1 file dirapikan,
`CompanyVerificationSubmitted.php`), `php artisan route:list --path=api`
menampilkan 11 route (6 route Phase 5 + 5 route auth/akun).

### Frontend — `npm test`

**44 test, 7 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

- `StudentEducationPage.test.tsx` (11 test): muat profil kosong/terisi, label
  dinamis per jenjang, tahun lulus saat `graduated`, validasi klien (field
  wajib, periode di luar rentang, tahun lulus), payload PUT untuk `studying` dan
  `graduated`, pemetaan galat 422, galat muat + coba lagi.
- `CompanyProfilePage.test.tsx` (9 test): muat profil & checklist, simpan
  profil dan pembaruan kelengkapan, ajukan verifikasi, alasan penolakan dan
  pengajuan ulang, tombol nonaktif saat `approved` / ada perubahan belum
  disimpan, validasi URL klien, galat 422 dan 409 server.
- `api.test.ts` (+3): `studentProfile.get/update` (pemetaan `is_complete`),
  `companyProfile.submitVerification` (POST + `submitted_at`).

### Uji integrasi nyata (server Laravel + Vite berjalan)

Skrip cURL stateful dengan cookie jar dan `Origin: http://localhost:5173`:

```
OK  registrasi student 201
OK  login student 200
OK  EDU-01 profil kosong is_complete=false 200
OK  EDU-02 kelas 13 SMA ditolak 422
OK  EDU-02 profil valid 200 is_complete=true graduation_year nulled
OK  EDU-02 status lulus 200
OK  registrasi company 201
OK  login company 200
OK  student profile oleh company 403
OK  CMP-01 profil awal pending belum lengkap 200
OK  VER-01 profil belum lengkap 422 dengan errors description & address
OK  CMP-02 website tidak valid 422
OK  CMP-02 profil lengkap 200 is_profile_complete=true
OK  VER-01 pengajuan pertama 200 submitted_at terisi
OK  VER-01 pengajuan kedua saat menunggu 409
OK  notifikasi database Admin terbuat
OK  tamu student profile 401
OK  tamu company profile 401
```

Uji browser (Vite + Laravel):

- Login Student → beranda menampilkan kartu & navigasi **Profil Pendidikan**.
- `/student/education`: lencana "Profil belum lengkap", isi form Sarjana/
  sedang menempuh, simpan → pesan sukses dan lencana berubah "Profil lengkap".
- Mengganti jenjang ke SMA dan status ke Sudah Lulus mengubah label menjadi
  Sekolah/Jurusan dan menampilkan Tahun Lulus (menyembunyikan Semester).
- Logout → login Company → beranda menampilkan **Profil Perusahaan**.
- `/company/profile`: status Pending, checklist awal 1/3, isi deskripsi/alamat/
  situs web dan simpan → checklist 3/3, tombol Ajukan Verifikasi aktif; klik →
  status menunggu peninjauan dengan waktu pengajuan terformat
  `15 Desember 2026 pukul 19.58` dan tombol berubah "Menunggu Peninjauan".
- Akun dan notifikasi uji dibersihkan kembali dari database pengembangan.

---

## 7. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-06 / EDU-01: GET profil pendidikan milik sendiri, default kosong | ✅ |
| FR-06 / EDU-02: simpan profil dengan validasi kondisional & kelengkapan | ✅ |
| Rentang jenjang sesuai Tabel 13 SRS (SMA 10–12, SMK 10–13, D1–D4 1–8, S1 1–14) | ✅ |
| Nilai rata-rata 0–100 (SMA/SMK) dan 0–4 (Diploma/Sarjana) | ✅ |
| Isian tidak relevan dikosongkan otomatis; field opsional boleh kosong | ✅ |
| CMP-01/CMP-02 profil perusahaan tanpa mengubah status verifikasi | ✅ |
| O-06: profil Approved boleh diubah tanpa verifikasi ulang | ✅ |
| VER-01: validasi kelengkapan 422, pengajuan 200, duplikat/approved 409 | ✅ |
| VER-01: rejected dapat mengajukan ulang → pending, alasan dihapus | ✅ |
| Notifikasi database ke semua Admin saat pengajuan verifikasi | ✅ |
| Otorisasi server: tamu 401, role salah 403, hanya data sendiri | ✅ |
| UI-05 & UI-10 terhubung API nyata, label Indonesia, waktu Asia/Jakarta | ✅ |
| Test backend & frontend lulus; build & type-check bersih | ✅ |

---

## 8. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-14 | Halaman daftar `/admin/companies` belum ada; `action_url` notifikasi diarahkan ke route tersebut | Phase Admin (verifikasi perusahaan) |
| N-15 | Notifikasi belum memiliki halaman UI-20; data sudah tersimpan di tabel `notifications` | Phase Notifikasi |
| N-16 | Beranda role masih ringkas (kartu modul + akun) | disempurnakan saat modul terkait selesai |
| N-17 | `jspdf` masih ada di dependensi frontend (tidak diimpor) | dibersihkan sesuai K-5/STA-02 |

**Status:** Phase 5 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.
