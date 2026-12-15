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
});
