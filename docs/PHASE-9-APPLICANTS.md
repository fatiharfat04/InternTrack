# PHASE 9 — MANAJEMEN PELAMAR COMPANY, STATUS SELEKSI & PENJADWALAN WAWANCARA

**Tanggal:** 21 Desember 2026
**Acuan:** SRS v0.7 FR-17, FR-18, FR-19, FR-20, FR-28, BR-06…BR-09, K-08, APL-01, APL-02, APP-05, STS-01, INT-02, INT-03, UI-12, UI-13, D-03, O-02, O-04, NFR-23
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 9 menyelesaikan sisi **Company** dari siklus lamaran:
> daftar & detail pelamar, unduhan CV privat, perubahan status seleksi, serta
> pembuatan dan perubahan jadwal wawancara. Halaman notifikasi dalam aplikasi
> (UI-20; NTF-01/NTF-02) tetap menjadi pekerjaan fase berikutnya; notifikasi
> baru tersimpan di tabel `notifications`.

---

## 1. Tujuan

Menyediakan API dan halaman nyata bagi Company pemilik lowongan untuk:

- melihat daftar pelamar pada lowongan miliknya (FR-17; APL-01);
- melihat detail pelamar berisi profil pendidikan, CV privat, riwayat status,
  dan jadwal wawancara (FR-18; APL-02, APP-05);
- mengubah status seleksi sesuai matriks transisi dengan pencatatan riwayat
  dan notifikasi Student (FR-19; STS-01);
- membuat jadwal wawancara untuk lamaran Shortlisted/Interview — dengan
  transisi otomatis Shortlisted → Interview — serta mengubah jadwal selama
  status Interview (FR-20; INT-02, INT-03).

Seluruh akses dibatasi server-side pada Company pemilik lowongan (BR-06,
BR-07, D-03); berkas CV tidak pernah dapat diakses Admin (FR-18, NFR-23).

---

## 2. Analisis & Keputusan

### 2.1 Otorisasi & kepemilikan

- **Route Company** (`APL-01`, `APL-02`, `STS-01`, `INT-02`, `INT-03`) berada
  pada grup `auth:sanctum`, `active`, `role:company`: tamu → **401**;
  Student/Admin → **403**.
- **APP-05** (`GET /api/applications/{application}/cv`) berada pada grup
  `auth:sanctum`, `active` tanpa middleware role: tamu → **401**; peran
  ditentukan di controller.
- `ApplicationPolicy::viewAsCompany(User, Application)` memeriksa apakah
  `applications.job` dimiliki perusahaan milik pengguna Company yang login.
  Lamaran milik perusahaan lain, lamaran tidak ada, atau Company tanpa profil
  perusahaan → **404** (tidak membocorkan keberadaan data).
- Daftar pelamar (`APL-01`) memakai `JobPolicy::manage` melalui Gate; lowongan
  milik perusahaan lain atau tidak ada → **404**.
- Perubahan jadwal (`INT-03`) memeriksa kepemilikan melalui relasi
  `interview → application` sebelum menyentuh data.

### 2.2 APL-01 — daftar pelamar per lowongan

- `GET /api/company/jobs/{job}/applications?status=&page=`
- Validasi (`IndexCompanyApplicantRequest`): `status` opsional harus salah satu
  nilai `ApplicationStatus` (`submitted|reviewing|shortlisted|interview|accepted|rejected|withdrawn`);
  `page` opsional bilangan bulat ≥ 1. Nilai tidak valid → **422**.
- Hanya lamaran pada lowongan tersebut, urut `applied_at` lalu `id` menurun
  (terbaru lebih dulu), **10 per halaman** dengan meta paginasi.
- `ApplicantResource`: `id`, `status`, `applied_at` (ISO-8601 UTC), dan
  `applicant` berisi `name`, `education_level`, `education_status`,
  `institution`, `major`. `cv_path`, `student_number`, `phone`, dan data
  internal lain tidak diekspos.

### 2.3 APL-02 — detail pelamar

