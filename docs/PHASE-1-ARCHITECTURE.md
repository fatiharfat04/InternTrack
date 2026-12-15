# PHASE 1 — SYSTEM ARCHITECTURE & TECHNICAL DESIGN
**Proyek:** InternTrack
**Acuan:** SRS_InternTrack_v0.7 + keputusan pemilik proyek (15 Desember 2026)
**Status:** Desain — menunggu persetujuan sebelum Phase 2 (Project Setup)

---

## 0. Keputusan yang Sudah Dikunci (hasil Phase 0)

| # | Keputusan | Konsekuensi teknis |
|---|---|---|
| K-1 | Field di luar SRS dihapus | `jobs`: tanpa work_mode/compensation/allowance. `companies`: tanpa whatsapp/contact_email/logo/verified_at. `applications`: tanpa portfolio/cover_letter/cv_summary/cv_filename/cv_size. `users`: tanpa avatar. `student_profiles`: tanpa perubahan kolom |
| K-2 | Telepon opsional; kelengkapan = jenjang + status + institusi + jurusan + (periode berjalan \| tahun lulus) | `is_complete` dihitung server; BR-11 tidak memeriksa telepon |
| K-3 | `application_status_histories.note` ditambahkan (nullable TEXT) | Penyimpangan kecil dari kamus data Bab 7, dicatat sebagai **D-08** |
| K-4 | Kalender Company dipertahankan **read-only** | Tidak ada halaman/endpoint tulis baru; data dari endpoint Company yang ada |
| K-5 | `lucide-react` dan `motion` dipertahankan (presentasi) | `@google/genai`, `express`, `dotenv`, `jspdf`, `bun.lock` dihapus |
| K-6 | Folder dirapikan menjadi `frontend/` + `backend/` | Demo lama dipindah ke `docs/reference/frontend-demo/` sebelum refactor |
| K-7 | O-08 belum tersedia | Tidak ada requirement tambahan yang diasumsikan; seluruh pekerjaan mengikuti SRS v0.7 |

**Catatan D-08 (perlu tercatat di dokumentasi database):**
> `application_status_histories.note` VARCHAR/TEXT NULL ditambahkan atas persetujuan pemilik proyek untuk menyimpan alasan perubahan status (mis. alasan penolakan, ringkasan penjadwalan). Tidak mengubah relasi, kunci, atau aturan bisnis mana pun.

---

## 1. Arsitektur Sistem

```
┌─────────────────────────────┐        HTTP/JSON + cookie sesi        ┌──────────────────────────────┐
│  Presentation Layer         │ ────────────────────────────────────▶ │  Application Layer           │
│  React 19 + TypeScript      │ ◀──────────────────────────────────── │  Laravel 13 (PHP 8.3+)       │
│  Vite + Tailwind CSS        │        XSRF-TOKEN / Set-Cookie        │  REST API /api/*             │
│  React Router (SPA)         │                                       │  Sanctum stateful SPA        │
│  Chart.js                   │                                       │  Policy + Form Request       │
└─────────────────────────────┘                                       │  Service + Transaction       │
                                                                      │  Storage privat (CV)         │
                                                                      │  DomPDF (STA-02)             │
                                                                      │  Database Notifications      │
                                                                      └──────────────┬───────────────┘
                                                                                     │ Eloquent
                                                                      ┌──────────────▼───────────────┐
                                                                      │  Data Layer — MySQL 8.4      │
                                                                      │  9 tabel domain + tabel       │
                                                                      │  pendukung framework          │
                                                                      └──────────────────────────────┘
```

**Prinsip yang mengikat implementasi**
1. Server adalah satu-satunya sumber kebenaran aturan bisnis. Frontend hanya mencerminkan untuk UX.
2. Tidak ada token autentikasi di `localStorage`/`sessionStorage`. Identitas berasal dari `GET /api/user`.
3. Semua operasi multi-tabel (`application + history`, `status + history`, `interview + status + history`, `verification + notification`) berjalan dalam satu `DB::transaction`.
4. Semua resource privat (lamaran, CV, jadwal, notifikasi, statistik) difilter berdasarkan kepemilikan di server.
5. Admin tidak pernah menerima `cv_path`, URL CV, maupun berkas CV dalam bentuk apa pun.

---

## 2. Struktur Folder Target

### 2.1 Root repositori
```
InternTrack/
├─ backend/                      # Laravel 13
├─ frontend/                     # React + TypeScript + Vite
├─ docs/
│  ├─ PHASE-0-PROJECT-AUDIT.md
│  ├─ PHASE-1-ARCHITECTURE.md
│  ├─ API.md                     # dibuat pada Phase 12 (diisi bertahap)
│  ├─ DATABASE.md
│  ├─ TESTING-REPORT.md
│  └─ reference/frontend-demo/   # salinan demo lama (arsip visual)
├─ .gitignore
└─ README.md
```

