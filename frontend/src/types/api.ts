export type UserRole = 'student' | 'company' | 'admin';

export type RegisterRole = 'student' | 'company';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: RegisterRole;
}

export interface AccountPayload {
  name: string;
  email: string;
}

export interface PasswordPayload {
  current_password: string;
  password: string;
  password_confirmation: string;
}

/** Galat validasi 422: nama field → daftar pesan. */
export type FieldErrors = Record<string, string[]>;

export const ROLE_HOME: Record<UserRole, string> = {
  student: '/student',
  company: '/company',
  admin: '/admin',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  student: 'Student',
  company: 'Company',
  admin: 'Admin',
};

/* -------------------------------------------------------------------------- */
/* FR-06 — Profil pendidikan Student (EDU-01, EDU-02)                          */
/* -------------------------------------------------------------------------- */

export type EducationLevel = 'sma' | 'smk' | 'diploma' | 'sarjana';

export type EducationStatus = 'studying' | 'graduated';

/** Bentuk `data:Profile` dari EDU-01/EDU-02. */
export interface StudentProfile {
  education_level: EducationLevel | null;
  education_status: EducationStatus | null;
  institution: string | null;
  major: string | null;
  student_number: string | null;
  current_term: number | null;
  graduation_year: number | null;
  grade_average: number | null;
  phone: string | null;
}

/** Payload EDU-02 (PUT /api/student/profile). */
export interface StudentProfilePayload {
  education_level: EducationLevel;
  education_status: EducationStatus;
  institution: string;
  major: string;
  student_number: string | null;
  current_term: number | null;
  graduation_year: number | null;
  grade_average: number | null;
  phone: string | null;
}

/** Respons EDU-01/EDU-02: `{ data: Profile, is_complete }`. */
export interface StudentProfileResponse {
  profile: StudentProfile;
  isComplete: boolean;
}

export const EDUCATION_LEVEL_LABEL: Record<EducationLevel, string> = {
  sma: 'SMA/MA',
  smk: 'SMK',
  diploma: 'Diploma (D1–D4)',
  sarjana: 'Sarjana (S1)',
};

export const EDUCATION_STATUS_LABEL: Record<EducationStatus, string> = {
  studying: 'Sedang menempuh',
  graduated: 'Sudah lulus',
};

/* -------------------------------------------------------------------------- */
/* FR-14 — Profil perusahaan & verifikasi (CMP-01, CMP-02, VER-01)            */
/* -------------------------------------------------------------------------- */

export type CompanyStatus = 'pending' | 'approved' | 'rejected';

/** Bentuk `data:Company` dari CMP-01, CMP-02, VER-01. */
export interface CompanyProfile {
  id: number;
  name: string;
  description: string | null;
  address: string | null;
  website: string | null;
  status: CompanyStatus;
  rejection_reason: string | null;
  submitted_at: string | null;
  is_profile_complete: boolean;
}

/** Payload CMP-02 (PUT /api/company/profile). */
export interface CompanyProfilePayload {
  name: string;
  description: string | null;
  address: string | null;
  website: string | null;
}

export const COMPANY_STATUS_LABEL: Record<CompanyStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

/* -------------------------------------------------------------------------- */
/* FR-07–FR-10 — Lowongan publik, kategori, dan pengajuan lamaran              */
/* (JOB-01, JOB-02, CAT-00, APP-01)                                            */
/* -------------------------------------------------------------------------- */

export type JobStatus = 'draft' | 'published' | 'closed';

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  closed: 'Closed',
};

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Job {
  id: number;
  title: string;
  description: string;
  requirements: string | null;
  location: string;
  quota: number | null;
  duration_months: number | null;
  /** Tanggal batas lamaran (YYYY-MM-DD), berlaku s.d. 23:59 Asia/Jakarta. */
  deadline: string;
  status: JobStatus;
  category: {
    id: number;
    name: string;
  };
  company: {
    id: number;
    name: string;
  };
}

export interface JobFilters {
  q?: string;
  category_id?: number;
  location?: string;
  page?: number;
}

/** Payload CJOB-02/CJOB-04 (POST/PUT /api/company/jobs). */
export interface JobPayload {
  title: string;
  description: string;
  requirements: string | null;
  category_id: number;
  location: string;
  quota: number | null;
  duration_months: number | null;
  deadline: string;
}

