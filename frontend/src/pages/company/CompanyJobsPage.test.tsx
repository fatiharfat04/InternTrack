import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { Job, PaginationMeta } from '../../types/api';
import { CompanyJobsPage } from './CompanyJobsPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      companyJobs: {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
        publish: vi.fn(),
        close: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.companyJobs.list);
const publishMock = vi.mocked(api.companyJobs.publish);
const closeMock = vi.mocked(api.companyJobs.close);
const removeMock = vi.mocked(api.companyJobs.remove);

const draftJob: Job = {
  id: 1,
  title: 'Magang Backend Developer',
  description: 'Membangun API dan layanan backend.',
  requirements: 'Menguasai PHP dan SQL.',
  location: 'Bandung',
  quota: 2,
  duration_months: 6,
  deadline: '2026-12-31',
  status: 'draft',
  category: { id: 3, name: 'Teknologi Informasi' },
  company: { id: 5, name: 'PT Maju Bersama' },
};

const publishedJob: Job = {
  ...draftJob,
  id: 2,
  title: 'Magang Frontend Developer',
  status: 'published',
  category: { id: 4, name: 'Desain' },
};

const meta: PaginationMeta = {
  current_page: 1,
  last_page: 1,
  per_page: 10,
  total: 2,
  from: 1,
  to: 2,
};

function LocationDisplay() {
  const location = useLocation();

  return <div data-testid="current-location">{location.pathname}</div>;
}

function renderPage(initialEntry: string | { pathname: string; state?: unknown } = '/company/jobs') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/company/jobs" element={<CompanyJobsPage />} />
        <Route path="/company/jobs/new" element={<div>halaman buat lowongan</div>} />
        <Route path="/company/jobs/:id/edit" element={<div>halaman edit lowongan</div>} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  publishMock.mockReset();
  closeMock.mockReset();
  removeMock.mockReset();
  listMock.mockResolvedValue({ items: [draftJob, publishedJob], meta });
});

