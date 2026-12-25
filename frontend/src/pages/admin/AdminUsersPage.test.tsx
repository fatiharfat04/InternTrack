import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { AdminUser, PaginationMeta } from '../../types/api';
import { AdminUsersPage } from './AdminUsersPage';

const authState = vi.hoisted(() => ({
  current: {
    id: 1,
    name: 'Admin Utama',
    email: 'admin@example.com',
    role: 'admin',
  },
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: authState.current, status: 'authenticated' }),
}));

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      adminUsers: {
        list: vi.fn(),
        updateStatus: vi.fn(),
        remove: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.adminUsers.list);
const updateStatusMock = vi.mocked(api.adminUsers.updateStatus);
const removeMock = vi.mocked(api.adminUsers.remove);

const adminUser: AdminUser = {
  id: 1,
  name: 'Admin Utama',
  email: 'admin@example.com',
  role: 'admin',
  is_active: true,
  created_at: '2026-12-01T02:00:00.000000Z',
};

const studentUser: AdminUser = {
  id: 2,
  name: 'Budi Santoso',
  email: 'budi@example.com',
  role: 'student',
  is_active: true,
  created_at: '2026-12-10T02:00:00.000000Z',
};

const companyUser: AdminUser = {
  id: 3,
  name: 'PT Maju Bersama',
  email: 'hr@majubersama.example',
  role: 'company',
  is_active: false,
  created_at: '2026-12-05T02:00:00.000000Z',
};

const baseMeta: PaginationMeta = {
  current_page: 1,
  last_page: 1,
  per_page: 10,
  total: 3,
  from: 1,
  to: 3,
};

function page(items: AdminUser[], overrides: Partial<PaginationMeta> = {}) {
  return {
    items,
    meta: {
      ...baseMeta,
      total: items.length,
      from: items.length > 0 ? 1 : null,
      to: items.length > 0 ? items.length : null,
      ...overrides,
    },
  };
}

function rowFor(name: string): HTMLElement {
  return screen.getByText(name).closest('tr') as HTMLElement;
}

beforeEach(() => {
  listMock.mockReset();
  updateStatusMock.mockReset();
  removeMock.mockReset();
  listMock.mockResolvedValue(page([adminUser, studentUser, companyUser]));
});

