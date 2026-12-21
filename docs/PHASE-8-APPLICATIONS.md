# PHASE 8 — RIWAYAT, PEMBATALAN LAMARAN & JADWAL WAWANCARA STUDENT

**Tanggal:** 21 Desember 2026
**Acuan:** SRS v0.7 FR-11, FR-12, FR-13, FR-27, BR-08, BR-09, K-03, K-07, APP-02, APP-03, APP-04, INT-01, UI-08, UI-09, D-03, D-08, O-04
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 8 menyelesaikan sisi **Student** dari siklus lamaran
> (riwayat, timeline status, pembatalan, jadwal wawancara). Manajemen pelamar
> dan penjadwalan wawancara oleh **Company** (APL-01, APL-02, APP-05, STS-01,
> INT-02, INT-03; UI-12, UI-13) dikerjakan pada fase berikutnya.

---

## 1. Tujuan

Menyediakan halaman dan API nyata bagi Student untuk melihat daftar lamaran
miliknya (FR-11), memeriksa detail lamaran beserta timeline perubahan status
(FR-12), membatalkan lamaran yang belum berstatus akhir (FR-27), dan melihat
jadwal wawancara yang terkait dengan lamarannya (FR-13). Seluruh akses dibatasi
pada kepemilikan data Student yang login (BR-08) dan setiap perubahan status
dicatat dalam riwayat (BR-09).

---

## 2. Analisis & Keputusan

- **Otorisasi dan kepemilikan (BR-08, D-03)**:
  - Seluruh route `/api/student/applications*` dan `/api/student/interviews`
    memakai middleware `auth:sanctum`, `active`, dan `role:student`.
    Tamu → **401**; Company/Admin → **403**.
  - Kepemilikan diperiksa server-side melalui `ApplicationPolicy`
    (`viewAsStudent`, `withdraw`): `applications.student_id` harus menunjuk
    `student_profiles.user_id` milik pengguna yang login.
  - Lamaran milik Student lain atau ID yang tidak ada diperlakukan sama
    (**404**) agar keberadaan data tidak bocor.
- **APP-02 daftar lamaran**:
  - Hanya lamaran milik Student yang login, urut `applied_at` lalu `id`
    menurun (terbaru lebih dulu), 10 per halaman dengan meta paginasi.
  - `page` opsional harus bilangan bulat ≥ 1; nilai tidak valid → **422**.
  - Memakai `ApplicationResource` (`id`, `job`, `status`, `applied_at`);
    `cv_path` tidak pernah dikirim dan daftar tidak memuat `histories`.
- **APP-03 detail & timeline**:
  - Mengembalikan data lamaran yang sama ditambah `histories` dari
    `application_status_histories`, diurutkan `changed_at` lalu `id` menaik
    (kronologis).
  - Setiap entri riwayat berisi `id`, `old_status` (`null` pada pencatatan
    pertama), `new_status`, `changed_at` (ISO-8601 UTC), dan `note`
    (D-08, nullable). ID pengguna pengubah tidak diekspos.
- **APP-04 pembatalan lamaran (FR-27, K-03, K-07)**:
  - Hanya pemilik lamaran; selain itu **404**.
  - Hanya untuk status non-akhir (`submitted`, `reviewing`, `shortlisted`,
    `interview`). Status akhir (`accepted`, `rejected`, `withdrawn`) → **409**
    dengan pesan `Lamaran tidak dapat dibatalkan karena sudah berstatus akhir.`
  - Dijalankan atomik di `ApplicationService::withdraw` dalam transaksi
    database dengan `lockForUpdate`:
    1. status berubah menjadi `withdrawn`;
    2. tepat satu baris riwayat ditambahkan (`old_status` = status sebelumnya,
       `new_status = withdrawn`, `changed_by` = Student, `changed_at = now()`,
       `note = null`);
    3. notifikasi database `ApplicationWithdrawn` dikirim ke pengguna Company
       pemilik lowongan (O-04).
  - Respons **200** `{data: Application}` (tanpa histories); riwayat terbaru
    tampil setelah halaman detail memuat ulang data.
