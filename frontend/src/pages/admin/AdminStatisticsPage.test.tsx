import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { PlatformStatistics } from '../../types/api';
import { AdminStatisticsPage } from './AdminStatisticsPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      adminStatistics: {
        get: vi.fn(),
        pdfUrl: vi.fn(() => '/api/admin/statistics/pdf'),
      },
    },
  };
});

vi.mock('../../components/ui/ChartCard', () => ({
  ChartCard: ({
    title,
    type,
    labels,
    data,
    datasetLabel,
  }: {
    title: string;
    type: string;
    labels: string[];
    data: number[];
    datasetLabel?: string;
  }) => (
    <figure
      data-testid="chart-card"
      data-title={title}
      data-type={type}
      data-labels={labels.join('|')}
      data-values={data.join('|')}
      data-dataset={datasetLabel ?? ''}
    >
      <figcaption>{title}</figcaption>
    </figure>
  ),
}));

const statisticsMock = vi.mocked(api.adminStatistics.get);
const pdfUrlMock = vi.mocked(api.adminStatistics.pdfUrl);

const statistics: PlatformStatistics = {
  users: { student: 12, company: 5, admin: 2 },
  companies: { pending: 1, approved: 3, rejected: 1 },
  jobs: { draft: 2, published: 4, closed: 1 },
  applications: {
    submitted: 3,
    reviewing: 2,
    shortlisted: 1,
    interview: 1,
    accepted: 1,
    rejected: 2,
    withdrawn: 1,
  },
};

const emptyStatistics: PlatformStatistics = {
  users: { student: 0, company: 0, admin: 0 },
  companies: { pending: 0, approved: 0, rejected: 0 },
  jobs: { draft: 0, published: 0, closed: 0 },
  applications: {
    submitted: 0,
    reviewing: 0,
    shortlisted: 0,
    interview: 0,
    accepted: 0,
    rejected: 0,
    withdrawn: 0,
  },
};

function chartWithTitle(title: string): HTMLElement {
  const chart = screen
    .getAllByTestId('chart-card')
    .find((element) => element.getAttribute('data-title') === title);

  if (chart === undefined) {
    throw new Error(`Grafik "${title}" tidak ditemukan.`);
  }

  return chart;
}

function sectionWithHeading(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const section = heading.closest('section');

  if (section === null) {
    throw new Error(`Bagian "${title}" tidak ditemukan.`);
  }

  return section;
}

function statValue(label: string, value: number): void {
  const labelElement = screen.getByText(label);
  const container = labelElement.parentElement;

  if (container === null) {
    throw new Error(`Kartu "${label}" tidak ditemukan.`);
  }

  expect(within(container).getByText(String(value))).toBeInTheDocument();
}

function breakdownValue(section: HTMLElement, label: string, value: number): void {
  const term = within(section).getByText(label, { selector: 'dt' });
  const row = term.parentElement;

  if (row === null) {
    throw new Error(`Baris "${label}" tidak ditemukan.`);
  }

  expect(within(row).getByText(String(value))).toBeInTheDocument();
}

beforeEach(() => {
  statisticsMock.mockReset();
  pdfUrlMock.mockReset().mockReturnValue('/api/admin/statistics/pdf');
});