- `GET /api/company/applications/{application}`
- Resource `CompanyApplicationDetailResource` = field `ApplicationResource`
  (`id`, `job` lengkap dengan kategori & perusahaan, `status`, `applied_at`)
  ditambah:
  - `profile` (`ApplicantProfileResource`): `name` + seluruh field
    `StudentProfileResource` (`education_level`, `education_status`,
    `institution`, `major`, `student_number`, `current_term`, `graduation_year`,
    `grade_average`, `phone`);
  - `histories` (`ApplicationStatusHistoryResource[]`) urut `changed_at` lalu
    `id` menaik;
  - `interviews` (`InterviewResource[]`) urut `scheduled_at` lalu `id` menaik.
- **Catatan bentuk respons:** SRS menuliskan bentuk `Application+profile+histories`.
  Phase 9 menambahkan koleksi `interviews` (read-only) agar UI-13 dapat
  menampilkan daftar jadwal dan mode ubah jadwal tanpa endpoint baru di luar
  daftar endpoint SRS. `cv_path` tetap tidak diekspos.

### 2.4 STS-01 — perubahan status seleksi (FR-19)

- `PATCH /api/company/applications/{application}/status` dengan body
  `{ "status": "<ApplicationStatus>" }`.
- Validasi (`UpdateApplicationStatusRequest`): wajib diisi dan harus salah satu
  nilai enum; kosong/tidak valid → **422** dengan pesan `Status baru wajib
  dipilih.` / `Status lamaran yang dipilih tidak valid.`
- `ApplicationService::updateStatusByCompany` dijalankan atomik dalam transaksi
  dengan `lockForUpdate` pada lamaran:
  - Transisi yang diizinkan hanya `ApplicationStatus::companyTransitions()`:
    - `submitted` → `reviewing`, `rejected`
    - `reviewing` → `shortlisted`, `rejected`
    - `shortlisted` → `interview`, `rejected`
    - `interview` → `accepted`, `rejected`
    - `accepted`, `rejected`, `withdrawn` → tidak ada (terminal)
  - `withdrawn` tidak termasuk transisi Company (hanya Student melalui
    FR-27/APP-04).
  - Transisi di luar matriks → **409** `Transisi status lamaran tidak diizinkan.`
  - Sukses: status diperbarui, **tepat satu** baris riwayat ditambahkan
    (`old_status`, `new_status`, `changed_by` = pengguna Company, `changed_at`
    = saat ini, `note = null`), lalu Student pelamar menerima notifikasi
    `ApplicationStatusChanged`.
- Respons **200** `{data: ApplicationResource}`.

### 2.5 APP-05 — unduhan CV privat (FR-18)

- `GET /api/applications/{application}/cv` (stream unduhan dari disk `local`).
- Aturan akses:
  - Admin → **403** `Admin tidak diizinkan mengakses berkas CV pelamar.`
  - Student pemilik lamaran (`viewAsStudent`) atau Company pemilik lowongan
    (`viewAsCompany`) → boleh mengunduh.
  - Student lain / Company lain / lamaran tidak ada → **404**.
  - Berkas tidak ada di penyimpanan → **404** (pesan seragam exception handler
    API: `Data atau halaman tidak ditemukan.`).
- Respons sukses: `Content-Type: application/pdf`, nama unduhan
  `CV-{slug-nama-student}.pdf` (mis. `CV-budi-santoso.pdf`). `cv_path` tidak
  pernah muncul di resource JSON.
- Frontend memakai tautan `<a href="/api/applications/{id}/cv">` sehingga
  cookie sesi HttpOnly ikut terkirim; tidak ada token di URL/localStorage.

### 2.6 INT-02 — membuat jadwal wawancara (FR-20)

- `POST /api/company/applications/{application}/interviews` dengan body
  `{ "scheduled_at": ISO-8601, "location": string, "notes": string|null }`.
- Validasi (`SaveCompanyInterviewRequest`): `scheduled_at` wajib, format
  tanggal-waktu valid, dan **di masa depan** (`after:now`); `location` wajib,
  string maks. 255; `notes` opsional/nullable string.