### 2.2 Backend (Laravel 13, slim skeleton)
```
backend/
├─ app/
│  ├─ Enums/
│  │  ├─ UserRole.php              # student, company, admin
│  │  ├─ EducationLevel.php        # sma, smk, diploma, sarjana
│  │  ├─ EducationStatus.php       # studying, graduated
│  │  ├─ CompanyStatus.php         # pending, approved, rejected
│  │  ├─ JobStatus.php             # draft, published, closed
│  │  └─ ApplicationStatus.php     # submitted … withdrawn
│  ├─ Http/
│  │  ├─ Controllers/Api/
│  │  │  ├─ AuthController.php            # AUTH-01…04
│  │  │  ├─ AccountController.php         # ACC-01…02
│  │  │  ├─ StudentProfileController.php  # EDU-01…02
│  │  │  ├─ PublicJobController.php       # JOB-01…02
│  │  │  ├─ CategoryController.php        # CAT-00
│  │  │  ├─ StudentApplicationController.php # APP-01…04
│  │  │  ├─ ApplicationCvController.php   # APP-05
│  │  │  ├─ StudentInterviewController.php# INT-01
│  │  │  ├─ CompanyProfileController.php  # CMP-01…02
│  │  │  ├─ CompanyVerificationController.php # VER-01
│  │  │  ├─ CompanyJobController.php      # CJOB-01…07
│  │  │  ├─ ApplicantController.php       # APL-01…02
│  │  │  ├─ RecruitmentStatusController.php # STS-01
│  │  │  ├─ CompanyInterviewController.php# INT-02…03
│  │  │  ├─ Admin/UserController.php      # ADU-01…03
│  │  │  ├─ Admin/CompanyVerificationController.php # ADV-01…02
│  │  │  ├─ Admin/CategoryController.php  # CAT-01…04
│  │  │  ├─ Admin/MonitoringController.php# MON-01…02
│  │  │  ├─ Admin/StatisticsController.php# STA-01…02
│  │  │  └─ NotificationController.php    # NTF-01…02
│  │  ├─ Middleware/
│  │  │  ├─ EnsureRole.php          # role:student|company|admin
│  │  │  └─ EnsureUserIsActive.php  # is_active pada setiap request
│  │  ├─ Requests/                  # 1 Form Request per endpoint mutasi
│  │  └─ Resources/                 # UserResource, StudentProfileResource,
│  │                                # CompanyResource, JobResource, JobPublicResource,
│  │                                # ApplicationResource, ApplicationDetailResource,
│  │                                # AdminApplicationResource (tanpa CV),
│  │                                # InterviewResource, NotificationResource,
│  │                                # CategoryResource, StatisticsResource
│  ├─ Models/                      # User, StudentProfile, Company, Category, Job,
│  │                                # Application, ApplicationStatusHistory,
│  │                                # Interview (+ Notification via Laravel)
│  ├─ Notifications/
│  │  ├─ NewApplicationReceived.php
│  │  ├─ ApplicationWithdrawn.php
│  │  ├─ ApplicationStatusChanged.php
│  │  ├─ InterviewScheduled.php
│  │  ├─ InterviewUpdated.php
│  │  ├─ CompanyVerificationDecided.php
│  │  └─ CompanyVerificationSubmitted.php   # ke Admin
│  ├─ Policies/                    # JobPolicy, ApplicationPolicy, InterviewPolicy,
│  │                                # CompanyProfilePolicy, NotificationPolicy
│  ├─ Services/
│  │  ├─ ApplicationService.php     # submit, withdraw, isComplete helper
│  │  ├─ ApplicationStatusService.php # matriks transisi + history + notifikasi
│  │  ├─ InterviewService.php       # create/update + auto status Interview
│  │  ├─ CompanyVerificationService.php
│  │  ├─ JobService.php             # publish/close/auto-close
│  │  └─ StatisticsService.php
│  └─ Support/
│     ├─ ApiResponse.php            # format data/meta/links & error
│     └─ Ownership.php              # helper kepemilikan (opsional)
├─ bootstrap/app.php                # middleware alias, exception rendering JSON
├─ config/{sanctum,cors,app}.php
├─ database/
│  ├─ migrations/                   # 9 tabel domain + sessions/cache/notifications
│  ├─ factories/
│  └─ seeders/                      # AdminSeeder, CategorySeeder, DemoSeeder
├─ resources/views/pdf/statistics.blade.php   # satu-satunya Blade
├─ routes/api.php
├─ routes/console.php               # jadwal auto-close
├─ storage/app/private/cvs/         # CV (disk privat)
└─ tests/Feature|Unit/
```

