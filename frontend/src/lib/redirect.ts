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

function isPathAllowedForRole(path: string, role: UserRole): boolean {
  const pathname = path.split(/[?#]/)[0];

  if (pathname === '/student' || pathname.startsWith('/student/')) return role === 'student';
  if (pathname === '/company' || pathname.startsWith('/company/')) return role === 'company';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return role === 'admin';

  return true;
}

/**
 * Tujuan setelah login/register berhasil: path asal (mis. kembali ke lowongan
 * untuk melamar; UI-21) bila valid dan sesuai role, atau beranda sesuai role.
 */
export function resolvePostAuthPath(role: UserRole, from: unknown): string {
  const safePath = safeRedirectPath(from);

  if (safePath !== null && isPathAllowedForRole(safePath, role)) return safePath;

  return ROLE_HOME[role];
}