- `ApplicationService::scheduleInterview` atomik dengan `lockForUpdate`:
  - Hanya diizinkan untuk status **Shortlisted** atau **Interview**; status
    lain → **409** `Jadwal wawancara hanya dapat dibuat untuk lamaran berstatus
    Shortlisted atau Interview.`
  - `scheduled_at` disimpan dalam UTC.
  - Bila status **Shortlisted**, lamaran otomatis berubah menjadi **Interview**
    dan dicatat **tepat satu** baris riwayat `shortlisted → interview`
    (`changed_by` = pengguna Company, `note = null`) dalam transaksi yang sama.
  - Bila status sudah **Interview**, status dan riwayat tidak berubah.
  - Beberapa wawancara pada satu lamaran diperbolehkan.
  - Student menerima notifikasi `InterviewScheduled(interview, statusChanged)`.
- Respons **201** `{data: InterviewResource}`.

### 2.7 INT-03 — mengubah jadwal wawancara (FR-20)

- `PUT /api/company/interviews/{interview}` dengan body dan validasi yang sama
  dengan INT-02.
- `ApplicationService::updateInterview` mengunci lamaran lalu wawancara:
  - Hanya boleh selama status lamaran **Interview**; selain itu → **409**
    `Jadwal wawancara hanya dapat diubah selama lamaran berstatus Interview.`
  - Memperbarui `scheduled_at` (UTC), `location`, `notes`; status lamaran dan
    riwayat tidak berubah.
  - Student menerima notifikasi `InterviewUpdated`.
- Respons **200** `{data: InterviewResource}`.

### 2.8 Notifikasi database (FR-28, O-04)

| Notifikasi | Penerima | Title | Message | action_url |
|---|---|---|---|---|
| `ApplicationStatusChanged` | Student pelamar | `Status lamaran diperbarui` | `Status lamaran Anda untuk posisi {JobTitle} di {CompanyName} berubah menjadi {StatusLabel}.` | `/student/applications/{application_id}` |
| `InterviewScheduled` (status berubah) | Student pelamar | `Jadwal wawancara baru` | `Status lamaran Anda untuk posisi {JobTitle} menjadi Interview dan wawancara dijadwalkan pada {schedule} di {location}.` | `/student/interviews` |
| `InterviewScheduled` (status tetap) | Student pelamar | `Jadwal wawancara baru` | `Wawancara untuk posisi {JobTitle} dijadwalkan pada {schedule} di {location}.` | `/student/interviews` |
| `InterviewUpdated` | Student pelamar | `Jadwal wawancara diperbarui` | `Jadwal wawancara untuk posisi {JobTitle} telah diperbarui menjadi {schedule} di {location}.` | `/student/interviews` |

`{StatusLabel}` memakai label enum (`Submitted`, `Reviewing`, `Shortlisted`,
`Interview`, `Accepted`, `Rejected`, `Withdrawn`). `{schedule}` diformat
`j F Y, H:i WIB` dengan locale `id` pada zona `Asia/Jakarta` (mis.
`25 Desember 2026, 10:00 WIB`). Seluruh `action_url` kini menunjuk route
frontend yang sudah tersedia.

### 2.9 Frontend UI-12 / UI-13

- **Navigasi & pintu masuk**:
  - Navbar Company menambahkan menu **Pelamar** (`/company/applicants`).
  - Dashboard Company menambahkan kartu **Pelamar** dengan tautan
    `/company/applicants`.
  - Setiap kartu lowongan di UI-11 menambahkan tombol **Pelamar** menuju
    `/company/jobs/{id}/applicants`.
  - `/company/applicants` (`CompanyApplicantJobsPage`): daftar lowongan milik
    Company (10/halaman, paginasi, keadaan memuat/kosong/galat + **Coba Lagi**)
    sebagai pintu masuk memilih lowongan.
- **UI-12 daftar pelamar** — `/company/jobs/:jobId/applicants`
  (`CompanyApplicantsPage`):
  - Header lowongan (judul, perusahaan, kategori, lokasi, deadline, status
    lowongan) + tombol kembali ke pilihan lowongan.
  - Filter status lamaran (`Semua Status` atau salah satu status) yang
    mereset halaman ke 1; paginasi 10/halaman.
  - Setiap kartu pelamar menampilkan nama, badge status, jenjang/status
    pendidikan (label Bahasa Indonesia), institusi, jurusan/program, tanggal
    kirim (WIB), dan tautan **Lihat Detail** ke `/company/applicants/{id}`.
  - Keadaan kosong (umum maupun per filter dengan tombol **Tampilkan Semua
    Status**), galat muat dengan **Coba Lagi**, serta halaman **Lowongan Tidak
    Ditemukan** (404) atau **Gagal Memuat Daftar Pelamar** + **Coba Lagi**
    untuk galat lain.
