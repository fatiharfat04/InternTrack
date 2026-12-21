# PHASE 10 — NOTIFIKASI DALAM APLIKASI (UI-20, NTF-01, NTF-02)

**Tanggal:** 21 Desember 2026
**Acuan:** SRS v0.7 FR-28, K-04, NTF-01, NTF-02, UI-20, Tabel 9, O-03, O-04, D-03, Q-10, NFR-02, NFR-27
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 10 menyelesaikan halaman **Notifikasi (UI-20)** beserta
> endpoint **NTF-01** dan **NTF-02**. Seluruh produsen notifikasi database sudah
> dibuat pada fase-fase sebelumnya (pengajuan verifikasi, lamaran baru,
> pembatalan lamaran, perubahan status, jadwal wawancara baru/perubahan).
> Notifikasi hasil keputusan verifikasi perusahaan baru dapat dibuat setelah
> endpoint Admin ADV-02 tersedia pada fase Admin. Tidak ada pengiriman email
> (K-04).

---

## 1. Tujuan

Menyediakan kanal notifikasi dalam aplikasi (FR-28) bagi seluruh pengguna yang
login (Student, Company, Admin):

- melihat daftar notifikasi milik sendiri, terbaru lebih dulu, 10 per halaman,
  melalui `GET /api/notifications` (NTF-01);
- menandai notifikasi milik sendiri sebagai sudah dibaca melalui
  `PATCH /api/notifications/{notification}/read` (NTF-02);
- membuka halaman **Notifikasi** (UI-20) dari navbar semua role, lengkap dengan
  keadaan memuat, kosong, galat, paginasi, serta tautan tindak lanjut
  (`action_url`) ke halaman terkait.

---

## 2. Analisis & Keputusan

### 2.1 Otorisasi & kepemilikan

- Kedua route berada pada grup `auth:sanctum`, `active`, **tanpa** middleware
  role sehingga dapat dipakai Student, Company, dan Admin. Tamu → **401**;
  akun nonaktif (`is_active = false`) → **401** `Akun Anda dinonaktifkan.
  Hubungi administrator.` (middleware `active`, FR-21).
- **NTF-01** hanya membaca relasi `$request->user()->notifications()` sehingga
  notifikasi pengguna lain tidak pernah ikut terambil.
- **NTF-02** memeriksa kecocokan `notifiable_type` dan `notifiable_id` dengan
  pengguna yang login. Notifikasi milik pengguna lain, ID yang tidak ada, atau
  ID yang bukan UUID diperlakukan sama: **404** dengan pesan seragam
  `Data atau halaman tidak ditemukan.` (D-03, tidak membocorkan keberadaan
  data).
- `notifiable_type`/`notifiable_id` berasal dari relasi polymorphic Laravel
  (`notifications`), sesuai kamus data Bab 7.

### 2.2 NTF-01 — daftar notifikasi

- `GET /api/notifications?page=`
- Mengembalikan notifikasi milik pengguna yang login, diurutkan
  `created_at` menurun lalu `id` menurun (terbaru lebih dulu), **10 per
  halaman** (Q-10) beserta `meta` paginasi (`current_page`, `last_page`,
  `per_page`, `total`, `from`, `to`).
- `NotificationResource` mengirim field:

  | Field | Tipe | Keterangan |
  |---|---|---|
  | `id` | string (UUID) | ID notifikasi |
  | `title` | string | Judul dari payload `data.title` |
  | `message` | string | Isi pesan dari `data.message` |
  | `action_url` | string \| null | Tautan tindak lanjut dari `data.action_url` |
  | `read_at` | string (ISO-8601) \| null | Waktu dibaca; `null` = belum dibaca |
  | `created_at` | string (ISO-8601) | Waktu notifikasi dibuat |

- Kolom internal `type` (nama kelas notifikasi Laravel) tidak diekspos.
- Bila payload `data` tidak lengkap, resource memakai nilai bawaan (`title`
  `Notifikasi`, `message` kosong, `action_url` `null`) agar UI tidak rusak.

### 2.3 NTF-02 — tandai sudah dibaca

- `PATCH /api/notifications/{notification}/read` tanpa body.
- Bila `read_at` masih `null`, controller memanggil `markAsRead()` Laravel
  sehingga `read_at` terisi waktu saat ini (UTC). Bila sudah pernah dibaca,
  `read_at` **tidak diubah** (idempoten).
