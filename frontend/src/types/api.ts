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
