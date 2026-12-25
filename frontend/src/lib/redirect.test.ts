import { describe, expect, it } from 'vitest';
import { resolvePostAuthPath, safeRedirectPath } from './redirect';

describe('redirect', () => {
  it('menerima path internal yang aman', () => {
    expect(safeRedirectPath('/jobs/1?apply=1')).toBe('/jobs/1?apply=1');
    expect(safeRedirectPath('/student/education')).toBe('/student/education');
  });

  it('menolak URL eksternal, halaman login/register, dan nilai non-string', () => {
    expect(safeRedirectPath('https://evil.example')).toBeNull();
    expect(safeRedirectPath('//evil.example')).toBeNull();
    expect(safeRedirectPath('/login')).toBeNull();
    expect(safeRedirectPath('/register')).toBeNull();
    expect(safeRedirectPath(undefined)).toBeNull();
    expect(safeRedirectPath(42)).toBeNull();
  });

  it('memakai beranda role bila tidak ada tujuan valid', () => {
    expect(resolvePostAuthPath('student', '/jobs/1?apply=1')).toBe('/jobs/1?apply=1');
    expect(resolvePostAuthPath('student', undefined)).toBe('/student');
    expect(resolvePostAuthPath('company', '//evil.example')).toBe('/company');
    expect(resolvePostAuthPath('admin', '/login')).toBe('/admin');
  });

  it('menolak tujuan yang berada di area role lain', () => {
    expect(resolvePostAuthPath('admin', '/student')).toBe('/admin');
    expect(resolvePostAuthPath('admin', '/company/jobs')).toBe('/admin');
    expect(resolvePostAuthPath('company', '/student/education')).toBe('/company');
    expect(resolvePostAuthPath('student', '/admin/users')).toBe('/student');
  });

  it('tetap mengizinkan tujuan role sendiri dan halaman bersama', () => {
    expect(resolvePostAuthPath('student', '/student/education')).toBe('/student/education');
    expect(resolvePostAuthPath('company', '/company/jobs/new')).toBe('/company/jobs/new');
    expect(resolvePostAuthPath('admin', '/admin/users')).toBe('/admin/users');
    expect(resolvePostAuthPath('admin', '/account')).toBe('/account');
    expect(resolvePostAuthPath('company', '/notifications')).toBe('/notifications');
  });
});
