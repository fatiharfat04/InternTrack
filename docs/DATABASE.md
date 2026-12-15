# InternTrack — Database Reference

**DBMS:** MySQL 8.4 (`utf8mb4` / `utf8mb4_unicode_ci`)
**Sumber:** SRS v0.7 Bab 4.9, Bab 7 (ERD & Kamus Data), D-01…D-05, D-08
**Reset skema:** `php artisan migrate:fresh --seed`

---

## 1. Daftar Tabel

### Tabel domain (9)

| # | Tabel | Fungsi |
|---|---|---|
| 1 | `users` | Akun & autentikasi; `role` = student, company, admin |
| 2 | `student_profiles` | Profil pendidikan Student (1:1 dengan users) |
| 3 | `companies` | Profil & status verifikasi perusahaan (1:1 dengan users) |
| 4 | `categories` | Kategori lowongan |
| 5 | `jobs` | Lowongan magang (draft/published/closed) |
| 6 | `applications` | Lamaran Student pada Job |
| 7 | `application_status_histories` | Riwayat setiap perubahan status (BR-09) |
| 8 | `interviews` | Jadwal wawancara pada lamaran |
| 9 | `notifications` | Notifikasi polymorphic Laravel |

### Tabel pendukung framework

| Tabel | Alasan |
|---|---|
| `sessions` | Session driver `database` (D-01) |
| `cache`, `cache_locks` | Cache store `database` |
| `migrations` | Riwayat migrasi |

Tidak ada tabel `jobs`, `job_batches`, `failed_jobs` bawaan queue (D-02; `QUEUE_CONNECTION=sync`).
Tidak ada `password_reset_tokens` (tidak ada reset via email) dan `personal_access_tokens` (autentikasi cookie SPA, bukan token).

---

## 2. Skema per Tabel

### 2.1 `users`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK, auto increment |
| name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password | VARCHAR(255) | NOT NULL (hash) |
| role | ENUM(student, company, admin) | NOT NULL |
| is_active | BOOLEAN | NOT NULL, default `true` |
| remember_token | VARCHAR(100) | NULL (D-01) |
| created_at, updated_at | TIMESTAMP | NULL |

Tidak ada `email_verified_at` karena tidak ada verifikasi email (A-01).

### 2.2 `student_profiles`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| user_id | BIGINT UNSIGNED | FK users.id, UNIQUE, ON DELETE CASCADE |
| education_level | ENUM(sma, smk, diploma, sarjana) | NULL |
| education_status | ENUM(studying, graduated) | NULL |
| institution | VARCHAR(255) | NULL |
| major | VARCHAR(255) | NULL |
| student_number | VARCHAR(50) | NULL |
| current_term | TINYINT UNSIGNED | NULL |
| graduation_year | SMALLINT UNSIGNED | NULL |
| grade_average | DECIMAL(5,2) | NULL |
| phone | VARCHAR(30) | NULL |
| created_at, updated_at | TIMESTAMP | NULL |

Kolom pendidikan NULL karena profil dibuat kosong saat registrasi; kelengkapan diperiksa saat melamar (BR-11). Telepon **opsional** (K-2).

### 2.3 `companies`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| user_id | BIGINT UNSIGNED | FK users.id, UNIQUE, ON DELETE CASCADE |
| name | VARCHAR(255) | NOT NULL |
| description | TEXT | NULL |
| address | VARCHAR(255) | NULL |
| website | VARCHAR(255) | NULL |
| status | ENUM(pending, approved, rejected) | NOT NULL, default `pending`, INDEX |
| rejection_reason | TEXT | NULL |
| submitted_at | TIMESTAMP | NULL |
| created_at, updated_at | TIMESTAMP | NULL |

### 2.4 `categories`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| name | VARCHAR(100) | NOT NULL, UNIQUE |
| slug | VARCHAR(120) | NOT NULL, UNIQUE |
| created_at, updated_at | TIMESTAMP | NULL |

### 2.5 `jobs`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| company_id | BIGINT UNSIGNED | FK companies.id, ON DELETE RESTRICT, INDEX |
| category_id | BIGINT UNSIGNED | FK categories.id, ON DELETE RESTRICT, INDEX |
| title | VARCHAR(255) | NOT NULL |
| description | TEXT | NOT NULL |
| requirements | TEXT | NULL |
| location | VARCHAR(255) | NOT NULL, INDEX |
| quota | SMALLINT UNSIGNED | NULL (informasi, tidak membatasi) |
| duration_months | TINYINT UNSIGNED | NULL |
| deadline | DATE | NOT NULL (berlaku s.d. 23:59 Asia/Jakarta) |
| status | ENUM(draft, published, closed) | NOT NULL, default `draft`, INDEX |
| created_at, updated_at | TIMESTAMP | NULL |

Tidak ada kolom `work_mode`, `compensation_type`, `allowance_amount` (K-1).

### 2.6 `applications`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| job_id | BIGINT UNSIGNED | FK jobs.id, ON DELETE RESTRICT |
| student_id | BIGINT UNSIGNED | FK **student_profiles.id**, ON DELETE RESTRICT |
| cv_path | VARCHAR(255) | NOT NULL |
| status | ENUM(7 status) | NOT NULL, default `submitted`, INDEX |
| applied_at | TIMESTAMP | NOT NULL |
| created_at, updated_at | TIMESTAMP | NULL |