### 2.3 Frontend (React 19 + TS + Vite)
```
frontend/
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx                     # hanya <RouterProvider/>
│  ├─ routes/
│  │  ├─ router.tsx               # definisi seluruh route UI-01…UI-21
│  │  ├─ ProtectedRoute.tsx       # guard role + redirect login
│  │  └─ paths.ts                 # konstanta path
│  ├─ api/
│  │  ├─ client.ts                # fetch wrapper: credentials, XSRF, error map
│  │  ├─ auth.ts  account.ts  studentProfile.ts  jobs.ts  categories.ts
│  │  ├─ applications.ts  interviews.ts  company.ts  companyJobs.ts
│  │  ├─ applicants.ts  admin.ts  notifications.ts
│  │  └─ types.ts                 # tipe request/response API
│  ├─ context/
│  │  ├─ AuthContext.tsx           # user, status, login, logout, refetch
│  │  └─ ToastContext.tsx
│  ├─ hooks/                      # useApiList, usePagination, useDocumentTitle
│  ├─ components/{layout,ui,forms}
│  ├─ pages/{public,auth,student,company,admin,shared}
│  ├─ types/
│  ├─ utils/                      # format tanggal, label enum, validasi klien
│  └─ index.css
├─ .env.example                   # VITE_API_BASE_URL (default /api)
├─ vite.config.ts                 # proxy /api dan /sanctum
├─ vitest.config.ts
└─ package.json                   # react, react-dom, react-router-dom, chart.js,
                                  # lucide-react, motion, tailwindcss, vite,
                                  # vitest, @testing-library/*
```

**Aturan frontend:** tidak ada lagi `AppRoute` state, `mockDatabase.ts`, atau data dummy. Setiap halaman menerima data dari `src/api/*` melalui hook; loading/empty/error wajib ada.

---

## 3. Alur Autentikasi (Sanctum Stateful SPA)

### 3.1 Bootstrap & login
```
SPA start
  └─ GET /api/user
       ├─ 200 → simpan user di AuthContext (tanpa token)
       └─ 401 → status guest
Login/Registrasi
  ├─ GET /sanctum/csrf-cookie           (Set-Cookie XSRF-TOKEN)
  ├─ POST /api/login | /api/register    (cookie sesi + header X-XSRF-TOKEN)
  │    ├─ 200/201 → GET /api/user → arahkan dashboard sesuai role
  │    ├─ 422 → tampilkan error per field (kredensial salah = pesan umum)
  │    └─ 429 → halaman 429
Logout
  ├─ POST /api/logout (204) → AuthContext reset → /login
```
- Cookie sesi: `HttpOnly`, `SameSite=Lax`, `Secure` bila HTTPS. **Tidak ada token di storage.**
- Setiap request memakai `credentials: 'include'` dan header `X-XSRF-TOKEN` dibaca dari cookie `XSRF-TOKEN` (fungsi `getCookie`), ditambahkan hanya untuk method mutasi.
- Middleware server: `auth:sanctum` → `EnsureUserIsActive` → `EnsureRole` → FormRequest/Policy.
- `session()->regenerate()` saat login; `logout()` + `invalidate()` + `regenerateToken()` saat logout (NFR-26).
- Rate limit login: `RateLimiter::for('login')` → 5 percobaan/menit per `email + IP` → 429 (NFR-25).

### 3.2 Penanganan status HTTP di klien
| Status | Perilaku SPA |
|---|---|
| 401 | Reset auth, redirect `/login?redirect=<path saat ini>`; halaman privat tidak dirender |
| 403 | Halaman UI-19 (403) |
| 404 | Halaman UI-19 (404) atau empty state kontekstual |
| 409 | Toast/inline error dengan pesan server (mis. transisi ilegal, duplikat) |
| 419 | Halaman UI-19 (419) + tombol muat ulang/relogin |
| 422 | Error per field pada form (`errors`) |
| 429 | Halaman UI-19 (429) |
| 500 | Halaman UI-19 (500) |

### 3.3 Redirect pasca-login (FR-09 / UI-21)
`/login?redirect=/jobs/{id}?apply=1` → setelah sukses, jika user Student dan `redirect` valid internal, kembali ke URL tersebut dan buka form lamaran. Guard hanya menerima path relatif (mencegah open redirect).

---

## 4. Kontrak Respons API

### 4.1 Sukses
```json
{ "data": { ... } }
```
Daftar berpaginasi:
```json
{
  "data": [ ... ],
  "meta": { "current_page": 1, "per_page": 10, "total": 42, "last_page": 5 },
  "links": { "first": "...", "prev": null, "next": "...", "last": "..." }
}
```