describe('AdminStatisticsPage', () => {
  it('menampilkan total, grafik, rincian angka, dan tautan ekspor PDF', async () => {
    let resolveStatistics!: (value: PlatformStatistics) => void;
    statisticsMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveStatistics = resolve;
      })
    );

    render(<AdminStatisticsPage />);

    expect(screen.getByText('Memuat statistik platform…')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Statistik Platform' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ekspor PDF' })).toHaveAttribute(
      'href',
      '/api/admin/statistics/pdf'
    );

    resolveStatistics(statistics);

    expect(await screen.findByText('Total Pengguna')).toBeInTheDocument();

    statValue('Total Pengguna', 19);
    statValue('Total Perusahaan', 5);
    statValue('Total Lowongan', 7);
    statValue('Total Lamaran', 11);

    const roleChart = chartWithTitle('Pengguna Berdasarkan Peran');
    expect(roleChart).toHaveAttribute('data-type', 'doughnut');
    expect(roleChart).toHaveAttribute('data-labels', 'Student|Company|Admin');
    expect(roleChart).toHaveAttribute('data-values', '12|5|2');
    expect(roleChart).toHaveAttribute('data-dataset', 'Pengguna');

    const companyChart = chartWithTitle('Perusahaan Berdasarkan Status');
    expect(companyChart).toHaveAttribute('data-type', 'doughnut');
    expect(companyChart).toHaveAttribute('data-labels', 'Pending|Approved|Rejected');
    expect(companyChart).toHaveAttribute('data-values', '1|3|1');

    const jobChart = chartWithTitle('Lowongan Berdasarkan Status');
    expect(jobChart).toHaveAttribute('data-type', 'bar');
    expect(jobChart).toHaveAttribute('data-labels', 'Draft|Published|Closed');
    expect(jobChart).toHaveAttribute('data-values', '2|4|1');

    const applicationChart = chartWithTitle('Lamaran Berdasarkan Status');
    expect(applicationChart).toHaveAttribute('data-type', 'bar');
    expect(applicationChart).toHaveAttribute(
      'data-labels',
      'Submitted|Reviewing|Shortlisted|Interview|Accepted|Rejected|Withdrawn'
    );
    expect(applicationChart).toHaveAttribute('data-values', '3|2|1|1|1|2|1');

    const usersSection = sectionWithHeading('Rincian Pengguna per Peran');
    breakdownValue(usersSection, 'Student', 12);
    breakdownValue(usersSection, 'Company', 5);
    breakdownValue(usersSection, 'Admin', 2);
    breakdownValue(usersSection, 'Total', 19);

    const companiesSection = sectionWithHeading('Rincian Perusahaan per Status');
    breakdownValue(companiesSection, 'Pending', 1);
    breakdownValue(companiesSection, 'Approved', 3);
    breakdownValue(companiesSection, 'Rejected', 1);
    breakdownValue(companiesSection, 'Total', 5);

    const jobsSection = sectionWithHeading('Rincian Lowongan per Status');
    breakdownValue(jobsSection, 'Draft', 2);
    breakdownValue(jobsSection, 'Published', 4);
    breakdownValue(jobsSection, 'Closed', 1);
    breakdownValue(jobsSection, 'Total', 7);

    const applicationsSection = sectionWithHeading('Rincian Lamaran per Status');
    breakdownValue(applicationsSection, 'Submitted', 3);
    breakdownValue(applicationsSection, 'Reviewing', 2);
    breakdownValue(applicationsSection, 'Shortlisted', 1);
    breakdownValue(applicationsSection, 'Interview', 1);
    breakdownValue(applicationsSection, 'Accepted', 1);
    breakdownValue(applicationsSection, 'Rejected', 2);
    breakdownValue(applicationsSection, 'Withdrawn', 1);
    breakdownValue(applicationsSection, 'Total', 11);

    expect(statisticsMock).toHaveBeenCalledTimes(1);
    expect(pdfUrlMock).toHaveBeenCalled();
  });

  it('menampilkan angka nol saat belum ada data platform', async () => {
    statisticsMock.mockResolvedValueOnce(emptyStatistics);

    render(<AdminStatisticsPage />);

    expect(await screen.findByText('Total Pengguna')).toBeInTheDocument();

    statValue('Total Pengguna', 0);
    statValue('Total Perusahaan', 0);
    statValue('Total Lowongan', 0);
    statValue('Total Lamaran', 0);

    expect(chartWithTitle('Pengguna Berdasarkan Peran')).toHaveAttribute(
      'data-values',
      '0|0|0'
    );
    expect(chartWithTitle('Lamaran Berdasarkan Status')).toHaveAttribute(
      'data-values',
      '0|0|0|0|0|0|0'
    );

    const applicationsSection = sectionWithHeading('Rincian Lamaran per Status');
    breakdownValue(applicationsSection, 'Submitted', 0);
    breakdownValue(applicationsSection, 'Total', 0);
  });

  it('menampilkan galat pemuatan dan memuat ulang lewat tombol Coba Lagi', async () => {
    const user = userEvent.setup();

    statisticsMock
      .mockRejectedValueOnce(new ApiError(500, 'Server sedang sibuk.'))
      .mockResolvedValueOnce(statistics);

    render(<AdminStatisticsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Server sedang sibuk.');
    expect(screen.queryByText('Total Pengguna')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Total Pengguna')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(statisticsMock).toHaveBeenCalledTimes(2);
  });

  it('memakai pesan galat umum saat koneksi gagal', async () => {
    statisticsMock.mockRejectedValueOnce(new Error('Network down'));

    render(<AdminStatisticsPage />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Tidak dapat memuat statistik platform. Periksa koneksi lalu coba lagi.'
      );
    });
  });
});
