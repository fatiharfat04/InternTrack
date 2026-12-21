import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { Application, Job, PaginationMeta } from '../../types/api';
import { StudentApplicationsPage } from './StudentApplicationsPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      studentApplications: {
        list: vi.fn(),
        get: vi.fn(),
        withdraw: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.studentApplications.list);
const withdrawMock = vi.mocked(api.studentApplications.withdraw);

const job: Job = {
  id: 7,
  title: 'Magang Backend Developer',
  description: 'Membangun API dan layanan backend.',
  requirements: 'Menguasai PHP dan SQL.',
  location: 'Bandung',
  quota: 2,
  duration_months: 6,
  deadline: '2026-12-31',
  status: 'published',
  category: { id: 3, name: 'Teknologi Informasi' },
  company: { id: 5, name: 'PT Maju Bersama' },
};

const submitted: Application = {
  id: 11,
  job,
  status: 'submitted',
  applied_at: '2026-12-01T08:00:00.000000Z',
};

const accepted: Application = {
  id: 12,
  job: { ...job, id: 8, title: 'Magang Frontend Developer' },
  status: 'accepted',
  applied_at: '2026-12-02T09:00:00.000000Z',
};

const meta: PaginationMeta = {
  current_page: 1,
  last_page: 1,
  per_page: 10,
  total: 2,
  from: 1,
  to: 2,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/student/applications']}>
      <Routes>
        <Route path="/student/applications" element={<StudentApplicationsPage />} />
        <Route path="/student/applications/:id" element={<div>halaman detail lamaran</div>} />
        <Route path="/" element={<div>daftar lowongan</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  withdrawMock.mockReset();
  listMock.mockResolvedValue({ items: [submitted, accepted], meta });
});

describe('StudentApplicationsPage', () => {
  it('menampilkan daftar lamaran milik Student beserta status dan aksi', async () => {
    renderPage();

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(screen.getByText('Magang Frontend Developer')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith({ page: 1 });
    expect(screen.getByText('Menampilkan 1–2 dari 2 lamaran')).toBeInTheDocument();

    const submittedCard = screen.getByText('Magang Backend Developer').closest('article');
    const acceptedCard = screen.getByText('Magang Frontend Developer').closest('article');

    expect(within(submittedCard as HTMLElement).getByText('Submitted')).toBeInTheDocument();
    expect(within(submittedCard as HTMLElement).getByText('PT Maju Bersama')).toBeInTheDocument();
    expect(
      within(submittedCard as HTMLElement).getByRole('button', { name: 'Batalkan Lamaran' })
    ).toBeEnabled();
    expect(
      within(submittedCard as HTMLElement).getByRole('link', { name: /Lihat Detail/ })
    ).toHaveAttribute('href', '/student/applications/11');

    expect(within(acceptedCard as HTMLElement).getByText('Accepted')).toBeInTheDocument();
    expect(
      within(acceptedCard as HTMLElement).queryByRole('button', { name: 'Batalkan Lamaran' })
    ).not.toBeInTheDocument();
  });

  it('berpindah halaman melalui paginasi', async () => {
    listMock.mockReset();
    listMock.mockResolvedValueOnce({
      items: [submitted, accepted],
      meta: { ...meta, last_page: 2, total: 12, to: 2 },
    });
    listMock.mockResolvedValueOnce({
      items: [{ ...accepted, id: 13, job: { ...job, id: 9, title: 'Magang Data Analyst' } }],
      meta: { ...meta, current_page: 2, last_page: 2, total: 12, from: 11, to: 12 },
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    expect(screen.getByText('Halaman 1 dari 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Berikutnya/ }));

    expect(listMock).toHaveBeenLastCalledWith({ page: 2 });
    expect(await screen.findByText('Magang Data Analyst')).toBeInTheDocument();
    expect(screen.getByText('Halaman 2 dari 2')).toBeInTheDocument();
  });

  it('menampilkan keadaan kosong saat belum ada lamaran', async () => {
    listMock.mockResolvedValue({
      items: [],
      meta: { ...meta, total: 0, from: null, to: null },
    });

    renderPage();

    expect(await screen.findByText('Belum Ada Lamaran')).toBeInTheDocument();
    const emptyState = screen.getByRole('status');
    expect(within(emptyState).getByRole('link', { name: /Cari Lowongan/ })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockReset();
    listMock.mockRejectedValueOnce(new Error('network'));
    listMock.mockResolvedValueOnce({ items: [submitted], meta: { ...meta, total: 1, to: 1 } });

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tidak dapat memuat daftar lamaran. Periksa koneksi lalu coba lagi.'
    );

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('membatalkan lamaran setelah dialog konfirmasi disetujui', async () => {
    withdrawMock.mockResolvedValue({ ...submitted, status: 'withdrawn' });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    const card = screen.getByText('Magang Backend Developer').closest('article');
    await user.click(
      within(card as HTMLElement).getByRole('button', { name: 'Batalkan Lamaran' })
    );

    const dialog = screen.getByRole('dialog', { name: 'Batalkan Lamaran?' });
    expect(dialog).toBeInTheDocument();
    expect(withdrawMock).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Batalkan Lamaran' }));

    expect(withdrawMock).toHaveBeenCalledWith(submitted.id);
    expect(
      await screen.findByText('Lamaran untuk posisi "Magang Backend Developer" berhasil dibatalkan.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const updatedCard = screen.getByText('Magang Backend Developer').closest('article');
    expect(within(updatedCard as HTMLElement).getByText('Withdrawn')).toBeInTheDocument();
    expect(
      within(updatedCard as HTMLElement).queryByRole('button', { name: 'Batalkan Lamaran' })
    ).not.toBeInTheDocument();
  });

  it('membatalkan dialog tanpa memanggil API', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    const card = screen.getByText('Magang Backend Developer').closest('article');
    await user.click(
      within(card as HTMLElement).getByRole('button', { name: 'Batalkan Lamaran' })
    );
    await user.click(screen.getByRole('button', { name: 'Batal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(withdrawMock).not.toHaveBeenCalled();
  });

  it('menampilkan pesan 409 saat lamaran sudah berstatus akhir', async () => {
    withdrawMock.mockRejectedValue(
      new ApiError(409, 'Lamaran tidak dapat dibatalkan karena sudah berstatus akhir.')
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    const card = screen.getByText('Magang Backend Developer').closest('article');
    await user.click(
      within(card as HTMLElement).getByRole('button', { name: 'Batalkan Lamaran' })
    );
    const dialog = screen.getByRole('dialog', { name: 'Batalkan Lamaran?' });
    await user.click(within(dialog).getByRole('button', { name: 'Batalkan Lamaran' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Lamaran tidak dapat dibatalkan karena sudah berstatus akhir.'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(card as HTMLElement).getByText('Submitted')).toBeInTheDocument();
  });
});