### 4.2 Galat
```json
{ "message": "Pesan berbahasa Indonesia.", "errors": { "cv": ["Berkas CV harus berupa PDF."] } }
```
`errors` hanya pada 422. 500 tidak pernah memuat stack trace (APP_DEBUG=false).

### 4.3 Representasi enum
API mengirim **kode** (`published`, `submitted`, `studying`, `sma`), frontend memetakan ke label Indonesia (`Published`, `Submitted`, `Sedang menempuh`, `SMA/MA`). Tidak ada label yang disimpan di database.

### 4.4 Tanggal & waktu
- Timestamp disimpan di database dalam **UTC**; tampilan diformat ke `Asia/Jakarta` (T-14).
- `jobs.deadline`: `YYYY-MM-DD`, berlaku sampai 23:59:59 WIB (D-05).
- `interviews.scheduled_at`: ISO-8601 dengan offset (`2027-01-10T09:00:00+07:00`).
- Frontend memformat lewat `Intl.DateTimeFormat('id-ID')` dengan zona `Asia/Jakarta`.

### 4.5 Paginasi
Default 10 item (lowongan publik, lamaran, pelamar, pengguna, kategori, notifikasi). Parameter `page`; filter tambahan per endpoint. Semua daftar panjang wajib berpaginasi di server.

---

## 5. Matriks Otorisasi Rinci (server-side)

**Legenda:** `P` = publik; `S`/`C`/`A` = role; `own` = pemilik data; `404` = bukan milik/disembunyikan; `409` = konflik keadaan; `403` = role salah.

| Endpoint | Auth | Role | Kepemilikan / syarat | Status galat |
|---|---|---|---|---|
| AUTH-00 `GET /sanctum/csrf-cookie` | – | – | – | – |
| AUTH-01 `POST /api/register` | – | publik | role ∈ {student, company} | 422 |
| AUTH-02 `POST /api/login` | – | publik | akun aktif | 422, 429 |
| AUTH-03 `POST /api/logout` | sesi | semua | sesi sendiri | 401 |
| AUTH-04 `GET /api/user` | sesi | semua | diri sendiri | 401 |
| ACC-01 `PATCH /api/account` | sesi | semua | diri sendiri; `role` diabaikan | 401, 422 |
| ACC-02 `PUT /api/account/password` | sesi | semua | password lama benar | 401, 422 |
| EDU-01/02 `GET|PUT /api/student/profile` | sesi | S | profil sendiri | 403 |
| JOB-01 `GET /api/jobs` | – | publik | hanya Published & belum deadline | – |
| JOB-02 `GET /api/jobs/{job}` | – | publik | hanya Published & belum deadline | 404 |
| CAT-00 `GET /api/categories` | – | publik | – | – |
| APP-01 `POST /api/jobs/{job}/applications` | sesi | S | BR-03, 04, 05, 11; profil lengkap | 409, 422 |
| APP-02 `GET /api/student/applications` | sesi | S | lamaran sendiri | 403 |
| APP-03 `GET /api/student/applications/{application}` | sesi | S | own | 404 |
| APP-04 `POST /api/student/applications/{application}/withdraw` | sesi | S | own; status non-akhir | 404, 409 |
| APP-05 `GET /api/applications/{application}/cv` | sesi | S, C | S = own application; C = lamaran pada job miliknya; **A ditolak** | 403, 404 |
| INT-01 `GET /api/student/interviews` | sesi | S | jadwal pada lamaran sendiri | 403 |
| INT-02 `POST /api/company/applications/{application}/interviews` | sesi | C | lamaran pada job own; status Shortlisted/Interview; waktu masa depan | 404, 409, 422 |
| INT-03 `PUT /api/company/interviews/{interview}` | sesi | C | job own; status lamaran = Interview | 404, 409, 422 |
| CMP-01/02 `GET|PUT /api/company/profile` | sesi | C | profil sendiri | 403 |
| VER-01 `POST /api/company/verification` | sesi | C | profil lengkap; belum approved; belum submitted_at | 409, 422 |
| CJOB-01 `GET /api/company/jobs` | sesi | C | lowongan sendiri | 403 |
| CJOB-02 `POST /api/company/jobs` | sesi | C | selalu Draft | 422 |
| CJOB-03/04 `GET|PUT /api/company/jobs/{job}` | sesi | C | own | 404 |
| CJOB-05 `DELETE /api/company/jobs/{job}` | sesi | C | own; tanpa lamaran | 404, 409 |
| CJOB-06 `POST /api/company/jobs/{job}/publish` | sesi | C | own; company approved; status Draft; deadline belum lewat | 403, 404, 409 |
| CJOB-07 `POST /api/company/jobs/{job}/close` | sesi | C | own; status Published | 404, 409 |
| APL-01 `GET /api/company/jobs/{job}/applications` | sesi | C | job own | 404 |
| APL-02 `GET /api/company/applications/{application}` | sesi | C | job own | 404 |
| STS-01 `PATCH /api/company/applications/{application}/status` | sesi | C | job own; matriks transisi | 404, 409, 422 |
| ADU-01/02/03 `/api/admin/users…` | sesi | A | role admin; hapus ditolak bila punya lowongan/lamaran | 404, 409, 422 |
| ADV-01/02 `/api/admin/companies…` | sesi | A | hanya Pending + `submitted_at` terisi | 404, 409, 422 |
| CAT-01…04 `/api/admin/categories…` | sesi | A | hapus ditolak bila dipakai | 404, 409, 422 |
| MON-01/02 `GET /api/admin/jobs|applications` | sesi | A | read-only; tanpa CV | 403 |
| STA-01/02 `GET /api/admin/statistics[/pdf]` | sesi | A | – | 403 |
| NTF-01/02 `/api/notifications…` | sesi | semua | hanya milik sendiri | 404 |