export interface CompanyJobFilters {
  status?: JobStatus;
  page?: number;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export type ApplicationStatus =
  | 'submitted'
  | 'reviewing'
  | 'shortlisted'
  | 'interview'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export interface Application {
  id: number;
  job: Job;
  status: ApplicationStatus;
  applied_at: string;
}

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: 'Submitted',
  reviewing: 'Reviewing',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

/** Status akhir tidak dapat diubah lagi (K-07, K-03). */
export function isFinalApplicationStatus(status: ApplicationStatus): boolean {
  return status === 'accepted' || status === 'rejected' || status === 'withdrawn';
}

/** Satu baris timeline riwayat status lamaran (APP-03, FR-12, D-08). */
export interface ApplicationStatusHistory {
  id: number;
  old_status: ApplicationStatus | null;
  new_status: ApplicationStatus;
  changed_at: string;
  note: string | null;
}

/** Bentuk `data:Application+histories` dari APP-03. */
export interface ApplicationDetail extends Application {
  histories: ApplicationStatusHistory[];
}

/** Bentuk `data:Interview` dari INT-01. */
export interface Interview {
  id: number;
  scheduled_at: string;
  location: string;
  notes: string | null;
  application: Application;
}

export interface StudentApplicationFilters {
  page?: number;
}

/* -------------------------------------------------------------------------- */
/* FR-17–FR-20 — Manajemen pelamar Company (APL-01, APL-02, STS-01, INT-02/03) */
/* -------------------------------------------------------------------------- */

/** Ringkasan pelamar pada daftar pelamar sebuah lowongan (APL-01). */
export interface Applicant {
  id: number;
  status: ApplicationStatus;
  applied_at: string;
  applicant: {
    name: string;
    education_level: EducationLevel | null;
    education_status: EducationStatus | null;
    institution: string | null;
    major: string | null;
  };
}

/** Profil pendidikan pelamar untuk Company (APL-02). */
export interface ApplicantProfile extends StudentProfile {
  name: string;
}

/** Bentuk `data:Application+profile+histories+interviews` dari APL-02. */
export interface CompanyApplicationDetail extends Application {
  profile: ApplicantProfile;
  histories: ApplicationStatusHistory[];
  interviews: Interview[];
}

export interface CompanyApplicantFilters {
  status?: ApplicationStatus;
  page?: number;
}

/** Payload INT-02/INT-03; `scheduled_at` dikirim sebagai ISO-8601 UTC. */
export interface InterviewPayload {
  scheduled_at: string;
  location: string;
  notes: string | null;
}

/* -------------------------------------------------------------------------- */
/* FR-28 — Notifikasi dalam aplikasi (NTF-01, NTF-02; UI-20)                   */
/* -------------------------------------------------------------------------- */

/** Satu notifikasi milik pengguna yang login (NTF-01, NTF-02). */
export interface AppNotification {
  id: string;
  title: string;
  message: string;
  action_url: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationFilters {
  page?: number;
}

/* -------------------------------------------------------------------------- */
/* FR-21 — Manajemen pengguna oleh Admin (ADU-01…ADU-03; UI-14)               */
/* -------------------------------------------------------------------------- */

/** Bentuk `data:User` untuk manajemen Admin (ADU-01, ADU-02). */
export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface AdminUserFilters {
  role?: UserRole;
  q?: string;
  page?: number;
}

/* -------------------------------------------------------------------------- */
/* FR-22 — Verifikasi perusahaan oleh Admin (ADV-01, ADV-02; UI-15)           */
/* -------------------------------------------------------------------------- */

/** Bentuk `data:Company` untuk verifikasi Admin (ADV-01, ADV-02). */
export interface AdminCompany {
  id: number;
  name: string;
  description: string | null;
  address: string | null;
  website: string | null;
  status: CompanyStatus;
  rejection_reason: string | null;
  submitted_at: string | null;
  is_profile_complete: boolean;
  created_at: string;
  user: {
    id: number | null;
    name: string | null;
    email: string | null;
  };
}

export type CompanyDecision = 'approved' | 'rejected';

/** Payload ADV-02 (POST /api/admin/companies/{company}/decision). */
export interface CompanyDecisionPayload {
  status: CompanyDecision;
  rejection_reason?: string | null;
}

export interface AdminCompanyFilters {
  status?: CompanyStatus;
  page?: number;
}

/* -------------------------------------------------------------------------- */
/* FR-23 — Manajemen kategori oleh Admin (CAT-01…CAT-04; UI-16)               */
/* -------------------------------------------------------------------------- */

/** Bentuk `data:Category` untuk manajemen Admin (CAT-01…CAT-03). */
export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  jobs_count: number;
}

export interface AdminCategoryFilters {
  page?: number;
}

/** Payload CAT-02 dan CAT-03 (nama kategori). */
export interface AdminCategoryPayload {
  name: string;
}

/* -------------------------------------------------------------------------- */
/* FR-24, FR-26 — Pemantauan lowongan & lamaran oleh Admin (MON-01, MON-02)    */
/* -------------------------------------------------------------------------- */

export interface AdminJobFilters {
  status?: JobStatus;
  company_id?: number;
  page?: number;
}

/** Bentuk `data:Application` untuk pemantauan Admin; tanpa data CV (K-13). */
export interface AdminApplication {
  id: number;
  status: ApplicationStatus;
  applied_at: string;
  applicant: {
    name: string;
  };
  job: {
    id: number;
    title: string;
    company: {
      id: number;
      name: string;
    };
  };
}

export interface AdminApplicationFilters {
  status?: ApplicationStatus;
  job_id?: number;
  page?: number;
}

/* -------------------------------------------------------------------------- */
/* FR-25, FR-29 — Statistik platform & ekspor PDF (STA-01, STA-02; UI-18)      */
/* -------------------------------------------------------------------------- */

/** Bentuk `data` gabungan STA-01: jumlah per role/status (tanpa data pribadi). */
export interface PlatformStatistics {
  users: Record<UserRole, number>;
  companies: Record<CompanyStatus, number>;
  jobs: Record<JobStatus, number>;
  applications: Record<ApplicationStatus, number>;
}
