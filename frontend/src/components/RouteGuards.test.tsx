import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '../types/api';
import { ProtectedRoute } from './RouteGuards';

const authState = vi.hoisted(() => ({
  current: { user: null as User | null, status: 'ready' as 'loading' | 'ready' },
}));

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => authState.current,
}));

function renderAt(path: string, roles?: User['role'][]) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/account"
          element={
            <ProtectedRoute roles={roles}>
              <div>halaman rahasia</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>halaman login</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  authState.current = { user: null, status: 'ready' };
});

describe('ProtectedRoute', () => {
  it('mengarahkan tamu ke halaman login (FR-04)', () => {
    renderAt('/account');

    expect(screen.getByText('halaman login')).toBeInTheDocument();
    expect(screen.queryByText('halaman rahasia')).not.toBeInTheDocument();
  });

  it('menampilkan 403 bila role tidak sesuai', () => {
    authState.current = {
      user: { id: 1, name: 'Budi', email: 'budi@example.com', role: 'student' },
      status: 'ready',
    };

    renderAt('/account', ['admin']);

    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.getByText('Akses Ditolak')).toBeInTheDocument();
  });

  it('menampilkan isi halaman bila role sesuai', () => {
    authState.current = {
      user: { id: 2, name: 'Admin', email: 'admin@example.com', role: 'admin' },
      status: 'ready',
    };

    renderAt('/account', ['admin']);

    expect(screen.getByText('halaman rahasia')).toBeInTheDocument();
  });
});
