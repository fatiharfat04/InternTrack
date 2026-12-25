# InternTrack — PROGRESS Pengembangan

**Terakhir diperbarui:** 23 Desember 2026
**Acuan:** `SRS_InternTrack_v0.7.docx` (FR-01…FR-29, BR-01…BR-11, UI-01…UI-21,
NFR-01…NFR-30, K-01…K-17, D-01…D-05, O-01…O-08)
**Riwayat detail per fase:** [`PHASE.md`](PHASE.md)

## Ringkasan status

**Perkiraan kemajuan keseluruhan: ± 100%** (fase 0–16 selesai). Seluruh fitur
fungsional SRS sudah berjalan dan teruji otomatis: autentikasi & akun, profil
pendidikan Student, profil/verifikasi perusahaan, lowongan publik, pengajuan
lamaran dengan CV, manajemen lowongan Company, riwayat/pembatalan lamaran dan
jadwal wawancara Student, manajemen pelamar Company (status seleksi, unduhan
CV privat, penjadwalan wawancara), notifikasi dalam aplikasi, manajemen
pengguna Admin, verifikasi perusahaan oleh Admin, manajemen kategori lowongan
oleh Admin, pemantauan seluruh lowongan dan lamaran oleh Admin (hanya baca,
tanpa akses CV), serta statistik platform (grafik Chart.js) dan ekspor PDF
via DomPDF oleh Admin.

**Phase 16 — Pengujian & QA selesai** dengan hasil di
[`TESTING-REPORT.md`](TESTING-REPORT.md): UI-19 lengkap, mode pemeliharaan
503, audit kontras WCAG, audit responsif 102 tampilan (360/768/1280 px, 0
overflow), pengukuran NFR performa pada dataset 1.000 lowongan/5.000 lamaran,
prosedur backup/restore di README, serta code-splitting halaman Admin.
Tindak lanjut QA menutup NFR-07 (restore dump ke MySQL kosong berhasil, 13
tabel dan jumlah baris cocok), NFR-10 (pintasan jadwal wawancara Company
mencapai formulir dalam 3 klik dari dashboard), NFR-12 pada Chrome 159 dan
Edge 159 (UC-01…UC-07 lengkap lulus, 0 exception runtime), dan NFR-18 (muat
dingin UI-18 **0,84 dtk** / hangat 0,61–0,68 dtk dengan aset statis +
OPcache). Tersisa verifikasi manual non-blokir yang belum dapat dijalankan di
lingkungan ini (NFR-12 untuk Firefox/Safari, instalasi mesin bersih,
pengukuran pada MySQL/web server produksi aktual, dan `APP_DEBUG=false` di
produksi).

## Persentase per dimensi

| Dimensi | Selesai | Total | Persentase | Keterangan |
|---|---|---|---|---|
| Functional Requirement (FR-01…FR-29) | 29 | 29 | 100% | Seluruh FR selesai (FR-25, FR-29 pada Phase 15) |
| Endpoint API (SRS Bab API) | 48 | 48 | 100% | STA-01…STA-02 selesai pada Phase 15 |
| Halaman UI (UI-01…UI-21) | 21 | 21 | 100% | UI-19 dilengkapi pada Phase 16 (403/404/419/429/500) |
| Business Rule (BR-01…BR-11) | 11 | 11 | 100% | Diuji di PHPUnit (lihat `PHASE.md`) |
| Keputusan teknis (K-01…K-16) | 16 | 16 | 100% | K-06 (DomPDF server-side) diterapkan Phase 15; K-17 (identitas penyusun) terbuka, di luar kode |
| Non-Functional Requirement (NFR-01…NFR-30) | sebagian besar terverifikasi | 30 | ± 97% + bukti QA | Diuji otomatis (keamanan, validasi, transaksi, testability) + Phase 16: mode pemeliharaan, responsif 102 tampilan, kontras WCAG, NFR-15…17 lulus pada dataset uji, NFR-07 restore ke MySQL kosong, NFR-10 pintasan 3 klik, NFR-12 Chrome 159 + Edge 159 UC-01…UC-07 lulus, NFR-18 muat dingin 0,84 dtk dengan aset statis + OPcache; sisa bukti manual: NFR-12 Firefox/Safari, NFR-13 clean install, performa MySQL produksi, `APP_DEBUG=false` |

