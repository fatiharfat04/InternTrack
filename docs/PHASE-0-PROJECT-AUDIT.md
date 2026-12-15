# PHASE 0 — PROJECT AUDIT REPORT
**Proyek:** InternTrack — Internship Management & Recruitment Platform
**Acuan:** SRS_InternTrack_v0.7.docx (Version 0.7, Draft, 15 Desember 2026)
**Tanggal audit:** 15 Desember 2026
**Status fase:** Laporan selesai — menunggu persetujuan sebelum Phase 1

---

## 1. Ringkasan Eksekutif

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

## 2. Metode dan Cakupan Audit

### 2.1 Yang dibaca
- SRS v0.7 lengkap: Bab 1–9 (1.762 baris hasil ekstraksi teks), termasuk FR-01…FR-29, BR-01…BR-11, UC-01…UC-07, matriks hak akses, UI-01…UI-21, NFR-01…NFR-30, arsitektur & spesifikasi API Bab 6, ERD & kamus data Bab 7, matriks keterlacakan Bab 8, keputusan O-01…O-08.
- Seluruh berkas frontend: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.env.example`, `metadata.json`, `README.md`, `src/App.tsx`, `src/types/interntrack.ts`, `src/utils/businessRules.ts`, `src/data/mockDatabase.ts` (691 baris), 2 layout, 8 komponen UI, dan seluruh halaman Student/Company/Admin/Public/Shared.

### 2.2 Yang diperiksa pada lingkungan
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

## 3. Struktur Proyek Aktual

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

## 4. Inventaris Fitur Frontend (UI-01 … UI-21)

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

## 5. Gap Analysis per Dimensi

### 5.1 Arsitektur
| SRS | Aktual | Gap |
|---|---|---|
| React SPA → Laravel REST API → MySQL | React SPA → objek mock di `localStorage` | Tidak ada API dan DB |
| Vite proxy `/api` & `/sanctum` | Tidak ada konfigurasi proxy | Harus ditambah |
| Business logic di server | Semua di `App.tsx`/`businessRules.ts` | Harus dipindah & diduplikasi ke server, klien hanya untuk UX |

### 5.2 Autentikasi & Keamanan (Bab 6, NFR-19…NFR-26)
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

### 5.3 Database (Bab 4.9 & Bab 7)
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

### 5.4 Business Rules (BR-01 … BR-11)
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

### 5.5 API
Tidak ada satu pun endpoint. Seluruh kelompok AUTH, ACC, EDU, JOB/CAT, APP, INT, CMP, VER, CJOB, APL, STS, ADU, ADV, CAT, MON, STA, NTF harus dibuat, termasuk format respons `{data, meta, links}` dan galat `{message, errors}`.

### 5.6 Non-Functional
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

### 5.7 Dependency & konfigurasi
- `package.json` memuat dependensi di luar SRS: `@google/genai`, `express`, `dotenv`, `motion`, `jspdf`, `@types/express`; juga `bun.lock` sementara tooling yang disyaratkan npm.
- `jspdf` akan digantikan DomPDF server (FR-29). `express` tidak dipakai. `motion` boleh dipertahankan hanya jika benar-benar dipakai untuk animasi (perlu evaluasi; bukan dependency SRS).
- `lucide-react` dipakai masif untuk ikon — bukan dependency SRS, tetapi murni presentasi. Perlu keputusan (Q-5).
- `.env.example` berisi `GEMINI_API_KEY`; `metadata.json` metadata AI Studio → harus dibersihkan.
- `tsconfig.json` belum `strict`, belum ada `vitest`/RTL.

---

## 6. Ketidakkonsistenan SRS yang Harus Diklarifikasi (tidak diputuskan sendiri)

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

## 7. Risiko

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

## 8. Aset yang Dapat Digunakan Ulang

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

## 9. Rekomendasi Urutan Implementasi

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

## 10. Pertanyaan Terbuka (butuh keputusan Anda sebelum Phase 1)

- **Q-1 (field di luar SRS):** Hapus `workMode`, `compensationType`, `allowanceAmount` (lowongan), `whatsappNumber`, `contactEmail`, `logoInitials`, `verifiedAt` (perusahaan), `portfolioUrl`, `coverLetter`, `cvSummary`, `cvFilename`, `cvSizeLabel` (lamaran), `avatarUrl` (user) agar skema 100% sesuai Bab 7? **Rekomendasi: ya, hapus** (SRS melarang fitur di luar cakupan tanpa persetujuan).
- **Q-2 (profil pendidikan):** Ikuti SRS bahwa **telepon opsional** dan kelengkapan = jenjang + status + institusi + jurusan + (periode berjalan | tahun lulus)? **Rekomendasi: ya.**
- **Q-3 (catatan riwayat status):** SRS tidak punya kolom `note`. Pilih: (a) hapus catatan dari UI, atau (b) tambah kolom `note` nullable pada `application_status_histories` (penyimpangan kecil dari kamus data). **Rekomendasi: (b)** agar alasan penolakan/penjadwalan tetap informatif — perlu persetujuan eksplisit.
- **Q-4 (kalender Company):** Pertahankan `CompanyCalendarPage` sebagai halaman tambahan atau hapus dan cukupkan penjadwalan lewat UI-13 seperti SRS? **Rekomendasi: pertahankan sebagai tampilan read-only di dalam modul Pelamar**, tanpa menambah endpoint baru.
- **Q-5 (dependency):** Bolehkah tetap memakai `lucide-react` (ikon) dan `motion` (animasi) sebagai pustaka presentasi? `@google/genai`, `express`, `dotenv`, `jspdf`, `bun.lock` akan dihapus.
- **Q-6 (penamaan folder):** (a) pertahankan `frontend-interntrack` dan tambah `backend/`, atau (b) rapikan menjadi `frontend/` + `backend/`? **Rekomendasi: (b)** dengan demo lama disalin ke `docs/reference/` bila perlu.
- **Q-7 (O-08):** Mohon kirimkan sisa instruksi revisi yang terpotong pada SRS (bagian 11) agar tidak ada kebutuhan yang terlewat.

---

## 11. Status Fase

| Item | Status |
|---|---|
| Membaca SRS v0.7 | Selesai |
| Audit struktur & frontend | Selesai |
| Audit lingkungan (PHP/Composer/Node/MySQL) | Selesai |
| Gap analysis FR/BR/API/UI/DB/NFR | Selesai |
| Rekomendasi urutan implementasi | Selesai |
| Perubahan kode | **Tidak ada** (sesuai aturan Phase 0) |

**Menunggu persetujuan Anda untuk melanjutkan ke Phase 1.**
