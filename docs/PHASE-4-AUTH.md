# PHASE 4 — AUTHENTICATION & ACCOUNT

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 FR-01…FR-05, AUTH-00…04, ACC-01…02, BR-01, BR-07, NFR-01, NFR-19, NFR-25, NFR-26, NFR-27; UI-01, UI-02, UI-04, UI-19 (403)
**Status:** Selesai — menunggu persetujuan sebelum Phase 5 (Profil Student & Perusahaan)

---

## 1. Tujuan

Menyediakan autentikasi berbasis sesi Sanctum dan pengelolaan akun: registrasi
Student/Company, login/logout, data pengguna aktif, ubah nama/email, dan ubah
kata sandi — beserta halaman frontend yang benar-benar memanggil API.

---

## 2. Analisis

- Autentikasi memakai **cookie sesi HttpOnly** + header `X-XSRF-TOKEN`
  (Sanctum stateful SPA). Tidak ada token di `localStorage`/`sessionStorage`.
- Registrasi publik hanya menerima `student` dan `company` (BR-01); `admin`
  ditolak 422. Profil awal dibuat dalam satu transaksi:
  - Student → `student_profiles` kosong (kolom pendidikan `NULL`).
  - Company → `companies` dengan `status = pending` dan `name` = nama PIC.
- Login wajib memeriksa `is_active`; pesan kredensial salah bersifat umum agar
  tidak mengungkap bagian mana yang salah (FR-02). Akun nonaktif ditolak dengan
  pesan khusus (FR-21/E6).
- NFR-25: maksimal **5 kegagalan login per menit** per kombinasi email + IP;
  percobaan ke-6 → 429. Penghitung direset setelah login berhasil.
- Sesi milik akun yang kemudian dinonaktifkan langsung diputus oleh middleware
  `active` (401 + sesi invalidated).
- `PATCH /api/account` mengabaikan `role` (tidak boleh privilege escalation).
- Semua pesan galat API berbahasa Indonesia.
- Demo frontend yang berbasis mock diarsipkan ke `docs/reference/frontend-demo/`
  dan diganti aplikasi React Router sebenarnya (mulai dari modul auth).

---

## 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth | Sukses | Galat |
|---|---|---|---|---|
| AUTH-00 | `GET /sanctum/csrf-cookie` | – | 204 + cookie | – |
| AUTH-01 | `POST /api/register` | – | 201 `data:User` | 422 |
| AUTH-02 | `POST /api/login` | – | 200 `data:User` | 422, 429 |
| AUTH-03 | `POST /api/logout` | sesi | 204 | 401 |
| AUTH-04 | `GET /api/user` | sesi | 200 `data:{id,name,email,role}` | 401 |
| ACC-01 | `PATCH /api/account` | sesi | 200 `data:User` | 401, 422 |
| ACC-02 | `PUT /api/account/password` | sesi | 204 | 401, 422 |

Bentuk `User` selalu `{id, name, email, role}`; `is_active` dan kolom internal
tidak diekspos. Galat validasi memakai `{message, errors}`.

### Aturan validasi

| Field | Aturan |
|---|---|
| `name` | wajib, string, maks 255 |
| `email` | wajib, email, lowercase, maks 255, unik (`users.email`) |
| `password` (registrasi) | wajib, min 8, `confirmed` |
| `role` | wajib, hanya `student`/`company` |
| `current_password` | wajib, harus cocok (`current_password`) |
| `password` (ubah) | wajib, min 8, `confirmed` |

---

## 4. File

### Backend

| Path | Isi |
|---|---|
| `app/Http/Controllers/Api/AuthController.php` | register, login + rate limit, logout, user |
| `app/Http/Controllers/Api/AccountController.php` | ubah akun & kata sandi |
| `app/Http/Requests/Auth/RegisterRequest.php` | validasi registrasi & BR-01 |
| `app/Http/Requests/Auth/LoginRequest.php` | normalisasi email + validasi |
| `app/Http/Requests/Account/UpdateAccountRequest.php` | email unik milik sendiri |
| `app/Http/Requests/Account/UpdatePasswordRequest.php` | `current_password` |
| `app/Http/Resources/UserResource.php` | bentuk `data:User` |
| `app/Http/Middleware/EnsureUserIsActive.php` | putus sesi akun nonaktif |
| `app/Http/Middleware/EnsureRole.php` | guard role (dipakai fase berikutnya) |
| `bootstrap/app.php` | alias `active`/`role`, galat JSON Indonesia (401/403/404/419/429) |
| `routes/api.php` | 7 route autentikasi & akun |
| `lang/id/validation.php`, `lang/id/auth.php`, `lang/id/passwords.php` | pesan Indonesia |
| `tests/Feature/AuthTest.php` | 21 skenario auth & akun |

### Frontend

| Path | Isi |
|---|---|
| `src/lib/api.ts` | client fetch, CSRF otomatis, `ApiError` (status + errors) |
| `src/contexts/AuthContext.tsx` | sesi, login, register, logout, update akun/password |
| `src/components/RouteGuards.tsx` | `ProtectedRoute`, `GuestOnlyRoute` |
| `src/components/layout/AppLayout.tsx` | header/footer area login |
| `src/components/ui/PageLoader.tsx` | loader & shell halaman auth |
| `src/pages/auth/LoginPage.tsx` | UI-02 |
| `src/pages/auth/RegisterPage.tsx` | UI-01 |
| `src/pages/account/AccountProfilePage.tsx` | UI-04 |
| `src/pages/dashboard/DashboardPage.tsx` | beranda sementara per role |
| `src/pages/errors/ForbiddenPage.tsx` | 403 (UI-19) & 404 |
| `src/App.tsx`, `src/main.tsx` | React Router + AuthProvider |
| `src/types/api.ts` | tipe `User`, payload, label role |
| `src/**/*.test.tsx`, `src/lib/api.test.ts` | 21 test Vitest |

