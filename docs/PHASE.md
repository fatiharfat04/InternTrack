# InternTrack — Dokumentasi Pengembangan per Fase

Dokumen ini menggabungkan seluruh catatan pengembangan per fase (Phase 0–16)
proyek InternTrack sesuai **SRS_InternTrack_v0.7.docx**. Setiap fase memuat
tujuan, analisis dan keputusan, kontrak API, daftar file, hasil pengujian,
acceptance criteria, serta catatan utang teknis. Isi tiap fase dipertahankan
seperti saat fase tersebut diselesaikan.

- Ringkasan kemajuan pengembangan dan persentase: [`PROGRESS.md`](PROGRESS.md)
- Referensi skema & kamus data: [`DATABASE.md`](DATABASE.md)
- Laporan pengujian & QA: [`TESTING-REPORT.md`](TESTING-REPORT.md)

## Daftar Isi

- [PHASE 0 — PROJECT AUDIT REPORT](#phase-0)
- [PHASE 1 — SYSTEM ARCHITECTURE & TECHNICAL DESIGN](#phase-1)
- [PHASE 2 — PROJECT SETUP](#phase-2)
- [PHASE 3 — DATABASE DESIGN & IMPLEMENTATION](#phase-3)
- [PHASE 4 — AUTHENTICATION & ACCOUNT](#phase-4)
- [PHASE 5 — PROFIL STUDENT & PROFIL/VERIFIKASI PERUSAHAAN](#phase-5)
- [PHASE 6 — LOWONGAN PUBLIK & PENGAJUAN LAMARAN](#phase-6)
- [PHASE 7 — MANAJEMEN LOWONGAN COMPANY & PENUTUPAN OTOMATIS](#phase-7)
- [PHASE 8 — RIWAYAT, PEMBATALAN LAMARAN & JADWAL WAWANCARA STUDENT](#phase-8)
- [PHASE 9 — MANAJEMEN PELAMAR COMPANY, STATUS SELEKSI & PENJADWALAN WAWANCARA](#phase-9)
- [PHASE 10 — NOTIFIKASI DALAM APLIKASI (UI-20, NTF-01, NTF-02)](#phase-10)
- [PHASE 11 — MANAJEMEN PENGGUNA ADMIN (UI-14, FR-21)](#phase-11)
- [PHASE 12 — VERIFIKASI PERUSAHAAN ADMIN (UI-15, FR-22)](#phase-12)
- [PHASE 13 — MANAJEMEN KATEGORI ADMIN (UI-16, FR-23)](#phase-13)
- [PHASE 14 — PEMANTAUAN LOWONGAN DAN LAMARAN ADMIN (UI-17, FR-24, FR-26)](#phase-14)
- [PHASE 15 — STATISTIK PLATFORM & EKSPOR PDF ADMIN (UI-18, FR-25, FR-29)](#phase-15)
- [PHASE 16 — PENGUJIAN & QA (UI-19, NFR-03/08/11/15–18)](#phase-16)

---

<a id="phase-0"></a>

## PHASE 0 — PROJECT AUDIT REPORT
**Proyek:** InternTrack — Internship Management & Recruitment Platform
**Acuan:** SRS_InternTrack_v0.7.docx (Version 0.7, Draft, 15 Desember 2026)
**Tanggal audit:** 15 Desember 2026
**Status fase:** Laporan selesai — menunggu persetujuan sebelum Phase 1

---

### 1. Ringkasan Eksekutif

| Aspek | Kondisi Aktual | Kesiapan |
|---|---|---|
| Backend Laravel 13 | **Belum ada sama sekali** (tidak ada folder backend, `composer.json`, migration, controller, route, maupun model) | 0% |
| REST API | **Belum ada** (0 dari ±60 endpoint AUTH/ACC/EDU/JOB/APP/INT/CMP/VER/CJOB/APL/STS/ADU/ADV/CAT/MON/STA/NTF) | 0% |
| Database MySQL | Server MySQL 8.4.3 terpasang di Laragon tetapi **tidak sedang berjalan**; belum ada database/tabel InternTrack | 0% |
| Frontend React + TypeScript + Vite | **Ada dan lengkap secara tampilan** (12.953 baris TS/TSX/CSS, 21 modul halaman) | ±85% visual, 0% integrasi API |
| Autentikasi & keamanan | Simulasi murni di browser: password **plaintext** di `localStorage`, tanpa Sanctum/CSRF/rate limit | 0% |
| Penegakan BR-01 … BR-11 | Hanya di sisi klien (dan sebagian tidak lengkap); backend belum ada | 0% (server) |
| Upload/penyimpanan CV | Tidak ada berkas nyata; hanya metadata (`cvFilename`, `cvSizeLabel`) di objek mock | 0% |
| Notifikasi | Struktur berbeda dari skema SRS (`userId`, `isRead`, `title`, `description`, `targetRoute`) | 30% (UI siap) |
| Ekspor PDF | Memakai **jsPDF di browser**, bukan DomPDF di server | 30% (UI siap) |
| Pengujian | Tidak ada Vitest/RTL/PHPUnit, tidak ada file test | 0% |
| Git | Folder **bukan repository Git** | 0% |
| Dokumentasi | README masih README bawaan AI Studio (menyebut Gemini API) | 10% |

**Kesimpulan:** yang tersedia adalah **prototipe frontend demo berbasis data dummy + localStorage**. Prototipe ini sangat berharga sebagai sumber kebenaran visual (UI-01 … UI-21 hampir seluruhnya sudah berbentuk), tetapi **belum ada satu pun komponen backend, database, atau keamanan** yang disyaratkan SRS v0.7. Pekerjaan utama proyek ini adalah: (1) membangun backend Laravel + MySQL sesuai SRS, (2) mengubah demo menjadi SPA React Router yang memanggil API, (3) menegakkan seluruh BR di server, (4) menambah pengujian dan dokumentasi.

---

### 2. Metode dan Cakupan Audit

#### 2.1 Yang dibaca
- SRS v0.7 lengkap: Bab 1–9 (1.762 baris hasil ekstraksi teks), termasuk FR-01…FR-29, BR-01…BR-11, UC-01…UC-07, matriks hak akses, UI-01…UI-21, NFR-01…NFR-30, arsitektur & spesifikasi API Bab 6, ERD & kamus data Bab 7, matriks keterlacakan Bab 8, keputusan O-01…O-08.
- Seluruh berkas frontend: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.env.example`, `metadata.json`, `README.md`, `src/App.tsx`, `src/types/interntrack.ts`, `src/utils/businessRules.ts`, `src/data/mockDatabase.ts` (691 baris), 2 layout, 8 komponen UI, dan seluruh halaman Student/Company/Admin/Public/Shared.

#### 2.2 Yang diperiksa pada lingkungan
| Komponen | Hasil |
|---|---|
| PHP CLI | 8.4.12 (memenuhi syarat PHP 8.3+) |
| Ekstensi PHP | `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd`, `zip`, `curl`, `dom` → semua OK |
| Composer | 2.11.3 |
| Node.js | v22.14.0 |
| npm | tersedia |
| Laravel 13 | Tersedia di Packagist/GitHub (rilis terbaru teramati: **v13.46.0**) |
| MySQL | Binari 8.4.3 ada di `C:\laragon\bin\mysql\mysql-8.4.3-winx64`; koneksi `127.0.0.1:3306` **ditolak** (server belum dijalankan) |
| `node_modules` | Tidak ada (dependency belum di-install) |
| Git | Tidak ada folder `.git` |

---

### 3. Struktur Proyek Aktual

```
C:\laragon\www\InternTrack\
├─ SRS_InternTrack_v0.7.docx
└─ frontend-interntrack\           ← hanya ini yang ada (demo AI Studio)
   ├─ .env.example                 (berisi GEMINI_API_KEY — tidak relevan)
   ├─ .gitignore
   ├─ bun.lock
   ├─ index.html
   ├─ metadata.json                (metadata AI Studio)
   ├─ package.json
   ├─ README.md                    (README AI Studio)
   ├─ tsconfig.json
   ├─ vite.config.ts
   └─ src\
      ├─ App.tsx                   (1.332 baris — "god component": state, router, business logic)
      ├─ main.tsx
      ├─ index.css                 (design token warna)
      ├─ types\interntrack.ts
      ├─ utils\businessRules.ts    (414 baris — aturan bisnis versi klien + jsPDF)
      ├─ data\mockDatabase.ts      (691 baris data dummy)
      ├─ components\layout\        (PublicLayout, DashboardLayout)
      ├─ components\ui\            (Toast, Modal, Pagination, StatusBadge, StatCard, ChartCard, ApplicationTimeline, EmptyState)
      └─ pages\
         ├─ public\   (PublicJobsPage, JobDetailPage)
         ├─ auth\     (AuthPages)
         ├─ student\  (StudentDashboard, EducationalProfilePage, MyApplicationsPage, InterviewSchedulePage)
         ├─ company\  (CompanyDashboard, CompanyProfilePage, CompanyJobsPage, CompanyApplicantsPage, CompanyCalendarPage)
         ├─ admin\    (AdminDashboard, AdminUsersPage, AdminCompaniesPage, AdminCategoriesPage, AdminMonitoringPage, AdminStatisticsPage)
         └─ shared\   (AccountProfilePage, NotificationsPage, ErrorPages)
```

**Temuan struktural penting**
1. Tidak ada pemisahan backend/frontend karena backend belum dibuat.
2. Tidak ada `react-router-dom`. "Routing" adalah state `AppRoute` di memori (`App.tsx` baris 114–214). Akibatnya URL tidak berubah, deep link/refresh tidak bekerja, dan "kembali ke lowongan yang sama setelah login" (FR-09/UI-21) hanya bertahan selama tab tidak di-refresh.
3. Semua data aplikasi disimpan di `localStorage` (`interntrack_db_v1`, `interntrack_current_user_v1`) — bertentangan langsung dengan larangan penyimpanan token/state autentikasi di klien dan dengan A-07 (data wajib dari API).
4. Tidak ada lapisan `services/api` terpusat.

---

### 4. Inventaris Fitur Frontend (UI-01 … UI-21)

| UI | Halaman SRS | Implementasi aktual | Status visual | Catatan gap |
|---|---|---|---|---|
| UI-01 | Registrasi | `auth/AuthPages.tsx` (`RegisterPage`) | Ada | Validasi hanya klien; role hanya student/company (benar), tetapi tidak ada API; belum ada penanganan 422 per-field |
| UI-02 | Login | `AuthPages.tsx` (`LoginPage`) | Ada | Membandingkan password plaintext; belum ada pesan umum anti-enumerasi, belum ada 429 |
| UI-03 | Dashboard per role | `StudentDashboard`, `CompanyDashboard`, `AdminDashboard` | Ada | Data dari mock, bukan agregasi API |
| UI-04 | Profil & ubah password | `shared/AccountProfilePage.tsx` | Ada | Hanya nama + password; **email tidak dapat diubah** (ACC-01 mewajibkan `name,email`) |
| UI-05 | Profil pendidikan | `student/EducationalProfilePage.tsx` | Ada | Kondisional jenjang/status sudah bagus; **telepon diwajibkan** padahal SRS menyatakan opsional; belum ada validasi rentang periode per jenjang di server |
| UI-06 | Daftar lowongan publik | `public/PublicJobsPage.tsx` | Ada | Filter bekerja di klien; page size hardcode 4; **filter workMode & compensation tidak ada di SRS**; belum ada paginasi server |
| UI-07 | Detail lowongan + form lamaran | `public/JobDetailPage.tsx` | Ada | Upload CV hanya memilih nama berkas, tidak mengunggah; ada field **portfolioUrl & coverLetter yang tidak ada di SRS** |
| UI-08 | Riwayat lamaran, timeline, batal | `student/MyApplicationsPage.tsx` | Ada | Timeline dari mock; pembatalan tidak memanggil API; belum ada konfirmasi berbasis status akhir di server |
| UI-09 | Jadwal wawancara | `student/InterviewSchedulePage.tsx` | Ada | Kalender + detail; memakai field `date`+`time` terpisah, SRS memakai `scheduled_at` |
| UI-10 | Profil perusahaan + verifikasi | `company/CompanyProfilePage.tsx` | Ada | **Mewajibkan website, WhatsApp, Gmail** untuk pengajuan; SRS hanya mewajibkan `name, description, address` |
| UI-11 | Daftar & form lowongan | `company/CompanyJobsPage.tsx` | Ada | Form memuat **workMode, compensationType, allowanceAmount** (tidak ada di skema SRS); gerbang Approved sudah ada (klien) |
| UI-12 | Daftar pelamar + detail | `company/CompanyApplicantsPage.tsx` | Ada | Menampilkan profil + tombol CV; CV tidak nyata |
| UI-13 | Ubah status + jadwal wawancara | `company/CompanyApplicantsPage.tsx` (modal) | Ada | Matriks transisi klien benar; guard `Shortlisted/Interview` ada; belum ada transaksi & history server |
| UI-14 | Manajemen pengguna | `admin/AdminUsersPage.tsx` | Ada | **Hapus pengguna tanpa cek lowongan/lamaran** (melanggar O-01/FR-21) |
| UI-15 | Verifikasi perusahaan | `admin/AdminCompaniesPage.tsx` | Ada | Approve/reject + alasan ada; belum ada filter "Pending yang sudah submitted_at" |
| UI-16 | Manajemen kategori | `admin/AdminCategoriesPage.tsx` | Ada | Guard "kategori terpakai" ada di klien |
| UI-17 | Monitoring lowongan & lamaran | `admin/AdminMonitoringPage.tsx` | Ada | Read-only secara UI; tidak menampilkan CV (benar) |
| UI-18 | Statistik + ekspor PDF | `admin/AdminStatisticsPage.tsx` + `ChartCard` | Ada | Chart.js benar; **PDF dibuat jsPDF di browser**, bukan DomPDF server |
| UI-19 | Halaman galat 403/404/419/429/500 | `shared/ErrorPages.tsx` | Ada | Lengkap 5 kode; dipicu manual dari state, belum dari respons HTTP nyata |
| UI-20 | Notifikasi | `shared/NotificationsPage.tsx` | Ada | Model notifikasi berbeda dari skema SRS |
| UI-21 | Ajakan login/register saat "Lamar" | di dalam `App.tsx` (`pendingJobId`) | Ada | Hanya in-memory; hilang saat refresh |
| — | **Halaman tambahan di luar SRS** | `company/CompanyCalendarPage.tsx` | Ada | Kalender wawancara Company **tidak tercantum di daftar UI SRS**; perlu keputusan |

**Kesimpulan UI:** seluruh 21 halaman SRS sudah memiliki representasi visual. Ini aset terbesar proyek dan harus dipertahankan gaya visualnya (palet krem–sage–navy, tipografi Plus Jakarta Sans, komponen kartu/badge/timeline). Yang harus diganti adalah **sumber data dan lapisan logikanya**, bukan desainnya.

---

### 5. Gap Analysis per Dimensi

#### 5.1 Arsitektur
| SRS | Aktual | Gap |
|---|---|---|
| React SPA → Laravel REST API → MySQL | React SPA → objek mock di `localStorage` | Tidak ada API dan DB |
| Vite proxy `/api` & `/sanctum` | Tidak ada konfigurasi proxy | Harus ditambah |
| Business logic di server | Semua di `App.tsx`/`businessRules.ts` | Harus dipindah & diduplikasi ke server, klien hanya untuk UX |

#### 5.2 Autentikasi & Keamanan (Bab 6, NFR-19…NFR-26)
| Ketentuan | Aktual | Gap |
|---|---|---|
| Sanctum stateful SPA, cookie session, XSRF-TOKEN | Tidak ada | Seluruh alur AUTH-00…AUTH-04 harus dibangun |
| Tidak ada token di `localStorage` | **ID user & seluruh "database" disimpan di `localStorage`** | Harus dihapus total |
| Password di-hash | Password plaintext (`user.password === password`) | Kritis |
| CSRF pada POST/PUT/PATCH/DELETE | Tidak ada | Kritis |
| Akun `is_active=false` tidak bisa login | Dicek di klien | Harus di server (middleware) |
| Admin hanya via seeder | Mock user admin ada di data dummy | Harus seeder |
| Rate limit login 5/menit (NFR-25) | Tidak ada | Harus `RateLimiter` |
| Otorisasi role + kepemilikan di server | Hanya guard rute di klien | Kritis |
| CV privat, validasi PDF ≤2 MB | Metadata saja | Kritis |

#### 5.3 Database (Bab 4.9 & Bab 7)
Belum ada database. Model data demo **menyimpang** dari kamus data:

| Entitas | Skema SRS | Model demo | Tindakan |
|---|---|---|---|
| users | id, name, email, password, role, is_active, remember_token | + `avatarUrl`; password plaintext | Buang `avatarUrl`, hash password |
| student_profiles | id, user_id, education_level(status kode), education_status, institution, major, student_number, current_term, graduation_year, grade_average, phone | `educationLevel` label ('SMA/MA'), `educationStatus` label, `currentPeriod` string, `gradeOrGpa` string | Ubah ke kode enum + tipe numerik; mapping label di UI |
| companies | id, user_id, name, description, address, website, status, rejection_reason, submitted_at | + `whatsappNumber`, `contactEmail`, `logoInitials`, `verifiedAt`, `submittedForReview` | Hapus kolom di luar SRS; `submitted_at` menggantikan `submittedForReview` |
| jobs | id, company_id, category_id, title, description, requirements, location, quota, duration_months, deadline, status | + `workMode`, `compensationType`, `allowanceAmount` | Hapus 3 kolom di luar SRS |
| applications | id, job_id, student_id (FK `student_profiles.id`), cv_path, status, applied_at | `studentUserId` (FK ke users), + `cvFilename`, `cvSizeLabel`, `cvSummary`, `portfolioUrl`, `coverLetter` | Ubah relasi ke `student_profiles.id`; buang kolom tambahan |
| application_status_histories | id, application_id, old_status, new_status, changed_by (FK users), changed_at | + `note`, `changedByRole`, `changedByName` | Perlu keputusan (lihat Q-3) |
| interviews | id, application_id, scheduled_at DATETIME, location, notes | `date` + `time` terpisah | Gabung ke `scheduled_at` |
| notifications | id UUID, type, notifiable_type, notifiable_id, data, read_at | `id` string, `userId`, `title`, `description`, `isRead`, `targetRoute` | Pakai notifikasi Laravel (polymorphic) |

Struktur folder/berkas SRS lain yang belum ada: migration, model, factory, seeder (Admin + kategori), Form Request, Policy, API Resource, service transaksi status.

#### 5.4 Business Rules (BR-01 … BR-11)
| BR | Di klien? | Di server? | Catatan |
|---|---|---|---|
| BR-01 role admin ditolak | Ya (UI hanya 2 pilihan) | Tidak | Mass assignment harus dijaga |
| BR-02 publish hanya Approved | Ya | Tidak | |
| BR-03 hanya lowongan Published | Ya | Tidak | |
| BR-04 deadline | Ya, tetapi memakai `TODAY_ISO = '2026-12-08'` hardcoded | Tidak | Harus `now()` zona Asia/Jakarta, D-05 (s.d. 23:59) |
| BR-05 satu lamaran per job | Ya (cek array) | Tidak | Butuh `UNIQUE(job_id, student_id)` |
| BR-06 kepemilikan lowongan | Ya (via data terfilter) | Tidak | |
| BR-07 lamaran pada lowongan sendiri | Ya | Tidak | |
| BR-08 lamaran milik sendiri | Ya | Tidak | |
| BR-09 history tiap perubahan | Ya (in-memory, bukan transaksi) | Tidak | Butuh DB transaction |
| BR-10 Student tidak ubah status | Ya (UI tidak menyediakan) | Tidak | Butuh Policy + route terpisah |
| BR-11 profil pendidikan lengkap | Ya, **dengan syarat telepon yang salah** | Tidak | Perbaiki definisi lengkap sesuai FR-06 |

#### 5.5 API
Tidak ada satu pun endpoint. Seluruh kelompok AUTH, ACC, EDU, JOB/CAT, APP, INT, CMP, VER, CJOB, APL, STS, ADU, ADV, CAT, MON, STA, NTF harus dibuat, termasuk format respons `{data, meta, links}` dan galat `{message, errors}`.

#### 5.6 Non-Functional
| NFR | Gap utama |
|---|---|
| NFR-02 | Belum ada penanganan galat HTTP nyata (419/429/500 hanya simulasi tombol) |
| NFR-03 | Belum ada halaman 503/maintenance |
| NFR-04 | Belum ada transaksi DB |
| NFR-05 | Belum ada FK/unique constraint |
| NFR-06 | Validasi hanya klien |
| NFR-08 | Responsif sudah baik (breakpoint sm/md/lg, `overflow-x-hidden`) → perlu uji 360/768/1280 |
| NFR-11 | Kontras perlu diukur (kandidat: teks `#59616B` di `#F0E9D2`) |
| NFR-13 | README belum memuat instalasi backend/DB |
| NFR-15…18 | Belum ada dataset uji 1.000 lowongan/5.000 lamaran maupun pengukuran |
| NFR-19…26 | Lihat 5.2 |
| NFR-27 | Bahasa Indonesia konsisten (baik) |
| NFR-29 | `tsconfig.json` **tidak** memakai `"strict": true`; belum ada ESLint/Pint |
| NFR-30 | Tidak ada test otomatis |

#### 5.7 Dependency & konfigurasi
- `package.json` memuat dependensi di luar SRS: `@google/genai`, `express`, `dotenv`, `motion`, `jspdf`, `@types/express`; juga `bun.lock` sementara tooling yang disyaratkan npm.
- `jspdf` akan digantikan DomPDF server (FR-29). `express` tidak dipakai. `motion` boleh dipertahankan hanya jika benar-benar dipakai untuk animasi (perlu evaluasi; bukan dependency SRS).
- `lucide-react` dipakai masif untuk ikon — bukan dependency SRS, tetapi murni presentasi. Perlu keputusan (Q-5).
- `.env.example` berisi `GEMINI_API_KEY`; `metadata.json` metadata AI Studio → harus dibersihkan.
- `tsconfig.json` belum `strict`, belum ada `vitest`/RTL.

---

### 6. Ketidakkonsistenan SRS yang Harus Diklarifikasi (tidak diputuskan sendiri)

| # | Temuan | Dampak |
|---|---|---|
| I-1 | **Telepon** disebut opsional (FR-06 & Tabel 14) tetapi demo mewajibkannya untuk melamar | Definisi BR-11 berubah jika diikuti demo |
| I-2 | **Pengajuan verifikasi** hanya butuh `name, description, address` (VER-01), demo menambah website/WhatsApp/Gmail yang tidak ada di skema | Kolom di luar SRS |
| I-3 | Form lowongan SRS: title, description, requirements, category, location, quota, duration, deadline. Demo menambah work mode, paid/unpaid, nominal tunjangan | Kolom & filter di luar SRS |
| I-4 | Lamaran SRS hanya menyimpan `cv_path`. Demo menyimpan cover letter, portfolio URL, ringkasan CV | Fitur di luar SRS |
| I-5 | `application_status_histories` SRS tidak punya kolom `note`, tetapi UI demo menampilkan catatan alasan perubahan status | Perlu keputusan menambah kolom atau menghapus fitur catatan |
| I-6 | SRS tidak mencantumkan halaman **Kalender Wawancara Company** (UI-13 hanya "form jadwal"), demo memilikinya | Halaman di luar daftar UI |
| I-7 | Navbar Student SRS: "Profil (pendidikan dan password)" satu menu; demo memisah "Profil Pendidikan" dan "Profil Akun" | Perbedaan informasi arsitektur (kecil) |
| I-8 | Label status di SRS berupa kode enum (`sma`, `studying`, `pending`, `submitted`) sedangkan demo memakai label tampilan | Perlu lapisan mapping; bukan konflik, tetapi harus konsisten |
| I-9 | `student_profiles` ON DELETE CASCADE dari users **dan** RESTRICT bila punya lamaran (O-01) | Cascade tidak boleh diandalkan; penghapusan harus dicek di aplikasi lebih dulu, lalu hapus profil/anak secara eksplisit |
| I-10 | O-08 pada SRS masih terbuka ("instruksi revisi terpotong") | Tidak ada requirement tambahan yang boleh diasumsikan |
| I-11 | SRS menyebut halaman 503 (NFR-03) tetapi UI-19 hanya mendaftar 403/404/419/429/500 | Perlu keputusan apakah 503 ditambahkan ke SPA |

---

### 7. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Demo dianggap "sudah jadi" karena tampilan lengkap | Pekerjaan backend (±60 endpoint + 9 tabel + seluruh BR) terlewat | Milestone berbasis FR/BR/API, bukan tampilan |
| Menyalin model data demo ke DB | Skema menyimpang dari Bab 7; sulit dikembalikan | Migration diturunkan langsung dari kamus data, bukan dari `types/interntrack.ts` |
| Refactor besar sekaligus di `App.tsx` | Regresi visual & kehilangan progres | Pecah bertahap: API client → auth → per modul; visual dipertahankan |
| Aturan bisnis ganda (klien & server) tidak sinkron | Bug otorisasi | Server = sumber kebenaran; klien hanya cermin untuk UX; uji BR di PHPUnit |
| CV/berkas tanpa storage privat | Kebocoran data pribadi | Disk privat + route terotorisasi + uji Admin ditolak |
| Waktu habis sebelum testing & dokumentasi | Tidak memenuhi NFR-30/NFR-13 | Testing menyertai tiap fase, bukan di akhir |
| Tidak ada Git | Tidak ada riwayat/rollback | Inisialisasi repo pada Phase 2 |

---

### 8. Aset yang Dapat Digunakan Ulang

**Pertahankan (dengan penyesuaian tipis)**
- Seluruh sistem visual: `index.css` (token warna), `PublicLayout`, `DashboardLayout`, `Toast`, `Modal`, `Pagination`, `StatusBadge`, `StatCard`, `ChartCard`, `ApplicationTimeline`, `EmptyState`.
- Struktur halaman per role (21 halaman) sebagai basis React Router.
- Logika UX yang sudah benar: matriks transisi (`getAllowedNextStatuses`), guard jadwal (`canScheduleInterview`), evaluasi kelengkapan profil (perlu koreksi telepon), kondisi form pendidikan per jenjang, format tanggal Indonesia.
- `Chart.js` untuk grafik statistik (sesuai SRS).
- Aset gambar `src/assets/images` (boleh dipakai ulang; bukan data dummy).

**Harus ditulis ulang / dipindahkan ke server**
- `App.tsx` (state global + "router" + seluruh handler bisnis) → dipecah menjadi context auth, route guard, dan service API.
- `data/mockDatabase.ts` → dihapus dari alur final, diganti seeder/factory backend.
- `utils/businessRules.ts` → dipindah ke Service/Policy/Form Request backend; sisakan helper presentasi (format tanggal, label status).
- `exportPlatformStatisticsPDF` (jsPDF) → diganti endpoint DomPDF `STA-02`.
- Model tipe `types/interntrack.ts` → diselaraskan dengan API Resource.

---

### 9. Rekomendasi Urutan Implementasi

Urutan mengikuti fase pada master prompt, dengan penekanan bahwa **backend harus ada sebelum integrasi**:

1. **Fase 1 — Arsitektur & desain teknis** (folder, auth flow, matriks otorisasi, strategi CV/notifikasi/PDF/testing). *Butuh jawaban atas Q-1…Q-7.*
2. **Fase 2 — Setup**: inisialisasi Git, Laravel 13 di `backend/`, React+Vite+Tailwind di `frontend/` (hasil refactor demo), MySQL `interntrack`, Sanctum, proxy Vite, README awal.
3. **Fase 3 — Database**: 9 migration + model + relasi + enum + seeder Admin/kategori + factory.
4. **Fase 4 — Auth & akun** (FR-01…05, AUTH-00…04, ACC-01…02) + halaman auth.
5. **Fase 5 — Lowongan publik** (FR-07…09, JOB-01…02, CAT-00).
6. **Fase 6 — Modul Student** (FR-06, 10–13, 27; EDU, APP-01…05, INT-01).
7. **Fase 7 — Modul Company** (FR-14–20; CMP, VER, CJOB, APL, STS, INT-02…03).
8. **Fase 8 — Modul Admin** (FR-21–26, 29; ADU, ADV, CAT, MON, STA).
9. **Fase 9 — Notifikasi** (FR-28; NTF-01…02, polymorphic).
10. **Fase 10 — Integrasi penuh frontend** (hapus semua data dummy, state loading/empty/error, paginasi server, deep link).
11. **Fase 11 — Pengujian** (PHPUnit per BR + transisi + lintas role; Vitest/RTL; uji manual NFR).
12. **Fase 12 — Dokumentasi** (README, API, DB, user manual 3 role, laporan uji).
13. **Fase 13 — Audit akhir & completion report**.

---

### 10. Pertanyaan Terbuka (butuh keputusan Anda sebelum Phase 1)

- **Q-1 (field di luar SRS):** Hapus `workMode`, `compensationType`, `allowanceAmount` (lowongan), `whatsappNumber`, `contactEmail`, `logoInitials`, `verifiedAt` (perusahaan), `portfolioUrl`, `coverLetter`, `cvSummary`, `cvFilename`, `cvSizeLabel` (lamaran), `avatarUrl` (user) agar skema 100% sesuai Bab 7? **Rekomendasi: ya, hapus** (SRS melarang fitur di luar cakupan tanpa persetujuan).
- **Q-2 (profil pendidikan):** Ikuti SRS bahwa **telepon opsional** dan kelengkapan = jenjang + status + institusi + jurusan + (periode berjalan | tahun lulus)? **Rekomendasi: ya.**
- **Q-3 (catatan riwayat status):** SRS tidak punya kolom `note`. Pilih: (a) hapus catatan dari UI, atau (b) tambah kolom `note` nullable pada `application_status_histories` (penyimpangan kecil dari kamus data). **Rekomendasi: (b)** agar alasan penolakan/penjadwalan tetap informatif — perlu persetujuan eksplisit.
- **Q-4 (kalender Company):** Pertahankan `CompanyCalendarPage` sebagai halaman tambahan atau hapus dan cukupkan penjadwalan lewat UI-13 seperti SRS? **Rekomendasi: pertahankan sebagai tampilan read-only di dalam modul Pelamar**, tanpa menambah endpoint baru.
- **Q-5 (dependency):** Bolehkah tetap memakai `lucide-react` (ikon) dan `motion` (animasi) sebagai pustaka presentasi? `@google/genai`, `express`, `dotenv`, `jspdf`, `bun.lock` akan dihapus.
- **Q-6 (penamaan folder):** (a) pertahankan `frontend-interntrack` dan tambah `backend/`, atau (b) rapikan menjadi `frontend/` + `backend/`? **Rekomendasi: (b)** dengan demo lama disalin ke `docs/reference/` bila perlu.
- **Q-7 (O-08):** Mohon kirimkan sisa instruksi revisi yang terpotong pada SRS (bagian 11) agar tidak ada kebutuhan yang terlewat.

---

### 11. Status Fase

| Item | Status |
|---|---|
| Membaca SRS v0.7 | Selesai |
| Audit struktur & frontend | Selesai |
| Audit lingkungan (PHP/Composer/Node/MySQL) | Selesai |
| Gap analysis FR/BR/API/UI/DB/NFR | Selesai |
| Rekomendasi urutan implementasi | Selesai |
| Perubahan kode | **Tidak ada** (sesuai aturan Phase 0) |

**Menunggu persetujuan Anda untuk melanjutkan ke Phase 1.**

---

<a id="phase-1"></a>

## PHASE 1 — SYSTEM ARCHITECTURE & TECHNICAL DESIGN
**Proyek:** InternTrack
**Acuan:** SRS_InternTrack_v0.7 + keputusan pemilik proyek (15 Desember 2026)
**Status:** Desain — menunggu persetujuan sebelum Phase 2 (Project Setup)

---

### 0. Keputusan yang Sudah Dikunci (hasil Phase 0)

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

### 1. Arsitektur Sistem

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

### 2. Struktur Folder Target

#### 2.1 Root repositori
```
InternTrack/
├─ backend/                      # Laravel 13
├─ frontend/                     # React + TypeScript + Vite
├─ docs/
│  ├─ PHASE.md
│  ├─ PROGRESS.md
│  ├─ API.md                     # dibuat pada Phase 12 (diisi bertahap)
│  ├─ DATABASE.md
│  ├─ TESTING-REPORT.md
│  └─ reference/frontend-demo/   # salinan demo lama (arsip visual)
├─ .gitignore
└─ README.md
```

#### 2.2 Backend (Laravel 13, slim skeleton)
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

#### 2.3 Frontend (React 19 + TS + Vite)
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

### 3. Alur Autentikasi (Sanctum Stateful SPA)

#### 3.1 Bootstrap & login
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

#### 3.2 Penanganan status HTTP di klien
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

#### 3.3 Redirect pasca-login (FR-09 / UI-21)
`/login?redirect=/jobs/{id}?apply=1` → setelah sukses, jika user Student dan `redirect` valid internal, kembali ke URL tersebut dan buka form lamaran. Guard hanya menerima path relatif (mencegah open redirect).

---

### 4. Kontrak Respons API

#### 4.1 Sukses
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

#### 4.2 Galat
```json
{ "message": "Pesan berbahasa Indonesia.", "errors": { "cv": ["Berkas CV harus berupa PDF."] } }
```
`errors` hanya pada 422. 500 tidak pernah memuat stack trace (APP_DEBUG=false).

#### 4.3 Representasi enum
API mengirim **kode** (`published`, `submitted`, `studying`, `sma`), frontend memetakan ke label Indonesia (`Published`, `Submitted`, `Sedang menempuh`, `SMA/MA`). Tidak ada label yang disimpan di database.

#### 4.4 Tanggal & waktu
- Timestamp disimpan di database dalam **UTC**; tampilan diformat ke `Asia/Jakarta` (T-14).
- `jobs.deadline`: `YYYY-MM-DD`, berlaku sampai 23:59:59 WIB (D-05).
- `interviews.scheduled_at`: ISO-8601 dengan offset (`2027-01-10T09:00:00+07:00`).
- Frontend memformat lewat `Intl.DateTimeFormat('id-ID')` dengan zona `Asia/Jakarta`.

#### 4.5 Paginasi
Default 10 item (lowongan publik, lamaran, pelamar, pengguna, kategori, notifikasi). Parameter `page`; filter tambahan per endpoint. Semua daftar panjang wajib berpaginasi di server.

---

### 5. Matriks Otorisasi Rinci (server-side)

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

### 6. Strategi Domain & Aturan Bisnis

#### 6.1 Siklus lamaran (satu tempat: `ApplicationStatusService`)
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

#### 6.2 Penjadwalan wawancara (`InterviewService`)
- Syarat: lamaran pada job milik Company, status `shortlisted` atau `interview`, `scheduled_at > now()`.
- Jika `shortlisted`: dalam satu transaksi → insert interview → status `interview` + history (`shortlisted → interview`) → notifikasi `InterviewScheduled`.
- Jika `interview`: insert interview + notifikasi `InterviewScheduled` (tanpa perubahan status).
- Update jadwal: hanya bila status lamaran `interview`; validasi waktu masa depan; notifikasi `InterviewUpdated`.
- Jumlah jadwal per lamaran tidak dibatasi (O-05). Pembatalan tidak ada.

#### 6.3 Lowongan
- Create → `draft` (status tidak diterima dari payload).
- Publish: `draft` + company `approved` + `deadline >= today` → `published`.
- Close: `published` → `closed`; `closed` tidak dapat dibuka kembali (O-07).
- Edit: diperbolehkan pemilik pada status apa pun, **tanpa** mengubah `status`.
- Delete: hanya bila tidak punya lamaran; jika ada → 409 ("tutup lowongan").
- Auto-close: command harian `jobs:close-expired` + filter kueri publik (`status=published AND deadline >= today`) sehingga daftar tetap benar walau scheduler mati (D-04).
- Kuota hanya informasi; tidak membatasi lamaran.

#### 6.4 Profil & verifikasi perusahaan
- Registrasi Company → `companies.status = pending`, `submitted_at = null`.
- Ajukan verifikasi: wajib `name`, `description`, `address` terisi; ditolak bila `approved` atau `submitted_at` sudah terisi (409); set `submitted_at = now()`, status tetap `pending`, notifikasi ke semua Admin.
- Keputusan Admin: hanya `pending` + `submitted_at != null`; `approved` menghapus `rejection_reason`; `rejected` wajib alasan (422); notifikasi ke Company.
- Rejected dapat memperbaiki profil dan mengajukan ulang → status `pending`, `submitted_at = now()`, `rejection_reason = null` (K-02).
- Profil Approved boleh diubah tanpa verifikasi ulang (O-06).

#### 6.5 Profil pendidikan & BR-11
Lengkap bila: `education_level`, `education_status`, `institution`, `major` terisi **dan** (`current_term` terisi bila `studying` / `graduation_year` terisi bila `graduated`).
Validasi kondisional (Form Request):
- `studying` → `current_term` wajib, dalam rentang jenjang (SMA/MA kelas 10–12, SMK kelas 10–13, Diploma semester 1–8, Sarjana 1–14); `graduation_year` harus null.
- `graduated` → `graduation_year` wajib, 4 digit, ≤ tahun berjalan; `current_term` null.
- `grade_average` opsional: 0–100 untuk SMA/SMK, 0–4.00 untuk Diploma/Sarjana.
- `student_number`, `phone` opsional.
Pelanggaran BR-11 saat melamar → 409 + pesan yang mengarahkan ke halaman profil pendidikan.

#### 6.6 Penghapusan akun (O-01)
```
DELETE /api/admin/users/{user}
  ├─ user memiliki jobs (company) ATAU applications (student) → 409
  ├─ selain itu: DB transaction
  │    ├─ hapus notifikasi milik user (polymorphic, manual)
  │    ├─ hapus user → cascade student_profiles/companies
  │    └─ 204
```
FK `applications.student_id → student_profiles` dan `jobs.company_id → companies` memakai `RESTRICT` sebagai jaring pengaman DB. Penghapusan diri sendiri oleh Admin: **TBD** (lihat §11).

#### 6.7 CV privat (NFR-23)
- Validasi: `mimes:pdf`, `max:2048` (KB), nama acak (`Str::uuid().'.pdf'`).
- Simpan: `Storage::disk('private')->putFileAs('cvs', $file, $name)` → `applications.cv_path`.
- Unduh: `GET /api/applications/{application}/cv` → policy (`Student` pemilik atau `Company` pemilik lowongan; **Admin selalu 403**) → `Storage::disk('private')->download(...)` dengan `Content-Type: application/pdf`.
- Tidak ada symlink publik ke folder CV. Tidak ada `cv_path` pada resource Admin.

#### 6.8 Notifikasi
- `User` memakai trait `Notifiable`; tabel `notifications` bawaan Laravel (UUID, `type`, `notifiable_*`, `data` TEXT, `read_at`) sesuai Bab 7.
- Payload `data`: `{ "title": "...", "message": "...", "action_url": "/student/applications/12" }` — tiga field tampilan disimpan di dalam `data`, bukan kolom baru.
- Penerima: Company (lamaran baru, pembatalan), Student (perubahan status, jadwal dibuat/diubah), Company (hasil verifikasi), Admin (pengajuan verifikasi).
- `NTF-01` daftar berpaginasi urut terbaru; `NTF-02` set `read_at`.

#### 6.9 Statistik & PDF
- `STA-01`: agregasi `users by role`, `companies by status`, `jobs by status`, `applications by status` (angka harus sama dengan DB).
- `STA-02`: `StatisticsService` → Blade `resources/views/pdf/statistics.blade.php` → DomPDF (`barryvdh/laravel-dompdf`) → `response()->streamDownload()`. Isi hanya agregat; tanpa data pribadi/CV.

---

### 7. Rancangan Integrasi API di Frontend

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

### 8. Keputusan Teknis (Technical Decision Log)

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

### 9. Strategi Pengujian

#### 9.1 Backend (PHPUnit, `RefreshDatabase`)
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

#### 9.2 Frontend (Vitest + RTL)
- Form registrasi (role terbatas, error 422 per field), login (pesan umum), profil pendidikan (kondisional + BR-11), form lamaran (validasi PDF/ukuran), route guard per role, tampilan 403/404/419/429/500, state loading/empty/error, paginasi.
- API di-mock pada lapisan `src/api/*` (tanpa server).

#### 9.3 Manual
UC-01…UC-07 di 4 peramban; responsif 360/768/1280; kontras; NFR-16…18 dengan dataset uji 1.000 lowongan/5.000 lamaran; alur CSRF/419/429.

---

### 10. Keterlacakan (ringkas)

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

### 11. Hal yang Masih Terbuka (tidak diasumsikan)

| ID | Isu | Usulan | Butuh |
|---|---|---|---|
| Q-8 | Admin menonaktifkan/menghapus akunnya sendiri | Cegah (409) untuk mencegah lockout | Konfirmasi |
| Q-9 | Batas `quota` bila 0/null | Tetap informasi (O-07); tidak membatasi | Konfirmasi (sesuai SRS: ya) |
| Q-10 | Nilai `per_page` final | 10 untuk semua daftar | Konfirmasi |
| O-08 | Instruksi revisi terpotong | Belum diterapkan | Kirim saat tersedia |

Selama belum dijawab, implementasi memakai usulan di atas **tanpa** menambah fitur baru, dan dicatat sebagai TBD pada dokumentasi.

---

### 12. Rencana Phase 2 (ringkas, belum dikerjakan)

1. `git init` + `.gitignore` root.
2. Salin demo ke `docs/reference/frontend-demo/`; rapikan folder menjadi `frontend/` dan `backend/`.
3. `composer create-project laravel/laravel backend` (Laravel 13), `php artisan install:api`, Sanctum, konfigurasi `.env` (MySQL `interntrack`), timezone, CORS, stateful domains.
4. Bersihkan `frontend/package.json` (hapus dependency di luar SRS, tambah `react-router-dom`, `vitest`, RTL), `vite.config.ts` dengan proxy `/api` + `/sanctum`, `tsconfig` `strict: true`.
5. Jalankan MySQL Laragon, buat database, verifikasi `GET /sanctum/csrf-cookie` dan `GET /api/user` (401).
6. README setup awal.

**Acceptance Phase 2:** backend `http://localhost:8000` dan frontend `http://localhost:5173` berjalan; `/api/user` mengembalikan 401 JSON; `/sanctum/csrf-cookie` mengembalikan 204 + cookie; DB `interntrack` terhubung.

---

### 13. Status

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

---

<a id="phase-2"></a>

## PHASE 2 — PROJECT SETUP

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 + keputusan Phase 0 (K-1…K-7) dan Phase 1 (T-01…T-15)
**Status:** Selesai — menunggu persetujuan sebelum Phase 3 (Database)

---

### 1. Lingkungan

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

### 2. Pekerjaan yang Dilakukan

#### 2.1 Struktur repositori

- Demo lama diarsipkan ke `docs/reference/frontend-demo/`.
- Folder aktif dirapikan menjadi `frontend/` dan `backend/`.
- `git init -b main`, `.gitignore` root, commit awal `7ffb787`.
- `metadata.json`, `bun.lock`, dan `.env.example` AI Studio dihapus dari frontend aktif.

#### 2.2 Backend Laravel 13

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

#### 2.3 Database

- Database `interntrack` (utf8mb4 / utf8mb4_unicode_ci) dibuat.
- `php artisan migrate` berhasil: `users`, `sessions`, `password_reset_tokens`, `cache`, `cache_locks`, `personal_access_tokens`, `migrations`.
- Tabel `jobs`, `job_batches`, `failed_jobs` **tidak ada** (D-02).

#### 2.4 Frontend

- `package.json` dibersihkan: `@google/genai`, `express`, `dotenv`, `tsx`, `autoprefixer`, `@types/express` dihapus.
- Ditambahkan: `react-router-dom` 7, `vitest` 5, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.
- `vite.config.ts`: proxy `/api` dan `/sanctum` → `http://localhost:8000`, alias `@`, port 5173 `strictPort`.
- `vitest.config.ts` + `src/test/setup.ts` (jsdom, jest-dom).
- `tsconfig.json`: `strict: true`, `noEmit`, `moduleResolution: bundler`, `types: vite/client + vitest/globals`.
- `npm run build` berhasil (type-check + bundle).

---

### 3. Verifikasi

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

### 4. Catatan & Utang Teknis yang Disengaja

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

### 5. Acceptance Phase 2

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

---

<a id="phase-3"></a>

## PHASE 3 — DATABASE DESIGN & IMPLEMENTATION

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 Bab 4.9, Bab 7; keputusan K-1…K-7, D-01…D-05, D-08, T-01…T-15
**Status:** Selesai — menunggu persetujuan sebelum Phase 4 (Auth & Account)

---

### 1. Tujuan

Membangun skema MySQL yang 100% sesuai kamus data SRS, beserta enum, model Eloquent,
relasi, factory, dan seeder awal — tanpa menulis endpoint atau logika HTTP.

---

### 2. Pekerjaan yang Dilakukan

#### 2.1 Migrasi (9 tabel domain)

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

#### 2.2 Enum PHP (`app/Enums`)

`UserRole`, `EducationLevel`, `EducationStatus`, `CompanyStatus`, `JobStatus`,
`ApplicationStatus` — masing-masing menyediakan `values()` dan `label()`.

`ApplicationStatus` memuat matriks transisi SRS Tabel 26/35:
`allowedTransitions()`, `canTransitionTo()`, `isFinal()`, `companyTransitions()`.

#### 2.3 Model (`app/Models`)

`User`, `StudentProfile`, `Company`, `Category`, `Job`, `Application`,
`ApplicationStatusHistory`, `Interview`.

- Cast enum untuk seluruh kolom enum, `date`/`datetime`, `decimal:2`, `boolean`.
- Relasi lengkap: `User→studentProfile/company`, `Company→jobs`, `Job→applications`,
  `Application→student/job/statusHistories/interviews`, `Interview→application`.
- Helper domain: `User::isStudent/isCompany/isAdmin`, `Company::isApproved`,
  `Company::isProfileComplete`, `Job::isOpenForApplications`,
  `StudentProfile::isComplete` (BR-11 tanpa syarat telepon), `Application::isFinal`.
- Notifikasi memakai model bawaan Laravel (`DatabaseNotification`) melalui trait `Notifiable`.

#### 2.4 Factory & Seeder

- Factory: `UserFactory` (state student/company/admin/inactive), `StudentProfileFactory`
  (graduated/empty), `CompanyFactory` (approved/rejected), `CategoryFactory`,
  `JobFactory` (published/closed/expired), `ApplicationFactory`,
  `ApplicationStatusHistoryFactory`, `InterviewFactory`.
- `AdminSeeder`: akun Admin dari `config/interntrack.php` (env `ADMIN_*`).
- `CategorySeeder`: 6 kategori awal.
- `DatabaseSeeder` memanggil keduanya.
- `config/interntrack.php` menyimpan konfigurasi akun Admin awal.

---

### 3. Verifikasi Skema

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

### 4. Pengujian Otomatis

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

### 5. Acceptance Phase 3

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

---

<a id="phase-4"></a>

## PHASE 4 — AUTHENTICATION & ACCOUNT

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 FR-01…FR-05, AUTH-00…04, ACC-01…02, BR-01, BR-07, NFR-01, NFR-19, NFR-25, NFR-26, NFR-27; UI-01, UI-02, UI-04, UI-19 (403)
**Status:** Selesai — menunggu persetujuan sebelum Phase 5 (Profil Student & Perusahaan)

---

### 1. Tujuan

Menyediakan autentikasi berbasis sesi Sanctum dan pengelolaan akun: registrasi
Student/Company, login/logout, data pengguna aktif, ubah nama/email, dan ubah
kata sandi — beserta halaman frontend yang benar-benar memanggil API.

---

### 2. Analisis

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

### 3. Kontrak API yang Diimplementasikan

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

#### Aturan validasi

| Field | Aturan |
|---|---|
| `name` | wajib, string, maks 255 |
| `email` | wajib, email, lowercase, maks 255, unik (`users.email`) |
| `password` (registrasi) | wajib, min 8, `confirmed` |
| `role` | wajib, hanya `student`/`company` |
| `current_password` | wajib, harus cocok (`current_password`) |
| `password` (ubah) | wajib, min 8, `confirmed` |

---

### 4. File

#### Backend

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

#### Frontend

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

### 5. Implementasi Frontend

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

### 6. Testing

#### Backend — `php artisan test`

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

#### Frontend — `npm test`

**21 test, 5 file — lulus.**

- `api.test.ts`: unwrap `data`, CSRF sekali per sesi, header `X-XSRF-TOKEN`,
  422 → `ApiError` + `fieldError`, 204, 500 fallback.
- `RouteGuards.test.tsx`: tamu → login, role salah → 403, role sesuai → isi.
- `LoginPage.test.tsx`: validasi kosong, galat 422, 429, redirect per role.
- `RegisterPage.test.tsx`: password pendek, konfirmasi beda, role company
  terkirim + redirect, email duplikat.
- `AccountProfilePage.test.tsx`: simpan profil, galat email, konfirmasi password
  beda, sukses ubah password.

#### Uji integrasi nyata (server berjalan)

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

### 7. Acceptance Criteria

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

### 8. Catatan / Technical Debt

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

---

<a id="phase-5"></a>

## PHASE 5 — PROFIL STUDENT & PROFIL/VERIFIKASI PERUSAHAAN

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 FR-06, FR-14, BR-11, EDU-01…EDU-02, CMP-01…CMP-02, VER-01, UI-05, UI-10, Tabel 13–14
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

---

### 1. Tujuan

Menyediakan pengelolaan profil pendidikan Student (EDU-01/EDU-02, UI-05) dan
profil perusahaan beserta pengajuan verifikasi (CMP-01/CMP-02/VER-01, UI-10),
lengkap dengan validasi kondisional, kelengkapan profil, otorisasi role, dan
notifikasi database ke Admin.

---

### 2. Analisis

- **Profil pendidikan (FR-06)** bersifat satu baris per Student
  (`student_profiles.user_id` unik). Bila belum ada, `GET` membuat baris kosong
  agar respons selalu berbentuk `Profile`.
- **Kelengkapan profil** ditentukan server (`is_complete`) dengan aturan K-2:
  `education_level`, `education_status`, `institution`, `major` terisi **dan**
  (`current_term` terisi saat `studying` atau `graduation_year` terisi saat
  `graduated`). `student_number`, `grade_average`, dan `phone` opsional.
- **Validasi kondisional** (Form Request):
  - `studying` → `current_term` wajib, bilangan bulat dalam rentang jenjang
    sesuai Tabel 13 SRS: SMA/MA kelas 10–12, SMK kelas 10–13, Diploma semester
    1–8, Sarjana semester 1–14. (Rentang SMA/MA diperbaiki dari 10–13 menjadi
    10–12 agar sesuai SRS.)
  - `graduated` → `graduation_year` wajib, 4 digit, tidak melebihi tahun
    berjalan.
  - `grade_average` opsional: 0–100 untuk SMA/SMK, 0–4 untuk Diploma/Sarjana.
  - `student_number` maks 50 karakter, `phone` maks 30 karakter.
  - Isian yang tidak relevan dengan status (`graduation_year` saat `studying`,
    `current_term` saat `graduated`) diosongkan otomatis di server.
- **Profil perusahaan (FR-14)** dibuat saat registrasi dengan `name` = nama PIC
  dan `status = pending`. `GET`/`PUT` tidak pernah mengubah `status`,
  `submitted_at`, atau `rejection_reason`; perubahan profil setelah `approved`
  diizinkan tanpa verifikasi ulang (O-06).
- **Verifikasi (VER-01)**:
  - Gagal 422 dengan `errors` pada field wajib yang kosong
    (`name`/`description`/`address`) sebagai syarat kelengkapan profil.
  - `approved` → 409.
  - `pending` dengan `submitted_at` terisi (sedang menunggu peninjauan) → 409.
  - `pending` dengan `submitted_at = null` → mengisi `submitted_at = now()`.
  - `rejected` → mengajukan ulang: `status = pending`, `submitted_at = now()`,
    `rejection_reason = null`.
  - Dalam satu transaksi database: status disimpan lalu notifikasi database
    `CompanyVerificationSubmitted` dikirim ke **semua** Admin.
- **Otorisasi**: route `student/profile` hanya role Student; route
  `company/profile` dan `company/verification` hanya role Company. Role lain
  ditolak 403 oleh middleware `role`; tamu 401. Tidak ada akses lintas akun
  karena data selalu diambil dari pengguna terautentikasi.
- **Waktu**: `submitted_at` disimpan UTC dan diformat ke `Asia/Jakarta` di
  frontend (T-14).

---

### 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| EDU-01 | `GET /api/student/profile` | sesi, Student | 200 `{data:Profile, is_complete}` | 401, 403 |
| EDU-02 | `PUT /api/student/profile` | sesi, Student | 200 `{data:Profile, is_complete}` | 401, 403, 422 |
| CMP-01 | `GET /api/company/profile` | sesi, Company | 200 `data:Company` | 401, 403 |
| CMP-02 | `PUT /api/company/profile` | sesi, Company | 200 `data:Company` | 401, 403, 422 |
| VER-01 | `POST /api/company/verification` | sesi, Company | 200 `data:Company` | 401, 403, 409, 422 |

Bentuk resource:

```json
// Student Profile
{
  "education_level": "sarjana", "education_status": "studying",
  "institution": "Universitas Indonesia", "major": "Teknik Informatika",
  "student_number": "2106123456", "current_term": 4, "graduation_year": null,
  "grade_average": 3.75, "phone": "081234567890"
}

// Company
{
  "id": 3, "name": "PT Maju Bersama", "description": "...", "address": "...",
  "website": "https://majubersama.test", "status": "pending",
  "rejection_reason": null, "submitted_at": "2026-12-15T12:00:00.000000Z",
  "is_profile_complete": true
}
```

Aturan validasi:

| Field | Aturan |
|---|---|
| `education_level` | wajib, `sma`/`smk`/`diploma`/`sarjana` |
| `education_status` | wajib, `studying`/`graduated` |
| `institution`, `major` | wajib, string, maks 255 |
| `current_term` | wajib & bilangan bulat dalam rentang jenjang saat `studying`; selain itu diabaikan/dikosongkan |
| `graduation_year` | wajib & 4 digit ≤ tahun berjalan saat `graduated`; selain itu diabaikan/dikosongkan |
| `student_number` | opsional, string, maks 50 |
| `grade_average` | opsional, numerik; 0–100 (SMA/SMK) atau 0–4 (Diploma/Sarjana) |
| `phone` | opsional, string, maks 30 |
| `name` (Company) | wajib, string, maks 255 |
| `description`, `address` | opsional saat simpan profil, wajib saat ajukan verifikasi; maks 255 untuk `address` |
| `website` | opsional, URL valid, maks 255 |

Notifikasi database `CompanyVerificationSubmitted` (tabel `notifications`):

```json
{
  "title": "Pengajuan verifikasi perusahaan",
  "message": "Perusahaan {name} mengajukan verifikasi dan menunggu peninjauan.",
  "action_url": "/admin/companies"
}
```

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Enums/EducationLevel.php` | `termRange()` diperbaiki sesuai Tabel 13: SMA/MA 10–12, SMK 10–13, Diploma 1–8, Sarjana 1–14 |
| `app/Http/Requests/StudentProfile/UpdateStudentProfileRequest.php` | validasi kondisional EDU-02 + pesan Indonesia |
| `app/Http/Requests/CompanyProfile/UpdateCompanyProfileRequest.php` | validasi CMP-02 |
| `app/Http/Resources/StudentProfileResource.php` | bentuk `Profile` |
| `app/Http/Resources/CompanyResource.php` | bentuk `Company` + `is_profile_complete` |
| `app/Http/Controllers/Api/StudentProfileController.php` | EDU-01 `show`, EDU-02 `update` |
| `app/Http/Controllers/Api/CompanyProfileController.php` | CMP-01 `show`, CMP-02 `update` |
| `app/Http/Controllers/Api/CompanyVerificationController.php` | VER-01 `store` (409/422, transaksi, notifikasi Admin) |
| `app/Notifications/CompanyVerificationSubmitted.php` | notifikasi database ke Admin |
| `routes/api.php` | route EDU-01/02, CMP-01/02, VER-01 dengan middleware `active`, `role` |
| `tests/Feature/StudentProfileTest.php` | 17 skenario profil pendidikan |
| `tests/Feature/CompanyProfileTest.php` | 14 skenario profil & verifikasi perusahaan |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | tipe `EducationLevel`, `EducationStatus`, `StudentProfile`, `CompanyProfile`, payload, label |
| `src/lib/api.ts` | grup `api.studentProfile` (get/update) dan `api.companyProfile` (get/update/submitVerification) |
| `src/lib/format.ts` | `formatDateTime` ke `Asia/Jakarta` (`id-ID`) |
| `src/pages/student/StudentEducationPage.tsx` | UI-05 Profil Pendidikan |
| `src/pages/company/CompanyProfilePage.tsx` | UI-10 Profil Perusahaan & pengajuan verifikasi |
| `src/App.tsx` | route `/student/education` (student) dan `/company/profile` (company) |
| `src/components/layout/AppLayout.tsx` | navigasi sadar role (Profil Pendidikan / Profil Perusahaan) |
| `src/pages/dashboard/DashboardPage.tsx` | kartu tautan ke modul profil sesuai role |
| `src/pages/student/StudentEducationPage.test.tsx` | 11 test |
| `src/pages/company/CompanyProfilePage.test.tsx` | 9 test |
| `src/lib/api.test.ts` | +3 test endpoint Phase 5 |

---

### 5. Implementasi Frontend

#### UI-05 — Profil Pendidikan (`/student/education`)

- Memuat EDU-01 saat mount; menampilkan loader, lencana **Profil lengkap /
  belum lengkap**, dan tombol **Coba Lagi** bila gagal memuat.
- Label dinamis mengikuti jenjang (Tabel 13–14): SMA/SMK → Sekolah, Jurusan /
  Program Keahlian, Kelas, Nilai Rata-rata Rapor (0–100); Diploma/Sarjana →
  Perguruan Tinggi, Program Studi, Semester (1–8 / 1–14), IPK (0–4).
- Status `studying` menampilkan periode berjalan; `graduated` menampilkan Tahun
  Lulus. Validasi klien mencerminkan aturan server sebelum PUT.
- Payload mengirim `null` untuk isian tidak relevan/kosong; pesan sukses
  membedakan profil lengkap dan belum lengkap; galat 422 dipetakan per field.

#### UI-10 — Profil Perusahaan (`/company/profile`)

- Memuat CMP-01; menampilkan lencana status **Pending / Approved / Rejected**,
  deskripsi status, alasan penolakan (bila `rejected`), dan waktu pengajuan
  dengan format Indonesia zona Asia/Jakarta.
- Daftar kelengkapan (nama, deskripsi, alamat) diperbarui dari data server
  setelah simpan.
- Form nama/deskripsi/alamat/situs web dengan validasi wajib nama dan format
  URL; `PUT` CMP-02 tidak pernah mengubah status.
- Tombol **Ajukan Verifikasi / Ajukan Ulang Verifikasi** aktif hanya bila profil
  lengkap, belum `approved`, belum menunggu peninjauan, dan tidak ada perubahan
  yang belum disimpan. Tombol menampilkan status menunggu setelah `POST`
  VER-01 sukses. Galat 409/422 ditampilkan sebagai pesan/alert.

---

### 6. Testing

#### Backend — `php artisan test`

**72 test, 381 assertion — lulus.**

Cakupan `StudentProfileTest` (17 test):

- tamu 401; role Company/Admin 403 pada GET dan PUT
- profil baru kosong, `is_complete = false`
- simpan profil `studying` dan `graduated` → `is_complete = true`
- isian tidak relevan dikosongkan otomatis (`graduation_year`/`current_term`)
- batas atas periode tiap jenjang diterima (SMA 12, SMK 13, Diploma 8, Sarjana 14)
- periode di luar rentang jenjang ditolak 422
- `current_term` wajib saat `studying`; `graduation_year` wajib saat `graduated`
- tahun lulus harus 4 digit dan tidak melebihi tahun berjalan
- rentang `grade_average` per jenjang (0–100 / 0–4) dan nilai non-numerik
- field wajib jenjang/status/institusi/jurusan divalidasi
- isian opsional boleh kosong dan profil tetap lengkap
- nilai enum tidak valid ditolak
- pesan validasi berbahasa Indonesia
- `EducationLevel::termRange()` sesuai Tabel 13 SRS (regresi batas SMA 10–12)

Cakupan `CompanyProfileTest` (14 test):

- tamu 401; role Student/Admin 403 pada CMP-01, CMP-02, VER-01
- profil awal `pending`, `submitted_at = null`, `is_profile_complete = false`
- perbarui profil (termasuk `website` opsional dan url tidak valid → 422)
- `PUT` tidak dapat mengubah `status`/`submitted_at`/`rejection_reason`
- edit profil `approved` tetap `approved` tanpa verifikasi ulang
- VER-01 profil belum lengkap → 422 (errors `description`, `address`), tanpa
  `submitted_at` dan tanpa notifikasi
- VER-01 sukses → `submitted_at` terisi, notifikasi database ke semua Admin
  dengan `title`/`message`/`action_url`, bukan ke Student
- pengajuan kedua saat menunggu → 409, `submitted_at` tidak berubah
- perusahaan `approved` → 409
- perusahaan `rejected` mengajukan ulang → `pending`, `rejection_reason = null`,
  `submitted_at` diperbarui, Admin dinotifikasi
- pesan galat verifikasi berbahasa Indonesia

Pemeriksaan kualitas: `vendor/bin/pint` pada file Phase 5 (1 file dirapikan,
`CompanyVerificationSubmitted.php`), `php artisan route:list --path=api`
menampilkan 11 route (6 route Phase 5 + 5 route auth/akun).

#### Frontend — `npm test`

**44 test, 7 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

- `StudentEducationPage.test.tsx` (11 test): muat profil kosong/terisi, label
  dinamis per jenjang, tahun lulus saat `graduated`, validasi klien (field
  wajib, periode di luar rentang, tahun lulus), payload PUT untuk `studying` dan
  `graduated`, pemetaan galat 422, galat muat + coba lagi.
- `CompanyProfilePage.test.tsx` (9 test): muat profil & checklist, simpan
  profil dan pembaruan kelengkapan, ajukan verifikasi, alasan penolakan dan
  pengajuan ulang, tombol nonaktif saat `approved` / ada perubahan belum
  disimpan, validasi URL klien, galat 422 dan 409 server.
- `api.test.ts` (+3): `studentProfile.get/update` (pemetaan `is_complete`),
  `companyProfile.submitVerification` (POST + `submitted_at`).

#### Uji integrasi nyata (server Laravel + Vite berjalan)

Skrip cURL stateful dengan cookie jar dan `Origin: http://localhost:5173`:

```
OK  registrasi student 201
OK  login student 200
OK  EDU-01 profil kosong is_complete=false 200
OK  EDU-02 kelas 13 SMA ditolak 422
OK  EDU-02 profil valid 200 is_complete=true graduation_year nulled
OK  EDU-02 status lulus 200
OK  registrasi company 201
OK  login company 200
OK  student profile oleh company 403
OK  CMP-01 profil awal pending belum lengkap 200
OK  VER-01 profil belum lengkap 422 dengan errors description & address
OK  CMP-02 website tidak valid 422
OK  CMP-02 profil lengkap 200 is_profile_complete=true
OK  VER-01 pengajuan pertama 200 submitted_at terisi
OK  VER-01 pengajuan kedua saat menunggu 409
OK  notifikasi database Admin terbuat
OK  tamu student profile 401
OK  tamu company profile 401
```

Uji browser (Vite + Laravel):

- Login Student → beranda menampilkan kartu & navigasi **Profil Pendidikan**.
- `/student/education`: lencana "Profil belum lengkap", isi form Sarjana/
  sedang menempuh, simpan → pesan sukses dan lencana berubah "Profil lengkap".
- Mengganti jenjang ke SMA dan status ke Sudah Lulus mengubah label menjadi
  Sekolah/Jurusan dan menampilkan Tahun Lulus (menyembunyikan Semester).
- Logout → login Company → beranda menampilkan **Profil Perusahaan**.
- `/company/profile`: status Pending, checklist awal 1/3, isi deskripsi/alamat/
  situs web dan simpan → checklist 3/3, tombol Ajukan Verifikasi aktif; klik →
  status menunggu peninjauan dengan waktu pengajuan terformat
  `15 Desember 2026 pukul 19.58` dan tombol berubah "Menunggu Peninjauan".
- Akun dan notifikasi uji dibersihkan kembali dari database pengembangan.

---

### 7. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-06 / EDU-01: GET profil pendidikan milik sendiri, default kosong | ✅ |
| FR-06 / EDU-02: simpan profil dengan validasi kondisional & kelengkapan | ✅ |
| Rentang jenjang sesuai Tabel 13 SRS (SMA 10–12, SMK 10–13, D1–D4 1–8, S1 1–14) | ✅ |
| Nilai rata-rata 0–100 (SMA/SMK) dan 0–4 (Diploma/Sarjana) | ✅ |
| Isian tidak relevan dikosongkan otomatis; field opsional boleh kosong | ✅ |
| CMP-01/CMP-02 profil perusahaan tanpa mengubah status verifikasi | ✅ |
| O-06: profil Approved boleh diubah tanpa verifikasi ulang | ✅ |
| VER-01: validasi kelengkapan 422, pengajuan 200, duplikat/approved 409 | ✅ |
| VER-01: rejected dapat mengajukan ulang → pending, alasan dihapus | ✅ |
| Notifikasi database ke semua Admin saat pengajuan verifikasi | ✅ |
| Otorisasi server: tamu 401, role salah 403, hanya data sendiri | ✅ |
| UI-05 & UI-10 terhubung API nyata, label Indonesia, waktu Asia/Jakarta | ✅ |
| Test backend & frontend lulus; build & type-check bersih | ✅ |

---

### 8. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-14 | Halaman daftar `/admin/companies` belum ada; `action_url` notifikasi diarahkan ke route tersebut | Phase Admin (verifikasi perusahaan) |
| N-15 | Notifikasi belum memiliki halaman UI-20; data sudah tersimpan di tabel `notifications` | Phase Notifikasi |
| N-16 | Beranda role masih ringkas (kartu modul + akun) | disempurnakan saat modul terkait selesai |
| N-17 | `jspdf` masih ada di dependensi frontend (tidak diimpor) | dibersihkan sesuai K-5/STA-02 |

**Status:** Phase 5 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.

---

<a id="phase-6"></a>

## PHASE 6 — LOWONGAN PUBLIK & PENGAJUAN LAMARAN

**Tanggal:** 15 Desember 2026
**Acuan:** SRS v0.7 FR-07, FR-08, FR-09, FR-10, BR-03, BR-04, BR-05, BR-11, JOB-01, JOB-02, CAT-00, APP-01, UI-06, UI-07, UI-21, D-04, D-05, K-10, O-04
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan penomoran: roadmap pada Phase 0 di `docs/PHASE.md` memakai penomoran
> fase yang berbeda. Dalam urutan pengerjaan aktual (Phase 0–5 telah selesai),
> Phase 6 mencakup modul lowongan publik, kategori, dan pengajuan lamaran
> end-to-end (backend + frontend).

---

### 1. Tujuan

Menyediakan modul lowongan publik (FR-07–FR-09; JOB-01, JOB-02, CAT-00) dan
pengajuan lamaran Student (FR-10; APP-01) yang terhubung ke API nyata, lengkap
dengan halaman daftar/detail lowongan (UI-06, UI-07), ajakan Login/Register
untuk Pengunjung yang ingin melamar (UI-21), unggah CV PDF privat, riwayat
status awal, dan notifikasi database ke Company.

---

### 2. Analisis & Keputusan

- **Akses publik (FR-07/FR-08)**:
  - `GET /api/jobs` dan `GET /api/jobs/{job}` serta `GET /api/categories`
    dapat diakses tanpa sesi.
  - Hanya lowongan berstatus `published` **dan** `deadline >= tanggal hari ini
    (Asia/Jakarta)** yang tampil (D-04, D-05). Batas lamaran berlaku sampai
    pukul 23:59 WIB pada tanggal deadline; lowongan `draft`, `closed`, atau
    kedaluwarsa tidak muncul di daftar dan menghasilkan **404** pada detail.
  - Urutan daftar: terbaru lebih dulu (`created_at` lalu `id` menurun), 10
    lowongan per halaman (K-10), dengan meta paginasi yang membawa query string
    filter.
  - Filter `q` mencari pada judul lowongan **atau** nama perusahaan;
    `category_id` menyaring kategori; `location` menyaring lokasi (pencocokan
    sebagian). Parameter tidak valid menghasilkan **422** dengan pesan Indonesia
    (`q`/`location` maks. 100 karakter, `category_id` harus ada di tabel
    `categories`, `page` ≥ 1).
- **Bentuk resource publik**:
  - `JobResource`: `id`, `title`, `description`, `requirements`, `location`,
    `quota`, `duration_months`, `deadline` (`YYYY-MM-DD`), `status`,
    `category{id,name}`, `company{id,name}`. ID internal pengguna/relasi
    perusahaan dan data lamaran tidak diekspos.
  - `CategoryResource`: `id`, `name`, `slug`; daftar diurutkan nama.
- **Pengajuan lamaran (FR-10 / APP-01)**:
  - Hanya untuk sesi aktif dengan role **Student** (tamu 401, role lain 403).
  - Urutan pemeriksaan server:
    1. Profil pendidikan belum ada → **404**.
    2. Lowongan tidak Published atau deadline lewat → **409** (BR-03/BR-04).
    3. Student sudah pernah melamar lowongan yang sama → **409** (BR-05).
    4. Profil pendidikan belum lengkap (`is_complete = false`) → **409**
       (BR-11).
    5. Validasi berkas: `cv` wajib, berupa file PDF, ukuran maks. 2 MB
       (`max:2048` KB) → **422** dengan pesan Indonesia.
  - CV disimpan di disk `local` **privat** (`storage/app/private`) dengan nama
    acak `cvs/{uuid}.pdf`; path tidak pernah dikembalikan API.
  - Dalam satu transaksi database: baris `applications`, entri pertama
    `application_status_histories` (`old_status = null`, `new_status =
    submitted`, `changed_by = user`, `changed_at = now()`), lalu notifikasi
    database `ApplicationSubmitted` ke pengguna Company pemilik lowongan.
  - Bila penyimpanan berkas/transaksi gagal, berkas CV dihapus kembali. Balapan
    duplikat ditangani melalui `UniqueConstraintViolationException` → **409**.
  - Respons sukses **201** `{data: {id, job: Job, status: "submitted",
    applied_at: ISO-8601 UTC}}`.
- **Notifikasi (O-04)**: `ApplicationSubmitted` dikirim via kanal `database`
  kepada pengguna Company pemilik lowongan dengan payload:
  `title = "Lamaran baru"`, `message = "{Nama Student} melamar posisi {Judul
  Lowongan}."`, `action_url = "/company/applicants/{application_id}"`.
- **UI-06 daftar lowongan (`/`)**:
  - Navbar Pengunjung menampilkan logo, menu **Lowongan**, **Login**,
    **Register**; Student yang login mendapat menu **Lowongan** dan **Profil
    Pendidikan**.
  - Form pencarian (`q`), pilih kategori (dimuat dari CAT-00), filter lokasi,
    tombol **Cari** dan **Reset Filter**. Menampilkan jumlah lowongan,
    paginasi Sebelumnya/Berikutnya, keadaan memuat, kosong (tanpa filter /
    filter tanpa hasil), dan galat dengan tombol **Coba Lagi**.
  - Tombol **Lamar** untuk tamu membuka dialog UI-21 (**Masuk untuk Melamar**)
    dengan pilihan Login/Register; pilihan diteruskan lewat `location.state`
    `{ from: "/jobs/{id}?apply=1" }` sehingga setelah masuk/daftar pengguna
    kembali ke lowongan yang sama dengan formulir lamaran terbuka.
  - Student yang menekan **Lamar** dari daftar langsung diarahkan ke
    `/jobs/{id}?apply=1`.
- **UI-07 detail lowongan & formulir lamaran (`/jobs/:id`)**:
  - Menampilkan judul, perusahaan, kategori, lokasi, deadline (format tanggal
    Indonesia), durasi, kuota, deskripsi, dan persyaratan (atau keterangan bila
    kosong), plus ringkasan lowongan. Keadaan 404 menampilkan pesan khusus dan
    tautan kembali ke daftar; galat lain dapat dicoba lagi.
  - Tamu yang menekan **Lamar** di detail juga melihat ajakan UI-21.
  - Student melihat bagian **Formulir Lamaran** saat menekan **Lamar** atau saat
    URL memuat `?apply=1`.
  - Server memeriksa kelengkapan profil pendidikan (EDU-01) sebelum unggah:
    profil belum lengkap/terdeteksi dari respons 409 menampilkan peringatan dan
    tautan **Lengkapi Profil Pendidikan** (`/student/education`) tanpa formulir
    unggah.
  - Validasi klien: CV wajib dipilih, harus PDF (`.pdf` / `application/pdf`),
    maks. 2 MB; tombol **Kirim Lamaran** nonaktif saat mengirim; galat 422/409
    ditampilkan; sukses menampilkan status **Submitted** dan menonaktifkan
    tombol Lamar.
  - Pengguna Company/Admin hanya mendapat pesan bahwa lamaran khusus akun
    Student.
- **Perbaikan bug pengalihan pasca-login**: pada uji browser ditemukan
  `GuestOnlyRoute` langsung mengalihkan pengguna yang baru login ke beranda
  role sebelum `LoginPage`/`RegisterPage` sempat menavigasi ke `from`.
  Ditambahkan helper `resolvePostAuthPath`/`safeRedirectPath`
  (`src/lib/redirect.ts`) yang dipakai `LoginPage`, `RegisterPage`, dan
  `GuestOnlyRoute`: mengembalikan ke path internal yang aman (mis. lowongan
  tujuan) dan menolak URL eksternal (`//...`), `/login`, `/register`, atau
  nilai non-string.
- **Client API**: `request()` mendukung body `FormData` (tidak mengatur
  `Content-Type: application/json`, tetap meminta CSRF untuk request non-GET);
  respons paginasi `{data, meta}` dipetakan menjadi `{items, meta}`.

---

### 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| CAT-00 | `GET /api/categories` | publik | 200 `{data: Category[]}` urut nama | - |
| JOB-01 | `GET /api/jobs?q=&category_id=&location=&page=` | publik | 200 `{data: Job[], meta}` 10/halaman | 422 |
| JOB-02 | `GET /api/jobs/{job}` | publik | 200 `{data: Job}` | 404 |
| APP-01 | `POST /api/jobs/{job}/applications` (multipart `cv`) | sesi, Student | 201 `{data: Application}` | 401, 403, 404, 409, 422 |

Meta paginasi:

```json
{
  "current_page": 1, "last_page": 2, "per_page": 10,
  "total": 12, "from": 1, "to": 10
}
```

Bentuk resource:

```json
// Job
{
  "id": 5,
  "title": "Magang Backend Developer",
  "description": "Membangun API ...",
  "requirements": "Menguasai PHP dan SQL.",
  "location": "Bandung",
  "quota": 2,
  "duration_months": 6,
  "deadline": "2027-01-31",
  "status": "published",
  "category": { "id": 1, "name": "Teknologi Informasi" },
  "company": { "id": 3, "name": "PT Maju Bersama" }
}

// Application (APP-01)
{
  "id": 10,
  "job": { "...": "JobResource" },
  "status": "submitted",
  "applied_at": "2026-12-15T04:00:00.000000Z"
}
```

Contoh galat 422 APP-01: `{"message": "Berkas CV harus berupa PDF.", "errors":
{"cv": ["Berkas CV harus berupa PDF."]}}`. Pesan 409: lowongan tidak tersedia /
deadline lewat, `Anda sudah pernah melamar lowongan ini.`, atau `Profil
pendidikan belum lengkap. Lengkapi profil pendidikan sebelum melamar.`

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Models/Job.php` | Scope `openForApplications` (Published + deadline ≥ hari ini Asia/Jakarta), `isOpenForApplications()` |
| `app/Http/Requests/Job/IndexJobRequest.php` | Validasi `q`, `category_id`, `location`, `page` |
| `app/Http/Controllers/Api/PublicJobController.php` | JOB-01 `index`, JOB-02 `show` |
| `app/Http/Controllers/Api/CategoryController.php` | CAT-00 `index` |
| `app/Http/Resources/JobResource.php` | Bentuk data lowongan publik |
| `app/Http/Resources/CategoryResource.php` | Bentuk data kategori |
| `app/Http/Requests/Application/StoreApplicationRequest.php` | Validasi berkas CV (wajib, file, PDF, maks. 2 MB) |
| `app/Http/Controllers/Api/ApplicationController.php` | APP-01 `store` (409/422, simpan CV privat, transaksi, riwayat, notifikasi, pembersihan berkas) |
| `app/Http/Resources/ApplicationResource.php` | Bentuk data lamaran tanpa `cv_path` |
| `app/Notifications/ApplicationSubmitted.php` | Notifikasi database ke Company pemilik lowongan |
| `routes/api.php` | Route publik `/jobs`, `/jobs/{job}`, `/categories`; `POST /jobs/{job}/applications` dengan `auth:sanctum`, `active`, `role:student` |
| `lang/id/validation.php` | Atribut Indonesia `q` → kata kunci, `page` → halaman |
| `tests/Feature/PublicJobTest.php` | 9 skenario JOB-01, JOB-02, CAT-00 |
| `tests/Feature/ApplicationTest.php` | 8 skenario APP-01 |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | Tipe `Category`, `Job`, `JobStatus`, `JobFilters`, `PaginationMeta`, `Paginated<T>`, `ApplicationStatus`, `Application`, label status |
| `src/lib/api.ts` | Dukungan body `FormData`, helper `withQuery`/`unwrapPaginated`, grup `api.categories.list`, `api.jobs.list/get/apply` |
| `src/lib/format.ts` | `formatDate` (tanggal Indonesia zona `Asia/Jakarta`) |
| `src/lib/redirect.ts` | `safeRedirectPath`, `resolvePostAuthPath` untuk pengalihan pasca-login/register |
| `src/components/ui/GuestApplyPrompt.tsx` | UI-21 dialog ajakan Login/Register (tutup via Esc/klik luar/Batal) |
| `src/components/layout/AppLayout.tsx` | Navbar Pengunjung (Lowongan, Login, Register) dan menu Student (Lowongan, Profil Pendidikan) |
| `src/pages/jobs/JobListPage.tsx` | UI-06 daftar lowongan publik dengan pencarian, filter, paginasi, Lamar |
| `src/pages/jobs/JobDetailPage.tsx` | UI-07 detail lowongan + formulir lamaran Student |
| `src/App.tsx` | Route `/` → `JobListPage`, `/jobs/:id` → `JobDetailPage` (sebelumnya `/` mengalihkan ke login/beranda) |
| `src/pages/auth/LoginPage.tsx`, `RegisterPage.tsx` | Memakai `resolvePostAuthPath` dan meneruskan `location.state` antar tautan Login/Register |
| `src/components/RouteGuards.tsx` | `GuestOnlyRoute` menghormati tujuan `from` yang aman |
| `src/pages/jobs/JobListPage.test.tsx` | 8 test |
| `src/pages/jobs/JobDetailPage.test.tsx` | 11 test |
| `src/components/RouteGuards.test.tsx` | 6 test |
| `src/lib/redirect.test.ts` | 3 test |
| `src/lib/api.test.ts` | +4 test endpoint Phase 6 |
| `src/pages/auth/LoginPage.test.tsx`, `RegisterPage.test.tsx` | +1 test pengembalian ke lowongan tujuan |

---

### 5. Implementasi Frontend

#### UI-06 — Daftar Lowongan Publik (`/`)

- Memuat kategori dari CAT-00 sekali saat mount (gagal memuat kategori tidak
  memblokir daftar lowongan) dan memuat lowongan dari JOB-01 setiap filter atau
  halaman berubah.
- Form pencarian memuat kata kunci lowongan/perusahaan, pilihan kategori, dan
  lokasi; menekan **Cari** menerapkan filter dan kembali ke halaman 1; reset
  mengosongkan isian dan filter.
- Kartu lowongan menampilkan kategori, judul (tautan ke detail), perusahaan,
  lokasi, batas lamaran (format Indonesia), durasi, kuota, ringkasan deskripsi,
  tautan **Lihat Detail**, dan tombol **Lamar** (tamu & Student).
- Keadaan kosong membedakan "Belum Ada Lowongan Aktif" dan "Lowongan Tidak
  Ditemukan" (dengan tombol reset); galat jaringan/server menampilkan pesan dan
  **Coba Lagi**. Paginasi tampil bila `last_page > 1`.
- Tombol **Lamar** tamu membuka `GuestApplyPrompt`; **Login** atau **Register**
  pada dialog mengarah ke halaman auth dengan state `from=/jobs/{id}?apply=1`.

#### UI-07 — Detail Lowongan & Formulir Lamaran (`/jobs/:id`)

- Memuat JOB-02 berdasarkan `:id`; menampilkan 404 khusus, galat umum dengan
  **Coba Lagi**, atau detail lengkap beserta panel ringkasan dan tombol
  **Lamar**.
- Untuk Student, kelengkapan profil diperiksa via EDU-01 saat halaman dimuat
  dan saat berganti lowongan. Bila belum lengkap, ditampilkan peringatan dan
  tautan ke `/student/education`; bila gagal memeriksa, tersedia **Coba Lagi**.
- Formulir lamaran terbuka saat Student menekan **Lamar** atau membuka URL
  dengan `?apply=1` (tujuan dari alur UI-21). Input berkas `accept=".pdf"`,
  validasi PDF & ukuran ≤ 2 MB di klien, pesan galat validasi per berkas dan
  galat umum, status mengirim pada tombol, serta umpan balik sukses berisi
  status **Submitted**. Galat 409 duplikat/lowongan tidak tersedia dan 422 dari
  server ditampilkan ke pengguna.
- Tamu yang menekan **Lamar** di detail melihat dialog UI-21 yang sama.

#### Alur Pengunjung → Login/Register → Lamaran

- `GuestApplyPrompt` menutup dialog lalu `navigate('/login' | '/register',
  { state: { from: '/jobs/{id}?apply=1' } })`.
- Halaman Login/Register menampilkan informasi bahwa pengguna akan dikembalikan
  ke halaman tujuan dan meneruskan `location.state` saat berpindah antara
  tautan Login ↔ Register.
- Setelah autentikasi berhasil, `resolvePostAuthPath` mengembalikan pengguna ke
  `/jobs/{id}?apply=1`; `JobDetailPage` membaca `apply=1` dan membuka formulir
  lamaran. Untuk akun Student yang profilnya belum lengkap, halaman menampilkan
  tautan kelengkapan profil.

---

### 6. Testing

#### Backend — `php artisan test`

**89 test, 533 assertion — lulus.**

Cakupan `PublicJobTest` (9 test):

- daftar hanya memuat lowongan Published yang belum lewat deadline; draft,
  closed, dan kedaluwarsa tersembunyi; meta `per_page = 10`
- urutan terbaru lebih dulu dan paginasi 10 per halaman (halaman 2)
- batas deadline berlaku sampai 23:59 Asia/Jakarta (perbandingan tanggal
  Jakarta, bukan UTC)
- pencarian `q` pada judul dan nama perusahaan, hasil kosong
- filter `category_id` dan `location` serta kombinasinya
- parameter tidak valid → 422 (`category_id` tidak ada/bukan angka, `page` < 1
  atau bukan angka, `q`/`location` > 100 karakter)
- detail lowongan menampilkan seluruh field publik yang diizinkan dan tidak
  mengekspos relasi internal
- detail draft/closed/expired/tidak ada → 404
- CAT-00 tersedia untuk tamu, terurut nama, field `id`, `name`, `slug`

Cakupan `ApplicationTest` (8 test):

- tamu 401; role Company dan Admin 403
- Student dengan profil lengkap dan CV PDF mengirim lamaran → 201, berkas
  tersimpan di disk privat `local` (`cvs/*.pdf`), baris `applications` dengan
  status `submitted` dan `applied_at`, riwayat status pertama (`old_status =
  null`, `new_status = submitted`, `changed_by` Student), notifikasi database
  ke pengguna Company dengan `title`/`message`/`action_url`
  (`/company/applicants/{id}`), tanpa `cv_path` di respons
- lamaran ke lowongan draft/closed/expired → 409 tanpa menyimpan berkas
- lamaran ganda pada lowongan sama → 409 dengan pesan Indonesia
- profil pendidikan belum lengkap → 409 tanpa menyimpan lamaran/berkas
- CV wajib, harus PDF, dan maks. 2 MB → 422 (tanpa berkas tersisa)
- dua Student berbeda dapat melamar lowongan yang sama

Pemeriksaan kualitas: `php vendor/bin/pint --format agent` lulus (0 perbaikan
tersisa), `php artisan route:list --path=api` menampilkan 15 route termasuk 4
route Phase 6.

#### Frontend — `npm test`

**75 test, 10 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

- `JobListPage.test.tsx` (8 test): tampilan daftar & navbar Pengunjung, filter
  q/kategori/lokasi terkirim ke API, keadaan kosong & reset filter, galat muat +
  coba lagi, paginasi, ajakan Login/Register untuk tamu dengan tujuan lowongan,
  Student diarahkan ke detail dengan formulir terbuka.
- `JobDetailPage.test.tsx` (11 test): tampilan lengkap untuk tamu, keadaan 404,
  galat muat + coba lagi, ajakan tamu, profil belum lengkap → tautan
  `/student/education`, klik Lamar membuka formulir, unggah PDF sukses + status
  Submitted, tolak berkas bukan PDF dan > 2 MB, galat 422 per field CV, galat
  409 duplikat, Company tidak dapat melamar.
- `RouteGuards.test.tsx` (6 test) dan `redirect.test.ts` (3 test): tamu di
  halaman login, redirect ke beranda role, pengembalian ke
  `/jobs/1?apply=1`, penolakan URL eksternal / halaman login, proteksi route
  privat.
- `api.test.ts` (+4 test): `jobs.list` menyusun query & memetakan meta,
  `jobs.list` tanpa filter memanggil `/api/jobs`, `categories.list` dan
  `jobs.get` publik, `jobs.apply` multipart `FormData` tanpa `Content-Type` JSON
  dan meminta CSRF.
- `LoginPage.test.tsx` & `RegisterPage.test.tsx` (+1 test masing-masing):
  pengembalian ke lowongan tujuan dari state `from`.

#### Uji integrasi nyata (server Laravel + Vite berjalan)

Skrip cURL stateful dengan cookie jar dan `Origin: http://localhost:5173`:

```
OK  GET /api/categories 200 berisi kategori
OK  GET /api/jobs 200 hanya lowongan aktif
OK  meta JOB-01 lengkap
OK  GET /api/jobs dengan q, category_id, location, page
OK  GET /api/jobs q mencari nama perusahaan
OK  GET /api/jobs tanpa hasil 200 kosong
OK  GET /api/jobs category_id tidak valid 422
OK  GET /api/jobs/{id} 200 dengan field publik
OK  GET /api/jobs/draft 404
OK  GET /api/jobs/closed 404
OK  GET /api/jobs/expired 404
OK  GET /api/jobs/{id} tidak ada 404
OK  tamu POST lamaran 401
OK  registrasi student smoke 201
OK  login student smoke 200
OK  lamaran dengan profil belum lengkap 409
OK  PUT /api/student/profile lengkap 200 is_complete=true
OK  lamaran CV bukan PDF 422
OK  POST lamaran valid 201 status submitted
OK  lamaran ganda 409
OK  lamaran ke lowongan draft 409
OK  lamaran ke lowongan closed 409
OK  lamaran ke lowongan expired 409
```

Verifikasi basis data & penyimpanan setelah pengajuan: lamaran `submitted`,
CV tersimpan di `storage/app/private/cvs/{uuid}.pdf`, 1 riwayat status, dan
notifikasi database ke pengguna Company (`title: "Lamaran baru"`, `message:
"Smoke Student melamar posisi Magang Smoke Test Backend."`, `action_url:
"/company/applicants/1"`).

Uji browser (Vite + Laravel):

- `/` sebagai tamu menampilkan navbar Lowongan/Login/Register, form pencarian,
  filter kategori (6 kategori seeder), dan kartu lowongan aktif (deadline
  terformat "15 Januari 2027").
- Menekan **Lamar** membuka dialog UI-21; **Login** mengarah ke halaman login
  dengan pemberitahuan pengembalian; login sebagai Student smoke berhasil
  membawa kembali ke `/jobs/5?apply=1` dengan **Formulir Lamaran** terbuka,
  setelah pemeriksaan profil selesai input berkas CV tersedia dan tombol
  **Kirim Lamaran** aktif.
- Akun, lowongan, lamaran, riwayat, notifikasi, dan berkas CV uji dibersihkan
  kembali dari database pengembangan dan penyimpanan privat.

---

### 7. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-07 / JOB-01: tamu dapat melihat lowongan Published aktif, terbaru dulu, 10/halaman, dengan meta | ✅ |
| JOB-01: filter pencarian judul/nama perusahaan, kategori, lokasi; parameter tidak valid 422 | ✅ |
| FR-08 / JOB-02: detail lowongan aktif; draft/closed/kedaluwarsa/tidak ada → 404 | ✅ |
| CAT-00: daftar kategori publik terurut nama | ✅ |
| D-04/D-05: deadline berlaku s.d. 23:59 Asia/Jakarta, lowongan kedaluwarsa tidak tampil | ✅ |
| UI-06: halaman daftar lowongan di `/` dengan pencarian, filter, paginasi, keadaan kosong/galat | ✅ |
| UI-07: halaman detail lowongan `/jobs/:id` menampilkan field publik lengkap | ✅ |
| UI-21: tamu yang melamar mendapat ajakan Login/Register dan kembali ke lowongan tujuan | ✅ |
| FR-09/FR-10 / APP-01: Student melamar dengan CV PDF ≤ 2 MB, tersimpan privat, status awal `submitted` | ✅ |
| BR-03/BR-04: lamaran ke lowongan tidak Published/kedaluwarsa ditolak 409 | ✅ |
| BR-05: lamaran ganda pada lowongan sama ditolak 409 | ✅ |
| BR-11: profil pendidikan belum lengkap ditolak 409 + tautan pelengkapan di UI | ✅ |
| Otorisasi: tamu 401, role selain Student 403; `cv_path` tidak pernah diekspos | ✅ |
| Riwayat status awal tercatat dan notifikasi database terkirim ke Company pemilik lowongan | ✅ |
| Test backend (89) & frontend (75) lulus; type-check, build, dan Pint bersih | ✅ |

---

### 8. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-14 | Halaman daftar `/admin/companies` belum ada; `action_url` notifikasi verifikasi mengarah ke route tersebut | Phase Admin |
| N-15 | Notifikasi belum memiliki halaman UI-20; data sudah tersimpan di tabel `notifications` | Phase Notifikasi |
| N-16 | Beranda role masih ringkas (kartu modul + akun) | disempurnakan saat modul terkait selesai |
| N-17 | `jspdf` masih ada di dependensi frontend (tidak diimpor) | dibersihkan sesuai K-5/STA-02 |
| N-18 | `action_url` notifikasi lamaran baru (`/company/applicants/{id}`) baru berupa data; halaman daftar/detail pelamar Company dan endpoint unduhan CV privat (APP-05) dikerjakan pada fase berikutnya | Phase Lamaran/Company |
| N-19 | Tombol **Lamar** di halaman detail hanya menampilkan formulir untuk Student; pengelolaan status lamaran lanjutan (reviewing, shortlisted, interview, accepted, rejected, withdrawn) belum tersedia | Phase Lamaran/Company |

**Status:** Phase 6 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.

---

<a id="phase-7"></a>

## PHASE 7 — MANAJEMEN LOWONGAN COMPANY & PENUTUPAN OTOMATIS

**Tanggal:** 21 Desember 2026
**Acuan:** SRS v0.7 FR-15, FR-16, BR-02, BR-06, CJOB-01…CJOB-07, UI-11, D-03, D-04, K-09, K-10, O-07
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

---

### 1. Tujuan

Menyediakan modul manajemen lowongan untuk aktor **Company** (FR-15, FR-16;
CJOB-01…CJOB-07) melalui API nyata dan halaman UI-11: daftar lowongan milik
sendiri dengan filter status dan paginasi, formulir buat/edit, publikasi,
penutupan, serta penghapusan lowongan yang belum memiliki lamaran. Fase ini juga
menambahkan perintah penutupan otomatis lowongan yang melewati deadline (D-04)
beserta penjadwalannya.

---

### 2. Analisis & Keputusan

- **Otorisasi dan kepemilikan (BR-06, D-03)**:
  - Seluruh route `/api/company/jobs*` memakai middleware `auth:sanctum`,
    `active`, dan `role:company`. Tamu → **401**, Student/Admin → **403**.
  - Kepemilikan diperiksa server-side melalui `JobPolicy::manage`: lowongan
    hanya dapat dikelola bila `jobs.company_id` sama dengan perusahaan milik
    pengguna Company yang login.
  - Lowongan milik perusahaan lain atau ID yang tidak ada diperlakukan sama
    ( **404** ) agar keberadaan data tidak bocor.
- **CJOB-01 daftar lowongan**:
  - Hanya lowongan milik Company yang login, urut `created_at` lalu `id`
    menurun, 10 per halaman, dengan meta paginasi.
  - Filter opsional `status` (`draft|published|closed`); nilai lain → **422**.
    `page` harus bilangan bulat ≥ 1.
- **CJOB-02 buat lowongan**:
  - Status selalu **Draft**; `status` dan `company_id` dari payload diabaikan.
  - Field wajib: `title` (maks. 255), `description`, `category_id` (harus ada),
    `location` (maks. 255), `deadline` (`YYYY-MM-DD`).
  - Field opsional: `requirements`, `quota` (1–65535), `duration_months`
    (1–255). Nilai kosong disimpan `null`.
  - Respons **201** `{data: Job}`.
- **CJOB-03 detail lowongan**: lowongan milik sendiri → 200; selain itu 404.
- **CJOB-04 perbarui lowongan**:
  - Aturan validasi sama dengan CJOB-02; `status` tidak pernah berubah dari
    payload (status hanya berubah lewat publikasi/penutupan/perintah otomatis).
  - Berlaku juga untuk lowongan Published/Closed yang masih dimiliki Company.
- **CJOB-05 hapus lowongan**:
  - Lowongan tanpa lamaran → **204**.
  - Lowongan yang sudah memiliki lamaran → **409** dengan pesan agar Company
    menutup lowongan (K-09); data tidak dihapus.
- **CJOB-06 publikasi (BR-02, K-10)**:
  - Hanya Company berstatus **Approved** → bila Pending/Rejected **403**.
  - Hanya lowongan berstatus **Draft** → selain itu **409**.
  - Deadline yang sudah lewat menurut tanggal **Asia/Jakarta** → **409**.
  - Sukses mengubah status menjadi `published` dan lowongan langsung tampil di
    daftar publik (bila deadline belum lewat).
- **CJOB-07 penutupan (O-07)**:
  - Hanya lowongan **Published** → selain itu **409**.
  - Status menjadi `closed` dan lowongan hilang dari daftar/detail publik.
  - Lowongan Closed **tidak dapat dibuka kembali**; publikasi ulang → 409.
- **Penutupan otomatis (D-04, K-10)**:
  - Perintah `php artisan jobs:close-expired` menutup semua lowongan `published`
    yang `deadline < tanggal hari ini (Asia/Jakarta)`.
  - Dijadwalkan harian melalui `Schedule::command('jobs:close-expired')->daily()`
    di `routes/console.php`; membutuhkan cron `php artisan schedule:run` (atau
    `php artisan schedule:work` saat pengembangan).
  - Kueri publik tetap menyaring lowongan kedaluwarsa, sehingga daftar tetap
    benar meskipun penjadwal belum berjalan.
- **UI-11**:
  - `/company/jobs` — daftar lowongan dengan filter status, paginasi, badge
    status, aksi **Edit**, **Publikasikan** (Draft), **Tutup** (Published), dan
    **Hapus** (dialog konfirmasi).
  - `/company/jobs/new` — formulir buat lowongan; tombol **Simpan sebagai
    Draft**.
  - `/company/jobs/:id/edit` — formulir edit; status saat ini ditampilkan dan
    tidak dapat diubah dari form.
  - Setelah simpan berhasil, pengguna kembali ke daftar dengan pesan flash.
    Galat 403/409/422 dari server ditampilkan; galat validasi 422 dipetakan ke
    field terkait.

---

### 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Sukses | Galat |
|---|---|---|---|---|
| CJOB-01 | `GET /api/company/jobs?status=&page=` | sesi, Company | 200 `{data: Job[], meta}` 10/halaman | 401, 403, 422 |
| CJOB-02 | `POST /api/company/jobs` | sesi, Company | 201 `{data: Job}` status `draft` | 401, 403, 422 |
| CJOB-03 | `GET /api/company/jobs/{job}` | sesi, Company (pemilik) | 200 `{data: Job}` | 401, 403, 404 |
| CJOB-04 | `PUT /api/company/jobs/{job}` | sesi, Company (pemilik) | 200 `{data: Job}` | 401, 403, 404, 422 |
| CJOB-05 | `DELETE /api/company/jobs/{job}` | sesi, Company (pemilik) | 204 | 401, 403, 404, 409 |
| CJOB-06 | `POST /api/company/jobs/{job}/publish` | sesi, Company (pemilik) | 200 `{data: Job}` status `published` | 401, 403, 404, 409 |
| CJOB-07 | `POST /api/company/jobs/{job}/close` | sesi, Company (pemilik) | 200 `{data: Job}` status `closed` | 401, 403, 404, 409 |

Bentuk resource memakai `JobResource` yang sama dengan JOB-01/JOB-02:

```json
{
  "id": 5,
  "title": "Magang Backend Developer",
  "description": "Membangun API ...",
  "requirements": "Menguasai PHP dan SQL.",
  "location": "Bandung",
  "quota": 2,
  "duration_months": 6,
  "deadline": "2027-01-31",
  "status": "draft",
  "category": { "id": 1, "name": "Teknologi Informasi" },
  "company": { "id": 3, "name": "PT Maju Bersama" }
}
```

Pesan galat utama:

- Publikasi perusahaan belum Approved (403): `Hanya perusahaan berstatus Approved
  yang dapat mempublikasikan lowongan.`
- Transisi status tidak sah (409): `Hanya lowongan berstatus Draft yang dapat
  dipublikasikan.` / `Hanya lowongan berstatus Published yang dapat ditutup.`
- Deadline lewat (409): `Lowongan tidak dapat dipublikasikan karena deadline
  telah lewat.`
- Hapus lowongan berlamaran (409): `Lowongan sudah memiliki lamaran dan tidak
  dapat dihapus. Tutup lowongan untuk menghentikan penerimaan lamaran.`
- Lowongan bukan milik sendiri (404): `Lowongan tidak ditemukan.`

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Policies/JobPolicy.php` | `manage()` — hanya Company pemilik lowongan (BR-06) |
| `app/Http/Requests/CompanyJob/IndexCompanyJobRequest.php` | Validasi filter `status` dan `page` |
| `app/Http/Requests/CompanyJob/SaveCompanyJobRequest.php` | Validasi CJOB-02/CJOB-04 + pesan Indonesia |
| `app/Http/Controllers/Api/CompanyJobController.php` | `index`, `store`, `show`, `update`, `destroy`, `publish`, `close`; otorisasi kepemilikan dan aturan transisi |
| `app/Console/Commands/CloseExpiredJobs.php` | Perintah `jobs:close-expired` (D-04) |
| `app/Models/Job.php` | `isDeadlinePassed()` dan `isOpenForApplications()` memakai tanggal Asia/Jakarta |
| `routes/api.php` | 7 route `/company/jobs` pada grup Company |
| `routes/console.php` | Penjadwalan harian `jobs:close-expired` |
| `tests/Feature/CompanyJobTest.php` | 13 skenario CJOB-01…CJOB-07 |
| `tests/Feature/CloseExpiredJobsTest.php` | 2 skenario perintah & dampak publik |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `JOB_STATUS_LABEL`, `JobPayload`, `CompanyJobFilters` |
| `src/lib/api.ts` | Grup `api.companyJobs` (`list`, `get`, `create`, `update`, `remove`, `publish`, `close`) |
| `src/components/ui/ConfirmDialog.tsx` | Dialog konfirmasi aksi destruktif (Esc/klik luar/Batal, status memproses) |
| `src/pages/company/CompanyJobsPage.tsx` | UI-11 daftar lowongan, filter status, paginasi, publikasi, penutupan, hapus, pesan flash/galat |
| `src/pages/company/CompanyJobFormPage.tsx` | UI-11 formulir buat/edit lowongan dengan validasi klien dan pemetaan galat 422 |
| `src/App.tsx` | Route `/company/jobs`, `/company/jobs/new`, `/company/jobs/:id/edit` (khusus Company) |
| `src/components/layout/AppLayout.tsx` | Menu **Lowongan Saya** untuk Company |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Lowongan Saya** dan tautan pengelolaan |
| `src/pages/company/CompanyJobsPage.test.tsx` | 11 test |
| `src/pages/company/CompanyJobFormPage.test.tsx` | 6 test |

---

### 5. Implementasi Frontend

#### UI-11 — Daftar Lowongan Saya (`/company/jobs`)

- Memuat CJOB-01 setiap filter/halaman berubah. Kartu menampilkan badge status,
  kategori, judul, lokasi, deadline (format Indonesia), kuota, durasi, dan
  ringkasan deskripsi.
- Filter status **Semua/Draft/Published/Closed**; jumlah data dan paginasi
  Sebelumnya/Berikutnya ditampilkan sesuai meta.
- Aksi per kartu:
  - **Edit** → `/company/jobs/{id}/edit`.
  - **Publikasikan** hanya untuk Draft; status kartu berubah menjadi Published
    setelah sukses.
  - **Tutup** hanya untuk Published; status berubah menjadi Closed.
  - **Hapus** membuka dialog konfirmasi; 409 dari server ditampilkan sebagai
    galat dan lowongan tetap ada.
- Saat filter aktif dan status lowongan berubah sehingga tidak lagi cocok,
  kartu dihapus dari daftar dan total meta disesuaikan; bila halaman menjadi
  kosong, pengguna mundur satu halaman.
- Keadaan memuat, kosong (tanpa filter / filter tanpa hasil), galat muat dengan
  **Coba Lagi**, serta pesan sukses/gagal aksi ditampilkan.

#### Formulir Buat/Edit (`/company/jobs/new`, `/company/jobs/:id/edit`)

- Kategori dimuat dari CAT-00; mode edit memuat detail CJOB-03 dan mengisi form.
- Validasi klien: field wajib, panjang judul/lokasi, format deadline
  `YYYY-MM-DD`, kuota 1–65535, durasi 1–255 bulan.
- Payload mengirim `requirements`, `quota`, dan `duration_months` sebagai `null`
  bila kosong; `status`/`company_id` tidak pernah dikirim.
- Tombol **Simpan sebagai Draft** / **Simpan Perubahan** nonaktif saat menyimpan;
  galat 422 server dipetakan ke field, galat lain ditampilkan sebagai alert.
- Sukses mengalihkan ke `/company/jobs` dengan pesan flash.

---

### 6. Testing

#### Backend — `php artisan test`

**104 test, 669 assertion — lulus.**

Cakupan `CompanyJobTest` (13 test):

- tamu 401 dan role Student/Admin 403 pada daftar dan pembuatan.
- daftar hanya memuat lowongan milik Company, dapat difilter status, dan
  mengekspos kategori/perusahaan.
- paginasi 10 per halaman, urutan terbaru lebih dulu (halaman 1 dan 2).
- filter `status`/`page` tidak valid → 422.
- pembuatan selalu Draft; `status`/`company_id` payload diabaikan.
- field opsional kosong tersimpan `null`.
- validasi wajib/format/rentang → 422.
- detail/ubah/hapus/publikasi/penutupan lowongan perusahaan lain → 404.
- update tidak mengubah status dan tetap mempertahankan pemilik.
- hapus lowongan tanpa lamaran → 204; dengan lamaran → 409.
- publikasi Pending/Rejected → 403.
- transisi Draft → Published → Closed, publikasi/penutupan ganda → 409, lowongan
  Closed tidak dapat dibuka kembali.
- publikasi ditolak 409 bila deadline sudah lewat menurut Asia/Jakarta, tetapi
  deadline hari ini masih boleh dipublikasikan.

Cakupan `CloseExpiredJobsTest` (2 test):

- perintah menutup hanya lowongan Published yang deadline-nya sudah lewat
  (tanggal Asia/Jakarta), tidak menyentuh Draft/Closed/deadline hari ini.
- lowongan kedaluwarsa tidak tampil publik dan menjadi 404 setelah ditutup.

Pemeriksaan kualitas: `php vendor/bin/pint --format agent` lulus;
`php artisan schedule:list` menampilkan `jobs:close-expired` harian pukul 00:00.

#### Frontend — `npm test`

**92 test, 12 file — lulus.** `npx tsc --noEmit` dan `npm run build` lulus.

- `CompanyJobsPage.test.tsx` (11 test): tampilan daftar & aksi sesuai status,
  filter status + keadaan kosong, publikasi, galat 403, penutupan, hapus dengan
  konfirmasi, batal hapus, galat 409 hapus, pesan flash, galat muat + coba lagi,
  navigasi ke form buat/edit.
- `CompanyJobFormPage.test.tsx` (6 test): buat lowongan + payload + flash,
  field opsional `null`, validasi wajib tanpa API, edit memuat data & menyimpan,
  pemetaan galat 422 ke field, lowongan tidak ditemukan (404).

---

### 7. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-15 / CJOB-01: Company melihat lowongan miliknya, 10/halaman, filter status, meta paginasi | ✅ |
| CJOB-02: Company membuat lowongan; status awal selalu Draft | ✅ |
| CJOB-03/CJOB-04: detail dan edit hanya untuk lowongan milik sendiri; status tidak berubah dari payload | ✅ |
| CJOB-05 / K-09: hapus hanya bila belum ada lamaran; jika ada → 409 | ✅ |
| CJOB-06 / BR-02: publikasi hanya oleh Company Approved dan hanya dari Draft | ✅ |
| CJOB-06: publikasi ditolak 409 bila deadline sudah lewat (Asia/Jakarta) | ✅ |
| CJOB-07 / O-07: hanya Published → Closed; Closed tidak dapat dibuka kembali | ✅ |
| BR-06 / D-03: lowongan milik perusahaan lain/tidak ada → 404; role salah → 403; tamu → 401 | ✅ |
| D-04: perintah `jobs:close-expired` menutup lowongan kedaluwarsa dan terjadwal harian | ✅ |
| UI-11: daftar, form buat/edit, publikasi, penutupan, hapus dengan konfirmasi, keadaan memuat/kosong/galat | ✅ |
| Test backend (104) & frontend (92) lulus; type-check, build, dan Pint bersih | ✅ |

---

### 8. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-18 | Halaman pelamar Company dan endpoint unduhan CV privat (APP-05) belum ada; `action_url` notifikasi lamaran masih menunjuk route tersebut | Phase Lamaran/Company |
| N-20 | Penutupan otomatis bergantung pada cron `php artisan schedule:run`; kueri publik tetap aman bila penjadwal belum aktif | konfigurasi produksi |
| N-21 | Kuota lowongan bersifat informasional (Q-9); belum membatasi jumlah lamaran yang diterima | sesuai SRS |
| N-22 | Form edit tidak menampilkan pratinjau publik; verifikasi tampilan dilakukan lewat halaman `/jobs/{id}` | opsional |

**Status:** Phase 7 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.

---

<a id="phase-8"></a>

## PHASE 8 — RIWAYAT, PEMBATALAN LAMARAN & JADWAL WAWANCARA STUDENT

**Tanggal:** 21 Desember 2026
**Acuan:** SRS v0.7 FR-11, FR-12, FR-13, FR-27, BR-08, BR-09, K-03, K-07, APP-02, APP-03, APP-04, INT-01, UI-08, UI-09, D-03, D-08, O-04
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 8 menyelesaikan sisi **Student** dari siklus lamaran
> (riwayat, timeline status, pembatalan, jadwal wawancara). Manajemen pelamar
> dan penjadwalan wawancara oleh **Company** (APL-01, APL-02, APP-05, STS-01,
> INT-02, INT-03; UI-12, UI-13) dikerjakan pada fase berikutnya.

---

### 1. Tujuan

Menyediakan halaman dan API nyata bagi Student untuk melihat daftar lamaran
miliknya (FR-11), memeriksa detail lamaran beserta timeline perubahan status
(FR-12), membatalkan lamaran yang belum berstatus akhir (FR-27), dan melihat
jadwal wawancara yang terkait dengan lamarannya (FR-13). Seluruh akses dibatasi
pada kepemilikan data Student yang login (BR-08) dan setiap perubahan status
dicatat dalam riwayat (BR-09).

---

### 2. Analisis & Keputusan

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

### 3. Kontrak API yang Diimplementasikan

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

### 4. File

#### Backend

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

#### Frontend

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

### 5. Testing

#### Backend — `php artisan test`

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

#### Frontend — `npm test -- --run`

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

### 6. Acceptance Criteria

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

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-18 | Halaman pelamar Company dan endpoint unduhan CV privat (APL-01, APL-02, APP-05) belum ada; `action_url` notifikasi lamaran/pembatalan masih menunjuk `/company/applicants/{id}` | Phase Company Applicants |
| N-23 | Pembuatan jadwal wawancara (INT-02/03) dan perubahan status oleh Company (STS-01) belum ada sehingga UI-09 baru menampilkan data yang tersedia di basis data | Phase Company Applicants |
| N-24 | Halaman notifikasi dalam aplikasi (UI-20; NTF-01/02) belum ada; notifikasi baru tersimpan di tabel `notifications` | Phase Notifikasi |

**Status:** Phase 8 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.

---

<a id="phase-9"></a>

## PHASE 9 — MANAJEMEN PELAMAR COMPANY, STATUS SELEKSI & PENJADWALAN WAWANCARA

**Tanggal:** 21 Desember 2026
**Acuan:** SRS v0.7 FR-17, FR-18, FR-19, FR-20, FR-28, BR-06…BR-09, K-08, APL-01, APL-02, APP-05, STS-01, INT-02, INT-03, UI-12, UI-13, D-03, O-02, O-04, NFR-23
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 9 menyelesaikan sisi **Company** dari siklus lamaran:
> daftar & detail pelamar, unduhan CV privat, perubahan status seleksi, serta
> pembuatan dan perubahan jadwal wawancara. Halaman notifikasi dalam aplikasi
> (UI-20; NTF-01/NTF-02) tetap menjadi pekerjaan fase berikutnya; notifikasi
> baru tersimpan di tabel `notifications`.

---

### 1. Tujuan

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

### 2. Analisis & Keputusan

#### 2.1 Otorisasi & kepemilikan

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

#### 2.2 APL-01 — daftar pelamar per lowongan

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

#### 2.3 APL-02 — detail pelamar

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

#### 2.4 STS-01 — perubahan status seleksi (FR-19)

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

#### 2.5 APP-05 — unduhan CV privat (FR-18)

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

#### 2.6 INT-02 — membuat jadwal wawancara (FR-20)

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

#### 2.7 INT-03 — mengubah jadwal wawancara (FR-20)

- `PUT /api/company/interviews/{interview}` dengan body dan validasi yang sama
  dengan INT-02.
- `ApplicationService::updateInterview` mengunci lamaran lalu wawancara:
  - Hanya boleh selama status lamaran **Interview**; selain itu → **409**
    `Jadwal wawancara hanya dapat diubah selama lamaran berstatus Interview.`
  - Memperbarui `scheduled_at` (UTC), `location`, `notes`; status lamaran dan
    riwayat tidak berubah.
  - Student menerima notifikasi `InterviewUpdated`.
- Respons **200** `{data: InterviewResource}`.

#### 2.8 Notifikasi database (FR-28, O-04)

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

#### 2.9 Frontend UI-12 / UI-13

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

### 3. Kontrak API yang Diimplementasikan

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

### 4. File

#### Backend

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

#### Frontend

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

### 5. Testing

#### Backend — `php artisan test --compact`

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

#### Frontend — `npm test -- --run`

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

### 6. Acceptance Criteria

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

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-18 | **Selesai** — halaman pelamar Company dan endpoint unduhan CV privat (APL-01, APL-02, APP-05) sudah tersedia; notifikasi lamaran/pembatalan kini menunjuk route nyata | Ditutup pada Phase 9 |
| N-23 | **Selesai** — STS-01, INT-02, INT-03 beserta UI-13 sudah tersedia | Ditutup pada Phase 9 |
| N-24 | Halaman notifikasi dalam aplikasi (UI-20; NTF-01/NTF-02) belum ada; notifikasi baru tersimpan di tabel `notifications` | Phase Notifikasi |
| N-25 | APL-02 menyertakan koleksi `interviews` tambahan di luar bentuk literal SRS `Application+profile+histories` untuk mendukung UI-13 tanpa endpoint baru | Dipertahankan; terdokumentasi di §2.3 |
| N-26 | Perubahan jadwal wawancara hanya dapat dilakukan saat status lamaran Interview; bila Company mengubah status ke Accepted/Rejected, jadwal lama tetap tersimpan sebagai riwayat data (tidak ada endpoint pembatalan wawancara sesuai SRS) | Sesuai SRS |

**Status:** Phase 9 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.

---

<a id="phase-10"></a>

## PHASE 10 — NOTIFIKASI DALAM APLIKASI (UI-20, NTF-01, NTF-02)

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

### 1. Tujuan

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

### 2. Analisis & Keputusan

#### 2.1 Otorisasi & kepemilikan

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

#### 2.2 NTF-01 — daftar notifikasi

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

#### 2.3 NTF-02 — tandai sudah dibaca

- `PATCH /api/notifications/{notification}/read` tanpa body.
- Bila `read_at` masih `null`, controller memanggil `markAsRead()` Laravel
  sehingga `read_at` terisi waktu saat ini (UTC). Bila sudah pernah dibaca,
  `read_at` **tidak diubah** (idempoten).
- Respons **200** `{data: Notification}` berisi bentuk resource yang sama
  dengan NTF-01, termasuk `read_at` terbaru.

#### 2.4 Produsen notifikasi yang ada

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

#### 2.5 Frontend UI-20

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

### 3. Kontrak API yang Diimplementasikan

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

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Http/Controllers/Api/NotificationController.php` | `index` (NTF-01, milik sendiri, 10/halaman, terbaru dulu) dan `markAsRead` (NTF-02, cek kepemilikan → 404, idempoten) |
| `app/Http/Resources/NotificationResource.php` | Bentuk `Notification` (`id`, `title`, `message`, `action_url`, `read_at`, `created_at`; tanpa `type`) |
| `routes/api.php` | Dua route NTF-01/NTF-02 pada grup `auth:sanctum, active` |
| `tests/Feature/NotificationTest.php` | 7 test NTF-01/NTF-02 |

#### Frontend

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

### 5. Testing

#### Backend — `php artisan test --compact`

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

#### Frontend — `npm test -- --run`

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

### 6. Acceptance Criteria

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

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-15 / N-24 | **Selesai** — halaman Notifikasi UI-20 dan endpoint NTF-01/NTF-02 sudah tersedia | Ditutup pada Phase 10 |
| N-14 | Halaman `/admin/companies` (verifikasi perusahaan) belum ada; `action_url` notifikasi pengajuan verifikasi Admin sudah tampil dan dapat diklik, tetapi baru mendarat di halaman nyata setelah modul Admin dibuat | Phase Admin |
| N-27 | Notifikasi **hasil verifikasi perusahaan** ke Company (FR-28) belum dibuat karena keputusan Admin (ADV-02) baru diimplementasikan pada fase Admin | Phase Admin |
| N-28 | Tidak ada endpoint "tandai semua dibaca" atau "jumlah belum dibaca" karena daftar endpoint SRS hanya NTF-01/NTF-02; halaman menandai satu notifikasi per aksi | Sesuai SRS |

**Status:** Phase 10 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya.

---

<a id="phase-11"></a>

## PHASE 11 — MANAJEMEN PENGGUNA ADMIN (UI-14, FR-21)

**Tanggal:** 22 Desember 2026
**Acuan:** SRS v0.7 FR-21, K-11, Q-8, ADU-01…ADU-03, UI-14, O-01, D-03, NFR-21, NFR-22, BR-01, BR-06
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 11 menyelesaikan halaman **Manajemen Pengguna (UI-14)**
> beserta endpoint **ADU-01**, **ADU-02**, dan **ADU-03**. Modul Admin lainnya
> (verifikasi perusahaan/UI-15, manajemen kategori/UI-16, pemantauan
> lowongan & lamaran/UI-17, statistik & ekspor PDF/UI-18) dikerjakan pada
> fase-fase berikutnya.

---

### 1. Tujuan

Menyediakan pengelolaan akun pengguna oleh Admin (FR-21):

- melihat seluruh pengguna (Student, Company, Admin) dengan filter peran,
  pencarian nama/email, dan paginasi melalui `GET /api/admin/users` (ADU-01);
- menonaktifkan atau mengaktifkan akun melalui
  `PATCH /api/admin/users/{user}` (ADU-02);
- menghapus akun yang tidak memiliki lowongan atau lamaran melalui
  `DELETE /api/admin/users/{user}` (ADU-03);
- menyediakan halaman **Pengguna** (UI-14) yang hanya dapat diakses Admin,
  lengkap dengan keadaan memuat, kosong, galat, paginasi, serta konfirmasi
  hapus.

---

### 2. Analisis & Keputusan

#### 2.1 Otorisasi & keamanan

- Ketiga route berada pada grup `auth:sanctum`, `active`, dan `role:admin`
  dengan prefix `/api/admin` (NFR-21). Tamu → **401**; Student/Company → **403**;
  akun nonaktif (termasuk Admin nonaktif) → **401** `Akun Anda dinonaktifkan.
  Hubungi administrator.`
- Akun Admin tetap hanya dibuat melalui seeder (K-11, BR-01); tidak ada
  endpoint registrasi/ubah role pada modul ini.
- **Q-8:** Admin tidak dapat menonaktifkan atau menghapus akunnya sendiri →
  **409** (`Admin tidak dapat menonaktifkan akunnya sendiri.` /
  `Admin tidak dapat menghapus akunnya sendiri.`) untuk mencegah lockout.
- ID pengguna yang tidak ada → **404** `Data atau halaman tidak ditemukan.`
  (D-03).
- `AdminUserResource` tidak pernah mengekspos `password` maupun
  `remember_token`.

#### 2.2 ADU-01 — daftar pengguna

- `GET /api/admin/users?role=&q=&page=`
- Mengembalikan seluruh pengguna semua role, diurutkan `created_at` menurun
  lalu `id` menurun (terbaru lebih dulu), **10 per halaman** (Q-10) beserta
  `meta` paginasi dan `links` yang mempertahankan query string.
- Filter `role` harus salah satu nilai enum `student|company|admin`
  (selain itu **422**); `q` mencocokkan `name` **atau** `email` (LIKE,
  maksimal 255 karakter); `page` bilangan bulat ≥ 1.
- Bentuk `data:User`:

  | Field | Tipe | Keterangan |
  |---|---|---|
  | `id` | integer | ID pengguna |
  | `name` | string | Nama |
  | `email` | string | Email |
  | `role` | `student` \| `company` \| `admin` | Peran |
  | `is_active` | boolean | Status aktif akun |
  | `created_at` | string (ISO-8601) \| null | Waktu pendaftaran |

#### 2.3 ADU-02 — aktifkan / nonaktifkan pengguna

- `PATCH /api/admin/users/{user}` dengan body `{ "is_active": boolean }`.
- `is_active` wajib dan harus boolean (**422** dengan pesan
  `Status aktif wajib diisi.` / `Status aktif harus berupa boolean.`).
- Field lain pada body diabaikan; hanya `is_active` yang berubah dan respons
  mengembalikan resource terbaru.
- Admin yang menonaktifkan akunnya sendiri → **409**; mengaktifkan akunnya
  sendiri (sudah aktif) tetap **200**.
- Dampak: akun nonaktif ditolak saat login dengan pesan
  `Akun Anda dinonaktifkan. Hubungi administrator.` dan ditolak **401** oleh
  middleware `active` pada request berikutnya; setelah diaktifkan kembali,
  pengguna dapat login seperti biasa.

#### 2.4 ADU-03 — hapus pengguna

- `DELETE /api/admin/users/{user}` → **204** tanpa isi.
- Ditolak **409** bila:
  - Company masih memiliki lowongan (`companies` → `jobs`), atau
  - Student masih memiliki lamaran (`student_profiles` → `applications`).
    Pesan: `Akun yang memiliki lowongan atau lamaran tidak dapat dihapus.
    Nonaktifkan akun untuk menghentikan aksesnya.` (FR-21, O-01, K-09).
- Admin tidak dapat menghapus akunnya sendiri → **409** (Q-8); Admin lain
  tetap dapat dihapus oleh Admin.
- Penghapusan berjalan dalam satu transaksi: notifikasi milik pengguna
  (tabel polymorphic `notifications`, tanpa foreign key fisik) dihapus manual,
  lalu baris `users` dihapus; profil terkait (`student_profiles`, `companies`)
  ikut terhapus melalui CASCADE basis data. Notifikasi pengguna lain tidak
  tersentuh.

#### 2.5 Frontend UI-14

- **Route `/admin/users`** dilindungi `ProtectedRoute` dengan
  `roles={['admin']}`; role lain diarahkan ke halaman 403/beranda sesuai
  guard yang ada.
- **Navbar** (`AppLayout`) menampilkan menu **Pengguna** (`/admin/users`)
  hanya untuk Admin, sebelum menu **Notifikasi** dan **Akun**.
- **Dashboard Admin** mengganti kartu "Modul berikutnya" menjadi dua kartu:
  kartu **Manajemen Pengguna** dengan tautan **Kelola Pengguna** ke
  `/admin/users`, dan kartu **Modul berikutnya** yang mencantumkan sisa modul
  Admin (verifikasi perusahaan, kategori, pemantauan, statistik).
- **Halaman Pengguna** (`AdminUsersPage`):
  - Header dan deskripsi; tanpa aksi ubah data selain status dan hapus.
  - Form pencarian **Cari Pengguna** (nama/email, di-trim) + **Filter Peran**
    (Semua Peran/Student/Company/Admin) + tombol **Cari** dan **Reset**;
    filter diterapkan saat **Cari** ditekan dan selalu kembali ke halaman 1.
  - Ringkasan `Menampilkan x–y dari n pengguna` (atau `Tidak ada pengguna`).
  - Tabel: Nama (dengan penanda **Akun Anda** untuk baris sendiri), Email,
    Peran (`ROLE_LABEL`), Terdaftar (`formatDate`), Status (label teks
    **Aktif** / **Nonaktif**), Aksi.
  - Tombol **Nonaktifkan** / **Aktifkan** memanggil ADU-02; selama request
    berjalan tombol berubah menjadi **Menonaktifkan…** / **Mengaktifkan…** dan
    seluruh tombol aksi dinonaktifkan. Sukses memperbarui baris di tempat
    tanpa memuat ulang daftar dan menampilkan pesan
    `Akun "…" berhasil diaktifkan/dinonaktifkan.`; gagal menampilkan pesan
    galat (`role="alert"`).
  - Tombol **Hapus** membuka `ConfirmDialog` **Hapus Pengguna?** yang memuat
    nama dan email target; setelah dikonfirmasi memanggil ADU-03, menghapus
    baris dari daftar, memperbarui `meta` (dan mundur satu halaman bila
    halaman menjadi kosong), serta menampilkan pesan
    `Akun "…" berhasil dihapus.`. Galat 409 (misalnya akun berlowongan/lamaran)
    ditampilkan sebagai `role="alert"` dan pengguna tetap di daftar.
  - Untuk baris akun sendiri, tombol **Nonaktifkan** dan **Hapus**
    dinonaktifkan dengan `title` penjelasan.
  - Keadaan memuat (`Memuat daftar pengguna…`), galat muat + **Coba Lagi**,
    kosong (**Belum Ada Pengguna** / **Tidak Ada Pengguna yang Cocok** +
    **Reset Filter**), dan paginasi **Sebelumnya / Berikutnya** dengan
    `Halaman x dari y` bila `last_page > 1`.

---

### 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Request | Sukses | Galat |
|---|---|---|---|---|---|
| ADU-01 | `GET /api/admin/users` | sesi aktif; Admin | `role`, `q`, `page` (opsional) | 200 `{data: User[], meta, links}` 10/halaman | 401, 403, 422 |
| ADU-02 | `PATCH /api/admin/users/{user}` | sesi aktif; Admin | `is_active` (wajib boolean) | 200 `{data: User}` | 401, 403, 404, 409, 422 |
| ADU-03 | `DELETE /api/admin/users/{user}` | sesi aktif; Admin | – | 204 tanpa isi | 401, 403, 404, 409 |

Contoh respons ADU-01:

```json
{
  "data": [
    {
      "id": 12,
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "role": "student",
      "is_active": true,
      "created_at": "2026-12-10T08:00:00.000000Z"
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": {
    "current_page": 1,
    "from": 1,
    "last_page": 1,
    "links": [],
    "path": "http://localhost/api/admin/users",
    "per_page": 10,
    "to": 1,
    "total": 1
  }
}
```

Contoh respons ADU-02 (200):

```json
{
  "data": {
    "id": 12,
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "role": "student",
    "is_active": false,
    "created_at": "2026-12-10T08:00:00.000000Z"
  }
}
```

Pesan galat utama:

- Tamu (401): `Sesi tidak valid atau telah berakhir. Silakan masuk kembali.`
- Akun nonaktif (401): `Akun Anda dinonaktifkan. Hubungi administrator.`
- Non-Admin (403): `Anda tidak memiliki akses ke halaman ini.`
- Tidak ada (404): `Data atau halaman tidak ditemukan.`
- Nonaktifkan diri sendiri (409): `Admin tidak dapat menonaktifkan akunnya sendiri.`
- Hapus diri sendiri (409): `Admin tidak dapat menghapus akunnya sendiri.`
- Hapus akun berlowongan/berlamaran (409): `Akun yang memiliki lowongan atau
  lamaran tidak dapat dihapus. Nonaktifkan akun untuk menghentikan aksesnya.`
- Validasi (422): `Status aktif wajib diisi.` / `Status aktif harus berupa
  boolean.`

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Http/Controllers/Api/Admin/UserController.php` | `index` (ADU-01), `update` (ADU-02, cek Q-8), `destroy` (ADU-03, cek O-01/Q-8, hapus notifikasi + user dalam transaksi) |
| `app/Http/Requests/AdminUser/IndexAdminUserRequest.php` | Validasi `role` (enum), `q` (string ≤255), `page` (integer ≥1) |
| `app/Http/Requests/AdminUser/UpdateAdminUserRequest.php` | Validasi `is_active` (required boolean) + pesan Indonesia |
| `app/Http/Resources/AdminUserResource.php` | Bentuk `data:User` tanpa `password`/`remember_token` |
| `routes/api.php` | Tiga route ADU-01…03 pada grup `auth:sanctum, active, role:admin` prefix `admin` |
| `tests/Feature/AdminUserTest.php` | 12 test ADU-01…03 |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `AdminUser`, `AdminUserFilters` |
| `src/lib/api.ts` | `api.adminUsers.list` (ADU-01), `updateStatus` (ADU-02), `remove` (ADU-03) |
| `src/pages/admin/AdminUsersPage.tsx` | UI-14 halaman Pengguna: pencarian, filter peran, tabel, aksi status/hapus, dialog konfirmasi, paginasi, keadaan memuat/kosong/galat |
| `src/App.tsx` | Route `/admin/users` (khusus Admin) |
| `src/components/layout/AppLayout.tsx` | Menu **Pengguna** di navbar hanya untuk Admin |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Manajemen Pengguna** dengan tautan **Kelola Pengguna** untuk Admin |
| `src/lib/api.test.ts` | +1 test untuk `api.adminUsers` |
| `src/pages/admin/AdminUsersPage.test.tsx` | 10 test halaman Pengguna |
| `src/components/layout/AppLayout.test.tsx` | +1 test menu **Pengguna** hanya untuk Admin |

---

### 5. Testing

#### Backend — `php artisan test --compact`

**160 test, 1435 assertion — lulus.** (148 test/1311 assertion Phase 0–10 +
12 test/124 assertion Phase 11)

Cakupan `AdminUserTest` (12 test, 124 assertion):

- tamu → 401 pada ADU-01/02/03; Student dan Company → 403 pada ketiganya;
  Admin nonaktif → 401 dengan pesan penonaktifan; data tidak berubah;
- daftar menampilkan semua role dengan bentuk resource lengkap, urutan
  terbaru lebih dulu, `meta.total/per_page/current_page`, tanpa `password`
  dan `remember_token` di respons;
- filter `role`, pencarian `q` pada nama atau email, kombinasi keduanya, dan
  hasil kosong;
- paginasi 10 per halaman (12 pengguna → 10 + 2), `meta.from/to`,
  `links.prev` mempertahankan query `role`;
- validasi `role` tidak dikenal dan `page=0` → 422;
- ADU-02 menonaktifkan lalu mengaktifkan Student: field lain pada body
  diabaikan; login ditolak dengan pesan akun dinonaktifkan saat nonaktif dan
  berhasil lagi setelah diaktifkan;
- Admin tidak dapat menonaktifkan akunnya sendiri → 409; mengaktifkan akun
  sendiri → 200;
- validasi `is_active` kosong/bukan boolean → 422 dengan pesan Indonesia;
  pengguna tidak ada → 404;
- hapus Student tanpa lamaran → 204, `users`, `student_profiles`, dan
  notifikasinya terhapus; notifikasi Admin lain tetap ada;
- hapus Company tanpa lowongan → 204, `users` dan `companies` terhapus;
- hapus Company berlowongan atau Student berlamaran → 409 dan data tetap;
- Admin tidak dapat menghapus akunnya sendiri → 409; 404 untuk pengguna tidak
  ada; Admin lain dapat dihapus.

Pemeriksaan kualitas: `php vendor/bin/pint --dirty --format agent` lulus;
`php artisan route:list --path=api/admin` menampilkan 3 route (GET, PATCH,
DELETE).

#### Frontend — `npx vitest run`

**152 test, 22 file — lulus.** `npx tsc --noEmit` lulus; `npm run build`
lulus (1697 modul; `dist/assets/index-1-kHZXqk.js` 462.69 kB, CSS 32.63 kB).

Test baru:

- `AdminUsersPage.test.tsx` (10 test): tampilan baris (peran, status, tanggal,
  aksi sesuai kepemilikan; akun sendiri dinonaktifkan); pencarian + filter
  peran + reset; indikator memuat dan status sibuk saat mengubah status lalu
  aktifkan kembali; galat aksi 409 pada perubahan status; dialog konfirmasi
  hapus (batal dan setuju) serta pembaruan `meta`; galat 409 saat menghapus
  akun berlowongan/berlamaran; keadaan kosong tanpa filter; keadaan kosong
  akibat filter + **Reset Filter**; galat muat + **Coba Lagi**; paginasi
  halaman 1 → 2;
- `AppLayout.test.tsx` (+1 test): menu **Pengguna** (`/admin/users`) hanya
  tampil untuk Admin dan tidak tampil untuk Student/Company;
- `api.test.ts` (+1 test): `adminUsers.list({role, q, page})` memanggil
  `/api/admin/users?role=student&q=budi&page=2` (q di-trim);
  `updateStatus(id, false)` meminta CSRF lalu `PATCH /api/admin/users/{id}`
  dengan `{is_active: false}`; `remove(id)` memanggil `DELETE` dan menerima
  204.

Catatan: uji smoke live melalui server tidak dapat dijalankan pada fase ini
karena MySQL lokal (`127.0.0.1:3306`) tidak aktif saat verifikasi; permintaan
`/api/user` melalui Vite proxy gagal 500 akibat koneksi basis data ditolak.
Verifikasi dilakukan melalui PHPUnit, Vitest/RTL, type-check, build, dan
pemeriksaan daftar route. `frontend/dist` dihasilkan oleh `npm run build` dan
tidak di-commit (diabaikan git).

---

### 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-21 / ADU-01: Admin melihat daftar seluruh pengguna dengan filter `role`, pencarian `q`, paginasi 10/halaman | ✅ |
| FR-21 / ADU-02: Admin menonaktifkan atau mengaktifkan akun; `is_active` berubah; validasi boolean | ✅ |
| FR-21: akun nonaktif tidak dapat login dan ditolak middleware `active`; dapat login lagi setelah diaktifkan | ✅ |
| FR-21 / ADU-03: Admin menghapus akun tanpa lowongan/lamaran (204); akun berlowongan/berlamaran ditolak 409 | ✅ |
| Q-8: Admin tidak dapat menonaktifkan atau menghapus akunnya sendiri (409) | ✅ |
| O-01: data terkait (profil, notifikasi) dibersihkan saat akun dihapus; notifikasi pengguna lain aman | ✅ |
| K-11 / NFR-22: tidak ada jalur pembuatan/ubah role Admin melalui modul ini | ✅ |
| UI-14: halaman Pengguna khusus Admin, menu navbar, keadaan memuat/kosong/galat, konfirmasi hapus, paginasi, tombol akun sendiri nonaktif | ✅ |
| Keamanan: tamu 401; Student/Company 403; akun nonaktif 401; 404 untuk ID tidak ada; password tidak diekspos | ✅ |
| Test backend (160) & frontend (152) lulus; type-check, build, dan Pint bersih | ✅ |

---

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-14 | Halaman `/admin/companies` (verifikasi perusahaan) belum ada; `action_url` notifikasi pengajuan verifikasi Admin sudah tampil dan dapat diklik, tetapi baru mendarat di halaman nyata setelah modul Admin dibuat | Phase Admin berikutnya |
| N-27 | Notifikasi **hasil verifikasi perusahaan** ke Company (FR-28) belum dibuat karena keputusan Admin (ADV-02) baru diimplementasikan pada fase Admin | Phase Admin berikutnya |
| N-29 | Penonaktifan akun tidak mencabut token/sesi Sanctum yang sudah ada; akses tetap terhenti karena middleware `active` menolak setiap request dengan 401. Sesi lama tidak dihapus dari tabel `sessions` | Perilaku diterima; sesuaikan bila SRS meminta pencabutan sesi |
| N-30 | Pemeriksaan keberadaan lowongan/lamaran sebelum hapus (O-01) berupa pengecekan aplikatif, bukan foreign key `RESTRICT` di basis data; tetap aman di bawah transaksi karena baris pengguna dihapus setelah pengecekan | Sesuai skema Phase 3 (9 tabel tidak diubah) |

**Status:** Phase 11 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya (verifikasi perusahaan Admin: ADV-01/ADV-02, UI-15).

---

<a id="phase-12"></a>

## PHASE 12 — VERIFIKASI PERUSAHAAN ADMIN (UI-15, FR-22)

**Tanggal:** 22 Desember 2026
**Acuan:** SRS v0.7 FR-22, FR-28, K-01, K-02, Q-10, ADV-01, ADV-02, UI-15, UC-02, D-03, NFR-21, NFR-22
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 12 menyelesaikan halaman **Verifikasi Perusahaan
> (UI-15)** beserta endpoint **ADV-01** dan **ADV-02**, sekaligus menutup utang
> teknis **N-14** (halaman `/admin/companies`) dan **N-27** (notifikasi hasil
> verifikasi ke Company). Modul Admin lainnya (kategori/UI-16, pemantauan
> lowongan & lamaran/UI-17, statistik & ekspor PDF/UI-18) dikerjakan pada
> fase-fase berikutnya.

---

### 1. Tujuan

Menyediakan verifikasi perusahaan oleh Admin (FR-22, UC-02):

- melihat daftar perusahaan dengan filter status dan paginasi melalui
  `GET /api/admin/companies` (ADV-01), pengajuan verifikasi terbaru lebih dulu;
- menetapkan keputusan **Approved** atau **Rejected** beserta alasan
  penolakan melalui `POST /api/admin/companies/{company}/decision` (ADV-02);
- mengirim notifikasi database hasil verifikasi ke Company pemilik (FR-28);
- menyediakan halaman **Verifikasi Perusahaan** (UI-15) yang hanya dapat
  diakses Admin, lengkap dengan filter status, kartu perusahaan, modal
  tinjauan, keadaan memuat/kosong/galat, dan paginasi.

---

### 2. Analisis & Keputusan

#### 2.1 Otorisasi & keamanan

- Kedua route berada pada grup `auth:sanctum`, `active`, dan `role:admin`
  dengan prefix `/api/admin` (NFR-21). Tamu → **401**; Student/Company → **403**;
  akun nonaktif (termasuk Admin nonaktif) → **401** `Akun Anda dinonaktifkan.
  Hubungi administrator.`
- ID perusahaan yang tidak ada → **404** `Data atau halaman tidak ditemukan.`
  (D-03).
- `AdminCompanyResource` menyertakan pemilik (`user`: `id`, `name`, `email`)
  tanpa `password` maupun `remember_token`.
- Keputusan hanya boleh ditetapkan untuk perusahaan berstatus **Pending** yang
  telah mengajukan (`submitted_at` terisi); selain itu **409**
  `Hanya perusahaan berstatus Pending yang telah mengajukan verifikasi yang dapat diputuskan.`
  (Architecture §6.4, UC-02). Data tidak berubah pada kasus 409.

#### 2.2 ADV-01 — daftar perusahaan

- `GET /api/admin/companies?status=&page=`
- Urutan: perusahaan yang belum mengajukan (`submitted_at IS NULL`) berada di
  akhir; sisanya diurutkan `submitted_at` menurun lalu `id` menurun (pengajuan
  terbaru lebih dulu), **10 per halaman** (Q-10) beserta `meta` paginasi dan
  `links` yang mempertahankan query string.
- Filter `status` opsional dan harus salah satu nilai enum
  `pending|approved|rejected` (selain itu **422**); `page` bilangan bulat ≥ 1.
- Bentuk `data:Company`:

  | Field | Tipe | Keterangan |
  |---|---|---|
  | `id` | integer | ID perusahaan |
  | `name` | string | Nama perusahaan |
  | `description` | string \| null | Deskripsi |
  | `address` | string \| null | Alamat |
  | `website` | string \| null | Situs web |
  | `status` | `pending` \| `approved` \| `rejected` | Status verifikasi |
  | `rejection_reason` | string \| null | Alasan penolakan |
  | `submitted_at` | string (ISO-8601) \| null | Waktu pengajuan verifikasi |
  | `is_profile_complete` | boolean | Kelengkapan kolom wajib profil |
  | `created_at` | string (ISO-8601) \| null | Waktu pembuatan |
  | `user` | `{ id, name, email }` | Akun pemilik perusahaan |

  `submitted_at` tetap menunjukkan waktu pengajuan terakhir meskipun status
  sudah diputuskan.

#### 2.3 ADV-02 — keputusan verifikasi

- `POST /api/admin/companies/{company}/decision` dengan body
  `{ "status": "approved" | "rejected", "rejection_reason": "..." }`.
- Validasi `status`: wajib (`Keputusan verifikasi wajib diisi.`), harus berupa
  teks, dan hanya `approved` atau `rejected`
  (`Keputusan verifikasi harus approved atau rejected.`).
- Validasi `rejection_reason`: wajib bila `status=rejected`
  (`Alasan penolakan wajib diisi.`; string berisi spasi saja dianggap kosong),
  harus berupa teks, maksimal 1000 karakter
  (`Alasan penolakan maksimal 1000 karakter.`).
- **Approved:** `rejection_reason` diabaikan dan disimpan `null` (alasan lama
  dibersihkan). **Rejected:** alasan di-trim lalu disimpan.
- Dalam satu transaksi basis data: status dan `rejection_reason` diperbarui,
  lalu pemilik perusahaan menerima notifikasi database
  `CompanyVerificationDecided` (FR-28, menutup N-27):

  | Keputusan | `title` | `message` | `action_url` |
  |---|---|---|---|
  | Approved | `Verifikasi perusahaan disetujui` | `Pengajuan verifikasi perusahaan {nama} telah disetujui. Anda dapat mulai mempublikasikan lowongan.` | `/company/profile` |
  | Rejected | `Verifikasi perusahaan ditolak` | `Pengajuan verifikasi perusahaan {nama} ditolak. Alasan: {alasan}` | `/company/profile` |

- Respons **200** `{ data: Company }` dengan pemilik termuat.

#### 2.4 Siklus ditolak → perbaiki profil → ajukan ulang → disetujui

Diuji end-to-end (K-01, K-02): Admin menolak → Company memperbaiki profil
(status tetap Rejected, alasan tetap tampil) → Company mengajukan ulang
(status kembali Pending, `rejection_reason` dikosongkan, `submitted_at`
diperbarui, Admin menerima notifikasi `CompanyVerificationSubmitted`) →
perusahaan muncul di filter `pending` → Admin menyetujui.

#### 2.5 Frontend UI-15

- **Route `/admin/companies`** dilindungi `ProtectedRoute` dengan
  `roles={['admin']}`.
- **Navbar** (`AppLayout`) menampilkan menu **Perusahaan** (`/admin/companies`)
  hanya untuk Admin, setelah menu **Pengguna**.
- **Dashboard Admin** menambahkan kartu **Verifikasi Perusahaan** dengan
  tautan **Tinjau Verifikasi** ke `/admin/companies`; kartu **Modul berikutnya**
  diperbarui (kategori, pemantauan lowongan dan lamaran, statistik).
- **Halaman Verifikasi Perusahaan** (`AdminCompaniesPage`):
  - Header dan deskripsi; tanpa pencarian (sesuai ADV-01).
  - **Filter Status** dengan default **Pending**
    (Semua Status/Pending/Approved/Rejected; perubahan filter langsung memuat
    ulang dari halaman 1) dan ringkasan
    `Menampilkan x–y dari n perusahaan` (atau `Tidak ada perusahaan`).
  - Kartu perusahaan (`article` berlabel nama): inisial, nama, tanggal
    pengajuan (`formatDateTime`, atau `Belum diajukan`), badge status
    **Pending / Approved / Rejected**, deskripsi, alamat, website (tautan),
    pemilik (`nama · email`), serta kotak `Alasan penolakan` untuk perusahaan
    berstatus Rejected.
  - Tombol **Tinjau** hanya muncul untuk perusahaan Pending yang telah
    mengajukan (`submitted_at` terisi); Pending tanpa pengajuan menampilkan
    `Belum mengajukan verifikasi`, Approved/Rejected menampilkan
    `Verifikasi disetujui` / `Verifikasi ditolak`.
  - Modal **Tinjau Verifikasi: {nama}**: ringkasan status saat ini, deskripsi,
    alamat, website, pemilik akun, dan waktu diajukan; textarea
    **Alasan Penolakan** (maksimal 1000 karakter) dengan keterangan wajib
    diisi jika menolak; tombol **Batal**, **Tolak**, dan **Setujui**.
    Validasi klien menampilkan `Alasan penolakan wajib diisi.`; selama request
    berjalan tombol berubah menjadi **Menolak…** / **Menyetujui…** dan seluruh
    tombol dinonaktifkan; galat server tampil di dalam modal (`role="alert"`)
    dan modal tetap terbuka.
  - Sukses: modal tertutup, alasan dikosongkan, dan pemberitahuan
    `Pengajuan verifikasi "…" berhasil disetujui/ditolak.` ditampilkan. Pada
    filter Pending baris dihapus dan `meta` disesuaikan (mundur satu halaman
    bila halaman menjadi kosong); pada filter Semua Status kartu diperbarui di
    tempat; pada hasil yang cocok dengan filter lain kartu diganti di tempat.
  - Keadaan memuat (`Memuat daftar perusahaan…`), galat muat + **Coba Lagi**,
    kosong (`Tidak Ada Perusahaan yang Cocok` + deskripsi per status +
    **Tampilkan Semua Status**; atau `Belum Ada Perusahaan` pada filter semua),
    dan paginasi **Sebelumnya / Berikutnya** dengan `Halaman x dari y` bila
    `last_page > 1`.

---

### 3. Kontrak API yang Diimplementasikan

| Kode | Endpoint | Auth/Role | Request | Sukses | Galat |
|---|---|---|---|---|---|
| ADV-01 | `GET /api/admin/companies` | sesi aktif; Admin | `status`, `page` (opsional) | 200 `{data: Company[], meta, links}` 10/halaman | 401, 403, 422 |
| ADV-02 | `POST /api/admin/companies/{company}/decision` | sesi aktif; Admin | `status` (wajib `approved`\|`rejected`), `rejection_reason` (wajib bila rejected, ≤1000) | 200 `{data: Company}` | 401, 403, 404, 409, 422 |

Contoh respons ADV-01:

```json
{
  "data": [
    {
      "id": 3,
      "name": "PT Maju Bersama",
      "description": "Perusahaan pengembang perangkat lunak.",
      "address": "Jl. Sudirman No. 1, Jakarta",
      "website": "https://majubersama.test",
      "status": "pending",
      "rejection_reason": null,
      "submitted_at": "2026-12-20T08:00:00.000000Z",
      "is_profile_complete": true,
      "created_at": "2026-12-18T08:00:00.000000Z",
      "user": { "id": 5, "name": "Rina Pratama", "email": "rina@majubersama.test" }
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": {
    "current_page": 1,
    "from": 1,
    "last_page": 1,
    "links": [],
    "path": "http://localhost/api/admin/companies",
    "per_page": 10,
    "to": 1,
    "total": 1
  }
}
```

Contoh respons ADV-02 (200, keputusan ditolak):

```json
{
  "data": {
    "id": 3,
    "name": "PT Maju Bersama",
    "description": "Perusahaan pengembang perangkat lunak.",
    "address": "Jl. Sudirman No. 1, Jakarta",
    "website": "https://majubersama.test",
    "status": "rejected",
    "rejection_reason": "Alamat perusahaan tidak sesuai dengan domisili.",
    "submitted_at": "2026-12-20T08:00:00.000000Z",
    "is_profile_complete": true,
    "created_at": "2026-12-18T08:00:00.000000Z",
    "user": { "id": 5, "name": "Rina Pratama", "email": "rina@majubersama.test" }
  }
}
```

Pesan galat utama:

- Tamu (401): `Sesi tidak valid atau telah berakhir. Silakan masuk kembali.`
- Akun nonaktif (401): `Akun Anda dinonaktifkan. Hubungi administrator.`
- Non-Admin (403): `Anda tidak memiliki akses ke halaman ini.`
- Tidak ada (404): `Data atau halaman tidak ditemukan.`
- Bukan Pending / belum mengajukan / sudah diputuskan (409): `Hanya perusahaan
  berstatus Pending yang telah mengajukan verifikasi yang dapat diputuskan.`
- Validasi (422): `Keputusan verifikasi wajib diisi.` / `Keputusan verifikasi
  harus approved atau rejected.` / `Alasan penolakan wajib diisi.` /
  `Alasan penolakan maksimal 1000 karakter.`

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Http/Controllers/Api/Admin/CompanyVerificationController.php` | `index` (ADV-01), `decision` (ADV-02, guard 409, transaksi + notifikasi) |
| `app/Http/Requests/AdminCompany/IndexAdminCompanyRequest.php` | Validasi `status` (enum), `page` (integer ≥1) |
| `app/Http/Requests/AdminCompany/DecideCompanyVerificationRequest.php` | Validasi `status` (approved/rejected) dan `rejection_reason` (wajib bila rejected, ≤1000) + pesan Indonesia |
| `app/Http/Resources/AdminCompanyResource.php` | Bentuk `data:Company` + pemilik tanpa data sensitif |
| `app/Notifications/CompanyVerificationDecided.php` | Notifikasi database hasil verifikasi (FR-28) ke Company |
| `routes/api.php` | Dua route ADV-01…02 pada grup `auth:sanctum, active, role:admin` prefix `admin` |
| `tests/Feature/AdminCompanyVerificationTest.php` | 10 test ADV-01/ADV-02 |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `AdminCompany`, `CompanyDecision`, `CompanyDecisionPayload`, `AdminCompanyFilters` |
| `src/lib/api.ts` | `api.adminCompanies.list` (ADV-01), `decide` (ADV-02) |
| `src/pages/admin/AdminCompaniesPage.tsx` | UI-15 halaman Verifikasi Perusahaan: filter status, kartu, modal tinjauan, keputusan Setujui/Tolak, paginasi, keadaan memuat/kosong/galat |
| `src/App.tsx` | Route `/admin/companies` (khusus Admin) |
| `src/components/layout/AppLayout.tsx` | Menu **Perusahaan** di navbar hanya untuk Admin |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Verifikasi Perusahaan** dengan tautan **Tinjau Verifikasi** untuk Admin |
| `src/lib/api.test.ts` | +1 test untuk `api.adminCompanies` |
| `src/pages/admin/AdminCompaniesPage.test.tsx` | 10 test halaman Verifikasi Perusahaan |
| `src/components/layout/AppLayout.test.tsx` | +1 test menu **Perusahaan** hanya untuk Admin |

---

### 5. Testing

#### Backend — `php artisan test --compact`

**170 test, 1574 assertion — lulus.** (160 test/1435 assertion Phase 0–11 +
10 test/139 assertion Phase 12)

Cakupan `AdminCompanyVerificationTest` (10 test, 139 assertion):

- tamu → 401 pada ADV-01/02; Student dan Company → 403 pada keduanya;
  Admin nonaktif → 401 dengan pesan penonaktifan; data tidak berubah;
- daftar menampilkan seluruh perusahaan dengan bentuk resource lengkap
  (`status` enum, `is_profile_complete`, `user{id,name,email}`, `submitted_at`
  null untuk yang belum mengajukan), urutan pengajuan terbaru lebih dulu dan
  yang belum mengajukan di akhir, tanpa `password`/`remember_token`;
- filter `status` untuk pending/approved/rejected; `status` tidak dikenal dan
  `page=0` → 422;
- paginasi 10 per halaman (11 perusahaan → 10 + 1), `meta.from/to`,
  `links.prev` mempertahankan query `status`;
- ADV-02 menyetujui perusahaan Pending yang telah mengajukan: status Approved,
  `rejection_reason` yang dikirim diabaikan menjadi `null`, `submitted_at`
  tetap, notifikasi `CompanyVerificationDecided` terkirim sekali ke pemilik
  dengan `via=['database']`, payload, dan `action_url=/company/profile`, bukan
  ke Admin/Student lain;
- ADV-02 menolak dengan alasan yang di-trim, tersimpan, dan termuat di
  notifikasi pemilik;
- validasi 422: `status` kosong, `status=pending`, `rejection_reason` tidak
  ada/berisi spasi/lebih dari 1000 karakter dengan pesan Indonesia; data tetap
  Pending dan tidak ada notifikasi terkirim;
- 409 untuk perusahaan Pending yang belum mengajukan, sudah Approved, dan
  sudah Rejected; seluruh data dan notifikasi tidak berubah;
- perusahaan tidak ada → 404 dengan pesan standar;
- alur ditolak → perbaiki profil → ajukan ulang (Pending, alasan kosong,
  notifikasi `CompanyVerificationSubmitted` ke Admin) → muncul di filter
  `pending` → disetujui (notifikasi `CompanyVerificationDecided` ke pemilik).

Pemeriksaan kualitas: `php vendor/bin/pint --dirty --format agent` lulus;
`php artisan route:list --path=api/admin` menampilkan 5 route (GET/POST
perusahaan, GET/PATCH/DELETE pengguna).

#### Frontend — `npx vitest run`

**164 test, 23 file — lulus.** `npx tsc --noEmit` lulus; `npm run build`
lulus (1699 modul; `dist/assets/index-B32GQVU-.js` 478.44 kB, CSS 33.17 kB).

Test baru:

- `AdminCompaniesPage.test.tsx` (10 test): indikator memuat + antrean pending
  dengan data perusahaan dan aksi tinjau hanya untuk yang telah mengajukan;
  status Approved/Rejected beserta alasan penolakan tanpa aksi tinjau; alur
  Setujui dengan indikator sibuk, pemberitahuan, penghapusan baris, dan
  penyesuaian `meta`; validasi alasan wajib saat Tolak lalu pengiriman alasan
  yang sudah dipangkas; galat server di dalam modal dengan data dipertahankan;
  Batal tanpa keputusan dan alasan dikosongkan; pembaruan kartu di tempat pada
  filter semua status; keadaan kosong + **Tampilkan Semua Status**; galat muat
  + **Coba Lagi**; paginasi halaman 1 → 2 dan reset ke halaman 1 saat filter
  berubah;
- `AppLayout.test.tsx` (+1 test): menu **Perusahaan** (`/admin/companies`)
  hanya tampil untuk Admin dan tidak tampil untuk Student/Company;
- `api.test.ts` (+1 test): `adminCompanies.list({status, page})` memanggil
  `/api/admin/companies?status=pending&page=2`; `decide(id, {status,
  rejection_reason})` meminta CSRF lalu `POST /api/admin/companies/{id}/decision`
  dengan body tersebut; `decide(id, {status: 'approved'})` mengirim body
  `{status: 'approved'}`.

Catatan: uji smoke live melalui server tidak dapat dijalankan pada fase ini
karena MySQL lokal (`127.0.0.1:3306`) tidak aktif saat verifikasi. Verifikasi
dilakukan melalui PHPUnit, Vitest/RTL, type-check, build, dan pemeriksaan
daftar route. `frontend/dist` dihasilkan oleh `npm run build` dan tidak
di-commit (diabaikan git).

---

### 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-22 / ADV-01: Admin melihat daftar perusahaan dengan filter `status` dan paginasi 10/halaman, pengajuan terbaru lebih dulu | ✅ |
| FR-22 / ADV-02: Admin menetapkan Approved atau Rejected; hanya Pending yang telah mengajukan (409 selain itu) | ✅ |
| FR-22: penolakan tanpa alasan ditolak 422; alasan tersimpan dan ditampilkan pada profil Company | ✅ |
| K-01 / K-02: Company Rejected dapat memperbaiki profil dan mengajukan ulang menjadi Pending lalu diputuskan lagi | ✅ |
| FR-28 / N-27: Company menerima notifikasi database atas hasil verifikasi dengan `action_url=/company/profile` | ✅ |
| N-14: halaman `/admin/companies` tersedia dan tujuan `action_url` notifikasi pengajuan verifikasi Admin | ✅ |
| UI-15: halaman Verifikasi Perusahaan khusus Admin, menu navbar, filter status, modal tinjauan, keadaan memuat/kosong/galat, paginasi | ✅ |
| Keamanan: tamu 401; Student/Company 403; akun nonaktif 401; 404 untuk ID tidak ada; data sensitif tidak diekspos | ✅ |
| Test backend (170) & frontend (164) lulus; type-check, build, dan Pint bersih | ✅ |

---

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-14 | **Ditutup Phase 12:** halaman `/admin/companies` tersedia sehingga notifikasi pengajuan verifikasi Admin mendarat di halaman nyata | Selesai |
| N-27 | **Ditutup Phase 12:** notifikasi hasil verifikasi perusahaan ke Company dikirim saat ADV-02 diputuskan | Selesai |
| N-31 | Pemeriksaan status Pending dan pembaruan pada ADV-02 tidak memakai row lock; dua Admin yang memutuskan bersamaan dapat saling menimpa (last write wins) | Diterima; tambahkan `lockForUpdate` bila kebutuhan konkurensi muncul |
| N-32 | `CompanyVerificationDecided` hanya dikirim lewat kanal `database` sesuai K-04 (tanpa email) dan memakai ulang pola notifikasi database yang ada | Sesuai SRS |

**Status:** Phase 12 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya (manajemen kategori Admin: CAT-01…CAT-04, UI-16).

---

<a id="phase-13"></a>

## PHASE 13 — MANAJEMEN KATEGORI ADMIN (UI-16, FR-23)

**Tanggal:** 22 Desember 2026
**Acuan:** SRS v0.7 FR-23, CAT-01…CAT-04, K-09, UI-16, NFR-09, NFR-21, NFR-22, Q-10, D-03, A-03
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 13 menyelesaikan halaman **Manajemen Kategori
> (UI-16)** beserta endpoint **CAT-01…CAT-04** untuk CRUD kategori lowongan
> oleh Admin. Modul Admin lainnya (pemantauan lowongan & lamaran/UI-17,
> statistik & ekspor PDF/UI-18) dikerjakan pada fase-fase berikutnya.

---

### 1. Tujuan

Menyediakan pengelolaan kategori lowongan oleh Admin (FR-23, UI-16):

- melihat daftar kategori beserta jumlah pemakaian lowongan dengan paginasi
  melalui `GET /api/admin/categories` (CAT-01);
- menambah kategori baru dengan nama unik melalui `POST /api/admin/categories`
  (CAT-02);
- mengubah nama kategori yang ada melalui `PUT /api/admin/categories/{category}`
  (CAT-03);
- menghapus kategori yang belum dipakai lowongan melalui
  `DELETE /api/admin/categories/{category}` (CAT-04, K-09);
- menyediakan halaman **Manajemen Kategori** (UI-16) khusus Admin dengan
  formulir tambah, tabel kategori, modal ubah, dialog konfirmasi hapus
  (NFR-09), keadaan memuat/kosong/galat, serta paginasi 10 per halaman (Q-10).

---

### 2. Analisis & Keputusan

#### 2.1 Otorisasi & keamanan

- Keempat route berada pada grup `auth:sanctum`, `active`, dan `role:admin`
  dengan prefix `/api/admin` (NFR-21). Tamu → **401**; Student/Company → **403**;
  akun nonaktif (termasuk Admin nonaktif) → **401** `Akun Anda dinonaktifkan.
  Hubungi administrator.`
- ID kategori yang tidak ada → **404** `Data atau halaman tidak ditemukan.`
  (D-03).
- `AdminCategoryResource` hanya memuat `id`, `name`, `slug`, dan `jobs_count`
  — tidak ada data terkait lowongan/lamaran.

#### 2.2 CAT-01 — daftar kategori

- `GET /api/admin/categories?page=`
- Urutan: `name` menaik lalu `id` menaik; **10 per halaman** (Q-10) beserta
  `meta` paginasi dan `links` yang mempertahankan query string.
- `page` opsional, harus bilangan bulat ≥ 1 (selain itu **422**).
- `jobs_count` dihitung di database via `withCount('jobs')` (tanpa N+1).
- Bentuk `data:Category`:

  | Field | Tipe | Keterangan |
  |---|---|---|
  | `id` | integer | ID kategori |
  | `name` | string | Nama kategori (maks. 100 karakter, unik) |
  | `slug` | string | Slug unik yang dibentuk dari nama (maks. 120 karakter) |
  | `jobs_count` | integer | Jumlah lowongan yang memakai kategori ini |

#### 2.3 CAT-02 / CAT-03 — tambah & ubah kategori

- `POST /api/admin/categories` dengan body `{ "name": "..." }` → **201**
  `{ data: Category }`.
- `PUT /api/admin/categories/{category}` dengan body `{ "name": "..." }` →
  **200** `{ data: Category }`.
- Validasi `name` (sama untuk tambah dan ubah):
  - wajib (`Nama kategori wajib diisi.`; string berisi spasi saja dianggap kosong);
  - harus berupa teks (`Nama kategori harus berupa teks.`);
  - maksimal 100 karakter (`Nama kategori maksimal 100 karakter.`);
  - unik pada tabel `categories` (`Nama kategori sudah digunakan.`); pada ubah,
    `Rule::unique()->ignore($category->id)` sehingga menyimpan nama sendiri
    tetap diterima.
- `prepareForValidation` memangkas spasi di awal/akhir `name` bila berupa string.
- **Pembentukan slug:**
  - `Str::slug($name)` dibatasi 110 karakter; bila kosong (nama tanpa huruf/
    angka) memakai dasar `kategori`;
  - bila slug sudah dipakai kategori lain (termasuk pada ubah, mengabaikan ID
    kategori itu sendiri), ditambahkan sufiks `-2`, `-3`, dst. sampai unik;
  - **ubah nama selalu membentuk ulang slug** dari nama baru (mis.
    `Keuangan` → `Akuntansi` mengubah slug `keuangan` → `akuntansi`).
  - `jobs_count` pada respons diambil setelah `loadCount('jobs')` sehingga
    pemakaian lowongan tetap akurat.

#### 2.4 CAT-04 — hapus kategori (K-09)

- `DELETE /api/admin/categories/{category}` → **204** tanpa body.
- Bila kategori masih dipakai satu lowongan atau lebih → **409**
  `Kategori yang masih dipakai lowongan tidak dapat dihapus.` dan data tidak
  berubah (diperkuat juga oleh foreign key `RESTRICT` pada `jobs.category_id`).
- Kategori tidak ada → **404** `Data atau halaman tidak ditemukan.`

#### 2.5 Frontend UI-16

- **Route `/admin/categories`** dilindungi `ProtectedRoute` dengan
  `roles={['admin']}`.
- **Navbar** (`AppLayout`) menampilkan menu **Kategori** (`/admin/categories`)
  hanya untuk Admin, setelah menu **Perusahaan**.
- **Dashboard Admin** menambahkan kartu **Manajemen Kategori** dengan tautan
  **Kelola Kategori** ke `/admin/categories`; kartu **Modul berikutnya**
  diperbarui (pemantauan lowongan dan lamaran, statistik).
- **Halaman Manajemen Kategori** (`AdminCategoriesPage`):
  - Header `MANAJEMEN KATEGORI` / **Kategori Lowongan**.
  - **Formulir tambah** (`Nama Kategori Baru`, maks. 100 karakter, tombol
    **Tambah Kategori** / `Menambah…`): memangkas spasi, menolak nama kosong di
    klien (`Nama kategori wajib diisi.`), menampilkan galat validasi server
    (`fieldError('name')`) bila 422, mengosongkan isian lalu memuat ulang
    daftar dari halaman 1 dan menampilkan pemberitahuan
    `Kategori "{nama}" berhasil ditambahkan.`
  - Ringkasan `Menampilkan x–y dari n kategori` (atau `Tidak ada kategori`).
  - **Tabel** dengan kolom Nama Kategori, Slug, Pemakaian, dan Aksi. Badge
    pemakaian `${jobs_count} lowongan` atau `Belum dipakai`. Tombol **Ubah**
    membuka modal; tombol **Hapus** dinonaktifkan (dengan `title` penjelasan)
    untuk kategori yang `jobs_count > 0`.
  - **Modal Ubah** (`Ubah Kategori: {nama}`): input `Nama Kategori`, petunjuk
    slug otomatis, validasi kosong di klien, nama tidak berubah menutup modal
    tanpa memanggil API, galat server mempertahankan modal, tombol `Batal` /
    `Simpan` (`Menyimpan…`); sukses menampilkan
    `Kategori "{nama}" berhasil diperbarui.` dan memuat ulang daftar.
  - **Dialog konfirmasi hapus** (NFR-09) `Hapus Kategori?` dengan deskripsi
    `Hapus kategori "{nama}"? Tindakan ini tidak dapat dibatalkan.` dan tombol
    `Hapus Kategori` (`Memproses…`). Sukses menghapus baris dan menyesuaikan
    `meta` di tempat (`total`, `from`, `to`, `last_page`), kembali ke halaman
    sebelumnya bila halaman aktif menjadi kosong, lalu menampilkan
    `Kategori "{nama}" berhasil dihapus.` Bila server menolak (409), dialog
    ditutup dan pesan galat ditampilkan di atas tabel dengan daftar tetap.
  - Keadaan memuat `Memuat daftar kategori…`, keadaan kosong **Belum Ada
    Kategori** (tautan kejelasan untuk Company), galat muat + tombol
    **Coba Lagi**, paginasi **Sebelumnya** / **Berikutnya** + `Halaman x dari y`.

### 3. Kontrak API

| Kode | Method & Path | Auth | Sukses | Galat |
|---|---|---|---|---|
| CAT-01 | `GET /api/admin/categories` | Admin | 200 `{ data: Category[], meta, links }` | 401, 403, 422 (`page`) |
| CAT-02 | `POST /api/admin/categories` | Admin | 201 `{ data: Category }` | 401, 403, 422 |
| CAT-03 | `PUT /api/admin/categories/{category}` | Admin | 200 `{ data: Category }` | 401, 403, 404, 422 |
| CAT-04 | `DELETE /api/admin/categories/{category}` | Admin | 204 | 401, 403, 404, 409 |

Contoh respons CAT-01:

```json
{
  "data": [
    { "id": 1, "name": "Desain", "slug": "desain", "jobs_count": 3 },
    { "id": 2, "name": "Keuangan", "slug": "keuangan", "jobs_count": 0 }
  ],
  "links": { "first": "...?page=1", "last": "...?page=1", "prev": null, "next": null },
  "meta": { "current_page": 1, "last_page": 1, "per_page": 10, "total": 2, "from": 1, "to": 2 }
}
```

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Http/Requests/AdminCategory/IndexAdminCategoryRequest.php` | Validasi query `page` (nullable, integer, min 1) |
| `app/Http/Requests/AdminCategory/SaveCategoryRequest.php` | Validasi `name` (trim, wajib, teks, maks. 100, unik) untuk CAT-02/CAT-03 |
| `app/Http/Resources/AdminCategoryResource.php` | Resource `id`, `name`, `slug`, `jobs_count` |
| `app/Http/Controllers/Api/Admin/CategoryController.php` | `index`, `store`, `update`, `destroy`, `uniqueSlug` (CAT-01…CAT-04) |
| `routes/api.php` | Empat route kategori pada grup `auth:sanctum, active, role:admin` prefix `admin` |
| `tests/Feature/AdminCategoryManagementTest.php` | 8 test CAT-01…CAT-04 |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `AdminCategory`, `AdminCategoryFilters`, `AdminCategoryPayload` |
| `src/lib/api.ts` | `api.adminCategories.list/create/update/remove` (CAT-01…CAT-04) |
| `src/pages/admin/AdminCategoriesPage.tsx` | UI-16 halaman Manajemen Kategori: formulir tambah, tabel, modal ubah, dialog hapus, paginasi, keadaan memuat/kosong/galat |
| `src/App.tsx` | Route `/admin/categories` (khusus Admin) |
| `src/components/layout/AppLayout.tsx` | Menu **Kategori** di navbar hanya untuk Admin |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Manajemen Kategori** dengan tautan **Kelola Kategori** untuk Admin |
| `src/lib/api.test.ts` | +1 test untuk `api.adminCategories` |
| `src/pages/admin/AdminCategoriesPage.test.tsx` | 10 test halaman Manajemen Kategori |
| `src/components/layout/AppLayout.test.tsx` | +1 test menu **Kategori** hanya untuk Admin |

---

### 5. Testing

#### Backend — `php artisan test --compact`

**178 test, 1672 assertion — lulus.** (170 test/1574 assertion Phase 0–12 +
8 test/98 assertion Phase 13)

Cakupan `AdminCategoryManagementTest` (8 test, 98 assertion):

- tamu → 401 pada keempat endpoint; Student dan Company → 403; Admin nonaktif
  → 401 dengan pesan penonaktifan; data kategori tidak berubah;
- CAT-01 menampilkan kategori urut nama (Desain, Keuangan, Pemasaran) dengan
  `jobs_count` benar (2/0/0), bentuk resource tepat (`id`, `name`, `slug`,
  `jobs_count`), `meta` total 3/current 1/per 10;
- paginasi 10 per halaman (11 kategori → halaman 2 berisi 1) dan `page=0`
  → 422 dengan galat `page`;
- CAT-02 memangkas nama `  Pengembangan Web  ` → 201 `pengembangan-web`
  `jobs_count` 0; nama `Pengembangan-Web` menghasilkan slug `pengembangan-web-2`;
- CAT-02 validasi 422: `name` tidak ada/berisi spasi/array/101 karakter/duplikat
  `  Desain  ` dengan pesan Indonesia;
- slug tanpa huruf/angka: `!!!` → `kategori`, `???` → `kategori-2`;
- CAT-03 mengubah `Desain` → `Desain Grafis` (slug `desain-grafis`,
  `jobs_count` tetap 3), menyimpan nama sendiri tetap 200, duplikat/nama kosong
  → 422, ID tidak ada → 404;
- CAT-04 menghapus kategori tak terpakai → 204 dan baris hilang, kategori
  terpakai → 409 `Kategori yang masih dipakai lowongan tidak dapat dihapus.`
  dengan data utuh, penghapusan kedua dan ID tidak ada → 404.

Pemeriksaan kualitas: `php vendor/bin/pint --dirty --format agent` lulus;
`php artisan route:list --path=api/admin --except-vendor` menampilkan 9 route
(4 kategori, 2 perusahaan, 3 pengguna).

#### Frontend — `npx vitest run`

**176 test, 24 file — lulus.** `npx tsc --noEmit` lulus; `npm run build`
lulus (1700 modul; `dist/assets/index-D437If14.js` 491.10 kB,
`dist/assets/index-DN_zgYA5.css` 33.17 kB).

Test baru:

- `AdminCategoriesPage.test.tsx` (10 test): indikator memuat lalu daftar dengan
  jumlah pemakaian dan status tombol Hapus (terpakai → disabled, belum
  dipakai → enabled); tambah kategori dengan nama dipangkas, indikator sibuk,
  pemberitahuan, isian dikosongkan, dan muat ulang; validasi nama kosong di
  klien dan galat 422 server di formulir tambah; ubah nama lewat modal dengan
  indikator sibuk, pemberitahuan, dan muat ulang; validasi kosong di modal,
  galat server mempertahankan modal, Batal lalu buka ulang mengembalikan nilai;
  hapus kategori dengan konfirmasi Batal/`Hapus Kategori`, indikator sibuk,
  penghapusan baris dan ringkasan `meta`; galat 409 saat hapus mempertahankan
  daftar; keadaan kosong; galat muat + **Coba Lagi**; paginasi halaman 1 → 2
  lalu reset ke halaman 1 setelah menambah kategori;
- `AppLayout.test.tsx` (+1 test): menu **Kategori** (`/admin/categories`)
  hanya tampil untuk Admin dan tidak tampil untuk Student/Company;
- `api.test.ts` (+1 test): `adminCategories.list({ page: 2 })` memanggil
  `/api/admin/categories?page=2`; `create` meminta CSRF lalu
  `POST /api/admin/categories` dengan body `{name:'Pemasaran'}`; `update`
  `PUT /api/admin/categories/3` dengan body `{name:'Desain Grafis'}`; `remove`
  `DELETE /api/admin/categories/3` → resolves null.

#### Uji smoke live (Laragon MySQL)

MySQL Laragon aktif (`interntrack` di `127.0.0.1:3306`); backend
`php artisan serve --host=localhost --port=8000` dan Vite `npm run dev`
(port 5173) dijalankan, lalu diuji lewat peramban in-app sebagai Admin hasil
seeder (`admin@interntrack.local`):

- Dashboard Admin menampilkan kartu **Manajemen Kategori** dan navbar **Kategori**;
- `/admin/categories` menampilkan 6 kategori seeder sebagai `Belum dipakai`
  dengan `Menampilkan 1–6 dari 6 kategori`;
- tambah `Uji Smoke` → pemberitahuan tampil, slug `uji-smoke`, total 7 kategori;
- ubah lewat modal menjadi `Uji Smoke Ubah` → slug `uji-smoke-ubah`;
- hapus lewat dialog `Hapus Kategori?` → pemberitahuan tampil, total kembali 6;
- verifikasi DB via tinker: `categories=6`, `smoke=0` (data uji bersih).

Server uji dihentikan setelah pengujian; `frontend/dist` diabaikan git.

---

### 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-23 / CAT-01: Admin melihat daftar kategori urut nama dengan `jobs_count` dan paginasi 10/halaman | ✅ |
| FR-23 / CAT-02: Admin menambah kategori; nama dipangkas, wajib, maks. 100, unik; slug unik terbentuk otomatis | ✅ |
| FR-23 / CAT-03: Admin mengubah nama kategori; nama sendiri diterima, duplikat/kosong ditolak 422, ID tidak ada 404 | ✅ |
| FR-23 / CAT-04 / K-09: kategori terpakai lowongan tidak dapat dihapus (409); kategori tak terpakai terhapus (204) | ✅ |
| UI-16: halaman Manajemen Kategori khusus Admin, menu navbar, formulir tambah, modal ubah, konfirmasi hapus (NFR-09), keadaan memuat/kosong/galat, paginasi | ✅ |
| Keamanan: tamu 401; Student/Company 403; akun nonaktif 401; 404 untuk ID tidak ada; data sensitif tidak diekspos | ✅ |
| Test backend (178) & frontend (176) lulus; type-check, build, dan Pint bersih; smoke live Laragon MySQL berhasil | ✅ |

---

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-33 | `uniqueSlug` memeriksa keunikan dengan kueri `exists` lalu menyimpan tanpa transaksi/lock; dua permintaan bersamaan dengan nama sama dapat bertabrakan pada indeks `UNIQUE` dan menghasilkan 500 alih-alih sufiks `-2` | Diterima; bungkus dengan retry/transaksi bila kebutuhan konkurensi muncul |
| N-34 | CAT-04 memeriksa `jobs()->exists()` lalu menghapus tanpa row lock; FK `RESTRICT` tetap mencegah data rusak tetap menghasilkan galat query alih-alih 409 bila lowongan dibuat bersamaan | Diterima; `lockForUpdate` bila perlu |
| N-35 | Mengubah nama kategori selalu membentuk ulang `slug` (slug lama tidak dipertahankan) | Sesuai desain; slug hanya internal dan tidak dipakai URL publik |

**Status:** Phase 13 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya (pemantauan lowongan & lamaran Admin: MON-01…MON-02, UI-17).

---

<a id="phase-14"></a>

## PHASE 14 — PEMANTAUAN LOWONGAN DAN LAMARAN ADMIN (UI-17, FR-24, FR-26)

**Tanggal:** 22 Desember 2026
**Acuan:** SRS v0.7 FR-24, FR-26, MON-01…MON-02, UI-17, A-04, K-05, K-13, NFR-15, NFR-21, NFR-23, Q-10, D-03, A-03
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya

> Catatan cakupan: Phase 14 menyelesaikan halaman **Pemantauan Lowongan dan
> Lamaran (UI-17)** beserta endpoint **MON-01…MON-02** untuk pemantauan seluruh
> lowongan dan lamaran oleh Admin secara **hanya baca** dan **tanpa akses
> berkas CV**. Modul statistik platform & ekspor PDF (UI-18, FR-25, FR-29)
> dikerjakan pada fase berikutnya.

---

### 1. Tujuan

Menyediakan pemantauan lintas perusahaan oleh Admin (FR-24, FR-26, UI-17):

- melihat seluruh lowongan dari semua perusahaan beserta filter status dan
  perusahaan melalui `GET /api/admin/jobs` (MON-01);
- melihat seluruh lamaran platform beserta filter status dan lowongan melalui
  `GET /api/admin/applications` (MON-02), tanpa `cv_path` dan tanpa unduhan
  (K-05, K-13, NFR-23);
- menegakkan sifat **hanya baca** (A-04): tidak ada endpoint ubah/hapus/ubah
  status untuk Admin pada modul ini;
- menyediakan halaman **Lowongan dan Lamaran** (`/admin/monitoring`) khusus
  Admin dengan tab **Semua Lowongan** / **Semua Lamaran**, filter, tabel,
  paginasi 10 per halaman (Q-10), serta keadaan memuat/kosong/galat.

---

### 2. Analisis & Keputusan

#### 2.1 Otorisasi, hanya baca, & perlindungan CV

- Kedua route berada pada grup `auth:sanctum`, `active`, `role:admin` prefix
  `/api/admin` (NFR-21). Tamu → **401**; Student/Company → **403**; akun
  nonaktif (termasuk Admin nonaktif) → **401** `Akun Anda dinonaktifkan.
  Hubungi administrator.`
- Read-only (A-04): `POST /api/admin/jobs` dan `POST /api/admin/applications`
  → **405** (method tidak terdaftar); `PUT /api/admin/jobs/{id}`,
  `PATCH/DELETE /api/admin/applications/{id}`, `DELETE /api/admin/jobs/{id}`
  → **404** (tidak ada route). Data tidak berubah.
- Tanpa CV (K-05, K-13, NFR-23): `AdminApplicationResource` tidak memuat
  `cv_path` maupun tautan unduhan; `GET /api/applications/{application}/cv`
  tetap menolak Admin dengan **403** `Admin tidak diizinkan mengakses berkas
  CV pelamar.` (sudah ada sejak Phase 9).

#### 2.2 MON-01 — daftar seluruh lowongan

- `GET /api/admin/jobs?status=&company_id=&page=`
- Filter opsional: `status` harus salah satu `JobStatus` (`draft`, `published`,
  `closed`) via `Rule::enum`; `company_id` harus bilangan bulat yang ada di
  `companies` (`exists:companies,id`); `page` bilangan bulat ≥ 1. Pelanggaran
  → **422** dengan galat field terkait.
- Urutan: `created_at` menurun lalu `id` menurun; **10 per halaman** (Q-10)
  beserta `meta` dan `links` yang mempertahankan query string
  (`withQueryString`).
- Eager load `category:id,name` dan `company:id,name` (tanpa N+1); respons
  memakai `JobResource` yang sama dengan lowongan publik: `id`, `title`,
  `description`, `requirements`, `location`, `quota`, `duration_months`,
  `deadline` (`YYYY-MM-DD`), `status`, `category{id,name}`, `company{id,name}`.

#### 2.3 MON-02 — daftar seluruh lamaran tanpa data CV

- `GET /api/admin/applications?status=&job_id=&page=`
- Filter opsional: `status` harus salah satu `ApplicationStatus::values()`
  (`submitted`, `reviewing`, `shortlisted`, `interview`, `accepted`,
  `rejected`, `withdrawn`); `job_id` harus bilangan bulat yang ada di `jobs`
  (`exists:jobs,id`); `page` bilangan bulat ≥ 1. Pelanggaran → **422**.
- Urutan: `applied_at` menurun lalu `id` menurun; **10 per halaman** (Q-10)
  dengan `withQueryString`.
- Eager load `student.user`, `job.company:id,name`; `AdminApplicationResource`
  (baru, T-06) hanya memuat:

  | Field | Tipe | Keterangan |
  |---|---|---|
  | `id` | integer | ID lamaran |
  | `status` | string | Status lamaran |
  | `applied_at` | string (ISO-8601) | Waktu pengajuan |
  | `applicant.name` | string | Nama Student pelamar |
  | `job.id`, `job.title` | integer, string | Lowongan yang dilamar |
  | `job.company.id`, `job.company.name` | integer, string | Perusahaan pemilik lowongan |

  Tidak ada `cv_path`, email, atau data profil lain (minimalisasi data, T-06).

#### 2.4 Frontend UI-17

- **Route `/admin/monitoring`** dilindungi `ProtectedRoute` dengan
  `roles={['admin']}`.
- **Navbar** (`AppLayout`) menampilkan menu **Lowongan dan Lamaran**
  (`/admin/monitoring`) hanya untuk Admin, setelah menu **Kategori**.
- **Dashboard Admin** menambahkan kartu **Pemantauan Lowongan dan Lamaran**
  dengan tautan **Buka Pemantauan** ke `/admin/monitoring`; kartu **Modul
  berikutnya** kini menyebut statistik platform dan ekspor PDF.
- **Halaman Pemantauan** (`AdminMonitoringPage`):
  - Header `PEMANTAUAN` / **Lowongan dan Lamaran** dan banner baca-saja
    **Pemantauan Baca-Saja & Perlindungan Berkas CV** dengan lencana **Hanya
    Baca** (merujuk A-04, K-05, K-13, NFR-23).
  - Tab **Semua Lowongan** dan **Semua Lamaran** (`role="tab"`,
    `aria-selected`); tiap tab memuat data sendiri saat pertama aktif dan
    menyimpan state terpisah.
  - Tab lowongan: filter **Filter Status** (Semua Status/Draft/Published/
    Closed) dan **Filter Perusahaan**; tabel kolom Lowongan, Perusahaan,
    Kategori, Lokasi, Tenggat (`formatDate`), Status (badge); ringkasan
    `Menampilkan x–y dari n lowongan` atau `Tidak ada lowongan`.
  - Tab lamaran: filter **Filter Status** (7 status lamaran) dan **Filter
    Lowongan**; tabel kolom Nama Pelamar, Lowongan, Perusahaan, Tanggal Lamar
    (`formatDateTime`), Status (badge bersama `APPLICATION_STATUS_BADGE_CLASS`),
    **Akses Berkas CV** bertuliskan `Dibatasi untuk Admin (K-13)`; tanpa
    tautan/unduhan CV dan tanpa tombol ubah/hapus. Ringkasan
    `Menampilkan x–y dari n lamaran` atau `Tidak ada lamaran`.
  - Perubahan filter mereset halaman ke 1; paginasi **Sebelumnya** /
    **Berikutnya** + `Halaman x dari y` hanya tampil bila `last_page > 1`.
  - Keadaan memuat per tab (`Memuat daftar lowongan…` / `Memuat daftar lamaran…`),
    keadaan kosong dengan tombol reset filter bila filter aktif (**Tampilkan
    Semua Lowongan** / **Tampilkan Semua Lamaran**), dan galat muat
    (`role="alert"`) + tombol **Coba Lagi**.
  - Daftar opsi **Filter Perusahaan** dan **Filter Lowongan** diakumulasi dari
    data yang pernah dimuat (SRS tidak menyediakan endpoint opsi khusus dan
    NFR-15 melarang memuat seluruh 1.000 lowongan sekaligus); pemfilteran
    tetap dilakukan di server melalui `company_id` / `job_id`.

### 3. Kontrak API

| Kode | Method & Path | Auth | Parameter | Sukses | Galat |
|---|---|---|---|---|---|
| MON-01 | `GET /api/admin/jobs` | Admin | `status`, `company_id`, `page` | 200 `{ data: Job[], meta, links }` | 401, 403, 422 |
| MON-02 | `GET /api/admin/applications` | Admin | `status`, `job_id`, `page` | 200 `{ data: Application[], meta, links }` | 401, 403, 422 |

Contoh respons MON-02:

```json
{
  "data": [
    {
      "id": 5,
      "status": "reviewing",
      "applied_at": "2026-12-03T10:00:00.000000Z",
      "applicant": { "name": "Siti Aminah" },
      "job": {
        "id": 12,
        "title": "Magang Data",
        "company": { "id": 2, "name": "PT Beta" }
      }
    }
  ],
  "links": { "first": "...?page=1", "last": "...?page=1", "prev": null, "next": null },
  "meta": { "current_page": 1, "last_page": 1, "per_page": 10, "total": 1, "from": 1, "to": 1 }
}
```

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Http/Requests/AdminMonitoring/IndexAdminJobRequest.php` | Validasi query `status` (`Rule::enum(JobStatus)`), `company_id` (`exists:companies,id`), `page` (min 1) |
| `app/Http/Requests/AdminMonitoring/IndexAdminApplicationRequest.php` | Validasi query `status` (`Rule::in(ApplicationStatus::values())`), `job_id` (`exists:jobs,id`), `page` (min 1) |
| `app/Http/Resources/AdminApplicationResource.php` | Resource `id`, `status`, `applied_at`, `applicant.name`, `job{id,title,company{id,name}}` — tanpa `cv_path` |
| `app/Http/Controllers/Api/Admin/MonitoringController.php` | `jobs` (MON-01) dan `applications` (MON-02) |
| `routes/api.php` | Dua route GET pada grup `auth:sanctum, active, role:admin` prefix `admin` |
| `tests/Feature/AdminMonitoringTest.php` | 8 test MON-01…MON-02 |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `AdminJobFilters`, `AdminApplication`, `AdminApplicationFilters` |
| `src/lib/api.ts` | `api.adminMonitoring.jobs/applications` (MON-01, MON-02) |
| `src/pages/admin/AdminMonitoringPage.tsx` | UI-17 halaman Lowongan dan Lamaran: banner baca-saja, tab, filter, tabel, paginasi, keadaan memuat/kosong/galat |
| `src/App.tsx` | Route `/admin/monitoring` (khusus Admin) |
| `src/components/layout/AppLayout.tsx` | Menu **Lowongan dan Lamaran** di navbar hanya untuk Admin |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Pemantauan Lowongan dan Lamaran** dengan tautan **Buka Pemantauan**; teks kartu **Modul berikutnya** diperbarui |
| `src/lib/api.test.ts` | +1 test untuk `api.adminMonitoring` |
| `src/pages/admin/AdminMonitoringPage.test.tsx` | 7 test halaman Pemantauan |
| `src/components/layout/AppLayout.test.tsx` | +1 test menu **Lowongan dan Lamaran** hanya untuk Admin |

---

### 5. Testing

#### Backend — `php artisan test --compact`

**186 test, 1806 assertion — lulus.** (178 test/1672 assertion Phase 0–13 +
8 test/134 assertion Phase 14)

Cakupan `AdminMonitoringTest` (8 test, 134 assertion):

- tamu → 401 dan Student/Company → 403 pada kedua endpoint; Admin nonaktif →
  401 dengan pesan penonaktifan; Admin aktif → 200;
- MON-01 menampilkan lowongan semua status (draft, closed, published) urut
  terbaru, bentuk resource tepat (`id`, `title`, `description`, `requirements`,
  `location`, `quota`, `duration_months`, `deadline`, `status`, `category`,
  `company`), `deadline` `2026-12-31`, `per_page` 10;
- MON-01 filter `status`, `company_id`, kombinasi keduanya, hasil kosong,
  serta 422 untuk `status=archived`, `company_id=99999`, `page=0`;
- MON-01 paginasi 11 lowongan → halaman 2 berisi 1 dan `links.next`
  mempertahankan `company_id` serta `page=2`;
- MON-02 menampilkan semua lamaran urut terbaru, bentuk resource tepat
  (`id`, `status`, `applied_at`, `applicant{name}`, `job{id,title,company}`),
  `applied_at` ISO-8601; body respons tidak mengandung `cv_path` maupun nama
  berkas CV rahasia;
- MON-02 filter `status`, `job_id`, kombinasi, hasil kosong, serta 422 untuk
  `status=hired`, `job_id=99999`, `page=0`;
- MON-02 paginasi 11 lamaran → halaman 2 berisi 1 dan `links.next`
  mempertahankan `job_id`;
- hanya baca: `POST /api/admin/jobs` dan `POST /api/admin/applications` → 405;
  `PUT /api/admin/jobs/{id}`, `PATCH/DELETE /api/admin/applications/{id}`,
  `DELETE /api/admin/jobs/{id}` → 404; Admin `GET /api/applications/{id}/cv`
  → 403 `Admin tidak diizinkan mengakses berkas CV pelamar.`; data tetap utuh.

Pemeriksaan kualitas: `php vendor/bin/pint --dirty --format agent` lulus;
`php artisan route:list --path=api/admin --except-vendor` menampilkan 11 route
(4 kategori, 2 perusahaan, 3 pengguna, 2 pemantauan).

#### Frontend — `npx vitest run`

**185 test, 25 file — lulus.** `npx tsc --noEmit` lulus; `npm run build`
lulus (1701 modul; `dist/assets/index-B7SuCYnv.js` 509.27 kB,
`dist/assets/index-CL-wZb_1.css` 33.80 kB; Vite mengeluarkan peringatan chunk
> 500 kB — dicatat sebagai catatan performa, belum dipecah).

Test baru:

- `AdminMonitoringPage.test.tsx` (7 test): indikator memuat lalu daftar
  lowongan lintas perusahaan dengan ringkasan, tabel (perusahaan, kategori,
  lokasi, tenggat terformat, badge status), opsi filter perusahaan, dan tanpa
  tombol ubah/hapus maupun tautan CV; filter status & perusahaan mereset
  halaman ke 1 (dari halaman 2) dan mengirim `company_id`; berpindah tab
  **Semua Lamaran** memuat lamaran dengan nama pelamar, lowongan, perusahaan,
  waktu terformat, badge status, teks `Dibatasi untuk Admin (K-13)`, tanpa
  tautan CV; filter status & lowongan pada lamaran, kondisi kosong terfilter
  dan tombol **Tampilkan Semua Lamaran** mereset filter; keadaan kosong tanpa
  filter, teks kosong terfilter, dan tombol **Tampilkan Semua Lowongan**;
  galat muat (`role="alert"`) dan **Coba Lagi**; paginasi lamaran
  **Sebelumnya**/**Berikutnya** + batas CV di tiap baris;
- `AppLayout.test.tsx` (+1 test): menu **Lowongan dan Lamaran**
  (`/admin/monitoring`) hanya tampil untuk Admin dan tidak tampil untuk
  Student/Company;
- `api.test.ts` (+1 test): `adminMonitoring.jobs({status:'published',
  company_id:2, page:3})` memanggil
  `/api/admin/jobs?status=published&company_id=2&page=3`; `jobs()` tanpa
  parameter memanggil `/api/admin/jobs`;
  `applications({status:'reviewing', job_id:10, page:2})` memanggil
  `/api/admin/applications?status=reviewing&job_id=10&page=2`; `applications()`
  tanpa parameter memanggil `/api/admin/applications`.

#### Uji smoke live (Laragon MySQL)

MySQL Laragon aktif (`interntrack` di `127.0.0.1:3306`); backend
`php artisan serve --host=localhost --port=8000` dan Vite `npm run dev`
(port 5173) dijalankan, lalu diuji lewat peramban in-app dengan sesi Admin
hasil seeder:

- Dashboard Admin menampilkan kartu **Pemantauan Lowongan dan Lamaran** dengan
  tautan **Buka Pemantauan** ke `/admin/monitoring`, navbar **Lowongan dan
  Lamaran**, dan kartu **Modul berikutnya** menyebut statistik platform dan
  ekspor PDF;
- `/admin/monitoring` menampilkan banner baca-saja, tab **Semua Lowongan**
  dengan filter status/perusahaan, keadaan kosong **Tidak Ada Lowongan**
  (`GET /api/admin/jobs?page=1` → 200);
- switch ke tab **Semua Lamaran** menampilkan 7 opsi status lamaran, filter
  lowongan, keadaan kosong **Tidak Ada Lamaran**
  (`GET /api/admin/applications?page=1` → 200);
- tidak ada galat/warning di konsol peramban;
- basis data lokal tidak berisi lowongan/lamaran (`jobs=0`, `apps=0`,
  `companies=0`, `users=1`), sehingga tampilan tabel berisi baris dan
  penolakan akses CV Admin diverifikasi lewat test otomatis (backend dan
  frontend), bukan data live; tidak ada data yang dibuat/diubah di DB.

Server uji dihentikan setelah pengujian; `frontend/dist` diabaikan git.

---

### 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-24 / MON-01: Admin melihat seluruh lowongan semua perusahaan, filter status & perusahaan, paginasi 10/halaman | ✅ |
| FR-24 / A-04: pemantauan lowongan hanya baca — tidak ada aksi ubah/hapus (405/404) | ✅ |
| FR-26 / MON-02: Admin melihat seluruh lamaran, filter status & lowongan, paginasi 10/halaman | ✅ |
| FR-26 / K-05, K-13, NFR-23: respons tanpa `cv_path`, tanpa unduhan, Admin ditolak 403 mengakses CV | ✅ |
| UI-17: halaman **Lowongan dan Lamaran** khusus Admin, menu navbar, kartu dashboard, banner baca-saja, tab, filter, tabel, keadaan memuat/kosong/galat, paginasi | ✅ |
| Keamanan: tamu 401; Student/Company 403; akun nonaktif 401; validasi 422 untuk status/ID/halaman tidak valid | ✅ |
| Test backend (186) & frontend (185) lulus; type-check, build, dan Pint bersih; smoke live Laragon MySQL berhasil (batas: DB lokal kosong) | ✅ |

---

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-36 | Opsi **Filter Perusahaan** dan **Filter Lowongan** di UI-17 diakumulasi dari halaman data yang pernah dimuat karena SRS tidak menyediakan endpoint opsi dan NFR-15 melarang memuat seluruh lowongan sekaligus; perusahaan/lowongan yang belum pernah muncul di halaman yang dilihat Admin belum tersedia di dropdown (pemfilteran server tetap benar bila ID dikirim) | Diterima; tambahkan endpoint opsi ringan bila diizinkan revisi kontrak API |
| N-37 | Bundle JS produksi melewati ambang peringatan Vite 500 kB (509.27 kB) seiring bertambahnya halaman | Dipecah dengan dynamic import/code-splitting pada fase optimasi/QA |

**Status:** Phase 14 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya (statistik platform & ekspor PDF Admin: STA-01…STA-02, UI-18).

---

<a id="phase-15"></a>

## PHASE 15 — STATISTIK PLATFORM & EKSPOR PDF ADMIN (UI-18, FR-25, FR-29)

**Tanggal:** 23 Desember 2026
**Acuan:** SRS v0.7 FR-25, FR-29, STA-01…STA-02, UI-18, K-06, NFR-18, NFR-21, NFR-23, A-03, A-04, D-03, K-13
**Status:** Selesai — menunggu persetujuan sebelum fase berikutnya (pengujian & QA)

> Catatan cakupan: Phase 15 menyelesaikan modul terakhir Admin — halaman
> **Statistik Platform (UI-18)** beserta endpoint **STA-01** (agregasi angka)
> dan **STA-02** (ekspor PDF via DomPDF). Dependensi disetujui pengguna:
> menambah `barryvdh/laravel-dompdf` (`^3.1`, terpasang 3.1.2 + dompdf 3.1.6)
> dan menghapus `jspdf` dari frontend, sehingga **N-17 ditutup**. Seluruh
> fitur SRS kini selesai; sisa jalan hanya **Phase 16 — Pengujian & QA**.

---

### 1. Tujuan

Menyediakan ringkasan statistik platform dan ekspor PDF oleh Admin (FR-25,
FR-29, UI-18):

- agregasi jumlah **pengguna per role**, **perusahaan per status**, **lowongan
  per status**, dan **lamaran per status** yang angkanya sama dengan basis data
  melalui `GET /api/admin/statistics` (STA-01);
- ekspor ringkasan yang sama ke dokumen **PDF** menggunakan **DomPDF**
  server-side (K-06) melalui `GET /api/admin/statistics/pdf` (STA-02);
- menyediakan halaman **Statistik Platform** (`/admin/statistics`) khusus
  Admin dengan grafik **Chart.js**, kartu total, rincian angka, tombol
  **Ekspor PDF**, serta keadaan memuat/galat tanpa aksi ubah data (A-04);
- menjaga minimalisasi data: hanya angka agregat, tanpa data pribadi, email,
  atau berkas CV (K-13).

---

### 2. Analisis & Keputusan

#### 2.1 Otorisasi, keamanan, & batas data

- Kedua route berada pada grup `auth:sanctum`, `active`, `role:admin` prefix
  `/api/admin` (NFR-21). Tamu → **401**; Student/Company → **403**; akun
  nonaktif (termasuk Admin nonaktif) → **401** `Akun Anda dinonaktifkan.
  Hubungi administrator.`; Admin aktif → **200**.
- Hanya menerima **GET**: `POST`/`PUT`/`DELETE /api/admin/statistics` dan
  `POST /api/admin/statistics/pdf` → **405** (method tidak terdaftar). Tidak
  ada data yang dibuat/diubah (A-04).
- Respons hanya memuat angka agregat per kategori; tidak ada nama, email,
  `cv_path`, atau data pribadi lain (K-13, NFR-23). PDF dibentuk dari view yang
  hanya menerima array angka statistik dan waktu pembuatan.

#### 2.2 STA-01 — statistik platform

- `GET /api/admin/statistics` → **200** `{ "data": { users, companies, jobs, applications } }`.
- `StatisticsService::platformStatistics()` menjalankan **satu query agregat
  `GROUP BY` per tabel** (`users.role`, `companies.status`, `jobs.status`,
  `applications.status`) — total 4 query tanpa N+1 — lalu mengisi seluruh nilai
  enum dengan `0` bila belum ada barisnya, sehingga bentuk respons selalu
  lengkap dan konsisten:

  | Field | Kunci (selalu ada, bertipe integer) |
  |---|---|
  | `users` | `student`, `company`, `admin` |
  | `companies` | `pending`, `approved`, `rejected` |
  | `jobs` | `draft`, `published`, `closed` |
  | `applications` | `submitted`, `reviewing`, `shortlisted`, `interview`, `accepted`, `rejected`, `withdrawn` |

- Seluruh akun dihitung, termasuk akun nonaktif (`is_active = false`) karena
  statistik adalah jumlah baris basis data; tidak ada filter/paginasi.
- `StatisticsService` yang sama dipakai STA-02 sehingga angka PDF identik
  dengan STA-01 (syarat acceptance FR-29 "Angka sama dengan FR-25").

#### 2.3 STA-02 — ekspor PDF (K-06)

- `GET /api/admin/statistics/pdf` → **200** `application/pdf` dengan
  `Content-Disposition: attachment; filename="laporan-statistik-interntrack-YYYYMMDD-HHmmss.pdf"`
  (waktu memakai zona `config('app.display_timezone')` = `Asia/Jakarta`).
- Alur: `StatisticsController@pdf` → `StatisticsService::platformStatistics()`
  → Blade `resources/views/pdf/statistics.blade.php` (satu-satunya Blade
  aplikasi selain `welcome.blade.php`) → `Barryvdh\DomPDF\Facade\Pdf::loadView(...)->setPaper('a4', 'portrait')`
  → `response()->streamDownload(fn () => echo $pdf->output(), ...)`.
- Isi PDF:
  - header **InternTrack** + judul "Laporan Statistik Platform Manajemen
    Magang & Rekrutmen" + baris `Dibuat: dd-mm-YYYY HH:mm WIB`;
  - ringkasan 4 kotak total (Total Pengguna, Total Perusahaan, Total Lowongan,
    Total Lamaran);
  - empat bagian bernomor: **1. Pengguna Berdasarkan Peran**, **2. Perusahaan
    Berdasarkan Status Verifikasi**, **3. Lowongan Berdasarkan Status**,
    **4. Lamaran Berdasarkan Status** — tiap bagian berupa tabel Kategori/Jumlah
    dengan baris **Total**;
  - catatan kaki bahwa dokumen hanya memuat data agregat tanpa data pribadi
    maupun berkas CV.
- Direktori cache font DomPDF `backend/storage/fonts` dibuat (berisi
  `.gitignore`) agar dapat ditulis saat proses render; tidak ikut ke git
  (N-38).
- **N-17 ditutup:** `jspdf` dihapus dari dependensi frontend (`npm uninstall
  jspdf`, 22 paket dihapus, tidak ada impor `jspdf` di `src/`); ekspor PDF
  resmi sepenuhnya server-side.

#### 2.4 Frontend UI-18

- **Route `/admin/statistics`** dilindungi `ProtectedRoute` dengan
  `roles={['admin']}`.
- **Navbar** (`AppLayout`) menambahkan menu **Statistik** (`/admin/statistics`)
  hanya untuk Admin, setelah **Lowongan dan Lamaran**.
- **Dashboard Admin**: kartu **Modul berikutnya** diganti kartu **Statistik
  Platform** dengan tautan **Lihat Statistik** ke `/admin/statistics`.
- **Halaman Statistik Platform** (`AdminStatisticsPage`):
  - Header `STATISTIK` / **Statistik Platform** (ikon `BarChart3`) dan kartu
    **Statistik Platform & Ekspor Laporan PDF** dengan tautan **Ekspor PDF**
    (`<a href="/api/admin/statistics/pdf">`) yang memakai cookie sesi same-origin
    untuk mengunduh PDF, disertai keterangan tanpa data pribadi/CV.
  - **4 kartu total** (`StatCard`, yang sudah ada kini dipakai): Total Pengguna,
    Total Perusahaan, Total Lowongan, Total Lamaran (dihitung dari jumlah
    seluruh nilai kategori).
  - **4 grafik** (`ChartCard` + Chart.js, komponen yang sudah ada kini dipakai):
    **Pengguna Berdasarkan Peran** (doughnut Student/Company/Admin),
    **Perusahaan Berdasarkan Status** (doughnut Pending/Approved/Rejected),
    **Lowongan Berdasarkan Status** (bar Draft/Published/Closed), **Lamaran
    Berdasarkan Status** (bar 7 status lamaran); label memakai konstanta
    `ROLE_LABEL`, `COMPANY_STATUS_LABEL`, `JOB_STATUS_LABEL`,
    `APPLICATION_STATUS_LABEL`.
  - **4 bagian rincian angka** (`Rincian Pengguna per Peran`, `Rincian
    Perusahaan per Status`, `Rincian Lowongan per Status`, `Rincian Lamaran per
    Status`) dalam bentuk `<dl>` label–angka + baris **Total**; karena `<canvas>`
    Chart.js tidak terbaca pembaca layar, rincian ini menyediakan angka eksak
    yang sama untuk aksesibilitas dan pengujian.
  - Keadaan memuat `Memuat statistik platform…`; galat muat (`role="alert"`)
    dengan pesan `ApiError` atau pesan umum + tombol **Coba Lagi**; angka `0`
    tetap ditampilkan bila belum ada data.
  - Tidak ada kontrol ubah/hapus/ubah status; seluruh aksi hanya baca dan
    ekspor (A-04).

### 3. Kontrak API

| Kode | Method & Path | Auth | Parameter | Sukses | Galat |
|---|---|---|---|---|---|
| STA-01 | `GET /api/admin/statistics` | Admin | – | 200 `{ data: { users, companies, jobs, applications } }` | 401, 403, 405 |
| STA-02 | `GET /api/admin/statistics/pdf` | Admin | – | 200 `application/pdf` (attachment) | 401, 403, 405 |

Contoh respons STA-01:

```json
{
  "data": {
    "users": { "student": 9, "company": 4, "admin": 2 },
    "companies": { "pending": 1, "approved": 2, "rejected": 1 },
    "jobs": { "draft": 1, "published": 2, "closed": 1 },
    "applications": {
      "submitted": 2,
      "reviewing": 1,
      "shortlisted": 1,
      "interview": 1,
      "accepted": 1,
      "rejected": 2,
      "withdrawn": 1
    }
  }
}
```

---

### 4. File

#### Backend

| Path | Isi |
|---|---|
| `app/Services/StatisticsService.php` | Agregasi 4 query `GROUP BY` (pengguna per role, perusahaan/lowongan/lamaran per status) dengan semua kunci enum + angka 0; dipakai STA-01 & STA-02 |
| `app/Http/Controllers/Api/Admin/StatisticsController.php` | `show` (STA-01) dan `pdf` (STA-02: Blade → DomPDF A4 → `streamDownload`) |
| `resources/views/pdf/statistics.blade.php` | Template laporan PDF: header, tanggal WIB, ringkasan total, 4 bagian tabel, catatan tanpa data pribadi/CV |
| `routes/api.php` | Dua route GET `/statistics` dan `/statistics/pdf` pada grup `auth:sanctum, active, role:admin` prefix `admin` |
| `storage/fonts/.gitignore` | Direktori cache font DomPDF (isi diabaikan git) |
| `composer.json` / `composer.lock` | Tambah `barryvdh/laravel-dompdf: ^3.1` |
| `tests/Feature/AdminStatisticsTest.php` | 7 test STA-01…STA-02 |

#### Frontend

| Path | Isi |
|---|---|
| `src/types/api.ts` | `PlatformStatistics` (`users`, `companies`, `jobs`, `applications` per role/status) |
| `src/lib/api.ts` | `api.adminStatistics.get()` (STA-01) dan `api.adminStatistics.pdfUrl()` (STA-02) |
| `src/pages/admin/AdminStatisticsPage.tsx` | UI-18 halaman Statistik Platform: kartu total, 4 grafik Chart.js, 4 rincian angka, tautan ekspor PDF, keadaan memuat/galat |
| `src/App.tsx` | Route `/admin/statistics` (khusus Admin) |
| `src/components/layout/AppLayout.tsx` | Menu **Statistik** di navbar hanya untuk Admin |
| `src/pages/dashboard/DashboardPage.tsx` | Kartu **Statistik Platform** dengan tautan **Lihat Statistik** (menggantikan kartu **Modul berikutnya**) |
| `src/lib/api.test.ts` | +1 test untuk `api.adminStatistics` |
| `src/pages/admin/AdminStatisticsPage.test.tsx` | 4 test halaman Statistik Platform |
| `src/components/layout/AppLayout.test.tsx` | +1 test menu **Statistik** hanya untuk Admin |
| `package.json` / `package-lock.json` | Hapus `jspdf` (N-17) |
| `src/components/ui/ChartCard.tsx`, `StatCard.tsx` | Komponen yang sudah ada mulai dipakai UI-18 (tanpa perubahan) |

---

### 5. Testing

#### Backend — `php artisan test --compact`

**193 test, 1849 assertion — lulus.** (186 test/1806 assertion Phase 0–14 +
7 test/43 assertion Phase 15)

Cakupan `AdminStatisticsTest` (7 test, 43 assertion):

- tamu → 401, Student/Company → 403, Admin nonaktif → 401 dengan pesan
  penonaktifan, Admin aktif → 200 pada STA-01 dan STA-02;
- STA-01 pada basis data kosong mengembalikan seluruh kunci enum dengan angka
  0 (`users.admin` = 1 karena Admin penguji ada) dan urutan kunci tepat
  `users, companies, jobs, applications`;
- STA-01 dengan data campuran (9 Student termasuk 1 nonaktif, 4 Company, 2
  Admin; 4 perusahaan; 4 lowongan; 9 lamaran tersebar di 7 status) cocok tepat
  dengan angka basis data;
- STA-01 tidak memuat nama/email Admin, `cv_path`, atau alamat email di body;
- STA-02 mengembalikan 200 `application/pdf`, `Content-Disposition: attachment`
  dengan pola `laporan-statistik-interntrack-YYYYMMDD-HHmmss.pdf`, body diawali
  `%PDF-`;
- render Blade `pdf.statistics` memakai keluaran `StatisticsService` yang sama
  (total lamaran 9 pada data campuran), menampilkan judul 4 bagian, tanggal
  `Dibuat: 23-12-2026 15:30 WIB`, dan tanpa data pribadi/`cv_path`;
- `POST`/`PUT`/`DELETE /api/admin/statistics` dan `POST /api/admin/statistics/pdf`
  → 405 (hanya GET).

Pemeriksaan kualitas: `php vendor/bin/pint --dirty --format agent` lulus;
`php artisan route:list --path=api/admin --except-vendor` menampilkan 13 route
(4 kategori, 2 perusahaan, 3 pengguna, 2 pemantauan, 2 statistik).

#### Frontend — `npx vitest run`

**191 test, 26 file — lulus.** `npx tsc --noEmit` lulus; `npm run build`
lulus (1707 modul; `dist/assets/index-DYOh20Fr.js` 719.63 kB / gzip 198.38 kB,
`dist/assets/index-j9en8NdU.css` 34.25 kB / gzip 7.15 kB; Vite mengeluarkan
peringatan chunk > 500 kB karena Chart.js kini benar-benar dibundel lewat
`ChartCard` — dicatat pada N-37).

Test baru:

- `AdminStatisticsPage.test.tsx` (4 test): indikator memuat, heading, tautan
  **Ekspor PDF** ke `/api/admin/statistics/pdf`, lalu total (19/5/7/11), 4
  grafik dengan tipe/label/seri tepat (doughnut role, doughnut perusahaan, bar
  lowongan, bar 7 status lamaran), dan 4 rincian angka termasuk baris Total;
  angka nol saat data kosong; galat `ApiError` ditampilkan dan **Coba Lagi**
  memuat ulang sampai data tampil; pesan galat umum saat koneksi gagal.
  `ChartCard` di-mock agar tidak memerlukan kanvas Chart.js di jsdom;
- `AppLayout.test.tsx` (+1 test): menu **Statistik** (`/admin/statistics`)
  hanya tampil untuk Admin dan tidak untuk Student/Company;
- `api.test.ts` (+1 test): `api.adminStatistics.get()` memanggil
  `GET /api/admin/statistics` dan mengembalikan angka per kategori;
  `api.adminStatistics.pdfUrl()` mengembalikan `/api/admin/statistics/pdf`.

#### Uji smoke live (Laragon MySQL)

MySQL Laragon aktif (`interntrack` di `127.0.0.1:3306`); backend
`php artisan serve --host=localhost --port=8000` dan Vite `npm run dev`
(port 5173) dijalankan, lalu diuji lewat peramban in-app dengan sesi Admin
hasil seeder:

- Dashboard Admin menampilkan menu **Statistik** dan kartu **Statistik
  Platform** dengan tautan **Lihat Statistik** ke `/admin/statistics`;
- `/admin/statistics` menampilkan 4 kartu total (Total Pengguna 1, Perusahaan
  0, Lowongan 0, Lamaran 0) dan rincian angka yang sama dengan basis data lokal
  (`users=1` Admin, `companies=0`, `jobs=0`, `applications=0`);
- `GET /api/admin/statistics` → 200; empat elemen `<canvas>` grafik terpasang
  (490×256); tidak ada galat/warning di konsol peramban;
- `fetch('/api/admin/statistics/pdf')` dari halaman → 200,
  `application/pdf`, `attachment; filename=laporan-statistik-interntrack-20261223-153732.pdf`,
  4110 byte, diawali `%PDF-`;
- catatan: panel Browser in-app berstatus tersembunyi (`visibilityState=hidden`)
  sehingga tangkapan layar dan piksel kanvas tidak dapat diambil/diperiksa
  (Chart.js menunda animasi pada tab tersembunyi); verifikasi visual grafik
  secara langsung diserahkan ke Phase 16 QA;
- tidak ada data yang dibuat/diubah di DB. Server uji dihentikan setelah
  pengujian (`frontend/dist` diabaikan git).

---

### 6. Acceptance Criteria

| Kriteria | Status |
|---|---|
| FR-25 / STA-01: Admin melihat jumlah pengguna per role, perusahaan/lowongan/lamaran per status; angka sama dengan basis data | ✅ |
| FR-29 / STA-02: Admin mengekspor ringkasan statistik ke PDF via DomPDF (K-06); angka sama dengan FR-25; non-Admin ditolak 401/403 | ✅ |
| K-13 / NFR-23: statistik dan PDF hanya agregat — tanpa data pribadi, email, atau CV | ✅ |
| UI-18: halaman Statistik Platform khusus Admin, menu navbar, kartu dashboard, grafik Chart.js, total & rincian angka, tautan Ekspor PDF, keadaan memuat/galat | ✅ (struktur, data, PDF teruji; verifikasi visual grafik di Phase 16) |
| Hanya baca: non-GET ditolak 405; tidak ada aksi ubah data di UI | ✅ |
| N-17 ditutup: `jspdf` dihapus dari frontend; PDF sepenuhnya server-side DomPDF | ✅ |
| Test backend (193) & frontend (191) lulus; type-check, build, dan Pint bersih; smoke live Laragon MySQL berhasil | ✅ |

---

### 7. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-17 | **Ditutup Phase 15:** `jspdf` dihapus dari dependensi frontend; ekspor PDF resmi memakai DomPDF server-side (`barryvdh/laravel-dompdf` ^3.1) | Selesai |
| N-37 | Bundle JS produksi naik menjadi 719.63 kB karena Chart.js kini diimpor lewat `ChartCard`; masih ada peringatan chunk > 500 kB dari Vite | Dipecah dengan dynamic import/code-splitting pada fase QA/optimasi |
| N-38 | DomPDF membutuhkan direktori cache font `backend/storage/fonts` yang ada dan dapat ditulis; direktori dibuat dengan `.gitignore` dan harus tersedia saat deploy | Sertakan pemeriksaan izin tulis direktori pada checklist deploy/QA |
| N-39 | NFR-18 (dashboard statistik tampil ≤ 3 detik pada dataset 1.000 lowongan & 5.000 lamaran; indeks kolom status dimanfaatkan) belum diukur formal; service menjalankan 4 query `GROUP BY` sederhana | Ukur pada dataset performa Phase 16 |

**Status:** Phase 15 selesai. Menunggu persetujuan untuk melanjutkan fase
berikutnya (pengujian & QA: Phase 16 — verifikasi formal NFR, penyempurnaan
UI-19, uji manual lintas peramban/ukuran layar, laporan pengujian, prosedur
backup, dataset performa).

---

<a id="phase-16"></a>

## PHASE 16 — PENGUJIAN & QA (UI-19, NFR-03/08/11/15–18)
**Acuan:** SRS v0.7 UI-19, NFR-01…NFR-30, K-16, A-08, §9 strategi pengujian
**Tanggal:** 23 Desember 2026
**Status fase:** Selesai — hasil otomatis & pengukuran lokal lengkap;
tindak lanjut QA menutup NFR-07, NFR-10, dan NFR-18, serta memverifikasi
NFR-12 UC-01…UC-07 di Chrome 159 dan Edge 159; sisa verifikasi manual
non-blokir (Firefox/Safari, NFR-13, performa produksi) dicatat di §7

---

### 1. Tujuan dan Cakupan

1. Menyelesaikan UI-19: halaman galat 403/404/419/429/500 beserta aksi sesuai
   SRS dan rute publiknya; halaman 503 untuk mode pemeliharaan.
2. Memverifikasi NFR yang dapat diukur di lingkungan lokal:
   - NFR-03 mode pemeliharaan;
   - NFR-07 prosedur backup/restore;
   - NFR-08 responsif 360/768/1280 px;
   - NFR-10 pencapaian fitur dari dashboard (maks. 3 klik);
   - NFR-11 kontras WCAG 2.1 AA;
   - NFR-15…NFR-18 performa pada dataset 1.000 lowongan & 5.000 lamaran.
3. Menutup N-37 (bundle JS > 500 kB) dengan code-splitting halaman Admin.
4. Mengisi laporan pengujian (`docs/TESTING-REPORT.md`) dan prosedur backup
   pada README.

Di luar cakupan yang dapat dijalankan di mesin ini: instalasi mesin bersih dan
pengukuran pada MySQL/web server produksi aktual (lihat §7). Restore ke MySQL
kosong pada tindak lanjut QA berhasil dijalankan dan ditutup (NFR-07);
NFR-12 UC-01…UC-07 dijalankan pada Chrome 159 dan Edge 159, sedangkan Firefox
162 headless tertahan lingkungan grafis dan Safari tidak tersedia di Windows.

---

### 2. Keputusan dan Perubahan Teknis

#### 2.1 UI-19 dan halaman pemeliharaan

- `resources/views/errors/503.blade.php` dibuat sebagai halaman mandiri
  berbahasa Indonesia («Sistem Sedang Dalam Pemeliharaan») dengan CSS inline
  dan palet yang sama; tidak memuat aset eksternal sehingga tetap tampil saat
  pemeliharaan.
- `ForbiddenPage.tsx` diperluas menjadi lima komponen: 403, 404, 419 (tombol
  **Muat Ulang Halaman** + tautan **Masuk Kembali**), 429 (**Coba Lagi** +
  beranda), 500 (**Muat Ulang Halaman** + beranda). Rute publik `/403`,
  `/404`, `/419`, `/429`, `/500` ditambahkan di `App.tsx`; catch-all
  menampilkan 404.
- `ErrorPages.test.tsx`: 10 test (lima halaman + lima rute publik).

#### 2.2 Kontras warna (NFR-11)

Tombol utama sebelumnya putih pada `#678983` = 3,83:1 (gagal 4,5:1).
Semua kemunculan `bg-[#678983]` diganti `bg-[#4F6E68]` (5,58:1) dan hover
terkait ke `#3F5A55` (7,49:1) pada 26 berkas sumber; latar tint `/15` dan
`/10` dipertahankan. Pasangan palet lain diverifikasi: `#59616B` pada
`#F0E9D2` 5,17:1; `#4F6E68` pada `#F0E9D2` 4,60:1; `#181D31` pada `#F0E9D2`
13,73:1; badge amber/emerald/rose/blue 4,51/4,84/5,30/5,49:1.

#### 2.3 Code-splitting Admin (menutup N-37)

Semua halaman Admin (`AdminUsersPage`, `AdminCompaniesPage`,
`AdminCategoriesPage`, `AdminMonitoringPage`, `AdminStatisticsPage`)
dimuat memakai `React.lazy` + `<Suspense>` dengan fallback `PageLoader`
(`LazyPage`). Build produksi:

- `index-BjfIPenM.js` 461,88 kB (gzip 118,66 kB) — sebelumnya 719,63 kB;
- `AdminStatisticsPage-DxOTjix3.js` 209,85 kB (gzip 72,77 kB);
- chunk Admin lain 11,27–16,31 kB; CSS 34,15 kB (gzip 7,14 kB);
- peringatan Vite chunk > 500 kB hilang.

#### 2.4 Penyajian SPA satu origin

`routes/web.php` menyajikan `frontend/dist` untuk route non-API, dengan route
`/assets/{path}` ber-MIME eksplisit (CSS/JS `charset=utf-8`) dan proteksi
`realpath` traversal. `SANCTUM_STATEFUL_DOMAINS` pada `.env.example`
mencakup `localhost:8000` dan `127.0.0.1:8000` agar login SPA same-origin
tidak gagal `Session store not set on request`.

#### 2.5 Dataset performa

`PerformanceSeeder` opsional (tidak dipanggil `DatabaseSeeder`) membuat 20
perusahaan, 500 mahasiswa, 1.000 lowongan (700 Published / 150 Draft / 150
Closed), dan 5.000 lamaran dengan pasangan `(job_id, student_id)` unik,
memakai bulk insert per chunk dan password `Password#123`. Seeder menolak
berjalan bila data `perf-*@interntrack.test` sudah ada. Pengukuran memakai
**SQLite sementara** `backend/storage/app/perf-qa.sqlite` dengan PHP
`-d memory_limit=128M` (server built-in, 1 worker, tanpa OPcache), lalu
seluruh artefak sementara dihapus; basis data pengembangan MySQL tidak
disentuh.

#### 2.6 Tindak lanjut QA (NFR-07, NFR-10, NFR-18)

- **NFR-10 pintasan 3 klik:** `CompanyApplicantsPage` menambahkan tautan
  **Jadwalkan Wawancara** (Shortlisted) atau **Tambah Jadwal** (Interview)
  pada kartu pelamar menuju `/company/applicants/:id?schedule=1`.
  `CompanyApplicantDetailPage` membaca parameter tersebut satu kali setelah
  data pertama dimuat dan membuka formulir tambah jadwal hanya untuk status
  Shortlisted/Interview; setelah submit/reload tidak membuka ulang. Alur
  Dashboard → Kelola Pelamar → Lihat Pelamar → tautan jadwal = 3 klik.
- **NFR-18 pengukuran ulang:** dataset SQLite sementara dibuat ulang (521
  user termasuk 1 Admin uji, 1.000 lowongan/700 Published, 5.000 lamaran);
  PHP built-in `memory_limit=128M` dengan `php_opcache.dll` aktif dan
  `/assets/*` disajikan server statis terpisah (proxy Node) tanpa boot
  Laravel. Headless Chrome Admin login → `/admin/statistics`: muat dingin
  pertama **835 ms**, hangat **606 ms** dan **678 ms**, API statistik
  **101 ms** (200), 4 kanvas Chart.js terpaint.
- **NFR-07 restore:** dump `mysqldump` diimpor ke basis data MySQL kosong
  `interntrack_restore_qa`; 13 tabel terbentuk, jumlah baris seluruh tabel
  cocok, Laravel dengan override `DB_DATABASE` mengembalikan `/up` 200 dan
  `/api/jobs` 200. Basis data pengembangan `interntrack` tidak diubah.

#### 2.7 Tindak lanjut QA (NFR-12) dan perbaikan regresi

- **Matriks lintas peramban:** skrip CDP (Node WebSocket native) menjalankan
  UC-01…UC-07 lengkap dengan sesi Sanctum nyata terhadap server Laravel +
  SQLite sementara di `localhost:8012` (basis data pengembangan tidak
  disentuh) pada Chrome 159 dan Edge 159 headless:
  - UC-01 registrasi Student + logout + login;
  - UC-02 verifikasi perusahaan pending oleh Admin;
  - UC-03 buat lowongan Draft → publikasikan oleh Company;
  - UC-04 pencarian & filter lowongan publik + buka detail;
  - UC-05 pengajuan lamaran dengan unggah CV PDF;
  - UC-06 perubahan status seleksi Submitted → Reviewing → Shortlisted;
  - UC-07 pintasan **Jadwalkan Wawancara** (`?schedule=1`), simpan jadwal
    (status menjadi Interview), lalu verifikasi halaman jadwal & lamaran
    Student.
  Kedua peramban lulus seluruh langkah dengan **0 exception runtime**.
- **Bug ditemukan & diperbaiki (registrasi):** `AuthController@register`
  sebelumnya hanya membuat akun tanpa membuat sesi login server, sehingga
  dashboard tampil di klien tetapi reload/logout berikutnya mendapat 401.
  Register kini memanggil `Auth::login($user)` dan
  `$request->session()->regenerate()`; ditambahkan test
  `test_registrasi_langsung_membuat_sesi_login`.
- **Bug ditemukan & diperbaiki (redirect pasca-login):** state `from` pada
  halaman login dapat berisi path role lain (mis. `/student` setelah logout);
  `resolvePostAuthPath` sebelumnya menerima path internal apa pun sehingga
  Admin yang login diarahkan ke `/student` dan mendapat 403. Redirect kini
  menolak prefiks area role lain (`/student`, `/company`, `/admin`) dan
  kembali ke beranda role; +2 test di `redirect.test.ts`.
- **Firefox/Safari:** Firefox 162 headless tetap gagal render karena
  `RenderCompositorSWGL failed mapping default framebuffer` (batasan
  lingkungan, bukan galat aplikasi); Safari tidak tersedia di Windows.
  NFR-12 tetap dicatat **sebagian** (2 dari 4 peramban).

---

### 3. Daftar File

| File | Perubahan |
|---|---|
| `backend/routes/web.php` | route aset SPA + fallback non-API |
| `backend/.env.example` | `SANCTUM_STATEFUL_DOMAINS` lokal 8000 |
| `backend/resources/views/errors/503.blade.php` | halaman pemeliharaan 503 |
| `backend/database/seeders/PerformanceSeeder.php` | dataset NFR-15…18 |
| `frontend/src/pages/errors/ForbiddenPage.tsx` | 403/404/419/429/500 + kontras |
| `frontend/src/pages/errors/ErrorPages.test.tsx` | 10 test UI-19 |
| `frontend/src/App.tsx` | rute galat publik, lazy semua halaman Admin |
| `frontend/src/pages/company/CompanyApplicantsPage.tsx` | tautan pintasan jadwal wawancara 3 klik |
| `frontend/src/pages/company/CompanyApplicantDetailPage.tsx` | `?schedule=1` membuka formulir tambah jadwal |
| `frontend/src/pages/company/CompanyApplicantsPage.test.tsx` | asersi tautan pintasan |
| `frontend/src/pages/company/CompanyApplicantDetailPage.test.tsx` | +2 test pintasan jadwal |
| `backend/app/Http/Controllers/Api/AuthController.php` | register membuat sesi login server |
| `backend/tests/Feature/AuthTest.php` | +1 test sesi setelah registrasi |
| `frontend/src/lib/redirect.ts` | validasi `from` pasca-login sesuai area role |
| `frontend/src/lib/redirect.test.ts` | +2 test penolakan path role lain |
| 26 berkas `frontend/src/**` | kontras tombol utama `#4F6E68` / `#3F5A55` |
| `README.md` | backup/restore, mode pemeliharaan, dataset uji, status |
| `docs/TESTING-REPORT.md` | laporan pengujian & QA |
| `docs/PHASE.md`, `docs/PROGRESS.md` | catatan Phase 16 & status NFR |

---

### 4. Hasil Pengujian

#### 4.1 Otomatis

- Backend: `php artisan test --compact` → **194 test, 1855 assertion lulus**;
  `php vendor/bin/pint --dirty --format agent` → lulus.
- Frontend: `npx vitest run` → **205 test, 27 file lulus**; `npx tsc --noEmit`
  lulus; `npm run build` lulus (chunk pada §2.3).

#### 4.2 Responsif (NFR-08)

Chrome headless 159 via CDP; login nyata per peran; lebar 360/768/1280 px.
**34 rute × 3 lebar = 102 tampilan, 0 overflow horizontal/redirect**:
9 rute publik (login, register, daftar lowongan, detail, 5 halaman galat),
7 rute Student, 10 rute Company, 8 rute Admin (termasuk UI-18).

#### 4.3 Mode pemeliharaan (NFR-03)

`php artisan down --retry=60` → `/` 503 dengan halaman khusus, `/api/jobs`
503; jumlah baris tabel utama tidak berubah; `php artisan up` → `/` 200.

#### 4.4 Performa API (NFR-15…17, 128 MB)

| Pengujian | p95 | Batas | Hasil |
|---|---:|---:|---|
| NFR-16 `GET /api/jobs` filter+search ×100 | 724,5 ms (maks 1051,8 ms) | 3000 ms ≥95% | Lulus |
| NFR-17 detail publik ×20 | 695,5 ms | 3000 ms | Lulus |
| Student profile/applications/interviews | 626–765,5 ms | 3000 ms | Lulus |
| Company profile/jobs/job/applications | 635,5–819,2 ms | 3000 ms | Lulus |
| Admin jobs/applications/statistics | 670,2–743,9 ms | 3000 ms | Lulus |
| NFR-17 kirim lamaran CV 2.000.000 byte | 810,0 ms (201) | 5000 ms | Lulus |

NFR-15: seluruh permintaan lintas halaman UI-06 (halaman 1–70), UI-12, UI-17,
UI-18 selesai pada `memory_limit=128M` tanpa OOM.

#### 4.5 UI-18 (NFR-18)

- API statistik: p95 670,2 ms (awal); 101 ms pada sesi pengukuran ulang.
- Headless Chrome UI-18 (heading + 4 kanvas terpaint) tanpa OPcache/aset
  statis: muat dingin pertama 4.086 ms; hangat 2.847 ms dan 2.817 ms.
  `EXPLAIN QUERY PLAN` SQLite: agregasi memakai covering index
  `companies_status_index`, `jobs_status_index`, `applications_status_index`;
  `users.role` scan 520 baris (belum berindeks).
- **Pengukuran ulang dengan aset statis + OPcache (lulus):** muat dingin
  pertama setelah login **835 ms**, hangat **606 ms** dan **678 ms**, API
  statistik **101 ms**.
- Kesimpulan: **lulus** pada konfigurasi deployment yang disarankan.
  Deployment produksi wajib menyajikan `frontend/dist/assets` langsung dari
  web server dan mengaktifkan OPcache PHP; tanpa itu muat dingin pertama
  dapat melewati 3 detik (bukti 4,09 dtk).

#### 4.6 Backup & restore (NFR-07)

`mysqldump --single-transaction --routines --triggers --no-tablespaces
interntrack` → exit 0, 31.615 byte, 13 `CREATE TABLE`, INSERT tabel utama ada.
Restore ke basis data MySQL kosong `interntrack_restore_qa` **berhasil**: 13
tabel terbentuk, jumlah baris seluruh tabel cocok dengan sumber, Laravel
dengan override `DB_DATABASE=interntrack_restore_qa` mengembalikan `/up` 200
dan `/api/jobs` 200. Basis data pengembangan tidak diubah; prosedur di README.

#### 4.7 NFR-10 pintasan 3 klik

Seluruh fitur utama Student, Company, dan Admin tercapai ≤ 3 klik dari
dashboard. Formulir jadwal wawancara Company yang sebelumnya 4 klik kini
memiliki tautan **Jadwalkan Wawancara/Tambah Jadwal** di daftar pelamar yang
membuka detail dengan `?schedule=1`; smoke test Chrome headless memastikan
Dashboard → Kelola Pelamar → Lihat Pelamar → tautan = 3 klik, formulir
terbuka, dan halaman daftar/detail pada 360 px tanpa overflow. Diverifikasi
oleh 2 test Vitest baru.

#### 4.8 Lintas peramban (NFR-12)

Chrome 159 headless dan Edge 159 headless menjalankan **UC-01…UC-07 lengkap**
(registrasi & login, verifikasi perusahaan, pengelolaan lowongan, pencarian
lowongan, pengajuan lamaran + CV PDF, perubahan status seleksi, penjadwalan
wawancara + verifikasi sisi Student) dengan sesi Sanctum nyata terhadap
server sementara + SQLite; seluruh langkah lulus dengan **0 exception
runtime**. Audit responsif 102 tampilan dan pengukuran UI-18 juga memakai
Chrome 159. Firefox 162 headless gagal render akibat
`RenderCompositorSWGL failed mapping default framebuffer` (lingkungan
grafis); Safari tidak tersedia di Windows. Dengan demikian NFR-12
**sebagian** (Chrome & Edge penuh; Firefox/Safari belum).

---

### 5. Acceptance Criteria

| Kriteria | Status |
|---|---|
| UI-19: 403/404/419/429/500 lengkap dengan aksi, rute publik, 10 test | ✅ |
| Halaman 503 mode pemeliharaan + data tidak berubah | ✅ |
| N-37: bundle utama < 500 kB tanpa peringatan Vite | ✅ (461,88 kB) |
| NFR-08: 360/768/1280 px tanpa overflow horizontal | ✅ (102 tampilan) |
| NFR-11: kontras minimal 4,5:1 pada UI-02/06/12 | ✅ |
| NFR-15…NFR-17 pada dataset 1.000/5.000 | ✅ |
| NFR-03, NFR-01 (suite & layanan) | ✅ |
| NFR-07 dump terverifikasi + restore ke MySQL kosong | ✅ (13 tabel, jumlah baris cocok, endpoint 200) |
| NFR-18 API & muat UI-18 dengan aset statis + OPcache | ✅ (dingin 0,84 dtk; hangat 0,61–0,68 dtk) |
| NFR-10 seluruh fitur utama ≤ 3 klik dari dashboard | ✅ (pintasan jadwal wawancara Company) |
| NFR-12 multi-browser penuh, NFR-13 clean install | 🟡 sebagian: UC-01…UC-07 lulus di Chrome 159 & Edge 159; Firefox 162 headless gagal lingkungan, Safari tidak tersedia; NFR-13 belum |
| Test backend 194, frontend 205, type-check, build, Pint bersih | ✅ |

---

### 6. Catatan / Technical Debt

| ID | Catatan | Rencana |
|---|---|---|
| N-37 | **Ditutup Phase 16:** semua halaman Admin lazy; main bundle 461,88 kB; peringatan > 500 kB hilang | Selesai |
| N-38 | `storage/fonts` tersedia untuk DomPDF; checklist deploy tetap perlu memeriksa izin tulis | Dokumentasikan saat deploy |
| N-39 | **Ditutup Phase 16:** NFR-18 diukur ulang dengan aset statis + OPcache; muat dingin 835 ms, hangat 606–678 ms, API statistik 101 ms. Produksi wajib aset statis + OPcache | Selesai (syarat deployment) |
| N-40 | Sisa verifikasi manual: NFR-12 UC-01…UC-07 di Firefox & Safari (Chrome 159 & Edge 159 sudah lulus), NFR-13 instalasi mesin bersih, pengukuran performa di MySQL/web server produksi aktual, `APP_DEBUG=false` di produksi | Jalankan sebelum rilis produksi |
| N-41 | `.env` pengembangan memakai `APP_DEBUG=true`; NFR-02 mensyaratkan `APP_DEBUG=false` saat penerapan | Setel `APP_DEBUG=false` di produksi |
| N-14, N-27, N-17 | Ditutup pada Phase 12/15 | Selesai |

**Status:** Phase 16 selesai. Seluruh fitur dan pengujian otomatis lulus;
NFR-07, NFR-10, dan NFR-18 ditutup pada tindak lanjut QA, dan NFR-12
UC-01…UC-07 lulus di Chrome 159 & Edge 159 (temuan bug registrasi sesi dan
redirect lintas role sudah diperbaiki dan diuji). Bukti manual yang belum
dapat dijalankan di lingkungan ini (Firefox/Safari, NFR-13, performa MySQL
produksi, `APP_DEBUG=false`) dicatat pada `docs/TESTING-REPORT.md` §7 dan
N-40.
