import { ROLE_HOME, type UserRole } from '../types/api';

/**
 * Mengembalikan path tujuan pasca-login hanya bila berupa path internal yang
 * aman (bukan URL eksternal dan bukan halaman login/register itu sendiri).
 */
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;
  if (value === '/login' || value === '/register') return null;

  return value;
}

/**
 * Tujuan setelah login/register berhasil: path asal (mis. kembali ke lowongan
 * untuk melamar; UI-21) bila valid, atau beranda sesuai role.
 */
export function resolvePostAuthPath(role: UserRole, from: unknown): string {
  return safeRedirectPath(from) ?? ROLE_HOME[role];
}