- Respons **200** `{data: Notification}` berisi bentuk resource yang sama
  dengan NTF-01, termasuk `read_at` terbaru.

### 2.4 Produsen notifikasi yang ada

| Peristiwa (FR-28) | Kelas notifikasi | Penerima | `action_url` | Status |
|---|---|---|---|---|
| Pengajuan verifikasi perusahaan | `CompanyVerificationSubmitted` | Semua Admin | `/admin/companies` | Tersedia (Phase 5) |
| Lamaran baru | `ApplicationSubmitted` | Company pemilik lowongan | `/company/applicants/{application_id}` | Tersedia (Phase 6) |
| Pembatalan lamaran | `ApplicationWithdrawn` | Company pemilik lowongan | `/company/applicants/{application_id}` | Tersedia (Phase 8) |
| Perubahan status lamaran | `ApplicationStatusChanged` | Student pelamar | `/student/applications/{application_id}` | Tersedia (Phase 9) |
| Jadwal wawancara baru | `InterviewScheduled` | Student pelamar | `/student/interviews` | Tersedia (Phase 9) |
| Perubahan jadwal wawancara | `InterviewUpdated` | Student pelamar | `/student/interviews` | Tersedia (Phase 9) |
| Hasil verifikasi perusahaan | — | Company | — | Menunggu ADV-02 (fase Admin) |

Seluruh kelas notifikasi di atas memakai kanal `database` saja (`via` →
`['database']`); tidak ada email atau layanan eksternal (K-04, A-01).

### 2.5 Frontend UI-20

- **Route `/notifications`** dilindungi `ProtectedRoute` tanpa batasan role
  (Student, Company, Admin); tamu diarahkan ke `/login`.
- **Navbar** (`AppLayout`) menambahkan menu **Notifikasi** untuk semua pengguna
  yang login (Tabel 9 SRS), di antara menu role dan **Akun**.
- **Halaman Notifikasi** (`NotificationsPage`):
  - Header dan deskripsi; tidak ada tombol kirim ke email.
  - Keadaan memuat (`Memuat notifikasi…`), galat muat dengan tombol **Coba
    Lagi**, dan keadaan kosong **Belum Ada Notifikasi**.
  - Ringkasan `Menampilkan x–y dari n notifikasi` (atau `Tidak ada
    notifikasi`).
  - Setiap kartu menampilkan label status teks **Belum dibaca** / **Sudah
    dibaca**, waktu dibuat dalam WIB (`formatDateTime`), judul, dan pesan.
  - **Tautan aksi**: `action_url` path internal (diawali `/`, bukan `//`)
    dirender sebagai tautan React Router **Buka Halaman Terkait**; URL
    `http(s)://` dirender sebagai tautan eksternal **Buka Tautan** dengan
    `target="_blank"` dan `rel="noreferrer"`; nilai lain (termasuk
    `javascript:`) diabaikan.
  - Notifikasi belum dibaca menampilkan tombol **Tandai Dibaca** yang memanggil
    `PATCH /api/notifications/{id}/read`. Selama request berjalan tombol
    dinonaktifkan dan berubah menjadi **Menandai…**; sukses memperbarui kartu
    di tempat (tanpa memuat ulang daftar) dan menampilkan pesan `Notifikasi
    berhasil ditandai sudah dibaca.`; gagal menampilkan pesan galat
    (`role="alert"`).
  - Notifikasi sudah dibaca menampilkan waktu `Dibaca …` dan tidak memiliki
    tombol **Tandai Dibaca**.
  - Paginasi **Sebelumnya / Berikutnya** dengan indikator `Halaman x dari y`
    muncul bila `last_page > 1`.
- Tidak ditambahkan endpoint "tandai semua dibaca" maupun "jumlah belum
  dibaca" karena tidak tercantum pada daftar endpoint SRS (NTF-01/NTF-02 saja).

---

## 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Request | Sukses | Galat |
|---|---|---|---|---|---|
| NTF-01 | `GET /api/notifications` | sesi aktif; semua role | `page` (opsional) | 200 `{data: Notification[], meta}` 10/halaman | 401 |
| NTF-02 | `PATCH /api/notifications/{notification}/read` | sesi aktif; pemilik notifikasi | – | 200 `{data: Notification}` | 401, 404 |

Contoh respons NTF-01:

