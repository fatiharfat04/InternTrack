import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User, UserRole } from '../../types/api';
import { AppLayout } from './AppLayout';

const authState = vi.hoisted(() => ({
  current: {
    user: null as User | null,
    status: 'ready' as 'loading' | 'ready',
    logout: async () => {},
  },
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => authState.current,
}));

function renderLayout() {
  return render(
    <MemoryRouter>
      <AppLayout>
        <div>isi halaman</div>
      </AppLayout>
    </MemoryRouter>
  );
}

function userWithRole(role: UserRole): User {
  return {
    id: 1,
    name: 'Pengguna Uji',
    email: 'pengguna@example.com',
    role,
  };
}

beforeEach(() => {
  authState.current = { user: null, status: 'ready', logout: async () => {} };
});

describe('AppLayout', () => {
  it('menampilkan menu Notifikasi untuk Student, Company, dan Admin', () => {
    for (const role of ['student', 'company', 'admin'] as const) {
      authState.current = {
        ...authState.current,
        user: userWithRole(role),
      };

      const { unmount } = renderLayout();

      expect(screen.getByRole('link', { name: 'Notifikasi' })).toHaveAttribute(
        'href',
        '/notifications'
      );

      unmount();
    }
  });

  it('tidak menampilkan menu Notifikasi bagi Pengunjung', () => {
    renderLayout();

    expect(screen.queryByRole('link', { name: 'Notifikasi' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register');
  });
});