- **UI-12/UI-13 detail pelamar & aksi** — `/company/applicants/:id`
  (`CompanyApplicantDetailPage`):
  - Informasi lamaran (lowongan, perusahaan, kategori, lokasi, deadline,
    tanggal kirim WIB) dan badge status.
  - Profil pendidikan pelamar lengkap: jenjang, status pendidikan, institusi,
    jurusan, NIM/NIS, kelas/semester (atau tahun lulus bila sudah lulus),
    rata-rata nilai (format `id-ID`), telepon.
  - Tombol **Unduh CV (PDF)** menuju `/api/applications/{id}/cv`.
  - **Ubah Status Seleksi**: dropdown hanya berisi status tujuan yang sah
    menurut `COMPANY_STATUS_TRANSITIONS` untuk status saat ini (tanpa
    Withdrawn); status akhir/withdrawn menampilkan keterangan dan tidak
    menampilkan form. Sukses → pesan sukses + muat ulang detail; 422 → pesan
    per field; 409/500 → pesan galat aksi. Tombol nonaktif selama request.
  - **Jadwal Wawancara**:
    - Daftar jadwal yang sudah ada (waktu WIB, lokasi atau tautan `http(s)`
      menjadi tautan eksternal, catatan atau `-`).
    - Form **Jadwalkan Wawancara** untuk status `shortlisted`, atau **Tambah
      Jadwal Wawancara** untuk status `interview` (otomatis terbuka bila
      status `shortlisted` atau `interview` tanpa jadwal).
    - Tombol **Ubah Jadwal** per jadwal hanya tampil saat status `interview`;
      form ubah terisi nilai awal WIB dari jadwal terpilih.
    - Input `datetime-local` dianggap **WIB (Asia/Jakarta)** dan dikonversi
      menjadi ISO-8601 UTC (`wibDateTimeInputToIso`) sebelum dikirim; saat
      mengedit, `toWibDateTimeInput` mengubah UTC menjadi nilai input WIB.
    - Validasi klien: waktu wajib & valid, lokasi/tautan wajib; `notes` kosong
      dikirim `null`. Galat 422 ditampilkan per field; 409/500 ditampilkan
      sebagai pesan form. Tombol **Simpan Jadwal/Simpan Perubahan** dan
      **Batal** nonaktif selama request.
    - Setelah sukses, detail dimuat ulang sehingga status, riwayat, dan daftar
      jadwal terbaru tampil; pesan sukses menjelaskan transisi otomatis ke
      Interview bila jadwal dibuat dari status Shortlisted.
  - **Riwayat Status**: timeline kronologis dengan judul transisi bersama
    (`APPLICATION_STATUS_LABEL`, mis. `Submitted → Shortlisted`), waktu WIB, dan
    catatan bila ada. Judul transisi dipakai bersama dengan UI-08 melalui
    `applicationHistoryTitle`.
  - Keadaan 404 menampilkan **Pelamar Tidak Ditemukan** dengan tautan kembali;
    galat lain menampilkan **Gagal Memuat Pelamar** + **Coba Lagi**.
  - Keterangan pembatalan wawancara tidak disediakan karena di luar cakupan
    SRS (tidak ada endpoint pembatalan wawancara).

---

## 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| APL-01 | `GET /api/company/jobs/{job}/applications?status=&page=` | sesi, Company (pemilik lowongan) | 200 `{data: Applicant[], meta}` 10/halaman | 401, 403, 404, 422 |
| APL-02 | `GET /api/company/applications/{application}` | sesi, Company (pemilik lowongan) | 200 `{data: Application+profile+histories+interviews}` | 401, 403, 404 |
| APP-05 | `GET /api/applications/{application}/cv` | sesi; Student pemilik / Company pemilik | 200 stream PDF | 401, 403 (Admin), 404 |
| STS-01 | `PATCH /api/company/applications/{application}/status` | sesi, Company (pemilik lowongan) | 200 `{data: Application}` | 401, 403, 404, 409, 422 |
| INT-02 | `POST /api/company/applications/{application}/interviews` | sesi, Company (pemilik lowongan) | 201 `{data: Interview}` | 401, 403, 404, 409, 422 |
| INT-03 | `PUT /api/company/interviews/{interview}` | sesi, Company (pemilik lowongan) | 200 `{data: Interview}` | 401, 403, 404, 409, 422 |