```json
{
  "data": [
    {
      "id": "6f1c2a3e-1111-4c4d-9a9a-1234567890ab",
      "title": "Status lamaran diperbarui",
      "message": "Status lamaran Anda untuk posisi Magang Backend Developer di PT Maju Bersama berubah menjadi Shortlisted.",
      "action_url": "/student/applications/11",
      "read_at": null,
      "created_at": "2026-12-21T02:00:00.000000Z"
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": {
    "current_page": 1,
    "from": 1,
    "last_page": 1,
    "links": [],
    "path": "http://localhost/api/notifications",
    "per_page": 10,
    "to": 1,
    "total": 1
  }
}
```

Contoh respons NTF-02 (200):

```json
{
  "data": {
    "id": "6f1c2a3e-1111-4c4d-9a9a-1234567890ab",
    "title": "Status lamaran diperbarui",
    "message": "Status lamaran Anda untuk posisi Magang Backend Developer di PT Maju Bersama berubah menjadi Shortlisted.",
    "action_url": "/student/applications/11",
    "read_at": "2026-12-21T03:00:00.000000Z",
    "created_at": "2026-12-21T02:00:00.000000Z"
  }
}
```

Pesan galat utama:

- Tamu (401): `Sesi tidak valid atau telah berakhir. Silakan masuk kembali.`
- Akun nonaktif (401): `Akun Anda dinonaktifkan. Hubungi administrator.`
- Notifikasi milik pengguna lain / tidak ada (404): `Data atau halaman tidak
  ditemukan.`

---

## 4. File

### Backend

| Path | Isi |
|---|---|
| `app/Http/Controllers/Api/NotificationController.php` | `index` (NTF-01, milik sendiri, 10/halaman, terbaru dulu) dan `markAsRead` (NTF-02, cek kepemilikan → 404, idempoten) |
| `app/Http/Resources/NotificationResource.php` | Bentuk `Notification` (`id`, `title`, `message`, `action_url`, `read_at`, `created_at`; tanpa `type`) |
| `routes/api.php` | Dua route NTF-01/NTF-02 pada grup `auth:sanctum, active` |
| `tests/Feature/NotificationTest.php` | 7 test NTF-01/NTF-02 |

### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `AppNotification`, `NotificationFilters` |
| `src/lib/api.ts` | `api.notifications.list` (GET `/notifications?page=`) dan `api.notifications.markAsRead` (PATCH `/notifications/{id}/read`) |
| `src/pages/notifications/NotificationsPage.tsx` | UI-20 halaman Notifikasi: daftar, status baca, tautan aksi aman, tombol **Tandai Dibaca**, paginasi, keadaan memuat/kosong/galat |
| `src/App.tsx` | Route `/notifications` (semua pengguna login) |
| `src/components/layout/AppLayout.tsx` | Menu **Notifikasi** di navbar untuk Student, Company, Admin |
| `src/lib/api.test.ts` | +1 test untuk `api.notifications` |
| `src/pages/notifications/NotificationsPage.test.tsx` | 7 test halaman Notifikasi |
| `src/components/layout/AppLayout.test.tsx` | 2 test menu Notifikasi per role |

---

## 5. Testing

### Backend — `php artisan test --compact`

**148 test, 1311 assertion — lulus.** (141 test/1230 assertion Phase 0–9 +
7 test/81 assertion Phase 10)

Cakupan `NotificationTest` (7 test, 81 assertion):

- tamu → 401 pada NTF-01/NTF-02; akun nonaktif → 401 dengan pesan
  penonaktifan pada kedua endpoint; `read_at` notifikasi tidak berubah;
- Student, Company, dan Admin hanya melihat notifikasinya masing-masing;
  bentuk resource memuat `id`, `title`, `message`, `action_url`, `read_at`,
  `created_at`, tanpa `type`; `meta.total`/`per_page` benar;
- 12 notifikasi → halaman 1 berisi 10 notifikasi terbaru, halaman 2 berisi 2
  notifikasi terlama; urutan, `meta.current_page/from/to` benar;
- NTF-02 menandai notifikasi belum dibaca → `read_at` terisi sesuai waktu uji;
  pemanggilan ulang setelah waktu berjalan tetap mempertahankan `read_at`
  pertama (idempoten); NTF-01 berikutnya menampilkan `read_at` tersebut;
- NTF-02 untuk notifikasi Student lain/Company → 404 dan `read_at` tetap
  `null`; UUID tidak ada dan ID bukan UUID → 404;