describe('CompanyJobsPage', () => {
  it('menampilkan daftar lowongan milik Company beserta status dan aksi', async () => {
    renderPage();

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(screen.getByText('Magang Frontend Developer')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith({ status: undefined, page: 1 });
    expect(screen.getByText('Menampilkan 1–2 dari 2 lowongan')).toBeInTheDocument();

    const draftCard = screen.getByText('Magang Backend Developer').closest('article');
    const publishedCard = screen.getByText('Magang Frontend Developer').closest('article');

    expect(within(draftCard as HTMLElement).getByText('Draft')).toBeInTheDocument();
    expect(
      within(draftCard as HTMLElement).getByRole('button', { name: 'Publikasikan' })
    ).toBeEnabled();
    expect(
      within(draftCard as HTMLElement).queryByRole('button', { name: 'Tutup' })
    ).not.toBeInTheDocument();

    expect(within(publishedCard as HTMLElement).getByText('Published')).toBeInTheDocument();
    expect(
      within(publishedCard as HTMLElement).getByRole('button', { name: 'Tutup' })
    ).toBeEnabled();
    expect(
      within(publishedCard as HTMLElement).queryByRole('button', { name: 'Publikasikan' })
    ).not.toBeInTheDocument();
  });

  it('memfilter daftar berdasarkan status dan menampilkan keadaan kosong', async () => {
    listMock.mockResolvedValueOnce({ items: [draftJob, publishedJob], meta });
    listMock.mockResolvedValueOnce({
      items: [],
      meta: { ...meta, total: 0, from: null, to: null },
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    await user.selectOptions(screen.getByLabelText('Filter Status'), 'closed');

    expect(listMock).toHaveBeenLastCalledWith({ status: 'closed', page: 1 });
    expect(await screen.findByText('Tidak Ada Lowongan Berstatus Closed')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('mempublikasikan lowongan Draft dan memperbarui status di kartu', async () => {
    publishMock.mockResolvedValue({ ...draftJob, status: 'published' });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    await user.click(screen.getByRole('button', { name: 'Publikasikan' }));

    expect(publishMock).toHaveBeenCalledWith(draftJob.id);
    expect(
      await screen.findByText('Lowongan "Magang Backend Developer" berhasil dipublikasikan.')
    ).toBeInTheDocument();
    const card = screen.getByText('Magang Backend Developer').closest('article');
    expect(within(card as HTMLElement).getByText('Published')).toBeInTheDocument();
    expect(
      within(card as HTMLElement).getByRole('button', { name: 'Tutup' })
    ).toBeEnabled();
  });

  it('menampilkan galat 403 saat publikasi ditolak server', async () => {
    publishMock.mockRejectedValue(
      new ApiError(
        403,
        'Hanya perusahaan berstatus Approved yang dapat mempublikasikan lowongan.'
      )
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    await user.click(screen.getByRole('button', { name: 'Publikasikan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Hanya perusahaan berstatus Approved yang dapat mempublikasikan lowongan.'
    );
  });

  it('menutup lowongan Published setelah aksi berhasil', async () => {
    closeMock.mockResolvedValue({ ...publishedJob, status: 'closed' });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Frontend Developer');
    await user.click(screen.getByRole('button', { name: 'Tutup' }));

    expect(closeMock).toHaveBeenCalledWith(publishedJob.id);
    expect(
      await screen.findByText('Lowongan "Magang Frontend Developer" berhasil ditutup.')
    ).toBeInTheDocument();
    const card = screen.getByText('Magang Frontend Developer').closest('article');
    expect(within(card as HTMLElement).getByText('Closed')).toBeInTheDocument();
    expect(
      within(card as HTMLElement).queryByRole('button', { name: 'Tutup' })
    ).not.toBeInTheDocument();
  });

  it('menghapus lowongan setelah dialog konfirmasi disetujui', async () => {
    removeMock.mockResolvedValue(undefined);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    const draftCard = screen.getByText('Magang Backend Developer').closest('article');
    await user.click(within(draftCard as HTMLElement).getByRole('button', { name: 'Hapus' }));

    expect(screen.getByRole('dialog', { name: 'Hapus Lowongan?' })).toBeInTheDocument();
    expect(removeMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Hapus Lowongan' }));

    expect(removeMock).toHaveBeenCalledWith(draftJob.id);
    expect(
      await screen.findByText('Lowongan "Magang Backend Developer" berhasil dihapus.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Magang Backend Developer')).not.toBeInTheDocument();
  });

  it('membatalkan dialog hapus tanpa memanggil API', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    const draftCard = screen.getByText('Magang Backend Developer').closest('article');
    await user.click(within(draftCard as HTMLElement).getByRole('button', { name: 'Hapus' }));
    await user.click(screen.getByRole('button', { name: 'Batal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(removeMock).not.toHaveBeenCalled();
  });

  it('menampilkan pesan 409 saat lowongan berlamaran tidak dapat dihapus', async () => {
    removeMock.mockRejectedValue(
      new ApiError(
        409,
        'Lowongan sudah memiliki lamaran dan tidak dapat dihapus. Tutup lowongan untuk menghentikan penerimaan lamaran.'
      )
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    const draftCard = screen.getByText('Magang Backend Developer').closest('article');
    await user.click(within(draftCard as HTMLElement).getByRole('button', { name: 'Hapus' }));
    await user.click(screen.getByRole('button', { name: 'Hapus Lowongan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Lowongan sudah memiliki lamaran dan tidak dapat dihapus. Tutup lowongan untuk menghentikan penerimaan lamaran.'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Magang Backend Developer')).toBeInTheDocument();
  });

  it('menampilkan pesan flash setelah dialihkan dari formulir', async () => {
    renderPage({
      pathname: '/company/jobs',
      state: { flash: 'Lowongan "Magang Data Analyst" berhasil disimpan sebagai Draft.' },
    });

    expect(
      await screen.findByText('Lowongan "Magang Data Analyst" berhasil disimpan sebagai Draft.')
    ).toBeInTheDocument();
  });

  it('menampilkan galat pemuatan dan dapat mencoba lagi', async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi kesalahan pada server.'));
    listMock.mockResolvedValueOnce({ items: [draftJob], meta: { ...meta, total: 1, to: 1 } });

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Terjadi kesalahan pada server.'
    );

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('menavigasi ke halaman buat dan edit lowongan', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Magang Backend Developer');
    const draftCard = screen.getByText('Magang Backend Developer').closest('article');
    const editLink = within(draftCard as HTMLElement).getByRole('link', { name: 'Edit' });

    expect(editLink).toHaveAttribute('href', '/company/jobs/1/edit');
    expect(screen.getByRole('link', { name: 'Buat Lowongan' })).toHaveAttribute(
      'href',
      '/company/jobs/new'
    );

    await user.click(editLink);

    expect(await screen.findByText('halaman edit lowongan')).toBeInTheDocument();
  });
});