- **INT-01 jadwal wawancara**:
  - Mengembalikan seluruh wawancara pada lamaran milik Student yang login,
    diurutkan `scheduled_at` lalu `id` menaik (tanpa paginasi sesuai kontrak
    SRS yang tidak meminta parameter `page`).
  - `InterviewResource`: `id`, `scheduled_at` (ISO-8601 UTC), `location`,
    `notes`, dan `application` (`ApplicationResource` berisi lowongan,
    perusahaan, serta status lamaran). `cv_path` tidak diekspos.
- **Notifikasi `ApplicationWithdrawn`**:
  - Kanal `database`; `title = "Lamaran dibatalkan"`,
    `message = "{Nama Student} membatalkan lamaran untuk posisi {Judul
    Lowongan}."`, `action_url = "/company/applicants/{application_id}"`
    (halaman pelamar Company menyusul pada fase berikutnya, N-18).
- **UI-08 (`/student/applications`, `/student/applications/:id`)**:
  - Daftar lamaran menampilkan badge status (teks + warna), kategori, judul
    lowongan, perusahaan, lokasi, tanggal kirim (WIB), tombol **Lihat Detail**,
    dan **Batalkan Lamaran** hanya untuk status non-akhir. Tersedia paginasi,
    keadaan memuat, kosong, galat muat dengan **Coba Lagi**, serta pesan
    sukses/gagal aksi.
  - Pembatalan selalu melalui dialog konfirmasi (`ConfirmDialog`); tombol
    nonaktif selama request berjalan.
  - Detail menampilkan informasi lowongan/lamaran, badge status, timeline
    kronologis (judul transisi, waktu WIB, catatan bila ada), serta bagian
    pembatalan. Status akhir menampilkan keterangan bahwa lamaran tidak dapat
    dibatalkan. Galat 404 menampilkan halaman **Lamaran Tidak Ditemukan**.
  - Setelah pembatalan berhasil, detail dimuat ulang sehingga status
    `withdrawn` dan entri riwayat baru langsung tampil.
- **UI-09 (`/student/interviews`)**:
  - Menampilkan kartu jadwal wawancara: lowongan, perusahaan, status lamaran,
    waktu wawancara dalam WIB, lokasi atau tautan (URL `http(s)` menjadi tautan
    eksternal), catatan (atau keterangan bila kosong), dan tautan ke detail
    lamaran.
  - Keadaan memuat, kosong (dengan tautan ke Lamaran Saya), dan galat muat
    dengan **Coba Lagi**.
- **Navigasi**: navbar Student menambahkan **Lamaran Saya** dan **Jadwal
  Wawancara**; dashboard Student menambahkan kartu tautan ke kedua halaman.

---

## 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| APP-02 | `GET /api/student/applications?page=` | sesi, Student | 200 `{data: Application[], meta}` 10/halaman | 401, 403, 422 |
| APP-03 | `GET /api/student/applications/{application}` | sesi, Student (pemilik) | 200 `{data: Application+histories}` | 401, 403, 404 |
| APP-04 | `POST /api/student/applications/{application}/withdraw` | sesi, Student (pemilik) | 200 `{data: Application}` status `withdrawn` | 401, 403, 404, 409 |
| INT-01 | `GET /api/student/interviews` | sesi, Student | 200 `{data: Interview[]}` | 401, 403 |

Bentuk resource:

```json
// ApplicationResource
{
  "id": 11,
  "job": {
    "id": 7,
    "title": "Magang Backend Developer",
    "description": "Membangun API ...",
    "requirements": "Menguasai PHP dan SQL.",
    "location": "Bandung",
    "quota": 2,
    "duration_months": 6,
    "deadline": "2027-01-31",
    "status": "published",
    "category": { "id": 1, "name": "Teknologi Informasi" },
    "company": { "id": 5, "name": "PT Maju Bersama" }
  },
  "status": "submitted",
  "applied_at": "2026-12-01T08:00:00.000000Z"
}
```

```json
// APP-03 ApplicationDetailResource (Application + histories)
{
  "id": 11,
  "job": { "...": "..." },
  "status": "shortlisted",
  "applied_at": "2026-12-01T08:00:00.000000Z",
  "histories": [
    {
      "id": 1,
      "old_status": null,
      "new_status": "submitted",
      "changed_at": "2026-12-01T08:00:00.000000Z",
      "note": null
    },
    {
      "id": 2,
      "old_status": "submitted",
      "new_status": "reviewing",
      "changed_at": "2026-12-02T09:30:00.000000Z",
      "note": "Berkas sedang ditinjau."
    }
  ]
}
```