**Aturan konsistensi galat (D-03):**
- Akses ke resource yang **tidak ada atau bukan milik** → **404** (tidak membocorkan keberadaan data).
- Role salah pada route yang memang milik role lain → **403**.
- Konflik keadaan (transisi ilegal, duplikat, hapus terlarang, publish tidak memenuhi syarat) → **409**.
- Validasi payload → **422**; CSRF → **419**; rate limit → **429**.

---

## 6. Strategi Domain & Aturan Bisnis

### 6.1 Siklus lamaran (satu tempat: `ApplicationStatusService`)
```
allowed = [
  submitted  => [reviewing, rejected],
  reviewing  => [shortlisted, rejected],
  shortlisted=> [interview, rejected],   # interview juga otomatis dari penjadwalan
  interview  => [accepted, rejected],
  accepted|rejected|withdrawn => []
]
withdrawAllowed = [submitted, reviewing, shortlisted, interview]
```
`change(Application $app, ApplicationStatus $to, User $actor, ?string $note)`:
1. Validasi transisi (409 bila ilegal).
2. `DB::transaction`: update `status` → insert history (`old_status`, `new_status`, `changed_by`, `changed_at`, `note`) → buat notifikasi.
3. Notifikasi: Student untuk perubahan oleh Company; Company untuk Withdrawn.
4. Tanpa perubahan status bila `$to === current` (409).

### 6.2 Penjadwalan wawancara (`InterviewService`)
- Syarat: lamaran pada job milik Company, status `shortlisted` atau `interview`, `scheduled_at > now()`.
- Jika `shortlisted`: dalam satu transaksi → insert interview → status `interview` + history (`shortlisted → interview`) → notifikasi `InterviewScheduled`.
- Jika `interview`: insert interview + notifikasi `InterviewScheduled` (tanpa perubahan status).
- Update jadwal: hanya bila status lamaran `interview`; validasi waktu masa depan; notifikasi `InterviewUpdated`.
- Jumlah jadwal per lamaran tidak dibatasi (O-05). Pembatalan tidak ada.

### 6.3 Lowongan
- Create → `draft` (status tidak diterima dari payload).
- Publish: `draft` + company `approved` + `deadline >= today` → `published`.
- Close: `published` → `closed`; `closed` tidak dapat dibuka kembali (O-07).
- Edit: diperbolehkan pemilik pada status apa pun, **tanpa** mengubah `status`.
- Delete: hanya bila tidak punya lamaran; jika ada → 409 ("tutup lowongan").
- Auto-close: command harian `jobs:close-expired` + filter kueri publik (`status=published AND deadline >= today`) sehingga daftar tetap benar walau scheduler mati (D-04).
- Kuota hanya informasi; tidak membatasi lamaran.

### 6.4 Profil & verifikasi perusahaan
- Registrasi Company → `companies.status = pending`, `submitted_at = null`.
- Ajukan verifikasi: wajib `name`, `description`, `address` terisi; ditolak bila `approved` atau `submitted_at` sudah terisi (409); set `submitted_at = now()`, status tetap `pending`, notifikasi ke semua Admin.
- Keputusan Admin: hanya `pending` + `submitted_at != null`; `approved` menghapus `rejection_reason`; `rejected` wajib alasan (422); notifikasi ke Company.
- Rejected dapat memperbaiki profil dan mengajukan ulang → status `pending`, `submitted_at = now()`, `rejection_reason = null` (K-02).
- Profil Approved boleh diubah tanpa verifikasi ulang (O-06).

