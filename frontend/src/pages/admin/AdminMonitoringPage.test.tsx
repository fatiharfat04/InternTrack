import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import { formatDate, formatDateTime } from '../../lib/format';
import type { AdminApplication, Job, PaginationMeta } from '../../types/api';
import { AdminMonitoringPage } from './AdminMonitoringPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      adminMonitoring: {
        jobs: vi.fn(),
        applications: vi.fn(),
      },
    },
  };
});

const jobsMock = vi.mocked(api.adminMonitoring.jobs);
const applicationsMock = vi.mocked(api.adminMonitoring.applications);

const desainJob: Job = {
  id: 10,
  title: 'Magang Desain Grafis',
  description: 'Membantu tim kreatif menyiapkan materi visual.',
  requirements: null,
  location: 'Bandung',
  quota: 2,
  duration_months: 6,
  deadline: '2027-01-15',
  status: 'published',
  category: { id: 1, name: 'Desain' },
  company: { id: 2, name: 'PT Alfa' },
};

const uiuxJob: Job = {
  id: 11,
  title: 'Magang UI/UX',
  description: 'Menyusun wireframe dan prototipe aplikasi.',
  requirements: null,
  location: 'Jakarta',
  quota: 1,
  duration_months: 3,
  deadline: '2027-02-01',
  status: 'draft',
  category: { id: 1, name: 'Desain' },
  company: { id: 3, name: 'PT Beta' },
};

const reviewingApplication: AdminApplication = {
  id: 5,
  status: 'reviewing',
  applied_at: '2026-12-10T08:00:00.000000Z',
  applicant: { name: 'Siti Aminah' },
  job: {
    id: 10,
    title: 'Magang Desain Grafis',
    company: { id: 2, name: 'PT Alfa' },
  },
};

const rejectedApplication: AdminApplication = {
  id: 6,
  status: 'rejected',
  applied_at: '2026-12-11T09:30:00.000000Z',
  applicant: { name: 'Budi Santoso' },
  job: {
    id: 11,
    title: 'Magang UI/UX',
    company: { id: 3, name: 'PT Beta' },
  },
};

function page<T>(items: T[], overrides: Partial<PaginationMeta> = {}) {
  return {
    items,
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 10,
      total: items.length,
      from: items.length > 0 ? 1 : null,
      to: items.length > 0 ? items.length : null,
      ...overrides,
    },
  };
}

function rowFor(text: string): HTMLElement {
  const row = screen.getByText(text).closest('tr');

  if (row === null) {
    throw new Error(`Baris untuk "${text}" tidak ditemukan.`);
  }

  return row;
}

beforeEach(() => {
  jobsMock.mockReset();
  applicationsMock.mockReset();
  jobsMock.mockResolvedValue(page([desainJob, uiuxJob]));
  applicationsMock.mockResolvedValue(page([reviewingApplication]));
});