UNIQUE(`job_id`, `student_id`) → BR-05. `student_id` menunjuk `student_profiles.id`, bukan `users.id`.

### 2.7 `application_status_histories`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| application_id | BIGINT UNSIGNED | FK applications.id, ON DELETE CASCADE, INDEX |
| old_status | ENUM(7 status) | NULL (NULL pada pencatatan pertama) |
| new_status | ENUM(7 status) | NOT NULL |
| changed_by | BIGINT UNSIGNED | FK users.id, ON DELETE RESTRICT |
| changed_at | TIMESTAMP | NOT NULL |
| note | TEXT | NULL — **D-08** (deviasi disetujui) |

Tabel ini tidak memakai `created_at`/`updated_at`; waktu perubahan ada di `changed_at`.

### 2.8 `interviews`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| application_id | BIGINT UNSIGNED | FK applications.id, ON DELETE CASCADE, INDEX |
| scheduled_at | DATETIME | NOT NULL |
| location | VARCHAR(255) | NOT NULL |
| notes | TEXT | NULL |
| created_at, updated_at | TIMESTAMP | NULL |

### 2.9 `notifications`
| Kolom | Tipe | Batasan |
|---|---|---|
| id | UUID (CHAR 36) | PK |
| type | VARCHAR(255) | NOT NULL |
| notifiable_type | VARCHAR(255) | NOT NULL, INDEX |
| notifiable_id | BIGINT UNSIGNED | NOT NULL, INDEX |
| data | TEXT (JSON) | NOT NULL |
| read_at | TIMESTAMP | NULL |
| created_at, updated_at | TIMESTAMP | NULL |

Tidak ada foreign key fisik ke `users` (polymorphic). `data` berisi `title`, `message`, `action_url`.

---

## 3. Relasi

```
users 1 ── 0..1 student_profiles 1 ── * applications * ── 1 jobs
users 1 ── 0..1 companies        1 ── * jobs
categories 1 ── * jobs
applications 1 ── * application_status_histories
applications 1 ── * interviews
users 1 ── * notifications (polymorphic)
```

---

## 4. Aturan Penghapusan (O-01)

| Aksi | Perilaku |
|---|---|
| Hapus `users` (Student) | `student_profiles` CASCADE; ditolak bila profil punya lamaran (FK RESTRICT) |
| Hapus `users` (Company) | `companies` CASCADE; ditolak bila perusahaan punya lowongan (FK RESTRICT) |
| Hapus `companies` | Ditolak bila punya `jobs` (RESTRICT) |
| Hapus `categories` | Ditolak bila dipakai `jobs` (RESTRICT) |
| Hapus `jobs` | Ditolak bila punya `applications` (RESTRICT) → gunakan status Closed |
| Hapus `applications` | `histories` & `interviews` CASCADE |
| Hapus `users` yang menjadi `changed_by` | Ditolak (RESTRICT) |
| Notifikasi | Tidak punya FK; dibersihkan manual saat user dihapus |

Aplikasi tetap memeriksa kepemilikan & relasi lebih dulu dan mengembalikan **409** sebelum menyentuh FK; constraint DB adalah jaring pengaman terakhir.

---

## 5. Enum

| Enum PHP | Nilai |
|---|---|
| `UserRole` | student, company, admin |
| `EducationLevel` | sma, smk, diploma, sarjana |
| `EducationStatus` | studying, graduated |
| `CompanyStatus` | pending, approved, rejected |
| `JobStatus` | draft, published, closed |
| `ApplicationStatus` | submitted, reviewing, shortlisted, interview, accepted, rejected, withdrawn |

`ApplicationStatus` juga memuat matriks transisi SRS Tabel 26/35 (`allowedTransitions`, `canTransitionTo`, `isFinal`) agar aturan tidak tersebar di controller.

---

## 6. Seeder & Factory

### Seeder

| Seeder | Isi |
|---|---|
| `AdminSeeder` | 1 akun Admin dari `config('interntrack.admin')` (env `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) |
| `CategorySeeder` | 6 kategori awal: Teknologi Informasi, Administrasi, Pemasaran, Keuangan, Desain, Sumber Daya Manusia |

Kredensial default pengembangan: `admin@interntrack.local` / `Admin#12345` — **wajib diganti sebelum produksi**.

### Factory

`UserFactory` (state `student`, `company`, `admin`, `inactive`), `StudentProfileFactory` (state `graduated`, `empty`), `CompanyFactory` (state `approved`, `rejected`), `CategoryFactory`, `JobFactory` (state `published`, `closed`, `expired`), `ApplicationFactory` (state `withStatus`), `ApplicationStatusHistoryFactory`, `InterviewFactory`.

---

## 7. Catatan Deviasi

| ID | Deviasi | Alasan |
|---|---|---|
| D-01 | `sessions` + `remember_token` | Kebutuhan session Laravel |
| D-02 | Tanpa tabel queue bawaan | Bentrok dengan tabel domain `jobs`; queue `sync` |
| D-08 | `application_status_histories.note` | Menyimpan alasan penolakan/perubahan status; disetujui pemilik proyek |
