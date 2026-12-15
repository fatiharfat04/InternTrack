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
| `api/` | client HTTP + fungsi per domain endpoint |
| `context/` | AuthContext, ToastContext |
| `routes/` | definisi route & ProtectedRoute |
| `pages/` | halaman per peran (public, auth, student, company, admin, shared) |
| `components/` | layout, UI, form |
| `types/` | tipe data yang selaras dengan API Resource |
| `utils/` | format tanggal, label enum, validasi tampilan |
| `test/` | setup Vitest |

Tidak ada token autentikasi di `localStorage`; identitas berasal dari
`GET /api/user` dan cookie sesi HttpOnly.