**Cara hitung perkiraan keseluruhan:** rata-rata cakupan FR (100%), endpoint
API (100%), dan UI (21/21 = 100%) = **100%**. Persentase ini mengukur cakupan
fitur SRS dan pelaksanaan QA; verifikasi manual yang tersisa dicatat jujur di
`TESTING-REPORT.md`.

## Riwayat pengembangan per fase

| Fase | Fokus | FR / API utama | UI | Test akhir fase (BE / FE) | Status |
|---|---|---|---|---|---|
| 0 | Audit proyek & analisis gap terhadap SRS | – | – | – | Selesai |
| 1 | Arsitektur sistem, matriks otorisasi, kontrak API, decision log | – | – | – | Selesai |
| 2 | Setup lingkungan: Laravel 13 + React 19 + Vite + Tailwind 4 + MySQL | – | – | – | Selesai |
| 3 | Basis data: 9 tabel domain, enum, model, factory, seeder | – | – | – | Selesai |
| 4 | Autentikasi Sanctum stateful SPA, akun & password, rate limit login | FR-01…FR-05; AUTH-00…04, ACC-01…02 | UI-01, UI-02, UI-04, UI-19 (403/404) | 41 / 21 | Selesai |
| 5 | Profil pendidikan Student; profil & pengajuan verifikasi Company | FR-06, FR-14; EDU-01…02, CMP-01…02, VER-01 | UI-05, UI-10 | 72 / 44 | Selesai |
| 6 | Lowongan publik (pencarian, filter, detail), pengajuan lamaran + CV, ajakan login | FR-07…FR-10; JOB-01…02, CAT-00, APP-01 | UI-06, UI-07, UI-21 | 89 / 75 | Selesai |
| 7 | Manajemen lowongan Company, publikasi, penutupan otomatis lewat deadline | FR-15, FR-16; CJOB-01…07 | UI-11 | 104 / 92 | Selesai |
| 8 | Riwayat lamaran, timeline status, pembatalan, jadwal wawancara Student | FR-11…FR-13, FR-27; APP-02…04, INT-01 | UI-08, UI-09 | 117 / 108 | Selesai |
| 9 | Pelamar per lowongan, detail & CV privat, perubahan status seleksi, penjadwalan wawancara Company; notifikasi peristiwa lamaran | FR-17…FR-20; APL-01…02, STS-01, INT-02…03, APP-05 | UI-12, UI-13 | 141 / 130 | Selesai |
| 10 | Notifikasi dalam aplikasi untuk semua role | FR-28; NTF-01…02 | UI-20 | 148 / 140 | Selesai |
| 11 | Manajemen pengguna oleh Admin (cari, filter peran, aktif/nonaktif, hapus) | FR-21; ADU-01…03 | UI-14 | 160 / 152 | Selesai |
| 12 | Verifikasi perusahaan oleh Admin (daftar + filter, setujui/tolak, notifikasi hasil ke Company) | FR-22; ADV-01…02 | UI-15 | 170 / 164 | Selesai |
| 13 | Manajemen kategori lowongan oleh Admin (daftar + pemakaian, tambah, ubah, hapus dengan K-09) | FR-23; CAT-01…04 | UI-16 | 178 / 176 | Selesai |
| 14 | Pemantauan seluruh lowongan & lamaran oleh Admin (hanya baca, filter status/perusahaan/lowongan, tanpa akses CV) | FR-24, FR-26; MON-01…02 | UI-17 | 186 / 185 | Selesai |
| 15 | Statistik platform (grafik Chart.js) dan ekspor PDF via DomPDF oleh Admin | FR-25, FR-29; STA-01…02 | UI-18 | 193 / 191 | Selesai |
| 16 | Pengujian & QA: UI-19 lengkap, kontras WCAG, code-splitting Admin, mode pemeliharaan 503, audit responsif 102 tampilan, dataset performa 1.000/5.000, backup & laporan pengujian; tindak lanjut: restore MySQL kosong, NFR-10 pintasan 3 klik, NFR-12 Chrome/Edge UC-01…UC-07, NFR-18 aset statis + OPcache; perbaikan sesi registrasi & redirect lintas role | QA lintas modul (NFR-03, 07, 08, 10, 11, 12, 15–18) | UI-19 + audit semua UI | 194 / 205 | Selesai (verifikasi manual NFR-12 Firefox/Safari & NFR-13 tersisa) |

