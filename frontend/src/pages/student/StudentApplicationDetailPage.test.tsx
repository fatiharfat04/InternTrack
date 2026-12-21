import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { ApplicationDetail, ApplicationStatusHistory, Job } from '../../types/api';
import { StudentApplicationDetailPage } from './StudentApplicationDetailPage';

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

const getMock = vi.mocked(api.studentApplications.get);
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

const histories: ApplicationStatusHistory[] = [
  {
    id: 1,
    old_status: null,
    new_status: 'submitted',
    changed_at: '2026-12-01T08:00:00.000000Z',
    note: null,
  },
  {
    id: 2,
    old_status: 'submitted',
    new_status: 'reviewing',
    changed_at: '2026-12-02T09:30:00.000000Z',
    note: 'Berkas sedang ditinjau.',
  },
  {
    id: 3,
    old_status: 'reviewing',
    new_status: 'shortlisted',
    changed_at: '2026-12-03T10:00:00.000000Z',
    note: null,
  },
];

const detail: ApplicationDetail = {
  id: 11,
  job,
  status: 'shortlisted',
  applied_at: '2026-12-01T08:00:00.000000Z',
  histories,
};

function renderDetail(id = '11') {
  return render(
    <MemoryRouter initialEntries={[`/student/applications/${id}`]}>
      <Routes>
        <Route path="/student/applications/:id" element={<StudentApplicationDetailPage />} />
        <Route path="/student/applications" element={<div>daftar lamaran saya</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  getMock.mockReset();
  withdrawMock.mockReset();
  getMock.mockResolvedValue(detail);
});

describe('StudentApplicationDetailPage', () => {
  it('menampilkan detail lamaran dan timeline riwayat status berurutan', async () => {
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Magang Backend Developer' })).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledWith('11');
    expect(screen.getByText('PT Maju Bersama')).toBeInTheDocument();
    expect(screen.getByText('Shortlisted')).toBeInTheDocument();
    expect(screen.getByText('Bandung')).toBeInTheDocument();
    expect(screen.getByText('Teknologi Informasi')).toBeInTheDocument();

    const timeline = screen.getByRole('list', { name: 'Riwayat status lamaran' });
    const items = within(timeline).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Lamaran dikirim (Submitted)');
    expect(items[1]).toHaveTextContent('Submitted → Reviewing');
    expect(items[1]).toHaveTextContent('Catatan: Berkas sedang ditinjau.');
    expect(items[2]).toHaveTextContent('Reviewing → Shortlisted');

    expect(screen.getByRole('button', { name: 'Batalkan Lamaran' })).toBeEnabled();
  });

  it('menyembunyikan tombol pembatalan untuk lamaran berstatus akhir', async () => {
    getMock.mockResolvedValue({
      ...detail,
      status: 'accepted',
      histories: [
        ...histories,
        {
          id: 4,
          old_status: 'interview',
          new_status: 'accepted',
          changed_at: '2026-12-10T10:00:00.000000Z',
          note: null,
        },
      ],
    });

    renderDetail();

    expect(await screen.findByText(/sudah berstatus akhir \(Accepted\)/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Batalkan Lamaran' })
    ).not.toBeInTheDocument();
  });

  it('membatalkan lamaran lalu memuat ulang detail dengan status Withdrawn', async () => {
    withdrawMock.mockResolvedValue({
      id: 11,
      job,
      status: 'withdrawn',
      applied_at: detail.applied_at,
    });
    getMock.mockReset();
    getMock.mockResolvedValueOnce(detail);
    getMock.mockResolvedValueOnce({
      ...detail,
      status: 'withdrawn',
      histories: [
        ...histories,
        {
          id: 4,
          old_status: 'shortlisted',
          new_status: 'withdrawn',
          changed_at: '2026-12-04T11:00:00.000000Z',
          note: null,
        },
      ],
    });

    const user = userEvent.setup();
    renderDetail();

    await screen.findByRole('heading', { name: 'Magang Backend Developer' });
    await user.click(screen.getByRole('button', { name: 'Batalkan Lamaran' }));

    const dialog = screen.getByRole('dialog', { name: 'Batalkan Lamaran?' });
    expect(withdrawMock).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Batalkan Lamaran' }));

    expect(withdrawMock).toHaveBeenCalledWith(11);
    expect(await screen.findByRole('status')).toHaveTextContent('Lamaran berhasil dibatalkan.');
    expect(getMock).toHaveBeenCalledTimes(2);

    const timeline = await screen.findByRole('list', { name: 'Riwayat status lamaran' });
    expect(within(timeline).getAllByRole('listitem')).toHaveLength(4);
    expect(within(timeline).getAllByRole('listitem')[3]).toHaveTextContent(
      'Shortlisted → Withdrawn'
    );
    expect(screen.getByText(/sudah berstatus akhir \(Withdrawn\)/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Batalkan Lamaran' })
    ).not.toBeInTheDocument();
  });

  it('menampilkan galat 409 saat pembatalan ditolak server', async () => {
    withdrawMock.mockRejectedValue(
      new ApiError(409, 'Lamaran tidak dapat dibatalkan karena sudah berstatus akhir.')
    );

    const user = userEvent.setup();
    renderDetail();

    await screen.findByRole('heading', { name: 'Magang Backend Developer' });
    await user.click(screen.getByRole('button', { name: 'Batalkan Lamaran' }));
    const dialog = screen.getByRole('dialog', { name: 'Batalkan Lamaran?' });
    await user.click(within(dialog).getByRole('button', { name: 'Batalkan Lamaran' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Lamaran tidak dapat dibatalkan karena sudah berstatus akhir.'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Batalkan Lamaran' })).toBeInTheDocument();
  });

  it('menampilkan keadaan tidak ditemukan untuk galat 404', async () => {
    getMock.mockRejectedValue(new ApiError(404, 'Data atau halaman tidak ditemukan.'));

    renderDetail('999');

    expect(await screen.findByText('Lamaran Tidak Ditemukan')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Kembali ke Lamaran Saya/ })).toHaveAttribute(
      'href',
      '/student/applications'
    );
    expect(screen.queryByRole('button', { name: 'Coba Lagi' })).not.toBeInTheDocument();
  });

  it('menampilkan galat muat umum dan dapat mencoba lagi', async () => {
    getMock.mockReset();
    getMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    getMock.mockResolvedValueOnce(detail);

    const user = userEvent.setup();
    renderDetail();

    expect(await screen.findByText('Gagal Memuat Lamaran')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByRole('heading', { name: 'Magang Backend Developer' })).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledTimes(2);
  });
});
