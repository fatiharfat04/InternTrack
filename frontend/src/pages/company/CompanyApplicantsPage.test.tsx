import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { Applicant, Job, PaginationMeta } from '../../types/api';
import { CompanyApplicantsPage } from './CompanyApplicantsPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      companyJobs: {
        ...actual.api.companyJobs,
        get: vi.fn(),
      },
      companyApplicants: {
        ...actual.api.companyApplicants,
        list: vi.fn(),
      },
    },
  };
});

const jobGetMock = vi.mocked(api.companyJobs.get);
const listMock = vi.mocked(api.companyApplicants.list);

const job: Job = {
  id: 5,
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
};

const applicants: Applicant[] = [
  {
    id: 11,
    status: 'submitted',
    applied_at: '2026-12-15T04:00:00.000000Z',
    applicant: {
      name: 'Budi Santoso',
      education_level: 'sarjana',
      education_status: 'studying',
      institution: 'Universitas Indonesia',
      major: 'Teknik Informatika',
    },
  },
  {
    id: 12,
    status: 'shortlisted',
    applied_at: '2026-12-16T05:30:00.000000Z',
    applicant: {
      name: 'Siti Aminah',
      education_level: 'smk',
      education_status: 'graduated',
      institution: 'SMK Negeri 1 Bandung',
      major: 'Rekayasa Perangkat Lunak',
    },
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

function renderPage(jobId = '5') {
  return render(
    <MemoryRouter initialEntries={[`/company/jobs/${jobId}/applicants`]}>
      <Routes>
        <Route path="/company/jobs/:jobId/applicants" element={<CompanyApplicantsPage />} />
        <Route path="/company/applicants/:id" element={<div>detail pelamar</div>} />
        <Route path="/company/applicants" element={<div>pilih lowongan</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  jobGetMock.mockReset();
  listMock.mockReset();
  jobGetMock.mockResolvedValue(job);
  listMock.mockResolvedValue({ items: applicants, meta });
});

describe('CompanyApplicantsPage', () => {
  it('menampilkan daftar pelamar beserta pendidikan, status, dan tautan detail', async () => {
    renderPage();

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByText('Siti Aminah')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith('5', { status: undefined, page: 1 });
    expect(jobGetMock).toHaveBeenCalledWith('5');
    expect(screen.getByText('Menampilkan 1–2 dari 2 pelamar')).toBeInTheDocument();
    expect(screen.getByText('Sarjana (S1) · Sedang menempuh')).toBeInTheDocument();
    expect(screen.getByText('SMK · Sudah lulus')).toBeInTheDocument();
    expect(screen.getByText('Universitas Indonesia')).toBeInTheDocument();
    expect(screen.getByText('Teknik Informatika')).toBeInTheDocument();

    const budiCard = screen.getByText('Budi Santoso').closest('article') as HTMLElement;
    expect(within(budiCard).getByText('Submitted')).toBeInTheDocument();
    expect(within(budiCard).getByRole('link', { name: /Lihat Detail/ })).toHaveAttribute(
      'href',
      '/company/applicants/11'
    );
    expect(
      within(budiCard).queryByRole('link', { name: /Jadwalkan Wawancara|Tambah Jadwal/ })
    ).not.toBeInTheDocument();

    const sitiCard = screen.getByText('Siti Aminah').closest('article') as HTMLElement;
    expect(within(sitiCard).getByText('Shortlisted')).toBeInTheDocument();
    expect(within(sitiCard).getByRole('link', { name: /Lihat Detail/ })).toHaveAttribute(
      'href',
      '/company/applicants/12'
    );
    expect(
      within(sitiCard).getByRole('link', { name: /Jadwalkan Wawancara/ })
    ).toHaveAttribute('href', '/company/applicants/12?schedule=1');
  });

  it('memfilter pelamar berdasarkan status lamaran dan menampilkan keadaan kosong', async () => {
    listMock.mockReset();
    listMock.mockResolvedValueOnce({ items: applicants, meta });
    listMock.mockResolvedValueOnce({
      items: [],
      meta: { ...meta, total: 0, from: null, to: null },
    });
    listMock.mockResolvedValueOnce({ items: applicants, meta });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');
    await user.selectOptions(screen.getByLabelText('Filter Status Lamaran'), 'shortlisted');

    expect(listMock).toHaveBeenLastCalledWith('5', { status: 'shortlisted', page: 1 });
    expect(
      await screen.findByText('Tidak Ada Pelamar Berstatus Shortlisted')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tampilkan Semua Status' }));

    expect(listMock).toHaveBeenLastCalledWith('5', { status: undefined, page: 1 });
    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
  });

  it('menampilkan 404 saat lowongan bukan milik Company', async () => {
    jobGetMock.mockRejectedValue(new ApiError(404, 'Data atau halaman tidak ditemukan.'));

    renderPage('99');

    expect(await screen.findByText('Lowongan Tidak Ditemukan')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Kembali ke Pilih Lowongan/ })
    ).toHaveAttribute('href', '/company/applicants');
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockReset();
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    listMock.mockResolvedValueOnce({ items: applicants, meta });

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });
});