### 6.5 Profil pendidikan & BR-11
Lengkap bila: `education_level`, `education_status`, `institution`, `major` terisi **dan** (`current_term` terisi bila `studying` / `graduation_year` terisi bila `graduated`).
Validasi kondisional (Form Request):
- `studying` → `current_term` wajib, dalam rentang jenjang (SMA/MA kelas 10–12, SMK kelas 10–13, Diploma semester 1–8, Sarjana 1–14); `graduation_year` harus null.
- `graduated` → `graduation_year` wajib, 4 digit, ≤ tahun berjalan; `current_term` null.
- `grade_average` opsional: 0–100 untuk SMA/SMK, 0–4.00 untuk Diploma/Sarjana.
- `student_number`, `phone` opsional.
Pelanggaran BR-11 saat melamar → 409 + pesan yang mengarahkan ke halaman profil pendidikan.

### 6.6 Penghapusan akun (O-01)
```
DELETE /api/admin/users/{user}
  ├─ user memiliki jobs (company) ATAU applications (student) → 409
  ├─ selain itu: DB transaction
  │    ├─ hapus notifikasi milik user (polymorphic, manual)
  │    ├─ hapus user → cascade student_profiles/companies
  │    └─ 204
```
FK `applications.student_id → student_profiles` dan `jobs.company_id → companies` memakai `RESTRICT` sebagai jaring pengaman DB. Penghapusan diri sendiri oleh Admin: **TBD** (lihat §11).

### 6.7 CV privat (NFR-23)
- Validasi: `mimes:pdf`, `max:2048` (KB), nama acak (`Str::uuid().'.pdf'`).
- Simpan: `Storage::disk('private')->putFileAs('cvs', $file, $name)` → `applications.cv_path`.
- Unduh: `GET /api/applications/{application}/cv` → policy (`Student` pemilik atau `Company` pemilik lowongan; **Admin selalu 403**) → `Storage::disk('private')->download(...)` dengan `Content-Type: application/pdf`.
- Tidak ada symlink publik ke folder CV. Tidak ada `cv_path` pada resource Admin.

### 6.8 Notifikasi
- `User` memakai trait `Notifiable`; tabel `notifications` bawaan Laravel (UUID, `type`, `notifiable_*`, `data` TEXT, `read_at`) sesuai Bab 7.
- Payload `data`: `{ "title": "...", "message": "...", "action_url": "/student/applications/12" }` — tiga field tampilan disimpan di dalam `data`, bukan kolom baru.
- Penerima: Company (lamaran baru, pembatalan), Student (perubahan status, jadwal dibuat/diubah), Company (hasil verifikasi), Admin (pengajuan verifikasi).
- `NTF-01` daftar berpaginasi urut terbaru; `NTF-02` set `read_at`.

### 6.9 Statistik & PDF
- `STA-01`: agregasi `users by role`, `companies by status`, `jobs by status`, `applications by status` (angka harus sama dengan DB).
- `STA-02`: `StatisticsService` → Blade `resources/views/pdf/statistics.blade.php` → DomPDF (`barryvdh/laravel-dompdf`) → `response()->streamDownload()`. Isi hanya agregat; tanpa data pribadi/CV.

---

## 7. Rancangan Integrasi API di Frontend

| Lapisan | Tanggung jawab |
|---|---|
| `api/client.ts` | Base URL `/api`, `credentials:'include'`, header XSRF untuk mutasi, parsing JSON, normalisasi galat (`ApiError{status,message,errors}`), event `auth:unauthorized` untuk 401 |
| `api/<domain>.ts` | Satu fungsi per endpoint; tipe request/response eksplisit; tidak ada `any` |
| `context/AuthContext` | `user`, `status: 'loading'|'authenticated'|'guest'`, `login`, `register`, `logout`, `refresh`; memanggil `GET /api/user` saat mount |
| `routes/ProtectedRoute` | Cek status + `allowedRoles`; redirect `/login?redirect=` untuk guest; 403 untuk role salah |
| `hooks/useApiList` | State `loading/error/data/meta`; refetch saat filter/page berubah; membatalkan request usang (`AbortController`) |
| `context/ToastContext` | Feedback sukses/gagal global |
| Halaman | Hanya presentasi + pemanggilan hook/service; tanpa aturan bisnis duplikat |

