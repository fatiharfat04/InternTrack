import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { AppNotification, PaginationMeta } from '../../types/api';
import { NotificationsPage } from './NotificationsPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      notifications: {
        list: vi.fn(),
        markAsRead: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.notifications.list);
const markAsReadMock = vi.mocked(api.notifications.markAsRead);

const unreadNotification: AppNotification = {
  id: 'notif-1',
  title: 'Status lamaran diperbarui',
  message:
    'Status lamaran Anda untuk posisi Magang Backend Developer di PT Maju Bersama berubah menjadi Shortlisted.',
  action_url: '/student/applications/11',
  read_at: null,
  created_at: '2026-12-21T02:00:00.000000Z',
};

const readNotification: AppNotification = {
  id: 'notif-2',
  title: 'Jadwal wawancara baru',
  message:
    'Wawancara untuk posisi Magang Backend Developer dijadwalkan pada 25 Desember 2026, 10:00 WIB di Kantor Pusat.',
  action_url: 'https://meet.example.com/interntrack',
  read_at: '2026-12-21T03:00:00.000000Z',
  created_at: '2026-12-20T02:00:00.000000Z',
};

const baseMeta: PaginationMeta = {
  current_page: 1,
  last_page: 1,
  per_page: 10,
  total: 2,
  from: 1,
  to: 2,
};

function page(items: AppNotification[], overrides: Partial<PaginationMeta> = {}) {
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

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/notifications']}>
      <NotificationsPage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  listMock.mockReset();
  markAsReadMock.mockReset();
  listMock.mockResolvedValue(page([unreadNotification, readNotification]));
});

describe('NotificationsPage', () => {
  it('menampilkan notifikasi dengan status baca, waktu, dan tautan aksi', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Status lamaran diperbarui' })
    ).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith({ page: 1 });
    expect(screen.getByText('Menampilkan 1–2 dari 2 notifikasi')).toBeInTheDocument();

    expect(screen.getByText('Belum dibaca')).toBeInTheDocument();
    expect(screen.getByText('Sudah dibaca')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Tandai Dibaca' })).toHaveLength(1);
    expect(screen.getByText(/Dibaca /)).toBeInTheDocument();

    const internalLink = screen.getByRole('link', { name: /Buka Halaman Terkait/ });
    expect(internalLink).toHaveAttribute('href', '/student/applications/11');

    const externalLink = screen.getByRole('link', { name: /Buka Tautan/ });
    expect(externalLink).toHaveAttribute('href', 'https://meet.example.com/interntrack');
    expect(externalLink).toHaveAttribute('target', '_blank');
  });

  it('menandai notifikasi sebagai sudah dibaca dan menonaktifkan tombol selama proses', async () => {
    let resolveMark!: (value: AppNotification) => void;
    const pending = new Promise<AppNotification>((resolve) => {
      resolveMark = resolve;
    });
    markAsReadMock.mockReturnValueOnce(pending);
    listMock.mockResolvedValue(page([unreadNotification], { total: 1 }));

    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Tandai Dibaca' }));

    expect(markAsReadMock).toHaveBeenCalledWith('notif-1');
    expect(screen.getByRole('button', { name: 'Menandai…' })).toBeDisabled();

    resolveMark({ ...unreadNotification, read_at: '2026-12-21T03:00:00.000000Z' });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Notifikasi berhasil ditandai sudah dibaca.'
      );
    });
    expect(screen.getByText('Sudah dibaca')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tandai Dibaca' })).not.toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it('menampilkan galat aksi saat gagal menandai notifikasi sebagai dibaca', async () => {
    markAsReadMock.mockRejectedValueOnce(new ApiError(404, 'Data atau halaman tidak ditemukan.'));
    listMock.mockResolvedValue(page([unreadNotification], { total: 1 }));

    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Tandai Dibaca' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Data atau halaman tidak ditemukan.'
    );
    expect(screen.getByText('Belum dibaca')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tandai Dibaca' })).toBeEnabled();
  });

  it('menampilkan keadaan kosong saat belum ada notifikasi', async () => {
    listMock.mockResolvedValue({
      items: [],
      meta: { ...baseMeta, total: 0, from: null, to: null },
    });

    renderPage();

    expect(await screen.findByText('Belum Ada Notifikasi')).toBeInTheDocument();
    expect(screen.getByText('Tidak ada notifikasi')).toBeInTheDocument();
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockReset();
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    listMock.mockResolvedValueOnce(page([unreadNotification]));

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(
      await screen.findByRole('heading', { name: 'Status lamaran diperbarui' })
    ).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
    expect(listMock).toHaveBeenLastCalledWith({ page: 1 });
  });

  it('berpindah halaman melalui paginasi', async () => {
    const secondPageNotification: AppNotification = {
      ...readNotification,
      id: 'notif-11',
      title: 'Lamaran dibatalkan',
    };

    listMock
      .mockResolvedValueOnce(
        page([unreadNotification], {
          current_page: 1,
          last_page: 2,
          total: 12,
          from: 1,
          to: 10,
        })
      )
      .mockResolvedValueOnce(
        page([secondPageNotification], {
          current_page: 2,
          last_page: 2,
          total: 12,
          from: 11,
          to: 12,
        })
      );

    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Halaman 1 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /Berikutnya/ }));

    expect(
      await screen.findByRole('heading', { name: 'Lamaran dibatalkan' })
    ).toBeInTheDocument();
    expect(listMock).toHaveBeenLastCalledWith({ page: 2 });
    expect(screen.getByText('Halaman 2 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Berikutnya/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeEnabled();
  });

  it('tidak merender action_url yang tidak aman sebagai tautan', async () => {
    listMock.mockResolvedValue(
      page([{ ...unreadNotification, action_url: 'javascript:alert(1)' }], { total: 1 })
    );

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Status lamaran diperbarui' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText(/javascript:/)).not.toBeInTheDocument();
  });
});
