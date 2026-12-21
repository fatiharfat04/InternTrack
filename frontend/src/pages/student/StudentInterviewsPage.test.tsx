import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { Interview, Job } from '../../types/api';
import { StudentInterviewsPage } from './StudentInterviewsPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      studentInterviews: {
        list: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.studentInterviews.list);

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

const interviews: Interview[] = [
  {
    id: 21,
    scheduled_at: '2026-12-08T03:30:00.000000Z',
    location: 'Kantor Pusat — Ruang Rapat 1',
    notes: 'Bawa portofolio proyek.',
    application: {
      id: 11,
      job,
      status: 'interview',
      applied_at: '2026-12-01T08:00:00.000000Z',
    },
  },
  {
    id: 22,
    scheduled_at: '2026-12-10T02:00:00.000000Z',
    location: 'https://meet.example.com/interntrack',
    notes: null,
    application: {
      id: 12,
      job: { ...job, id: 8, title: 'Magang Frontend Developer' },
      status: 'interview',
      applied_at: '2026-12-02T09:00:00.000000Z',
    },
  },
];

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/student/interviews']}>
      <Routes>
        <Route path="/student/interviews" element={<StudentInterviewsPage />} />
        <Route path="/student/applications/:id" element={<div>halaman detail lamaran</div>} />
        <Route path="/student/applications" element={<div>daftar lamaran saya</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  listMock.mockResolvedValue(interviews);
});

describe('StudentInterviewsPage', () => {
  it('menampilkan jadwal wawancara beserta waktu, lokasi atau tautan, dan catatan', async () => {
    renderPage();

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(screen.getByText('Magang Frontend Developer')).toBeInTheDocument();
    expect(screen.getAllByText('Interview')).toHaveLength(2);
    expect(screen.getAllByText('PT Maju Bersama')).toHaveLength(2);
    expect(screen.getByText(/8 Desember 2026/)).toBeInTheDocument();
    expect(screen.getByText('Kantor Pusat — Ruang Rapat 1')).toBeInTheDocument();
    expect(screen.getByText('Catatan: Bawa portofolio proyek.')).toBeInTheDocument();
    expect(screen.getByText('Tidak ada catatan tambahan dari perusahaan.')).toBeInTheDocument();

    const meetingLink = screen.getByRole('link', {
      name: /https:\/\/meet\.example\.com\/interntrack/,
    });
    expect(meetingLink).toHaveAttribute('href', 'https://meet.example.com/interntrack');
    expect(meetingLink).toHaveAttribute('target', '_blank');

    const detailLinks = screen.getAllByRole('link', { name: /Lihat Detail Lamaran/ });
    expect(detailLinks[0]).toHaveAttribute('href', '/student/applications/11');
    expect(detailLinks[1]).toHaveAttribute('href', '/student/applications/12');
  });

  it('menampilkan keadaan kosong saat belum ada jadwal wawancara', async () => {
    listMock.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('Belum Ada Jadwal Wawancara')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Lihat Lamaran Saya/ })).toHaveAttribute(
      'href',
      '/student/applications'
    );
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockReset();
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    listMock.mockResolvedValueOnce(interviews);

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Magang Backend Developer')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });
});