**Pemetaan route SPA**
| Path | Halaman | Guard |
|---|---|---|
| `/` | UI-06 Daftar lowongan | publik |
| `/jobs/:id` | UI-07 Detail + form lamaran | publik (form hanya Student) |
| `/login`, `/register` | UI-02, UI-01 | guest-only |
| `/student` | UI-03 | student |
| `/student/education` | UI-05 | student |
| `/student/applications`, `/student/applications/:id` | UI-08 | student |
| `/student/interviews` | UI-09 | student |
| `/company` | UI-03 | company |
| `/company/profile` | UI-10 | company |
| `/company/jobs`, `/company/jobs/new`, `/company/jobs/:id/edit` | UI-11 | company |
| `/company/applicants`, `/company/applicants/:id` | UI-12, UI-13 | company |
| `/company/calendar` | Kalender read-only (K-4) | company |
| `/admin`, `/admin/users`, `/admin/companies`, `/admin/categories` | UI-03, 14, 15, 16 | admin |
| `/admin/monitoring` | UI-17 | admin |
| `/admin/statistics` | UI-18 | admin |
| `/notifications` | UI-20 | semua login |
| `/profile` | UI-04 | semua login |
| `/403`, `/404`, `/419`, `/429`, `/500` | UI-19 | publik |

---

## 8. Keputusan Teknis (Technical Decision Log)

| ID | Keputusan | Alasan |
|---|---|---|
| T-01 | Enum MySQL + PHP backed enum, nilai lowercase | Konsisten dengan kamus data; label hanya di UI |
| T-02 | `applications.student_id` → `student_profiles.id`, `RESTRICT` | Sesuai Bab 7; mencegah kehilangan lamaran |
| T-03 | FK `jobs.company_id`, `jobs.category_id`, `histories.changed_by` → `RESTRICT`; `histories.application_id`, `interviews.application_id` → `CASCADE` | Sesuai aturan penghapusan Bab 7 |
| T-04 | Logika transisi & penjadwalan di Service, bukan Controller | Menghindari fat controller; transaksi atomik terpusat |
| T-05 | Kalender Company mengambil data dari `CJOB-01` + `APL-01` (yang menyertakan koleksi `interviews` per lamaran) | Menghormati daftar endpoint SRS (tanpa endpoint baru); read-only |
| T-06 | Resource terpisah untuk Admin (`AdminApplicationResource`) | Menjamin `cv_path` tidak pernah dikirim ke Admin |
| T-07 | `note` pada history (D-08) | Informasi alasan penolakan/penjadwalan; disetujui pemilik |
| T-08 | Tidak menambah React Query/axios; `fetch` + hook kustom | Menghindari dependency di luar SRS |
| T-09 | Blade hanya untuk PDF statistik | Batasan teknologi SRS |
| T-10 | Auto-close lowongan via command + filter kueri | D-04: daftar tetap benar walau scheduler mati |
| T-11 | Login rate limit `email+IP`, 5/menit | NFR-25 |
| T-12 | Format galat seragam + `errors` hanya 422 | Konvensi API Bab 6.3 |
| T-13 | Unggah CV ke disk privat `local` (`storage/app/private/cvs`) | NFR-23 |
| T-14 | Semua timestamp disimpan UTC, ditampilkan `Asia/Jakarta` | Konsistensi; `deadline` DATE dibandingkan di zona aplikasi |
| T-15 | Seeder: 1 Admin, kategori awal, dan `DemoSeeder` opsional untuk pengujian manual | NFR-28; Admin hanya via seeder (BR-01) |

---

## 9. Strategi Pengujian

### 9.1 Backend (PHPUnit, `RefreshDatabase`)
| Kelompok | Contoh kasus |
|---|---|
| BR-01 | register `role=admin` → 422; payload `role` dimanipulasi tidak membuat admin |
| BR-02 | publish oleh company pending → 403; status tetap draft |
| BR-03 | apply ke job draft/closed → 409 |
| BR-04 | apply setelah deadline (travel ke besok) → 409 |
| BR-05 | apply kedua (termasuk setelah withdrawn) → 409; insert SQL duplikat gagal |
| BR-06 | company lain GET/PUT/DELETE job → 404 |
| BR-07 | company lain akses applicant/CV → 404 |
| BR-08 | student lain akses lamaran/detail → 404 |
| BR-09 | tiap transisi menambah tepat 1 baris history; simulasi gagal → rollback |
| BR-10 | student PATCH status → 403 |
| BR-11 | profil tidak lengkap → 409; setelah lengkap → 201 |
| Transisi | semua 13 transisi sah + seluruh transisi ilegal (409) |
| CV | non-PDF 422; >2 MB 422; Admin 403; company lain 404; path tidak dapat diakses langsung |
| Auth | login/logout, akun nonaktif, 6 percobaan gagal → 429, CSRF tanpa token → 419 |
| Admin | hapus akun berlowongan/berlamaran → 409; kategori terpakai → 409; monitoring tanpa CV |
| Notifikasi | penerima tepat; hanya milik sendiri; `read_at` terisi |
| Statistik/PDF | angka sama dengan DB; PDF 200 `application/pdf`; non-admin 403 |