Catatan: mulai Phase 9, unduhan CV privat (APP-05) ikut diimplementasikan
untuk melengkapi FR-18 sesuai matriks API SRS. Mulai Phase 9 pula notifikasi
database peristiwa lamaran mulai dibuat, lalu halaman notifikasinya (UI-20)
dibuka pada Phase 10 dan notifikasi hasil verifikasi perusahaan (N-27)
ditambahkan pada Phase 12. Phase 15 menutup N-17 (`jspdf` dihapus, PDF
sepenuhnya server-side via `barryvdh/laravel-dompdf`).

## Checklist Functional Requirement

| FR | Nama | Fase | Status |
|---|---|---|---|
| FR-01 | Registrasi pengguna | 4 | ✅ Selesai |
| FR-02 | Login dan logout | 4 | ✅ Selesai |
| FR-03 | Pengarahan dashboard berdasarkan role | 4, 11, 12, 13, 14, 15 | ✅ Selesai |
| FR-04 | Pembatasan akses berdasarkan role | 4 + semua fase | ✅ Selesai |
| FR-05 | Pengelolaan profil dan password | 4 | ✅ Selesai |
| FR-06 | Pengelolaan profil pendidikan Student | 5 | ✅ Selesai |
| FR-07 | Menampilkan daftar lowongan | 6 | ✅ Selesai |
| FR-08 | Pencarian dan filter lowongan | 6 | ✅ Selesai |
| FR-09 | Menampilkan detail lowongan | 6 | ✅ Selesai |
| FR-10 | Pengiriman lamaran dan upload CV | 6 | ✅ Selesai |
| FR-11 | Menampilkan riwayat lamaran | 8 | ✅ Selesai |
| FR-12 | Tracking status lamaran | 8 | ✅ Selesai |
| FR-13 | Menampilkan jadwal wawancara | 8 | ✅ Selesai |
| FR-14 | Pengelolaan profil perusahaan | 5 | ✅ Selesai |
| FR-15 | Membuat lowongan magang | 7 | ✅ Selesai |
| FR-16 | Mengedit dan menghapus lowongan milik perusahaan | 7 | ✅ Selesai |
| FR-17 | Melihat daftar pelamar | 9 | ✅ Selesai |
| FR-18 | Melihat detail profil dan CV pelamar | 9 | ✅ Selesai |
| FR-19 | Mengubah status seleksi | 9 | ✅ Selesai |
| FR-20 | Membuat jadwal wawancara | 9 | ✅ Selesai |
| FR-21 | Mengelola pengguna | 11 | ✅ Selesai |
| FR-22 | Memverifikasi perusahaan | 12 | ✅ Selesai |
| FR-23 | Mengelola kategori lowongan | 13 | ✅ Selesai |
| FR-24 | Memantau seluruh lowongan | 14 | ✅ Selesai |
| FR-25 | Melihat statistik platform | 15 | ✅ Selesai |
| FR-26 | Memantau seluruh lamaran | 14 | ✅ Selesai |
| FR-27 | Membatalkan lamaran oleh Student | 8 | ✅ Selesai |
| FR-28 | Notifikasi dalam aplikasi | 9, 10, 12 | ✅ Selesai |
| FR-29 | Ekspor statistik ke PDF | 15 | ✅ Selesai |

## Checklist halaman UI

