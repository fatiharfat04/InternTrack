# InternTrack — Frontend (React SPA)

React 19 + TypeScript + Vite + Tailwind CSS 4 + React Router 7.
Aplikasi memanggil REST API Laravel melalui path relatif `/api` (di-proxy Vite).

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
```

Backend harus berjalan di `http://localhost:8000` (`php artisan serve`).

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | server pengembangan |
| `npm run build` | type-check (`tsc --noEmit`) + build produksi |
| `npm run preview` | pratinjau hasil build |
| `npm test` | Vitest + React Testing Library |

## Struktur `src`

| Folder | Isi |
|---|---|
| `lib/` | client HTTP (`api.ts`), penanganan CSRF & `ApiError`, format tanggal & konversi WIB/UTC (`format.ts`), pengalihan pasca-login (`redirect.ts`), warna badge status lamaran & matriks transisi Company (`applicationStatus.ts`) |
| `contexts/` | `AuthContext` (sesi, login, register, akun) |
| `components/` | layout, route guard, komponen UI (termasuk dialog ajakan Login/Register `GuestApplyPrompt`) |
| `pages/auth/` | UI-01 Register, UI-02 Login |
| `pages/account/` | UI-04 Profil Akun & kata sandi |
| `pages/student/` | UI-05 Profil Pendidikan, UI-08 Lamaran Saya (daftar, detail/timeline, pembatalan), UI-09 Jadwal Wawancara |
| `pages/company/` | UI-10 Profil Perusahaan & verifikasi, UI-11 daftar/formulir lowongan Company, UI-12 daftar & detail pelamar (profil pendidikan, CV privat, riwayat status), UI-13 perubahan status seleksi & penjadwalan wawancara |
| `pages/jobs/` | UI-06 Daftar Lowongan Publik (`/`), UI-07 Detail Lowongan & Formulir Lamaran (`/jobs/:id`) |
| `pages/notifications/` | UI-20 Notifikasi dalam aplikasi untuk semua role (`/notifications`) |
| `pages/dashboard/` | beranda sementara per role |
| `pages/errors/` | 403 (UI-19) dan 404 |
| `types/` | tipe yang selaras dengan API Resource |
| `test/` | setup Vitest |

Tidak ada token autentikasi di `localStorage`; identitas berasal dari
`GET /api/user` dan cookie sesi HttpOnly. Setiap request yang mengubah data
meminta `/sanctum/csrf-cookie` lalu mengirim header `X-XSRF-TOKEN`.

Prototipe lama berbasis data mock diarsipkan di
`docs/reference/frontend-demo/` dan tidak diimpor aplikasi.