### 9.2 Frontend (Vitest + RTL)
- Form registrasi (role terbatas, error 422 per field), login (pesan umum), profil pendidikan (kondisional + BR-11), form lamaran (validasi PDF/ukuran), route guard per role, tampilan 403/404/419/429/500, state loading/empty/error, paginasi.
- API di-mock pada lapisan `src/api/*` (tanpa server).

### 9.3 Manual
UC-01…UC-07 di 4 peramban; responsif 360/768/1280; kontras; NFR-16…18 dengan dataset uji 1.000 lowongan/5.000 lamaran; alur CSRF/419/429.

---

## 10. Keterlacakan (ringkas)

| FR | Endpoint | Tabel | UI | Policy/Service |
|---|---|---|---|---|
| 01–05 | AUTH-00…04, ACC-01…02 | users, companies, student_profiles | UI-01, 02, 03, 04 | AuthController, AccountController |
| 06 | EDU-01…02 | student_profiles | UI-05 | StudentProfileRequest |
| 07–09 | JOB-01…02, CAT-00 | jobs, companies, categories | UI-06, 07, 21 | PublicJobController |
| 10–13, 27 | APP-01…04, INT-01 | applications, histories, interviews | UI-07, 08, 09 | ApplicationService, ApplicationPolicy |
| 14 | CMP-01…02, VER-01 | companies | UI-10 | CompanyVerificationService |
| 15–16 | CJOB-01…07 | jobs | UI-11 | JobPolicy, JobService |
| 17–20 | APL-01…02, APP-05, STS-01, INT-02…03 | applications, profiles, histories, interviews, notifications | UI-12, 13 | ApplicationPolicy, InterviewService |
| 21–23 | ADU-01…03, ADV-01…02, CAT-01…04 | users, companies, categories | UI-14, 15, 16 | Admin policies |
| 24–26, 29 | MON-01…02, STA-01…02 | jobs, applications, users, companies | UI-17, 18 | MonitoringController, StatisticsService |
| 28 | NTF-01…02 | notifications | UI-20 | NotificationPolicy |

---

## 11. Hal yang Masih Terbuka (tidak diasumsikan)

| ID | Isu | Usulan | Butuh |
|---|---|---|---|
| Q-8 | Admin menonaktifkan/menghapus akunnya sendiri | Cegah (409) untuk mencegah lockout | Konfirmasi |
| Q-9 | Batas `quota` bila 0/null | Tetap informasi (O-07); tidak membatasi | Konfirmasi (sesuai SRS: ya) |
| Q-10 | Nilai `per_page` final | 10 untuk semua daftar | Konfirmasi |
| O-08 | Instruksi revisi terpotong | Belum diterapkan | Kirim saat tersedia |

Selama belum dijawab, implementasi memakai usulan di atas **tanpa** menambah fitur baru, dan dicatat sebagai TBD pada dokumentasi.

---

## 12. Rencana Phase 2 (ringkas, belum dikerjakan)

1. `git init` + `.gitignore` root.
2. Salin demo ke `docs/reference/frontend-demo/`; rapikan folder menjadi `frontend/` dan `backend/`.
3. `composer create-project laravel/laravel backend` (Laravel 13), `php artisan install:api`, Sanctum, konfigurasi `.env` (MySQL `interntrack`), timezone, CORS, stateful domains.
4. Bersihkan `frontend/package.json` (hapus dependency di luar SRS, tambah `react-router-dom`, `vitest`, RTL), `vite.config.ts` dengan proxy `/api` + `/sanctum`, `tsconfig` `strict: true`.
5. Jalankan MySQL Laragon, buat database, verifikasi `GET /sanctum/csrf-cookie` dan `GET /api/user` (401).
6. README setup awal.

**Acceptance Phase 2:** backend `http://localhost:8000` dan frontend `http://localhost:5173` berjalan; `/api/user` mengembalikan 401 JSON; `/sanctum/csrf-cookie` mengembalikan 204 + cookie; DB `interntrack` terhubung.

---

## 13. Status

| Item | Status |
|---|---|
| Arsitektur & lapisan | Selesai (desain) |
| Struktur folder target | Selesai |
| Alur autentikasi | Selesai |
| Matriks otorisasi | Selesai |
| Kontrak API & galat | Selesai |
| Keputusan teknis | Selesai (T-01…T-15, D-08) |
| Strategi pengujian | Selesai |
| Perubahan kode | Tidak ada |

**Menunggu persetujuan untuk masuk Phase 2 — Project Setup.**
