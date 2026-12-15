# PHASE 3 — DATABASE DESIGN & IMPLEMENTATION

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 Bab 4.9, Bab 7; keputusan K-1…K-7, D-01…D-05, D-08, T-01…T-15
**Status:** Selesai — menunggu persetujuan sebelum Phase 4 (Auth & Account)

---

## 1. Tujuan

Membangun skema MySQL yang 100% sesuai kamus data SRS, beserta enum, model Eloquent,
relasi, factory, dan seeder awal — tanpa menulis endpoint atau logika HTTP.

---

## 2. Pekerjaan yang Dilakukan

### 2.1 Migrasi (9 tabel domain)

| Urutan | Migrasi | Isi |
|---|---|---|
| 1 | `0001_01_01_000000_create_users_table` | `users` (role, is_active, remember_token) + `sessions` (D-01) |
| 2 | `..._create_student_profiles_table` | profil pendidikan, UNIQUE(user_id), CASCADE |
| 3 | `..._create_companies_table` | profil & verifikasi, status default `pending` |
| 4 | `..._create_categories_table` | UNIQUE(name), UNIQUE(slug) |
| 5 | `..._create_jobs_table` | domain lowongan; FK RESTRICT, indeks status/location |
| 6 | `..._create_applications_table` | FK `student_profiles.id`, UNIQUE(job_id, student_id) |
| 7 | `..._create_application_status_histories_table` | `changed_by` RESTRICT, `note` nullable (D-08), tanpa timestamps |
| 8 | `..._create_interviews_table` | `scheduled_at` DATETIME, CASCADE |
| 9 | `..._create_notifications_table` | UUID, polymorphic, indeks terpisah |

Perubahan dari skeleton Laravel:

- `password_reset_tokens` dihapus (tidak ada reset via email).
- `email_verified_at` dihapus (tidak ada verifikasi email).
- Migrasi `personal_access_tokens` dihapus (autentikasi cookie, bukan token).
- Migrasi `jobs`/`job_batches`/`failed_jobs` bawaan tidak ada (D-02).

### 2.2 Enum PHP (`app/Enums`)

`UserRole`, `EducationLevel`, `EducationStatus`, `CompanyStatus`, `JobStatus`,
`ApplicationStatus` — masing-masing menyediakan `values()` dan `label()`.

`ApplicationStatus` memuat matriks transisi SRS Tabel 26/35:
`allowedTransitions()`, `canTransitionTo()`, `isFinal()`, `companyTransitions()`.

### 2.3 Model (`app/Models`)

`User`, `StudentProfile`, `Company`, `Category`, `Job`, `Application`,
`ApplicationStatusHistory`, `Interview`.

- Cast enum untuk seluruh kolom enum, `date`/`datetime`, `decimal:2`, `boolean`.
- Relasi lengkap: `User→studentProfile/company`, `Company→jobs`, `Job→applications`,
  `Application→student/job/statusHistories/interviews`, `Interview→application`.
- Helper domain: `User::isStudent/isCompany/isAdmin`, `Company::isApproved`,
  `Company::isProfileComplete`, `Job::isOpenForApplications`,
  `StudentProfile::isComplete` (BR-11 tanpa syarat telepon), `Application::isFinal`.
- Notifikasi memakai model bawaan Laravel (`DatabaseNotification`) melalui trait `Notifiable`.

### 2.4 Factory & Seeder

- Factory: `UserFactory` (state student/company/admin/inactive), `StudentProfileFactory`
  (graduated/empty), `CompanyFactory` (approved/rejected), `CategoryFactory`,
  `JobFactory` (published/closed/expired), `ApplicationFactory`,
  `ApplicationStatusHistoryFactory`, `InterviewFactory`.
- `AdminSeeder`: akun Admin dari `config/interntrack.php` (env `ADMIN_*`).
- `CategorySeeder`: 6 kategori awal.
- `DatabaseSeeder` memanggil keduanya.
- `config/interntrack.php` menyimpan konfigurasi akun Admin awal.

---

## 3. Verifikasi Skema

`php artisan migrate:fresh --seed` berhasil membuat 9 tabel domain + `sessions`,
`cache`, `cache_locks`, `migrations`.

| Pemeriksaan | Hasil |
|---|---|
| Kolom & tipe seluruh tabel | Sesuai kamus data Bab 7 |
| `applications.student_id` | FK ke `student_profiles.id` ✅ |
| UNIQUE(`job_id`,`student_id`) | Ada ✅ |
| UNIQUE(user_id) pada profil/company | Ada ✅ |
| Indeks status, location, application_id, notifiable | Ada ✅ |
| FK CASCADE: profil/company dari users, history/interview dari application | Ada ✅ |
| FK RESTRICT: jobs→companies/categories, applications→jobs/student_profiles, histories.changed_by | Ada ✅ |
| Default status | company `pending`, job `draft`, application `submitted` ✅ |
| Tabel queue bawaan | Tidak ada (D-02) ✅ |
| Seeder Admin | 1 user role `admin`, aktif ✅ |
| Seeder kategori | 6 baris ✅ |

Data hasil seed:

```
users: 1 (admin@interntrack.local, role=admin)
categories: 6
```

---

## 4. Pengujian Otomatis

`php artisan test` → **18 test lulus, 69 assertion**:

- `tests/Unit/ApplicationStatusTest.php`
  - 12 transisi sah Tabel 35
  - contoh transisi ilegal
  - status akhir terkunci
  - Company tidak dapat memilih Withdrawn
- `tests/Feature/DatabaseSchemaTest.php`
  - default status perusahaan/lowongan/lamaran
  - relasi User–StudentProfile–Company
  - BR-05: duplikat lamaran ditolak constraint
  - CASCADE profil saat user dihapus
  - RESTRICT profil dengan lamaran, lowongan dengan lamaran, kategori terpakai
  - CASCADE riwayat & wawancara saat lamaran dihapus
  - notifikasi polymorphic dengan UUID & `data` JSON
  - BR-11 tanpa telepon (lengkap/tidak lengkap)
  - keberadaan 9 tabel domain

Pint dijalankan (`vendor\bin\pint`) dan merapikan format.

---

## 5. Acceptance Phase 3

| Kriteria | Status |
|---|---|
| 9 tabel domain dibuat via migrasi | ✅ |
| Tipe, nullability, default, unique, index sesuai Bab 7 | ✅ |
| Foreign key & aturan CASCADE/RESTRICT sesuai O-01 | ✅ |
| `applications.student_id → student_profiles.id` | ✅ |
| Enum PHP terhubung ke kolom MySQL | ✅ |
| Model + relasi + cast berfungsi | ✅ |
| Factory & seeder dapat dijalankan ulang | ✅ |
| Admin hanya dibuat via seeder | ✅ |
| Tidak ada field di luar SRS (kecuali D-08) | ✅ |
| Test otomatis lulus | ✅ |

**Dokumentasi referensi:** `docs/DATABASE.md`.

**Status:** Phase 3 selesai. Menunggu persetujuan untuk **Phase 4 — Authentication & Account**
(FR-01…FR-05, AUTH-00…04, ACC-01…02: registrasi, login/logout, sesi Sanctum, rate limit,
akun nonaktif, profil akun, ubah password, serta halaman UI-01/02/04).
