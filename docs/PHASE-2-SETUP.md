# PHASE 2 — PROJECT SETUP

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 + keputusan Phase 0 (K-1…K-7) dan Phase 1 (T-01…T-15)
**Status:** Selesai — menunggu persetujuan sebelum Phase 3 (Database)

---

## 1. Lingkungan

| Komponen | Versi / Kondisi |
|---|---|
| PHP CLI | 8.4.12 |
| Ekstensi PHP | `pdo_mysql`, `pdo_sqlite`, `mbstring`, `openssl`, `fileinfo`, `gd`, `zip`, `curl`, `dom`, `intl` |
| Composer | 2.11.3 |
| Node.js / npm | 22.14.0 / tersedia |
| Laravel | 13.11.0 (framework 13.46.0) |
| MySQL | 8.4.3, berjalan di `127.0.0.1:3306` |
| Git | 2.x portabel Laragon (`C:\laragon\bin\git\cmd\git.exe`) |

MySQL dijalankan manual dengan:

```
mysqld.exe --defaults-file=C:\laragon\bin\mysql\mysql-8.4.3-winx64\my.ini --console
```

---

## 2. Pekerjaan yang Dilakukan

### 2.1 Struktur repositori

- Demo lama diarsipkan ke `docs/reference/frontend-demo/`.
- Folder aktif dirapikan menjadi `frontend/` dan `backend/`.
- `git init -b main`, `.gitignore` root, commit awal `7ffb787`.
- `metadata.json`, `bun.lock`, dan `.env.example` AI Studio dihapus dari frontend aktif.

### 2.2 Backend Laravel 13

- `composer create-project laravel/laravel backend` (v13.11.0).
- `php artisan install:api` → Sanctum v4.5.0 + `routes/api.php`.
- `bootstrap/app.php`:
  - `$middleware->statefulApi()` untuk cookie sesi SPA.
  - `redirectGuestsTo(fn () => null)` agar tamu selalu menerima **401 JSON**, bukan galat `Route [login] not defined`.
  - `shouldRenderJsonWhen` untuk `api/*`.
- `config/app.php`: `timezone` dari `APP_TIMEZONE` (UTC) dan `display_timezone` = `Asia/Jakarta` (T-14).
- Migrasi `create_jobs_table` bawaan **dihapus** (D-02: tabel `jobs` dipakai domain lowongan; queue `sync`).
- `QUEUE_CONNECTION=sync`, `SESSION_DRIVER=database`, `FILESYSTEM_DISK=local`.
- Laravel Boost v2.11.1 dipasang sebagai **dev tooling** (bukan dependensi runtime) sesuai `backend/AGENTS.md`.

### 2.3 Database

- Database `interntrack` (utf8mb4 / utf8mb4_unicode_ci) dibuat.
- `php artisan migrate` berhasil: `users`, `sessions`, `password_reset_tokens`, `cache`, `cache_locks`, `personal_access_tokens`, `migrations`.
- Tabel `jobs`, `job_batches`, `failed_jobs` **tidak ada** (D-02).

### 2.4 Frontend

- `package.json` dibersihkan: `@google/genai`, `express`, `dotenv`, `tsx`, `autoprefixer`, `@types/express` dihapus.
- Ditambahkan: `react-router-dom` 7, `vitest` 5, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.
- `vite.config.ts`: proxy `/api` dan `/sanctum` → `http://localhost:8000`, alias `@`, port 5173 `strictPort`.
- `vitest.config.ts` + `src/test/setup.ts` (jsdom, jest-dom).
- `tsconfig.json`: `strict: true`, `noEmit`, `moduleResolution: bundler`, `types: vite/client + vitest/globals`.
- `npm run build` berhasil (type-check + bundle).

---

## 3. Verifikasi

| Uji | Hasil |
|---|---|
| `php artisan route:list --except-vendor` | 2 route: `/` dan `api/user` |
| `GET http://127.0.0.1:8000/api/user` (Accept JSON) | **401** |
| `GET http://127.0.0.1:8000/sanctum/csrf-cookie` | **204** + cookie `XSRF-TOKEN` & `interntrack-session` |
| `GET http://localhost:5173/api/user` (via proxy Vite) | **401** |
| `GET http://localhost:5173/` | **200** |
| `GET http://localhost:5173/sanctum/csrf-cookie` | **204** + cookie (domain `localhost`) |
| `npm run build` | Berhasil, 0 error TypeScript |
| `npm test` | Berhasil (belum ada test, `--passWithNoTests`) |
| `php artisan test` | 2 test lulus |
| `git status` | Bersih setelah commit awal |

---

## 4. Catatan & Utang Teknis yang Disengaja

| # | Catatan | Rencana |
|---|---|---|
| N-1 | Frontend masih memakai `App.tsx` demo + `mockDatabase.ts` | Diganti bertahap pada Phase 4–10; arsip tersedia di `docs/reference/frontend-demo` |
| N-2 | `jspdf` masih ada karena `businessRules.ts` demo masih mengimpornya | Dihapus saat STA-02 (DomPDF) diimplementasikan |
| N-3 | Tabel `password_reset_tokens` tidak ada di SRS dan tidak dipakai (tanpa email) | Dihapus pada Phase 3 saat skema dibangun ulang |
| N-4 | `personal_access_tokens` (Sanctum) belum dipakai; autentikasi memakai cookie sesi | Dipertahankan sebagai tabel pendukung framework atau dihapus pada Phase 3 |
| N-5 | Pesan validasi masih bahasa Inggris bawaan Laravel | Terjemahan Indonesia pada Phase 4 |
| N-6 | `SESSION_SECURE_COOKIE=false` untuk HTTP lokal | Wajib `true` pada produksi HTTPS |
| N-7 | Pint/ESLint belum dijalankan sebagai gate CI | Ditambahkan pada Phase 11 |
| N-8 | Laravel Boost + berkas `.agents`, `.claude`, `.mcp.json`, `opencode.json` ikut commit | Dev tooling; tidak memengaruhi runtime aplikasi |

---

## 5. Acceptance Phase 2

| Kriteria | Status |
|---|---|
| Repositori Git aktif dengan `.gitignore` | ✅ |
| Backend Laravel 13 berjalan di `http://localhost:8000` | ✅ |
| Database `interntrack` terhubung (MySQL 8.4.3) | ✅ |
| Sanctum stateful SPA aktif (`/sanctum/csrf-cookie` 204) | ✅ |
| Endpoint terlindungi mengembalikan 401 JSON | ✅ |
| Frontend Vite berjalan di `http://localhost:5173` | ✅ |
| Proxy `/api` dan `/sanctum` bekerja | ✅ |
| TypeScript `strict` + build produksi lulus | ✅ |
| PHPUnit & Vitest dapat dijalankan | ✅ |
| README instalasi tersedia | ✅ |