Bentuk resource:

```json
// ApplicantResource (APL-01)
{
  "id": 11,
  "status": "submitted",
  "applied_at": "2026-12-15T04:00:00.000000Z",
  "applicant": {
    "name": "Budi Santoso",
    "education_level": "sarjana",
    "education_status": "studying",
    "institution": "Universitas Indonesia",
    "major": "Teknik Informatika"
  }
}
```

```json
// CompanyApplicationDetailResource (APL-02; dipersingkat)
{
  "id": 11,
  "job": {
    "id": 5,
    "title": "Magang Backend Developer",
    "description": "Membangun API ...",
    "requirements": "Menguasai PHP dan SQL.",
    "location": "Bandung",
    "quota": 2,
    "duration_months": 6,
    "deadline": "2027-01-31",
    "status": "published",
    "category": { "id": 3, "name": "Teknologi Informasi" },
    "company": { "id": 5, "name": "PT Maju Bersama" }
  },
  "status": "shortlisted",
  "applied_at": "2026-12-15T04:00:00.000000Z",
  "profile": {
    "name": "Budi Santoso",
    "education_level": "sarjana",
    "education_status": "studying",
    "institution": "Universitas Indonesia",
    "major": "Teknik Informatika",
    "student_number": "2106123456",
    "current_term": 6,
    "graduation_year": null,
    "grade_average": 3.75,
    "phone": "08123456789"
  },
  "histories": [
    {
      "id": 1,
      "old_status": null,
      "new_status": "submitted",
      "changed_at": "2026-12-15T04:00:00.000000Z",
      "note": null
    },
    {
      "id": 2,
      "old_status": "submitted",
      "new_status": "shortlisted",
      "changed_at": "2026-12-16T04:00:00.000000Z",
      "note": "Lolos seleksi berkas."
    }
  ],
  "interviews": [
    {
      "id": 21,
      "scheduled_at": "2026-12-25T03:00:00.000000Z",
      "location": "Kantor Pusat — Ruang Rapat 1",
      "notes": "Bawa portofolio.",
      "application": { "id": 11, "job": { "...": "..." }, "status": "interview", "applied_at": "2026-12-15T04:00:00.000000Z" }
    }
  ]
}
```

Pesan galat utama:

- Umum (404 data tidak ada/bukan milik): `Data atau halaman tidak ditemukan.`
  (pesan seragam exception handler API).
- APP-05 Admin (403): `Admin tidak diizinkan mengakses berkas CV pelamar.`
- APL-01 validasi (422): `Status lamaran yang dipilih tidak valid.`,
  `Halaman harus berupa bilangan bulat minimal 1.`
- STS-01 validasi (422): `Status baru wajib dipilih.`,
  `Status lamaran yang dipilih tidak valid.`
- STS-01 konflik (409): `Transisi status lamaran tidak diizinkan.`
- INT-02/INT-03 validasi (422): `Waktu wawancara wajib diisi.`,
  `Waktu wawancara harus berupa tanggal dan waktu yang valid.`,
  `Waktu wawancara harus di masa depan.`,
  `Lokasi atau tautan wawancara wajib diisi.`,
  `Lokasi atau tautan wawancara maksimal 255 karakter.`
- INT-02 konflik (409): `Jadwal wawancara hanya dapat dibuat untuk lamaran
  berstatus Shortlisted atau Interview.`
- INT-03 konflik (409): `Jadwal wawancara hanya dapat diubah selama lamaran
  berstatus Interview.`

---

## 4. File

### Backend