| UI | Halaman | Status |
|---|---|---|
| UI-01 | Registrasi | ✅ Selesai |
| UI-02 | Login | ✅ Selesai |
| UI-03 | Dashboard per role | ✅ Selesai |
| UI-04 | Profil dan ubah password | ✅ Selesai |
| UI-05 | Profil pendidikan Student | ✅ Selesai |
| UI-06 | Daftar lowongan dengan pencarian dan filter | ✅ Selesai |
| UI-07 | Detail lowongan dan formulir lamaran | ✅ Selesai |
| UI-08 | Riwayat lamaran, timeline status, pembatalan | ✅ Selesai |
| UI-09 | Jadwal wawancara Student | ✅ Selesai |
| UI-10 | Profil perusahaan dan pengajuan verifikasi | ✅ Selesai |
| UI-11 | Daftar dan formulir lowongan Company | ✅ Selesai |
| UI-12 | Daftar pelamar dan detail pelamar (profil, CV) | ✅ Selesai |
| UI-13 | Ubah status seleksi dan formulir jadwal wawancara | ✅ Selesai |
| UI-14 | Manajemen pengguna | ✅ Selesai |
| UI-15 | Verifikasi perusahaan | ✅ Selesai |
| UI-16 | Manajemen kategori | ✅ Selesai |
| UI-17 | Pemantauan lowongan dan lamaran (hanya baca) | ✅ Selesai |
| UI-18 | Statistik platform (grafik) dan ekspor PDF | ✅ Selesai |
| UI-19 | Halaman/keadaan kesalahan (403, 404, 419, 429, 500) | ✅ Selesai — 403/404/419/429/500 dengan aksi sesuai SRS; rute publik `/403`…`/500`; 10 test; halaman 503 mode pemeliharaan |
| UI-20 | Notifikasi | ✅ Selesai |
| UI-21 | Ajakan Login/Register saat Pengunjung menekan Lamar | ✅ Selesai |

## Cakupan API

- **Sudah diimplementasikan (48 endpoint):** AUTH-00…04 (5), ACC-01…02 (2),
  EDU-01…02 (2), JOB-01…02 (2), CAT-00 (1), APP-01…05 (5), INT-01…03 (3),
  CMP-01…02 (2), VER-01 (1), CJOB-01…07 (7), APL-01…02 (2), STS-01 (1),
  ADU-01…03 (3), ADV-01…02 (2), CAT-01…04 (4), NTF-01…02 (2), MON-01…02 (2),
  STA-01…02 (2).
- **Belum:** tidak ada.

## Business Rule (BR-01…BR-11)

Semua aturan bisnis sudah diterapkan di server, dicatat di riwayat/validasi,
dan diuji otomatis pada fase terkait (registrasi role, publikasi hanya
perusahaan Approved, lamaran hanya lowongan Published sebelum deadline, satu
lamaran per lowongan, kepemilikan Company/Student, riwayat status, larangan
Student mengubah status, dan syarat profil pendidikan lengkap).

## Status NFR

Rincian bukti, angka, dan risiko ada di [`TESTING-REPORT.md`](TESTING-REPORT.md).

- **Terverifikasi otomatis / implementasi sebelumnya:** NFR-02 (sebagian;
  `APP_DEBUG=false` wajib di produksi), NFR-04, NFR-05, NFR-06, NFR-09,
  NFR-19, NFR-20, NFR-21, NFR-22, NFR-23, NFR-24, NFR-25, NFR-26, NFR-27,
  NFR-28, NFR-29, NFR-30.
- **Terverifikasi Phase 16:** NFR-01 (suite 194 test lulus; layanan berjalan
  selama pengujian), NFR-03 (mode pemeliharaan 503, data tidak berubah),
  NFR-07 (dump 13 tabel + restore ke MySQL kosong berhasil, jumlah baris
  cocok, endpoint `/up` dan `/api/jobs` 200), NFR-08 (102 tampilan
  360/768/1280 px tanpa overflow horizontal), NFR-10 (pintasan jadwalkan
  wawancara Company membuka formulir dalam 3 klik dari dashboard), NFR-11
  (kontras tombol utama 5,58:1 dan seluruh pasangan palet ≥ 4,5:1), NFR-14
  (N/A), NFR-15 (batas memori 128 MB pada dataset uji), NFR-16 (p95 724,5 ms
  dari 100 permintaan), NFR-17 (API ≤ 819 ms; lamaran CV 2 MB 810 ms),
  NFR-18 (aset statis + OPcache: muat dingin 0,84 dtk, hangat 0,61–0,68 dtk,
  API statistik 101 ms — lulus bersyarat pada konfigurasi deployment itu).