```json
// INT-01 InterviewResource
{
  "id": 21,
  "scheduled_at": "2026-12-08T03:30:00.000000Z",
  "location": "Kantor Pusat — Ruang Rapat 1",
  "notes": "Bawa portofolio proyek.",
  "application": {
    "id": 11,
    "job": { "...": "..." },
    "status": "interview",
    "applied_at": "2026-12-01T08:00:00.000000Z"
  }
}
```

Pesan galat utama:

- Lamaran milik Student lain/tidak ada (404): `Data atau halaman tidak
  ditemukan.` (pesan seragam exception handler API).
- Pembatalan status akhir (409): `Lamaran tidak dapat dibatalkan karena sudah
  berstatus akhir.`

---

## 4. File

### Backend

| Path | Isi |
|---|---|
| `app/Policies/ApplicationPolicy.php` | `viewAsStudent()` dan `withdraw()` — hanya Student pemilik lamaran (BR-08) |
| `app/Http/Requests/StudentApplication/IndexStudentApplicationRequest.php` | Validasi parameter `page` (APP-02) |
| `app/Http/Controllers/Api/StudentApplicationController.php` | `index`, `show`, `withdraw` (APP-02…APP-04) |
| `app/Http/Controllers/Api/StudentInterviewController.php` | `index` jadwal wawancara milik Student (INT-01) |
| `app/Services/ApplicationService.php` | Transisi pembatalan atomik: status, riwayat, notifikasi (FR-27, BR-09) |
| `app/Http/Resources/ApplicationStatusHistoryResource.php` | Bentuk entri riwayat status |
| `app/Http/Resources/ApplicationDetailResource.php` | Application + `histories` (APP-03) |
| `app/Http/Resources/InterviewResource.php` | Jadwal wawancara + konteks lamaran (INT-01) |
| `app/Notifications/ApplicationWithdrawn.php` | Notifikasi database pembatalan ke Company (O-04) |
| `routes/api.php` | 4 route Student baru pada grup `role:student` |
| `tests/Feature/StudentApplicationTest.php` | 10 skenario APP-02…APP-04 |
| `tests/Feature/StudentInterviewTest.php` | 3 skenario INT-01 |

### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `ApplicationStatusHistory`, `ApplicationDetail`, `Interview`, `StudentApplicationFilters`, `isFinalApplicationStatus()` |
| `src/lib/applicationStatus.ts` | Pemetaan warna badge status lamaran |
| `src/lib/api.ts` | Grup `api.studentApplications` (`list`, `get`, `withdraw`) dan `api.studentInterviews` (`list`) |
| `src/pages/student/StudentApplicationsPage.tsx` | UI-08 daftar lamaran, paginasi, pembatalan dengan konfirmasi |
| `src/pages/student/StudentApplicationDetailPage.tsx` | UI-08 detail lamaran, timeline status, pembatalan |
| `src/pages/student/StudentInterviewsPage.tsx` | UI-09 jadwal wawancara Student |
| `src/App.tsx` | Route `/student/applications`, `/student/applications/:id`, `/student/interviews` (khusus Student) |
| `src/components/layout/AppLayout.tsx` | Menu **Lamaran Saya** dan **Jadwal Wawancara** untuk Student |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Lamaran Saya** dan **Jadwal Wawancara** untuk Student |
| `src/pages/student/StudentApplicationsPage.test.tsx` | 7 test |
| `src/pages/student/StudentApplicationDetailPage.test.tsx` | 6 test |
| `src/pages/student/StudentInterviewsPage.test.tsx` | 3 test |

---

## 5. Testing

### Backend — `php artisan test`

**117 test, 788 assertion — lulus.** (104 test/669 assertion Phase 7 + 13 test/119 assertion Phase 8)

Cakupan `StudentApplicationTest` (10 test):

- tamu 401 dan role Company/Admin 403 pada APP-02, APP-03, APP-04, dan INT-01;
- daftar hanya memuat lamaran milik Student, resource lengkap tanpa `cv_path`
  dan tanpa `histories`;
- paginasi 10 per halaman, urutan terbaru lebih dulu (halaman 1 dan 2);
- `page=0` → 422;
- detail milik sendiri menyertakan riwayat urut waktu, `old_status` awal
  `null`, `note` tampil, dan `changed_at` ISO-8601 UTC;