describe('AdminMonitoringPage', () => {
  it('memuat lowongan lintas perusahaan dalam mode baca-saja', async () => {
    let resolveJobs!: (value: ReturnType<typeof page<Job>>) => void;
    jobsMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveJobs = resolve;
      })
    );

    render(<AdminMonitoringPage />);

    expect(screen.getByText('Memuat daftar lowongan…')).toBeInTheDocument();

    resolveJobs(page([desainJob, uiuxJob]));

    expect(
      await screen.findByRole('heading', { name: 'Lowongan dan Lamaran' })
    ).toBeInTheDocument();
    expect(jobsMock).toHaveBeenCalledWith({
      status: undefined,
      company_id: undefined,
      page: 1,
    });
    expect(screen.getByText('Hanya Baca')).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 1–2 dari 2 lowongan')).toBeInTheDocument();

    const publishedRow = rowFor('Magang Desain Grafis');
    expect(within(publishedRow).getByText('PT Alfa')).toBeInTheDocument();
    expect(within(publishedRow).getByText('Desain')).toBeInTheDocument();
    expect(within(publishedRow).getByText('Bandung')).toBeInTheDocument();
    expect(within(publishedRow).getByText(formatDate(desainJob.deadline))).toBeInTheDocument();
    expect(within(publishedRow).getByText('Published')).toBeInTheDocument();

    const draftRow = rowFor('Magang UI/UX');
    expect(within(draftRow).getByText('PT Beta')).toBeInTheDocument();
    expect(within(draftRow).getByText('Draft')).toBeInTheDocument();

    const jobStatusSelect = screen.getByLabelText('Filter Status');
    expect(
      within(jobStatusSelect).getByRole('option', { name: 'Semua Status' })
    ).toBeInTheDocument();
    const companySelect = screen.getByLabelText('Filter Perusahaan');
    expect(within(companySelect).getByRole('option', { name: 'PT Alfa' })).toBeInTheDocument();
    expect(within(companySelect).getByRole('option', { name: 'PT Beta' })).toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /ubah|hapus/i })).not.toBeInTheDocument();
    expect(document.querySelector('a[href*="/cv"]')).toBeNull();
  });

  it('memfilter lowongan berdasarkan status dan perusahaan sambil mereset halaman', async () => {
    const user = userEvent.setup();

    jobsMock
      .mockReset()
      .mockResolvedValueOnce(
        page([desainJob, uiuxJob], { last_page: 2, current_page: 1, total: 12, to: 10 })
      )
      .mockResolvedValueOnce(
        page([uiuxJob], {
          last_page: 2,
          current_page: 2,
          total: 11,
          from: 11,
          to: 11,
        })
      )
      .mockResolvedValueOnce(page([desainJob]))
      .mockResolvedValueOnce(page([desainJob]));

    render(<AdminMonitoringPage />);

    expect(await screen.findByText('Halaman 1 dari 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));

    await waitFor(() => {
      expect(jobsMock).toHaveBeenLastCalledWith({
        status: undefined,
        company_id: undefined,
        page: 2,
      });
    });

    expect(await screen.findByText('Halaman 2 dari 2')).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 11–11 dari 11 lowongan')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter Status'), 'published');

    await waitFor(() => {
      expect(jobsMock).toHaveBeenLastCalledWith({
        status: 'published',
        company_id: undefined,
        page: 1,
      });
    });

    expect(await screen.findByText('Menampilkan 1–1 dari 1 lowongan')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter Perusahaan'), '2');

    await waitFor(() => {
      expect(jobsMock).toHaveBeenLastCalledWith({
        status: 'published',
        company_id: 2,
        page: 1,
      });
    });
  });

  it('berpindah ke tab Semua Lamaran dan menampilkan lamaran tanpa akses berkas CV', async () => {
    const user = userEvent.setup();
    let resolveApplications!: (value: ReturnType<typeof page<AdminApplication>>) => void;
    applicationsMock.mockReset().mockReturnValueOnce(
      new Promise((resolve) => {
        resolveApplications = resolve;
      })
    );

    render(<AdminMonitoringPage />);

    await screen.findByText('Magang Desain Grafis');

    await user.click(screen.getByRole('tab', { name: 'Semua Lamaran' }));

    expect(screen.getByText('Memuat daftar lamaran…')).toBeInTheDocument();

    resolveApplications(page([reviewingApplication]));

    await waitFor(() => {
      expect(applicationsMock).toHaveBeenCalledWith({
        status: undefined,
        job_id: undefined,
        page: 1,
      });
    });

    expect(await screen.findByText('Menampilkan 1–1 dari 1 lamaran')).toBeInTheDocument();

    const applicationRow = rowFor('Siti Aminah');
    expect(within(applicationRow).getByText('Magang Desain Grafis')).toBeInTheDocument();
    expect(within(applicationRow).getByText('PT Alfa')).toBeInTheDocument();
    expect(
      within(applicationRow).getByText(formatDateTime(reviewingApplication.applied_at))
    ).toBeInTheDocument();
    expect(within(applicationRow).getByText('Reviewing')).toBeInTheDocument();
    expect(within(applicationRow).getByText('Dibatasi untuk Admin (K-13)')).toBeInTheDocument();

    expect(document.querySelector('a[href*="/cv"]')).toBeNull();
    expect(screen.queryByRole('link', { name: /cv|unduh/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ubah|hapus/i })).not.toBeInTheDocument();

    const jobSelect = screen.getByLabelText('Filter Lowongan');
    expect(
      within(jobSelect).getByRole('option', { name: 'Magang Desain Grafis — PT Alfa' })
    ).toBeInTheDocument();
  });

  it('memfilter lamaran berdasarkan status dan lowongan, lalu mereset dari kondisi kosong', async () => {
    const user = userEvent.setup();

    applicationsMock
      .mockReset()
      .mockResolvedValueOnce(page([reviewingApplication]))
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page([reviewingApplication]))
      .mockResolvedValueOnce(page([reviewingApplication]));

    render(<AdminMonitoringPage />);

    await screen.findByText('Magang Desain Grafis');

    await user.click(screen.getByRole('tab', { name: 'Semua Lamaran' }));
    await screen.findByText('Siti Aminah');

    await user.selectOptions(screen.getByLabelText('Filter Status'), 'rejected');

    await waitFor(() => {
      expect(applicationsMock).toHaveBeenLastCalledWith({
        status: 'rejected',
        job_id: undefined,
        page: 1,
      });
    });

    expect(await screen.findByText('Tidak Ada Lamaran')).toBeInTheDocument();
    expect(screen.getByText('Tidak ada lamaran')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Tidak ada lamaran yang cocok dengan filter status atau lowongan yang dipilih.'
      )
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tampilkan Semua Lamaran' }));

    await waitFor(() => {
      expect(applicationsMock).toHaveBeenLastCalledWith({
        status: undefined,
        job_id: undefined,
        page: 1,
      });
    });

    expect(await screen.findByText('Siti Aminah')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter Lowongan'), '10');

    await waitFor(() => {
      expect(applicationsMock).toHaveBeenLastCalledWith({
        status: undefined,
        job_id: 10,
        page: 1,
      });
    });
  });

  it('menampilkan kondisi kosong tanpa filter dan tombol reset saat filter aktif', async () => {
    const user = userEvent.setup();

    jobsMock
      .mockReset()
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page([]))
      .mockResolvedValueOnce(page([desainJob]));

    render(<AdminMonitoringPage />);

    expect(await screen.findByText('Tidak Ada Lowongan')).toBeInTheDocument();
    expect(screen.getByText('Belum ada lowongan yang dibuat oleh Company.')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Tampilkan Semua Lowongan' })
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter Status'), 'closed');

    await waitFor(() => {
      expect(jobsMock).toHaveBeenLastCalledWith({
        status: 'closed',
        company_id: undefined,
        page: 1,
      });
    });

    expect(
      await screen.findByText(
        'Tidak ada lowongan yang cocok dengan filter status atau perusahaan yang dipilih.'
      )
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tampilkan Semua Lowongan' }));

    await waitFor(() => {
      expect(jobsMock).toHaveBeenLastCalledWith({
        status: undefined,
        company_id: undefined,
        page: 1,
      });
    });

    expect(await screen.findByText('Magang Desain Grafis')).toBeInTheDocument();
  });

  it('menampilkan galat pemuatan dan memuat ulang lewat tombol Coba Lagi', async () => {
    const user = userEvent.setup();

    jobsMock
      .mockReset()
      .mockRejectedValueOnce(new ApiError(500, 'Server sedang sibuk.'))
      .mockResolvedValueOnce(page([desainJob, uiuxJob]));

    render(<AdminMonitoringPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Server sedang sibuk.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Magang Desain Grafis')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('menampilkan batas CV dan status pada setiap baris lamaran yang terpaginasi', async () => {
    const user = userEvent.setup();

    applicationsMock
      .mockReset()
      .mockResolvedValueOnce(
        page([reviewingApplication, rejectedApplication], {
          last_page: 2,
          total: 12,
          from: 1,
          to: 2,
        })
      )
      .mockResolvedValueOnce(
        page([rejectedApplication], {
          current_page: 2,
          last_page: 2,
          total: 12,
          from: 11,
          to: 12,
        })
      );

    render(<AdminMonitoringPage />);

    await screen.findByText('Magang Desain Grafis');

    await user.click(screen.getByRole('tab', { name: 'Semua Lamaran' }));

    expect(await screen.findByText('Halaman 1 dari 2')).toBeInTheDocument();

    const firstRow = rowFor('Budi Santoso');
    expect(within(firstRow).getByText('Rejected')).toBeInTheDocument();
    expect(within(firstRow).getByText('Dibatasi untuk Admin (K-13)')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));

    await waitFor(() => {
      expect(applicationsMock).toHaveBeenLastCalledWith({
        status: undefined,
        job_id: undefined,
        page: 2,
      });
    });

    expect(await screen.findByText('Halaman 2 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled();
  });
});