| Path | Isi |
|---|---|
| `app/Policies/ApplicationPolicy.php` | Tambah `viewAsCompany()` (Company pemilik lowongan; selain itu tidak diizinkan → 404 di controller) |
| `app/Services/ApplicationService.php` | Tambah `updateStatusByCompany`, `scheduleInterview`, `updateInterview` beserta konstanta pesan konflik; transaksi + `lockForUpdate` + riwayat + notifikasi |
| `app/Http/Requests/CompanyApplicant/IndexCompanyApplicantRequest.php` | Validasi `status` dan `page` APL-01 |
| `app/Http/Requests/CompanyApplicant/UpdateApplicationStatusRequest.php` | Validasi body status STS-01 |
| `app/Http/Requests/CompanyInterview/SaveCompanyInterviewRequest.php` | Validasi jadwal wawancara INT-02/INT-03 (`after:now`, `location`, `notes`) |
| `app/Http/Resources/ApplicantResource.php` | Bentuk pelamar APL-01 tanpa `cv_path` |
| `app/Http/Resources/ApplicantProfileResource.php` | Profil pelamar: `name` + `StudentProfileResource` |
| `app/Http/Resources/CompanyApplicationDetailResource.php` | Application + `profile` + `histories` + `interviews` (APL-02) |
| `app/Http/Controllers/Api/CompanyApplicantController.php` | `index`, `show`, `updateStatus` dengan otorisasi kepemilikan → 404 |
| `app/Http/Controllers/Api/CompanyInterviewController.php` | `store` (201), `update` (200) dengan otorisasi kepemilikan → 404 |
| `app/Http/Controllers/Api/ApplicationCvController.php` | Unduhan CV privat (APP-05): Admin 403, non-pemilik 404, stream PDF |
| `app/Notifications/ApplicationStatusChanged.php` | Notifikasi database status lamaran ke Student |
| `app/Notifications/InterviewScheduled.php` | Notifikasi database jadwal wawancara baru (dengan/tanpa perubahan status) |
| `app/Notifications/InterviewUpdated.php` | Notifikasi database perubahan jadwal wawancara |
| `routes/api.php` | 5 route Company baru + 1 route CV privat pada grup `auth:sanctum,active` |
| `tests/Feature/CompanyApplicantTest.php` | 10 test APL-01, APL-02, STS-01 |
| `tests/Feature/ApplicationCvTest.php` | 5 test APP-05 |
| `tests/Feature/CompanyInterviewTest.php` | 9 test INT-02, INT-03 |

### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `Applicant`, `ApplicantProfile`, `CompanyApplicationDetail`, `CompanyApplicantFilters`, `InterviewPayload` |
| `src/lib/api.ts` | `api.companyApplicants` (`list`, `get`, `updateStatus`, `cvUrl`) dan `api.companyInterviews` (`create`, `update`) |
| `src/lib/applicationStatus.ts` | `COMPANY_STATUS_TRANSITIONS` (matriks Company tanpa Withdrawn) dan `applicationHistoryTitle()` |
| `src/lib/format.ts` | `toWibDateTimeInput()` dan `wibDateTimeInputToIso()` untuk konversi WIB ↔ UTC pada input `datetime-local` |
| `src/pages/company/CompanyApplicantJobsPage.tsx` | Pintu masuk `/company/applicants`: pilih lowongan milik Company |
| `src/pages/company/CompanyApplicantsPage.tsx` | UI-12 daftar pelamar per lowongan: filter status, paginasi, keadaan memuat/kosong/galat/404 |
| `src/pages/company/CompanyApplicantDetailPage.tsx` | UI-12/UI-13 detail pelamar: profil, CV, status seleksi, jadwal wawancara (buat/ubah), riwayat status |
| `src/pages/student/StudentApplicationDetailPage.tsx` | Memakai `applicationHistoryTitle()` bersama untuk judul transisi timeline |
| `src/App.tsx` | Route `/company/applicants`, `/company/jobs/:jobId/applicants`, `/company/applicants/:id` (khusus Company) |
| `src/components/layout/AppLayout.tsx` | Menu **Pelamar** untuk Company |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Pelamar** untuk Company |
| `src/pages/company/CompanyJobsPage.tsx` | Tombol **Pelamar** pada setiap kartu lowongan |
| `src/lib/api.test.ts` | 3 test baru untuk API pelamar, status, CV, wawancara |
| `src/lib/format.test.ts` | 2 test konversi WIB ↔ UTC |
| `src/pages/company/CompanyApplicantJobsPage.test.tsx` | 3 test |
| `src/pages/company/CompanyApplicantsPage.test.tsx` | 4 test |
| `src/pages/company/CompanyApplicantDetailPage.test.tsx` | 10 test |