- detail lamaran Student lain dan ID tidak ada → 404;
- pembatalan lamaran `submitted` → `withdrawn`, tepat satu riwayat baru
  (`submitted → withdrawn`, `changed_by` Student, `note` null), dan notifikasi
  `ApplicationWithdrawn` ke Company dengan title/message/action_url sesuai;
- pembatalan berhasil dari seluruh status non-akhir (`submitted`, `reviewing`,
  `shortlisted`, `interview`);
- pembatalan status akhir (`accepted`, `rejected`, `withdrawn`) → 409, status
  dan riwayat tidak berubah, tanpa notifikasi;
- pembatalan lamaran Student lain → 404, status/riwayat tetap, tanpa notifikasi.

Cakupan `StudentInterviewTest` (3 test):

- tamu 401 dan role Company/Admin 403;
- Student hanya melihat wawancara miliknya (wawancara Student lain tidak
  tampil), terurut waktu menaik, memuat lokasi/tautan, catatan, serta konteks
  lamaran/lowongan/perusahaan tanpa `cv_path`;
- Student tanpa wawancara mendapat `{data: []}`.

Pemeriksaan kualitas: `php vendor/bin/pint --format agent` lulus;
`php artisan route:list --path=api/student` menampilkan 6 route
(EDU-01, EDU-02, APP-02, APP-03, APP-04, INT-01).

### Frontend — `npm test -- --run`

**108 test, 15 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

- `StudentApplicationsPage.test.tsx` (7 test): tampilan daftar & aksi sesuai
  status, paginasi, keadaan kosong, galat muat + coba lagi, pembatalan dengan
  dialog konfirmasi, batal dialog tanpa API, galat 409.
- `StudentApplicationDetailPage.test.tsx` (6 test): detail + timeline
  berurutan & catatan, status akhir menyembunyikan tombol batal, pembatalan
  sukses + muat ulang riwayat, galat 409, keadaan 404, galat muat + coba lagi.
- `StudentInterviewsPage.test.tsx` (3 test): tampilan jadwal dengan waktu WIB,
  lokasi teks & tautan eksternal, catatan/kosong, keadaan kosong, galat muat +
  coba lagi.

Catatan: uji smoke live melalui server tidak dijalankan pada fase ini;
verifikasi dilakukan melalui PHPUnit, Vitest/RTL, type-check, build, dan
pemeriksaan daftar route.

---

## 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-11 / APP-02: Student melihat daftar lamaran miliknya (lowongan, perusahaan, tanggal kirim, status), 10/halaman | ✅ |
| FR-12 / APP-03: detail lamaran menampilkan timeline status lengkap dan urut waktu | ✅ |
| FR-27 / APP-04: pembatalan hanya pemilik dan status non-akhir; status akhir → 409 | ✅ |
| BR-09: pembatalan menambah tepat satu riwayat dalam transaksi atomik | ✅ |
| FR-27 / O-04: Company pemilik lowongan menerima notifikasi pembatalan | ✅ |
| FR-13 / INT-01: Student melihat jadwal wawancara miliknya (waktu, lokasi/tautan, catatan) | ✅ |
| BR-08 / D-03: lamaran Student lain → 404; role salah → 403; tamu → 401 | ✅ |
| UI-08: daftar + detail + timeline + pembatalan dengan konfirmasi + keadaan memuat/kosong/galat | ✅ |
| UI-09: jadwal wawancara dengan kondisi memuat/kosong/galat | ✅ |
| Test backend (117) & frontend (108) lulus; type-check, build, dan Pint bersih | ✅ |

---

## 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-18 | Halaman pelamar Company dan endpoint unduhan CV privat (APL-01, APL-02, APP-05) belum ada; `action_url` notifikasi lamaran/pembatalan masih menunjuk `/company/applicants/{id}` | Phase Company Applicants |
| N-23 | Pembuatan jadwal wawancara (INT-02/03) dan perubahan status oleh Company (STS-01) belum ada sehingga UI-09 baru menampilkan data yang tersedia di basis data | Phase Company Applicants |
| N-24 | Halaman notifikasi dalam aplikasi (UI-20; NTF-01/02) belum ada; notifikasi baru tersimpan di tabel `notifications` | Phase Notifikasi |

**Status:** Phase 8 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.
