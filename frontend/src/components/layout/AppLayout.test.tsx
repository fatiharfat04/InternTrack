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

  it('menampilkan menu Pengguna hanya untuk Admin', () => {
    authState.current = {
      ...authState.current,
      user: userWithRole('admin'),
    };
    const { unmount } = renderLayout();

    expect(screen.getByRole('link', { name: 'Pengguna' })).toHaveAttribute(
      'href',
      '/admin/users'
    );

    unmount();

    for (const role of ['student', 'company'] as const) {
      authState.current = {
        ...authState.current,
        user: userWithRole(role),
      };
      const { unmount: unmountRole } = renderLayout();

      expect(screen.queryByRole('link', { name: 'Pengguna' })).not.toBeInTheDocument();
      unmountRole();
    }
  });

  it('menampilkan menu Perusahaan hanya untuk Admin', () => {
    authState.current = {
      ...authState.current,
      user: userWithRole('admin'),
    };
    const { unmount } = renderLayout();

    expect(screen.getByRole('link', { name: 'Perusahaan' })).toHaveAttribute(
      'href',
      '/admin/companies'
    );

    unmount();

    for (const role of ['student', 'company'] as const) {
      authState.current = {
        ...authState.current,
        user: userWithRole(role),
      };
      const { unmount: unmountRole } = renderLayout();

      expect(screen.queryByRole('link', { name: 'Perusahaan' })).not.toBeInTheDocument();
      unmountRole();
    }
  });

  it('menampilkan menu Kategori hanya untuk Admin', () => {
    authState.current = {
      ...authState.current,
      user: userWithRole('admin'),
    };
    const { unmount } = renderLayout();

    expect(screen.getByRole('link', { name: 'Kategori' })).toHaveAttribute(
      'href',
      '/admin/categories'
    );

    unmount();

    for (const role of ['student', 'company'] as const) {
      authState.current = {
        ...authState.current,
        user: userWithRole(role),
      };
      const { unmount: unmountRole } = renderLayout();

      expect(screen.queryByRole('link', { name: 'Kategori' })).not.toBeInTheDocument();
      unmountRole();
    }
  });

  it('menampilkan menu Lowongan dan Lamaran hanya untuk Admin', () => {
    authState.current = {
      ...authState.current,
      user: userWithRole('admin'),
    };
    const { unmount } = renderLayout();

    expect(screen.getByRole('link', { name: 'Lowongan dan Lamaran' })).toHaveAttribute(
      'href',
      '/admin/monitoring'
    );

    unmount();

    for (const role of ['student', 'company'] as const) {
      authState.current = {
        ...authState.current,
        user: userWithRole(role),
      };
      const { unmount: unmountRole } = renderLayout();

      expect(
        screen.queryByRole('link', { name: 'Lowongan dan Lamaran' })
      ).not.toBeInTheDocument();
      unmountRole();
    }
  });

  it('menampilkan menu Statistik hanya untuk Admin', () => {
    authState.current = {
      ...authState.current,
      user: userWithRole('admin'),
    };
    const { unmount } = renderLayout();

    expect(screen.getByRole('link', { name: 'Statistik' })).toHaveAttribute(
      'href',
      '/admin/statistics'
    );

    unmount();

    for (const role of ['student', 'company'] as const) {
      authState.current = {
        ...authState.current,
        user: userWithRole(role),
      };
      const { unmount: unmountRole } = renderLayout();

      expect(screen.queryByRole('link', { name: 'Statistik' })).not.toBeInTheDocument();
      unmountRole();
    }
  });
});
