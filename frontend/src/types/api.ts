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
