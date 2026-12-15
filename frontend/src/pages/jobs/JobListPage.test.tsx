import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppLayout } from '../../components/layout/AppLayout';
import { ApiError, api } from '../../lib/api';
import type { Job, PaginationMeta, User } from '../../types/api';
import { JobListPage } from './JobListPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      categories: { list: vi.fn() },
      jobs: { list: vi.fn(), get: vi.fn(), apply: vi.fn() },
    },
  };
});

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

const listMock = vi.mocked(api.jobs.list);
const categoriesMock = vi.mocked(api.categories.list);

const studentUser: User = {
  id: 11,
  name: 'Budi Santoso',
  email: 'budi@example.com',
  role: 'student',
};

const category = { id: 1, name: 'Teknologi Informasi', slug: 'teknologi-informasi' };

const job: Job = {
  id: 1,
  title: 'Magang Backend Developer',
  description: 'Membangun API dan mengelola basis data untuk aplikasi internal.',
  requirements: 'Menguasai PHP dan SQL.',
  location: 'Bandung',
  quota: 2,
  duration_months: 6,
  deadline: '2027-01-31',
  status: 'published',
  category: { id: 1, name: 'Teknologi Informasi' },
  company: { id: 5, name: 'PT Maju Bersama' },
};

const secondJob: Job = {
  ...job,
  id: 2,
  title: 'Magang Frontend Developer',
  company: { id: 6, name: 'PT Kreatif Digital' },
};

const meta: PaginationMeta = {
  current_page: 1,
  last_page: 1,
  per_page: 10,
  total: 1,
  from: 1,
  to: 1,
};

function page(items: Job[], overrides: Partial<PaginationMeta> = {}) {
  return {
    items,
    meta: {
      ...meta,
      total: items.length,
      from: items.length > 0 ? 1 : null,
      to: items.length > 0 ? items.length : null,
      ...overrides,
    },
  };
}

function LocationProbe() {
  const location = useLocation();

  return (
    <div data-testid="location-probe">
      {location.pathname}
      {location.search}|{JSON.stringify(location.state)}
    </div>
  );
}

function renderList(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/"
          element={
            <AppLayout>
              <JobListPage />
            </AppLayout>
          }
        />
        <Route path="/login" element={<LocationProbe />} />
        <Route path="/register" element={<LocationProbe />} />
        <Route path="/jobs/:id" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  categoriesMock.mockReset();
  authState.current = { user: null, status: 'ready', logout: async () => {} };
  categoriesMock.mockResolvedValue([category]);
  listMock.mockResolvedValue(page([job]));
});

describe('JobListPage', () => {
  it('menampilkan daftar lowongan, filter, dan navbar Pengunjung', async () => {
    renderList();

    expect(
      await screen.findByRole('heading', { name: 'Magang Backend Developer' })
    ).toBeInTheDocument();
    expect(screen.getByText('PT Maju Bersama')).toBeInTheDocument();
    expect(screen.getByText('Bandung')).toBeInTheDocument();
    expect(screen.getByText(/Batas lamaran 31 Januari 2027/)).toBeInTheDocument();
    expect(screen.getByText(/Menampilkan 1–1 dari 1 lowongan/)).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Login' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Lowongan' })).toBeInTheDocument();

    expect(listMock).toHaveBeenCalledWith({
      q: '',
      category_id: undefined,
      location: '',
      page: 1,
    });
    expect(categoriesMock).toHaveBeenCalledTimes(1);
  });

  it('mengirim kata kunci, kategori, dan lokasi ke API', async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByRole('heading', { name: 'Magang Backend Developer' });

    await user.type(screen.getByLabelText('Cari Lowongan atau Perusahaan'), 'backend');
    await user.selectOptions(screen.getByLabelText('Kategori'), '1');
    await user.type(screen.getByLabelText('Lokasi'), 'Bandung');
    await user.click(screen.getByRole('button', { name: 'Cari' }));

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({
        q: 'backend',
        category_id: 1,
        location: 'Bandung',
        page: 1,
      });
    });
    expect(await screen.findByRole('heading', { name: 'Magang Backend Developer' })).toBeInTheDocument();
  });

  it('menampilkan keadaan kosong dan dapat mereset filter', async () => {
    listMock.mockResolvedValue(page([], { total: 0, from: null, to: null }));
    const user = userEvent.setup();
    renderList();

    expect(await screen.findByText('Belum Ada Lowongan Aktif')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Cari Lowongan atau Perusahaan'), 'tidak ada');
    await user.click(screen.getByRole('button', { name: 'Cari' }));

    expect(await screen.findByText('Lowongan Tidak Ditemukan')).toBeInTheDocument();
    expect(listMock).toHaveBeenLastCalledWith({
      q: 'tidak ada',
      category_id: undefined,
      location: '',
      page: 1,
    });

    await user.click(screen.getAllByRole('button', { name: /Reset Filter/ })[0]);

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({
        q: '',
        category_id: undefined,
        location: '',
        page: 1,
      });
    });
    expect(screen.getByLabelText('Cari Lowongan atau Perusahaan')).toHaveValue('');
  });

  it('menampilkan galat muat lalu dapat mencoba lagi', async () => {
    listMock
      .mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server. Silakan coba lagi.'))
      .mockResolvedValueOnce(page([job]));
    const user = userEvent.setup();
    renderList();

    expect(
      await screen.findByText('Terjadi galat pada server. Silakan coba lagi.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(
      await screen.findByRole('heading', { name: 'Magang Backend Developer' })
    ).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('berpindah halaman melalui paginasi', async () => {
    listMock
      .mockResolvedValueOnce(
        page([job], { total: 12, last_page: 2, from: 1, to: 10 })
      )
      .mockResolvedValueOnce(
        page([secondJob], { current_page: 2, total: 12, last_page: 2, from: 11, to: 12 })
      );
    const user = userEvent.setup();
    renderList();

    expect(await screen.findByText('Halaman 1 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sebelumnya/ })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /Berikutnya/ }));

    expect(
      await screen.findByRole('heading', { name: 'Magang Frontend Developer' })
    ).toBeInTheDocument();
    expect(screen.getByText('Halaman 2 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Berikutnya/ })).toBeDisabled();
    expect(listMock).toHaveBeenLastCalledWith({
      q: '',
      category_id: undefined,
      location: '',
      page: 2,
    });
  });

  it('tamu menekan Lamar melihat ajakan Login/Register lalu diarahkan ke Login dengan tujuan lowongan', async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByRole('heading', { name: 'Magang Backend Developer' });
    await user.click(screen.getByRole('button', { name: 'Lamar' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Masuk untuk Melamar')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Login' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Register' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent(
        '/login|{"from":"/jobs/1?apply=1"}'
      );
    });
  });

  it('tombol Register pada ajakan meneruskan tujuan lowongan yang sama', async () => {
    const user = userEvent.setup();
    renderList();

    await screen.findByRole('heading', { name: 'Magang Backend Developer' });
    await user.click(screen.getByRole('button', { name: 'Lamar' }));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent(
        '/register|{"from":"/jobs/1?apply=1"}'
      );
    });
  });

  it('Student menekan Lamar di daftar diarahkan ke detail lowongan dengan formulir terbuka', async () => {
    authState.current = { user: studentUser, status: 'ready', logout: async () => {} };
    const user = userEvent.setup();
    renderList();

    await screen.findByRole('heading', { name: 'Magang Backend Developer' });
    await user.click(screen.getByRole('button', { name: 'Lamar' }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/jobs/1?apply=1');
    });
  });
});
