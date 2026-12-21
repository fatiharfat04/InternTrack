import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { Job, PaginationMeta } from '../../types/api';
import { CompanyApplicantJobsPage } from './CompanyApplicantJobsPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      companyJobs: {
        ...actual.api.companyJobs,
        list: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.companyJobs.list);

const jobs: Job[] = [
  {
    id: 1,
    title: 'Magang Backend Developer',
    description: 'Membangun API dan layanan backend.',
    requirements: 'Menguasai PHP dan SQL.',
    location: 'Bandung',
    quota: 2,
    duration_months: 6,
    deadline: '2027-01-31',
    status: 'published',
    category: { id: 3, name: 'Teknologi Informasi' },
    company: { id: 5, name: 'PT Maju Bersama' },
  },
  {
    id: 2,
    title: 'Magang Frontend Developer',
    description: 'Membangun antarmuka pengguna.',
    requirements: 'Menguasai React.',
    location: 'DKI Jakarta',
    quota: null,
    duration_months: 3,
    deadline: '2027-02-28',
    status: 'closed',
    category: { id: 4, name: 'Desain' },
    company: { id: 5, name: 'PT Maju Bersama' },
  },
];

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
    <MemoryRouter initialEntries={['/company/applicants']}>
      <Routes>
        <Route path="/company/applicants" element={<CompanyApplicantJobsPage />} />
        <Route path="/company/jobs/:jobId/applicants" element={<div>daftar pelamar lowongan</div>} />
        <Route path="/company/jobs/new" element={<div>halaman buat lowongan</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  listMock.mockResolvedValue({ items: jobs, meta });
});

describe('CompanyApplicantJobsPage', () => {
  it('menampilkan lowongan milik Company dengan tautan ke daftar pelamar', async () => {
    renderPage();

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(screen.getByText('Magang Frontend Developer')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith({ page: 1 });
    expect(screen.getByText('Menampilkan 1–2 dari 2 lowongan')).toBeInTheDocument();

    const links = screen.getAllByRole('link', { name: /Lihat Pelamar/ });
    expect(links[0]).toHaveAttribute('href', '/company/jobs/1/applicants');
    expect(links[1]).toHaveAttribute('href', '/company/jobs/2/applicants');
  });

  it('menampilkan keadaan kosong saat Company belum memiliki lowongan', async () => {
    listMock.mockResolvedValue({
      items: [],
      meta: { ...meta, total: 0, from: null, to: null },
    });

    renderPage();

    expect(await screen.findByText('Belum Ada Lowongan')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Buat Lowongan/ })).toHaveAttribute(
      'href',
      '/company/jobs/new'
    );
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockReset();
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    listMock.mockResolvedValueOnce({ items: jobs, meta });

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });
});