- **Sebagian / perlu bukti manual:** NFR-12 (Chrome 159 dan Edge 159: UC-01…UC-07
  lengkap lulus, 0 exception runtime; Firefox headless gagal render lingkungan;
  Safari tidak tersedia — Firefox/Safari belum diverifikasi), NFR-13
  (instalasi mesin bersih belum dijalankan), NFR-02 (`APP_DEBUG=false` di
  produksi), performa pada MySQL/web server produksi aktual.

## Pekerjaan tersisa

Tidak ada pekerjaan fitur yang tersisa. Sisa verifikasi manual non-blokir
(detail di `TESTING-REPORT.md` §7):

1. Jalankan UC-01…UC-07 pada Firefox dan Safari versi stabil terbaru
   (NFR-12; Chrome 159 dan Edge 159 sudah lulus lengkap).
2. Ikuti README pada mesin bersih (PHP 8.3+, Composer, Node, MySQL) untuk
   membuktikan NFR-13.
3. Ukur ulang performa pada MySQL/web server produksi aktual, dengan aset
   statis + OPcache (NFR-18) dan `APP_DEBUG=false` (NFR-02).

## Catatan teknis terbuka (ringkas)

Detail lengkap ada pada bagian "Catatan / Technical Debt" tiap fase di
`PHASE.md`. Yang masih relevan:

- N-20: penutupan lowongan otomatis bergantung pada scheduler
  (`php artisan schedule:run`); kueri publik tetap menyaring deadline.
- N-29: penonaktifan akun tidak mencabut sesi Sanctum yang sudah ada; akses
  terhenti oleh middleware `active` (401).
- N-31: keputusan verifikasi ADV-02 belum memakai row lock (last write wins).
- N-33 / N-34: pembentukan slug unik kategori (CAT-02/03) dan pemeriksaan
  kategori terpakai sebelum hapus (CAT-04) belum memakai transaksi/row lock.
- N-36: opsi filter perusahaan/lowongan pada UI-17 diakumulasi dari halaman
  yang pernah dimuat (tidak ada endpoint opsi di SRS).
- N-37: **ditutup Phase 16** — semua halaman Admin di-lazy-load; bundle utama
  461,88 kB (gzip 118,66 kB), `AdminStatisticsPage` 209,85 kB terpisah,
  peringatan Vite > 500 kB hilang.
- N-38: `backend/storage/fonts` ada dan dapat ditulis untuk DomPDF; sudah
  dicatat di checklist deploy/QA. Sertakan pemeriksaan izin tulis saat deploy.
- N-39: **ditutup Phase 16** — NFR-18 diukur ulang dengan aset statis + OPcache:
  muat dingin pertama 835 ms, hangat 606–678 ms, API statistik 101 ms.
  Deployment produksi wajib menyajikan `frontend/dist/assets` langsung dari
  web server dan mengaktifkan OPcache; tanpa itu muat dingin dapat > 3 dtk
  (4,09 dtk pada server uji tanpa keduanya).
- N-40: sisa verifikasi manual: NFR-12 UC-01…UC-07 di Firefox dan Safari
  (Chrome 159 dan Edge 159 sudah lulus), NFR-13 instalasi mesin bersih,
  pengukuran performa pada MySQL/web server produksi aktual, dan
  `APP_DEBUG=false` di produksi (NFR-02). NFR-07, NFR-10, dan NFR-18 sudah
  ditutup pada tindak lanjut Phase 16.
- N-14 dan N-27 sudah ditutup pada Phase 12; N-17 ditutup pada Phase 15.

## Verifikasi ulang cepat

```bash
# Backend (PHP 8.4)
cd backend
php artisan test --compact          # 194 test, 1855 assertion
php vendor/bin/pint --dirty --format agent
php artisan route:list --path=api

# Frontend
cd frontend
npx vitest run                      # 205 test, 27 file
npx tsc --noEmit
npm run build
```