describe('AdminUsersPage', () => {
  it('menampilkan pengguna dengan peran, status, tanggal daftar, dan aksi sesuai kepemilikan', async () => {
    render(<AdminUsersPage />);

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith({ q: '', role: undefined, page: 1 });
    expect(screen.getByText('Menampilkan 1–3 dari 3 pengguna')).toBeInTheDocument();

    const studentRow = rowFor('Budi Santoso');
    expect(within(studentRow).getByText('budi@example.com')).toBeInTheDocument();
    expect(within(studentRow).getByText('Student')).toBeInTheDocument();
    expect(within(studentRow).getByText('10 Desember 2026')).toBeInTheDocument();
    expect(within(studentRow).getByText('Aktif')).toBeInTheDocument();
    expect(within(studentRow).getByRole('button', { name: 'Nonaktifkan' })).toBeEnabled();
    expect(within(studentRow).getByRole('button', { name: 'Hapus' })).toBeEnabled();

    const companyRow = rowFor('PT Maju Bersama');
    expect(within(companyRow).getByText('Company')).toBeInTheDocument();
    expect(within(companyRow).getByText('Nonaktif')).toBeInTheDocument();
    expect(within(companyRow).getByRole('button', { name: 'Aktifkan' })).toBeEnabled();

    const adminRow = rowFor('Admin Utama');
    expect(within(adminRow).getByText('Admin')).toBeInTheDocument();
    expect(within(adminRow).getByText('Akun Anda')).toBeInTheDocument();
    expect(within(adminRow).getByRole('button', { name: 'Nonaktifkan' })).toBeDisabled();
    expect(within(adminRow).getByRole('button', { name: 'Hapus' })).toBeDisabled();
  });

  it('mengirim kata kunci dan filter peran saat mencari lalu reset filter', async () => {
    const user = userEvent.setup();
    render(<AdminUsersPage />);

    await screen.findByText('Budi Santoso');

    await user.type(screen.getByLabelText('Cari Pengguna'), '  budi  ');
    await user.selectOptions(screen.getByLabelText('Filter Peran'), 'student');
    await user.click(screen.getByRole('button', { name: 'Cari' }));

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ q: 'budi', role: 'student', page: 1 });
    });

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ q: '', role: undefined, page: 1 });
    });
    expect(screen.getByLabelText('Cari Pengguna')).toHaveValue('');
    expect(screen.getByLabelText('Filter Peran')).toHaveValue('');
  });

  it('menampilkan indikator memuat lalu status sibuk saat mengubah status pengguna', async () => {
    let resolveList!: (value: ReturnType<typeof page>) => void;
    listMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveList = resolve;
      })
    );

    render(<AdminUsersPage />);

    expect(screen.getByText('Memuat daftar pengguna…')).toBeInTheDocument();

    resolveList(page([studentUser]));

    await screen.findByText('Budi Santoso');

    let resolveStatus!: (value: AdminUser) => void;
    updateStatusMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveStatus = resolve;
      })
    );

    const user = userEvent.setup();
    await user.click(within(rowFor('Budi Santoso')).getByRole('button', { name: 'Nonaktifkan' }));

    expect(updateStatusMock).toHaveBeenCalledWith(2, false);
    expect(screen.getByRole('button', { name: 'Menonaktifkan…' })).toBeDisabled();

    resolveStatus({ ...studentUser, is_active: false });

    expect(
      await screen.findByText('Akun "Budi Santoso" berhasil dinonaktifkan.')
    ).toBeInTheDocument();
    expect(within(rowFor('Budi Santoso')).getByText('Nonaktif')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(1);

    updateStatusMock.mockResolvedValueOnce({ ...studentUser, is_active: true });
    await user.click(within(rowFor('Budi Santoso')).getByRole('button', { name: 'Aktifkan' }));

    expect(updateStatusMock).toHaveBeenLastCalledWith(2, true);
    expect(
      await screen.findByText('Akun "Budi Santoso" berhasil diaktifkan.')
    ).toBeInTheDocument();
    expect(within(rowFor('Budi Santoso')).getByText('Aktif')).toBeInTheDocument();
  });

  it('menampilkan galat aksi saat perubahan status gagal', async () => {
    updateStatusMock.mockRejectedValueOnce(
      new ApiError(409, 'Admin tidak dapat menonaktifkan akunnya sendiri.')
    );

    const user = userEvent.setup();
    render(<AdminUsersPage />);

    await screen.findByText('Budi Santoso');
    await user.click(within(rowFor('Budi Santoso')).getByRole('button', { name: 'Nonaktifkan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Admin tidak dapat menonaktifkan akunnya sendiri.'
    );
    expect(within(rowFor('Budi Santoso')).getByText('Aktif')).toBeInTheDocument();
    expect(
      within(rowFor('Budi Santoso')).getByRole('button', { name: 'Nonaktifkan' })
    ).toBeEnabled();
  });

  it('menghapus pengguna setelah dialog konfirmasi disetujui dan menolak pembatalan', async () => {
    removeMock.mockResolvedValueOnce(undefined);

    const user = userEvent.setup();
    render(<AdminUsersPage />);

    await screen.findByText('Budi Santoso');
    await user.click(within(rowFor('Budi Santoso')).getByRole('button', { name: 'Hapus' }));

    let dialog = screen.getByRole('dialog', { name: 'Hapus Pengguna?' });
    expect(within(dialog).getByText(/Budi Santoso/)).toBeInTheDocument();
    expect(within(dialog).getByText(/budi@example\.com/)).toBeInTheDocument();
    expect(removeMock).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(removeMock).not.toHaveBeenCalled();

    await user.click(within(rowFor('Budi Santoso')).getByRole('button', { name: 'Hapus' }));
    dialog = screen.getByRole('dialog', { name: 'Hapus Pengguna?' });
    await user.click(within(dialog).getByRole('button', { name: 'Hapus Pengguna' }));

    expect(removeMock).toHaveBeenCalledWith(2);
    expect(await screen.findByText('Akun "Budi Santoso" berhasil dihapus.')).toBeInTheDocument();
    expect(screen.queryByText('Budi Santoso')).not.toBeInTheDocument();
    expect(screen.getByText('Menampilkan 1–2 dari 2 pengguna')).toBeInTheDocument();
  });

  it('menampilkan galat 409 saat menghapus pengguna yang memiliki lowongan atau lamaran', async () => {
    removeMock.mockRejectedValueOnce(
      new ApiError(
        409,
        'Akun yang memiliki lowongan atau lamaran tidak dapat dihapus. Nonaktifkan akun untuk menghentikan aksesnya.'
      )
    );

    const user = userEvent.setup();
    render(<AdminUsersPage />);

    await screen.findByText('Budi Santoso');
    await user.click(within(rowFor('Budi Santoso')).getByRole('button', { name: 'Hapus' }));
    await user.click(screen.getByRole('button', { name: 'Hapus Pengguna' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Akun yang memiliki lowongan atau lamaran tidak dapat dihapus. Nonaktifkan akun untuk menghentikan aksesnya.'
    );
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('menampilkan keadaan kosong saat belum ada pengguna', async () => {
    listMock.mockResolvedValueOnce(
      page([], { total: 0, from: null, to: null })
    );

    render(<AdminUsersPage />);

    expect(await screen.findByText('Belum Ada Pengguna')).toBeInTheDocument();
    expect(screen.getByText('Tidak ada pengguna')).toBeInTheDocument();
  });

  it('menampilkan keadaan kosong akibat filter dan dapat mereset filter', async () => {
    listMock.mockResolvedValueOnce(page([studentUser]));
    listMock.mockResolvedValueOnce(page([], { total: 0, from: null, to: null }));
    listMock.mockResolvedValueOnce(page([studentUser]));

    const user = userEvent.setup();
    render(<AdminUsersPage />);

    await screen.findByText('Budi Santoso');
    await user.type(screen.getByLabelText('Cari Pengguna'), 'tidak-ada');
    await user.click(screen.getByRole('button', { name: 'Cari' }));

    expect(await screen.findByText('Tidak Ada Pengguna yang Cocok')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset Filter' }));

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(listMock).toHaveBeenLastCalledWith({ q: '', role: undefined, page: 1 });
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    listMock.mockResolvedValueOnce(page([studentUser]));

    const user = userEvent.setup();
    render(<AdminUsersPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('berpindah halaman melalui paginasi', async () => {
    listMock.mockReset();
    listMock.mockResolvedValueOnce(
      page([studentUser], {
        current_page: 1,
        last_page: 2,
        total: 12,
        from: 1,
        to: 10,
      })
    );
    listMock.mockResolvedValueOnce(
      page([companyUser], {
        current_page: 2,
        last_page: 2,
        total: 12,
        from: 11,
        to: 12,
      })
    );

    const user = userEvent.setup();
    render(<AdminUsersPage />);

    await screen.findByText('Budi Santoso');
    expect(screen.getByText('Halaman 1 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ q: '', role: undefined, page: 2 });
    });
    expect(await screen.findByText('PT Maju Bersama')).toBeInTheDocument();
    expect(screen.getByText('Halaman 2 dari 2')).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 11–12 dari 12 pengguna')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled();
  });
});