- notifikasi nyata dari `ApplicationSubmitted` (alur lamaran baru) tampil di
  NTF-01 dengan `title`, `message`, dan `action_url` yang benar lalu dapat
  ditandai dibaca;
- payload `data` kosong memakai nilai bawaan (`Notifikasi`, pesan kosong,
  `action_url` `null`).

Pemeriksaan kualitas: `php vendor/bin/pint --format agent` (file yang diubah)
lulus; `php artisan route:list --path=api/notifications` menampilkan 2 route
(GET dan PATCH).

### Frontend — `npm test -- --run`

**140 test, 21 file — lulus.** `npx tsc --noEmit` lulus; `npm run build`
lulus (1696 modul; `dist/assets/index-BLsUbjo1.js` 450.10 kB, CSS 31.85 kB).

Test baru:

- `NotificationsPage.test.tsx` (7 test): daftar notifikasi dengan status
  belum/sudah dibaca, waktu, tautan internal & eksternal; tandai dibaca
  (tombol nonaktif + label **Menandai…** selama request, sukses memperbarui
  kartu tanpa memuat ulang daftar); galat aksi 404; keadaan kosong; galat muat
  + **Coba Lagi**; paginasi halaman 1 → 2; `action_url` tidak aman
  (`javascript:`) tidak dirender sebagai tautan;
- `AppLayout.test.tsx` (2 test): menu **Notifikasi** (`/notifications`) tampil
  untuk Student, Company, dan Admin serta tidak tampil bagi Pengunjung;
- `api.test.ts` (+1 test): `notifications.list({page: 2})` memanggil
  `/api/notifications?page=2`; `notifications.markAsRead(id)` meminta CSRF lalu
  `PATCH /api/notifications/{id}/read` dan mengembalikan `read_at` terbaru.

Catatan: uji smoke live melalui server tidak dijalankan pada fase ini;
verifikasi dilakukan melalui PHPUnit, Vitest/RTL, type-check, build, dan
pemeriksaan daftar route. `frontend/dist` dihasilkan oleh `npm run build` dan
tidak di-commit (diabaikan git).

---

## 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-28 / NTF-01: pengguna melihat daftar notifikasi dalam aplikasi miliknya sendiri, terbaru lebih dulu, 10/halaman | ✅ |
| FR-28 / NTF-02: pengguna menandai notifikasinya sebagai sudah dibaca; `read_at` terisi; idempoten | ✅ |
| FR-28: hanya milik sendiri — notifikasi pengguna lain → 404, tidak muncul di daftar | ✅ |
| FR-28: tanpa email — seluruh notifikasi hanya kanal `database` | ✅ |
| FR-28: peristiwa notifikasi tersedia — pengajuan verifikasi (Admin), lamaran baru & pembatalan (Company), perubahan status & jadwal wawancara (Student) | ✅ |
| UI-20: halaman Notifikasi untuk Student, Company, dan Admin dengan menu navbar | ✅ |
| UI-20: keadaan memuat, kosong, galat + **Coba Lagi**, paginasi, status baca berupa label teks | ✅ |
| UI-20: tombol **Tandai Dibaca** nonaktif selama request; umpan balik sukses/galat ditampilkan | ✅ |
| Keamanan: tamu 401; akun nonaktif 401; `action_url` tidak aman tidak dirender | ✅ |
| Test backend (148) & frontend (140) lulus; type-check, build, dan Pint bersih | ✅ |

---

## 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-15 / N-24 | **Selesai** — halaman Notifikasi UI-20 dan endpoint NTF-01/NTF-02 sudah tersedia | Ditutup pada Phase 10 |
| N-14 | Halaman `/admin/companies` (verifikasi perusahaan) belum ada; `action_url` notifikasi pengajuan verifikasi Admin sudah tampil dan dapat diklik, tetapi baru mendarat di halaman nyata setelah modul Admin dibuat | Phase Admin |
| N-27 | Notifikasi **hasil verifikasi perusahaan** ke Company (FR-28) belum dibuat karena keputusan Admin (ADV-02) baru diimplementasikan pada fase Admin | Phase Admin |
| N-28 | Tidak ada endpoint "tandai semua dibaca" atau "jumlah belum dibaca" karena daftar endpoint SRS hanya NTF-01/NTF-02; halaman menandai satu notifikasi per aksi | Sesuai SRS |

**Status:** Phase 10 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.