---

## 5. Testing

### Backend — `php artisan test --compact`

**141 test, 1230 assertion — lulus.** (117 test/788 assertion Phase 0–8 +
24 test/442 assertion Phase 9)

Cakupan `CompanyApplicantTest` (10 test, 292 assertion):

- tamu → 401 dan role Student/Admin → 403 pada seluruh endpoint APL-01/APL-02/STS-01;
- daftar pelamar hanya untuk lowongan milik Company; lowongan perusahaan lain
  atau tidak ada → 404;
- daftar menampilkan profil pendidikan pelamar (`name`, jenjang, status,
  institusi, jurusan), terbaru lebih dulu, tanpa `cv_path`;
- filter `status`, paginasi 10/halaman (halaman 1 & 2), `status` tidak valid /
  `page=0` → 422;
- detail pelamar menyertakan `profile` lengkap, `histories` urut waktu,
  `interviews` urut waktu, tanpa `cv_path`; lamaran perusahaan lain/tidak ada → 404;
- perubahan status sesuai matriks (mis. `submitted → reviewing`,
  `reviewing → shortlisted`, `shortlisted → rejected`, `interview → accepted`)
  menambah tepat satu riwayat dengan `changed_by` Company dan mengirim
  notifikasi `ApplicationStatusChanged` (title/message/action_url);
- transisi ilegal (mis. `submitted → accepted`, transisi dari status akhir,
  upaya `→ withdrawn`) → 409, status/riwayat tidak berubah, tanpa notifikasi;
- status kosong/tidak valid → 422;
- Company lain tidak dapat mengubah status lamaran → 404.

Cakupan `ApplicationCvTest` (5 test, 21 assertion):

- tamu → 401;
- Student pemilik dan Company pemilik mendapat 200 `application/pdf` dengan
  `Content-Disposition` berisi `CV-budi-santoso.pdf` dan isi berkas sesuai;
- Student lain dan Company lain → 404;
- Admin → 403 `Admin tidak diizinkan mengakses berkas CV pelamar.`;
- berkas hilang dari penyimpanan → 404.

Cakupan `CompanyInterviewTest` (9 test, 129 assertion):

- tamu → 401 dan role selain Company → 403 pada INT-02/INT-03;
- membuat jadwal untuk lamaran Shortlisted → 201, status berubah menjadi
  `interview`, satu riwayat `shortlisted → interview`, `scheduled_at` UTC,
  notifikasi `InterviewScheduled` dengan pesan perubahan status;
- membuat wawancara tambahan saat status Interview → 201, status/riwayat tetap,
  notifikasi `InterviewScheduled` tanpa pesan perubahan status;
- jadwal ditolak 409 untuk status selain Shortlisted/Interview;
- validasi 422: waktu lampau, waktu/lokasi kosong, format tidak valid;
- jadwal untuk lamaran perusahaan lain → 404;
- mengubah jadwal saat status Interview → 200, data diperbarui, notifikasi
  `InterviewUpdated` (title/message/action_url);
- ubah jadwal ditolak 409 bila status bukan Interview;
- validasi 422 dan kepemilikan 404 pada INT-03.

Pemeriksaan kualitas: `php vendor/bin/pint --format agent` lulus;
`php artisan route:list --path=api/company` menampilkan 15 route dan
`php artisan route:list --path=api/applications` menampilkan 1 route
(APP-05).

### Frontend — `npm test -- --run`

**130 test, 19 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

Test baru:

- `api.test.ts` (+3 test): query daftar pelamar, `get`/`updateStatus`/`cvUrl`,
  serta `companyInterviews.create`/`update` (metode, URL, dan payload);
- `format.test.ts` (2 test): konversi WIB ↔ UTC termasuk pergantian hari dan
  tahun;
- `CompanyApplicantJobsPage.test.tsx` (3 test): daftar lowongan + tautan
  pelamar, keadaan kosong, galat muat + coba lagi;
