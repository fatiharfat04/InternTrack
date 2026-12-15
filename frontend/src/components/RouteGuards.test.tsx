import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '../types/api';
import { GuestOnlyRoute, ProtectedRoute } from './RouteGuards';

const authState = vi.hoisted(() => ({
  current: {
    user: null as User | null,
    status: 'ready' as 'loading' | 'ready',
    logout: async () => {},
  },
}));

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => authState.current,
}));

const student: User = {
  id: 11,
  name: 'Budi Santoso',
  email: 'budi@example.com',
  role: 'student',
};

function renderRoutes(initialEntry: string | { pathname: string; state: unknown }) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <div>halaman login</div>
            </GuestOnlyRoute>
          }
        />
        <Route path="/student" element={<div>beranda student</div>} />
        <Route path="/jobs/:id" element={<div>detail lowongan</div>} />
        <Route
          path="/student/education"
          element={
            <ProtectedRoute roles={['student']}>
              <div>profil pendidikan</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  authState.current = { user: null, status: 'ready', logout: async () => {} };
});

describe('GuestOnlyRoute', () => {
  it('menampilkan halaman login untuk tamu', () => {
    renderRoutes('/login');

    expect(screen.getByText('halaman login')).toBeInTheDocument();
  });

  it('mengarahkan pengguna login tanpa tujuan ke beranda role', () => {
    authState.current = { user: student, status: 'ready', logout: async () => {} };

    renderRoutes('/login');

    expect(screen.getByText('beranda student')).toBeInTheDocument();
  });

  it('mengembalikan pengguna ke lowongan tujuan setelah login berhasil', () => {
    authState.current = { user: student, status: 'ready', logout: async () => {} };

    renderRoutes({ pathname: '/login', state: { from: '/jobs/1?apply=1' } });

    expect(screen.getByText('detail lowongan')).toBeInTheDocument();
    expect(screen.queryByText('beranda student')).not.toBeInTheDocument();
  });

  it('mengabaikan tujuan berupa URL eksternal atau halaman login itu sendiri', () => {
    authState.current = { user: student, status: 'ready', logout: async () => {} };

    renderRoutes({ pathname: '/login', state: { from: '//evil.example/phish' } });

    expect(screen.getByText('beranda student')).toBeInTheDocument();
  });
});

describe('ProtectedRoute', () => {
  it('mengarahkan tamu ke halaman login dan tidak menampilkan konten privat', () => {
    renderRoutes('/student/education');

    expect(screen.getByText('halaman login')).toBeInTheDocument();
    expect(screen.queryByText('profil pendidikan')).not.toBeInTheDocument();
  });

  it('menampilkan konten privat untuk role yang sesuai', () => {
    authState.current = { user: student, status: 'ready', logout: async () => {} };

    renderRoutes('/student/education');

    expect(screen.getByText('profil pendidikan')).toBeInTheDocument();
  });
});