---

## 5. Implementasi Frontend

- `/login` dan `/register` hanya untuk tamu; pengguna login diarahkan ke beranda
  role (`/student`, `/company`, `/admin`).
- Route privat memakai `ProtectedRoute`; role salah menampilkan halaman 403;
  tamu diarahkan ke `/login` dengan `state.from` agar kembali ke halaman tujuan.
- Form menampilkan galat per field (422) dan galat umum (422/429/500), memakai
  `aria-invalid`/`role="alert"`.
- Registrasi: pemilih role Student/Company, validasi konfirmasi kata sandi,
  catatan status Pending untuk Company.
- Akun: ubah nama/email dengan role read-only, ubah kata sandi dengan
  verifikasi kata sandi lama, pesan sukses setelah tersimpan.
- `AuthProvider` memuat identitas dari `GET /api/user` saat aplikasi dibuka;
  tidak ada data sesi di penyimpanan browser.

---

## 6. Testing

### Backend — `php artisan test`

**41 test, 164 assertion — lulus.**

Cakupan `AuthTest`:

- registrasi Student (profil kosong, password ter-hash, response 201)
- email huruf besar dinormalisasi menjadi huruf kecil saat registrasi
- registrasi Company (status `pending`, nama dari nama PIC)
- role `admin` ditolak 422 dan tidak membuat user
- email duplikat, password < 8, konfirmasi berbeda → 422
- login sukses (email case-insensitive), sesi terautentikasi
- kredensial salah → 422 dengan pesan umum
- akun nonaktif → 422 pesan khusus
- 5 kegagalan → percobaan ke-6 dan seterusnya 429 (termasuk password benar)
- login sukses mereset penghitung kegagalan
- logout 204, sesi berakhir (401)
- `GET /api/user` tanpa sesi 401, dengan sesi mengembalikan data diri
- akun nonaktif dengan sesi lama → 401 + pesan + sesi diputus
- `PATCH /api/account` mengubah nama/email, `role` diabaikan
- email milik akun lain → 422, email sendiri tidak dianggap duplikat
- ubah password wajib kata sandi lama, konfirmasi harus sama
- pesan validasi default berbahasa Indonesia

### Frontend — `npm test`

**21 test, 5 file — lulus.**

- `api.test.ts`: unwrap `data`, CSRF sekali per sesi, header `X-XSRF-TOKEN`,
  422 → `ApiError` + `fieldError`, 204, 500 fallback.
- `RouteGuards.test.tsx`: tamu → login, role salah → 403, role sesuai → isi.
- `LoginPage.test.tsx`: validasi kosong, galat 422, 429, redirect per role.
- `RegisterPage.test.tsx`: password pendek, konfirmasi beda, role company
  terkirim + redirect, email duplikat.
- `AccountProfilePage.test.tsx`: simpan profil, galat email, konfirmasi password
  beda, sukses ubah password.

### Uji integrasi nyata (server berjalan)

Skrip cURL dengan cookie jar dan `Origin: http://localhost:5173`:

```
OK  AUTH-00 GET /sanctum/csrf-cookie    204
OK  AUTH-02 login salah                422 (pesan umum)
OK  AUTH-02 login benar                200
OK  AUTH-04 GET /api/user              200
OK  ACC-01 PATCH /api/account          200
OK  ACC-02 PUT /api/account/password   204
OK  AUTH-03 POST /api/logout           204
OK  AUTH-04 setelah logout             401
```

Uji browser (Vite + Laravel):

- login Admin → redirect `/admin`, heading "Selamat datang, Administrator InternTrack"
- halaman Akun tampil; simpan profil → pesan sukses
- ubah kata sandi → pesan sukses
- logout → redirect `/login`
- tidak ada token di penyimpanan browser

> Catatan: request stateful Sanctum memerlukan `Origin`/`Referer` dari domain
> frontend (sudah otomatis pada browser dan ditetapkan di test).

---

## 7. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-01 registrasi Student/Company, email unik, profil awal dibuat | ✅ |
| BR-01 role Admin ditolak pada registrasi publik | ✅ |
| FR-02 login/logout, pesan kredensial umum, akun nonaktif ditolak | ✅ |
| NFR-25 5 kegagalan/menit → 429 | ✅ |
| FR-04 halaman terproteksi → login; role salah → 403 | ✅ |
| AUTH-04 `GET /api/user` | ✅ |
| ACC-01 ubah nama/email, role diabaikan | ✅ |
| ACC-02 ubah kata sandi dengan kata sandi lama | ✅ |
| UI-01, UI-02, UI-04 terhubung API | ✅ |
| Cookie HttpOnly + XSRF, tanpa token di storage | ✅ |
| Pesan Indonesia & format galat `{message, errors}` | ✅ |
| Test backend & frontend lulus | ✅ |

---

## 8. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-9 | Halaman 403/404 masih versi ringkas (belum halaman galat penuh UI-19) | Phase 10 |
| N-10 | Beranda per role masih placeholder | Phase 5+ |
| N-11 | `EnsureRole` belum dipakai route domain | Phase 5+ |
| N-12 | Belum ada lupa kata sandi (di luar SRS, tidak akan dibuat) | – |
| N-13 | Komponen demo lama diarsipkan di `docs/reference/frontend-demo/` | referensi |

**Status:** Phase 4 selesai. Menunggu persetujuan untuk **Phase 5 — Profil Student
& Profil/Verifikasi Perusahaan** (FR-06, FR-13, FR-14, FR-15, PROF-01…02,
COMP-01…03, VER-01: profil pendidikan, profil perusahaan, pengajuan verifikasi,
UI-05, UI-12, UI-13).