- `CompanyApplicantsPage.test.tsx` (4 test): daftar pelamar dengan pendidikan
  & badge status, filter status + keadaan kosong + reset filter, 404 lowongan,
  galat muat + coba lagi;
- `CompanyApplicantDetailPage.test.tsx` (10 test): profil + CV + riwayat +
  form Shortlisted, update status + muat ulang, konflik 409, buat jadwal dari
  Shortlisted (payload UTC, notifikasi sukses, tampilan jadwal), ubah jadwal
  dengan nilai awal WIB, validasi klien, galat 422 per field, konflik 409 form
  jadwal, status akhir tanpa form, 404 pelamar.

Catatan: uji smoke live melalui server tidak dijalankan pada fase ini;
verifikasi dilakukan melalui PHPUnit, Vitest/RTL, type-check, build, dan
pemeriksaan daftar route. `frontend/dist` dihasilkan oleh `npm run build` dan
tidak di-commit (diabaikan git).

---

## 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-17 / APL-01: Company melihat daftar pelamar per lowongan miliknya (profil pendidikan ringkas, status, tanggal), filter status, 10/halaman | ✅ |
| FR-18 / APL-02: detail pelamar menampilkan profil pendidikan, riwayat status, jadwal wawancara | ✅ |
| FR-18 / APP-05: CV privat hanya untuk Student pemilik & Company pemilik; lainnya 404; Admin 403; `cv_path` tidak terekspos | ✅ |
| FR-19 / STS-01: perubahan status mengikuti matriks Company; transisi ilegal/status akhir → 409; status tidak valid → 422; tepat satu riwayat + notifikasi Student | ✅ |
| FR-20 / INT-02: jadwal hanya untuk Shortlisted/Interview; Shortlisted otomatis → Interview + riwayat; waktu harus masa depan; lokasi wajib; catatan opsional; banyak jadwal diperbolehkan; Student menerima notifikasi | ✅ |
| FR-20 / INT-03: ubah jadwal hanya saat status Interview; validasi sama; Student menerima notifikasi | ✅ |
| BR-06/BR-07/BR-08/D-03: data perusahaan lain → 404; role salah → 403; tamu → 401 | ✅ |
| BR-09: setiap perubahan status (termasuk transisi otomatis wawancara) atomik dengan tepat satu baris riwayat | ✅ |
| UI-12: daftar pelamar (filter, paginasi, keadaan memuat/kosong/galat) + detail pelamar (profil, CV, riwayat) | ✅ |
| UI-13: form ubah status (hanya transisi sah) + form buat/ubah jadwal wawancara (WIB) dengan penanganan 422/409 | ✅ |
| Navigasi: menu **Pelamar**, kartu dashboard, tombol **Pelamar** pada kartu lowongan; `action_url` notifikasi menunjuk route nyata | ✅ |
| Test backend (141) & frontend (130) lulus; type-check, build, dan Pint bersih | ✅ |

---

## 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-18 | **Selesai** — halaman pelamar Company dan endpoint unduhan CV privat (APL-01, APL-02, APP-05) sudah tersedia; notifikasi lamaran/pembatalan kini menunjuk route nyata | Ditutup pada Phase 9 |
| N-23 | **Selesai** — STS-01, INT-02, INT-03 beserta UI-13 sudah tersedia | Ditutup pada Phase 9 |
| N-24 | Halaman notifikasi dalam aplikasi (UI-20; NTF-01/NTF-02) belum ada; notifikasi baru tersimpan di tabel `notifications` | Phase Notifikasi |
| N-25 | APL-02 menyertakan koleksi `interviews` tambahan di luar bentuk literal SRS `Application+profile+histories` untuk mendukung UI-13 tanpa endpoint baru | Dipertahankan; terdokumentasi di §2.3 |
| N-26 | Perubahan jadwal wawancara hanya dapat dilakukan saat status lamaran Interview; bila Company mengubah status ke Accepted/Rejected, jadwal lama tetap tersimpan sebagai riwayat data (tidak ada endpoint pembatalan wawancara sesuai SRS) | Sesuai SRS |

**Status:** Phase 9 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.
