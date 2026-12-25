import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { AdminCompany, PaginationMeta } from '../../types/api';
import { AdminCompaniesPage } from './AdminCompaniesPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      adminCompanies: {
        list: vi.fn(),
        decide: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.adminCompanies.list);
const decideMock = vi.mocked(api.adminCompanies.decide);

const pendingCompany: AdminCompany = {
  id: 11,
  name: 'PT Beta',
  description: 'Perusahaan pengembang perangkat lunak.',
  address: 'Jl. Sudirman No. 1, Jakarta',
  website: 'https://beta.test',
  status: 'pending',
  rejection_reason: null,
  submitted_at: '2026-12-20T08:00:00.000000Z',
  is_profile_complete: true,
  created_at: '2026-12-18T08:00:00.000000Z',
  user: { id: 5, name: 'Rina Pratama', email: 'rina@beta.test' },
};

const pendingDraft: AdminCompany = {
  ...pendingCompany,
  id: 12,
  name: 'PT Gamma',
  submitted_at: null,
  user: { id: 6, name: 'Dedi Kurnia', email: 'dedi@gamma.test' },
};

const approvedCompany: AdminCompany = {
  ...pendingCompany,
  id: 13,
  name: 'PT Alpha',
  status: 'approved',
  submitted_at: '2026-12-15T08:00:00.000000Z',
  user: { id: 7, name: 'Sari Lestari', email: 'sari@alpha.test' },
};

const rejectedCompany: AdminCompany = {
  ...pendingCompany,
  id: 14,
  name: 'PT Delta',
  status: 'rejected',
  rejection_reason: 'Alamat tidak lengkap.',
  submitted_at: '2026-12-19T08:00:00.000000Z',
  user: { id: 8, name: 'Andi Wijaya', email: 'andi@delta.test' },
};

const secondPending: AdminCompany = {
  ...pendingCompany,
  id: 15,
  name: 'PT Omega',
  submitted_at: '2026-12-19T08:00:00.000000Z',
  user: { id: 9, name: 'Tono Saputra', email: 'tono@omega.test' },
};

function page(items: AdminCompany[], overrides: Partial<PaginationMeta> = {}) {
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

function cardFor(name: string): HTMLElement {
  return screen.getByRole('article', { name });
}

beforeEach(() => {
  listMock.mockReset();
  decideMock.mockReset();
  listMock.mockResolvedValue(page([pendingCompany]));
});

describe('AdminCompaniesPage', () => {
  it('menampilkan antrean pending dengan data perusahaan dan aksi tinjau hanya untuk yang telah mengajukan', async () => {
    let resolveList!: (value: ReturnType<typeof page>) => void;
    listMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveList = resolve;
      })
    );

    render(<AdminCompaniesPage />);

    expect(screen.getByText('Memuat daftar perusahaan…')).toBeInTheDocument();

    resolveList(page([pendingCompany, pendingDraft]));

    expect(await screen.findByRole('heading', { name: 'PT Beta' })).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith({ status: 'pending', page: 1 });
    expect(screen.getByText('Menampilkan 1–2 dari 2 perusahaan')).toBeInTheDocument();

    const pendingCard = cardFor('PT Beta');
    expect(within(pendingCard).getByText('Pending')).toBeInTheDocument();
    expect(
      within(pendingCard).getByText('Perusahaan pengembang perangkat lunak.')
    ).toBeInTheDocument();
    expect(within(pendingCard).getByText('Jl. Sudirman No. 1, Jakarta')).toBeInTheDocument();
    expect(
      within(pendingCard).getByRole('link', { name: 'https://beta.test' })
    ).toHaveAttribute('href', 'https://beta.test');
    expect(within(pendingCard).getByText('Rina Pratama · rina@beta.test')).toBeInTheDocument();
    expect(within(pendingCard).getByText(/Diajukan: 20 Desember 2026/)).toBeInTheDocument();
    expect(within(pendingCard).getByRole('button', { name: 'Tinjau' })).toBeEnabled();

    const draftCard = cardFor('PT Gamma');
    expect(within(draftCard).getByText('Diajukan: Belum diajukan')).toBeInTheDocument();
    expect(within(draftCard).getByText('Belum mengajukan verifikasi')).toBeInTheDocument();
    expect(within(draftCard).queryByRole('button', { name: 'Tinjau' })).not.toBeInTheDocument();
  });

  it('menampilkan status approved dan rejected beserta alasan penolakan tanpa aksi tinjau', async () => {
    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    await screen.findByText('PT Beta');

    listMock.mockResolvedValueOnce(page([approvedCompany, rejectedCompany]));
    await user.selectOptions(screen.getByLabelText('Filter Status'), '');

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ status: undefined, page: 1 });
    });

    const approvedCard = await screen.findByRole('article', { name: 'PT Alpha' });
    expect(within(approvedCard).getByText('Approved')).toBeInTheDocument();
    expect(within(approvedCard).getByText('Verifikasi disetujui')).toBeInTheDocument();
    expect(within(approvedCard).queryByRole('button', { name: 'Tinjau' })).not.toBeInTheDocument();

    const rejectedCard = cardFor('PT Delta');
    expect(within(rejectedCard).getByText('Rejected')).toBeInTheDocument();
    expect(rejectedCard).toHaveTextContent('Alasan penolakan: Alamat tidak lengkap.');
    expect(within(rejectedCard).getByText('Verifikasi ditolak')).toBeInTheDocument();
    expect(
      within(rejectedCard).queryByRole('button', { name: 'Tinjau' })
    ).not.toBeInTheDocument();
  });

  it('menyetujui perusahaan dengan indikator sibuk memperbarui daftar dan menampilkan pemberitahuan', async () => {
    listMock.mockResolvedValue(page([pendingCompany, secondPending]));

    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    await screen.findByRole('article', { name: 'PT Beta' });
    await user.click(
      within(cardFor('PT Beta')).getByRole('button', { name: 'Tinjau' })
    );

    const dialog = screen.getByRole('dialog', { name: 'Tinjau Verifikasi: PT Beta' });
    expect(within(dialog).getByText('Status saat ini')).toBeInTheDocument();
    expect(within(dialog).getByText(/Jl\. Sudirman No\. 1, Jakarta/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Rina Pratama/)).toBeInTheDocument();

    let resolveDecision!: (value: AdminCompany) => void;
    decideMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDecision = resolve;
      })
    );

    await user.click(within(dialog).getByRole('button', { name: 'Setujui' }));

    expect(decideMock).toHaveBeenCalledWith(11, { status: 'approved' });
    expect(within(dialog).getByRole('button', { name: 'Menyetujui…' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Tolak' })).toBeDisabled();

    resolveDecision({ ...pendingCompany, status: 'approved' });

    expect(
      await screen.findByText('Pengajuan verifikasi "PT Beta" berhasil disetujui.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'PT Beta' })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'PT Omega' })).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 1–1 dari 1 perusahaan')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it('menolak wajib alasan lalu mengirim alasan yang sudah dipangkas', async () => {
    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    await screen.findByText('PT Beta');
    await user.click(within(cardFor('PT Beta')).getByRole('button', { name: 'Tinjau' }));

    const dialog = screen.getByRole('dialog', { name: 'Tinjau Verifikasi: PT Beta' });

    await user.click(within(dialog).getByRole('button', { name: 'Tolak' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent('Alasan penolakan wajib diisi.');
    expect(decideMock).not.toHaveBeenCalled();

    decideMock.mockResolvedValueOnce({
      ...pendingCompany,
      status: 'rejected',
      rejection_reason: 'Alamat tidak sesuai dengan domisili.',
    });

    await user.type(
      within(dialog).getByLabelText('Alasan Penolakan'),
      '  Alamat tidak sesuai dengan domisili.  '
    );
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Tolak' }));

    expect(decideMock).toHaveBeenCalledWith(11, {
      status: 'rejected',
      rejection_reason: 'Alamat tidak sesuai dengan domisili.',
    });
    expect(
      await screen.findByText('Pengajuan verifikasi "PT Beta" berhasil ditolak.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'PT Beta' })).not.toBeInTheDocument();
    expect(screen.getByText('Tidak ada perusahaan')).toBeInTheDocument();
  });

  it('menampilkan galat server di dalam modal dan mempertahankan data saat keputusan gagal', async () => {
    decideMock.mockRejectedValueOnce(
      new ApiError(
        409,
        'Hanya perusahaan berstatus Pending yang telah mengajukan verifikasi yang dapat diputuskan.'
      )
    );

    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    await screen.findByText('PT Beta');
    await user.click(within(cardFor('PT Beta')).getByRole('button', { name: 'Tinjau' }));

    const dialog = screen.getByRole('dialog', { name: 'Tinjau Verifikasi: PT Beta' });
    await user.click(within(dialog).getByRole('button', { name: 'Setujui' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Hanya perusahaan berstatus Pending yang telah mengajukan verifikasi yang dapat diputuskan.'
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Setujui' })).toBeEnabled();
    expect(screen.getByRole('article', { name: 'PT Beta' })).toBeInTheDocument();
  });

  it('menutup modal dengan Batal tanpa mengirim keputusan dan mengosongkan alasan', async () => {
    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    await screen.findByText('PT Beta');
    await user.click(within(cardFor('PT Beta')).getByRole('button', { name: 'Tinjau' }));

    let dialog = screen.getByRole('dialog', { name: 'Tinjau Verifikasi: PT Beta' });
    await user.type(within(dialog).getByLabelText('Alasan Penolakan'), 'Belum lengkap.');
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(decideMock).not.toHaveBeenCalled();

    await user.click(within(cardFor('PT Beta')).getByRole('button', { name: 'Tinjau' }));
    dialog = screen.getByRole('dialog', { name: 'Tinjau Verifikasi: PT Beta' });
    expect(within(dialog).getByLabelText('Alasan Penolakan')).toHaveValue('');
  });

  it('memperbarui kartu di tempat saat filter semua status menampilkan hasil keputusan', async () => {
    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    await screen.findByText('PT Beta');

    listMock.mockResolvedValueOnce(page([pendingCompany]));
    await user.selectOptions(screen.getByLabelText('Filter Status'), '');

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ status: undefined, page: 1 });
    });

    await user.click(within(cardFor('PT Beta')).getByRole('button', { name: 'Tinjau' }));
    decideMock.mockResolvedValueOnce({ ...pendingCompany, status: 'approved' });

    const dialog = screen.getByRole('dialog', { name: 'Tinjau Verifikasi: PT Beta' });
    await user.click(within(dialog).getByRole('button', { name: 'Setujui' }));

    expect(
      await screen.findByText('Pengajuan verifikasi "PT Beta" berhasil disetujui.')
    ).toBeInTheDocument();

    const updatedCard = cardFor('PT Beta');
    expect(within(updatedCard).getByText('Approved')).toBeInTheDocument();
    expect(within(updatedCard).getByText('Verifikasi disetujui')).toBeInTheDocument();
    expect(within(updatedCard).queryByRole('button', { name: 'Tinjau' })).not.toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('menampilkan keadaan kosong dan tombol tampilkan semua status', async () => {
    listMock.mockResolvedValueOnce(page([], { total: 0, from: null, to: null }));

    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    expect(await screen.findByText('Tidak Ada Perusahaan yang Cocok')).toBeInTheDocument();
    expect(
      screen.getByText('Tidak ada perusahaan berstatus Pending yang sedang menunggu peninjauan.')
    ).toBeInTheDocument();
    expect(screen.getByText('Tidak ada perusahaan')).toBeInTheDocument();

    listMock.mockResolvedValueOnce(page([pendingCompany]));
    await user.click(screen.getByRole('button', { name: 'Tampilkan Semua Status' }));

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ status: undefined, page: 1 });
    });
    expect(await screen.findByRole('article', { name: 'PT Beta' })).toBeInTheDocument();
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    listMock.mockResolvedValueOnce(page([pendingCompany]));

    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByRole('article', { name: 'PT Beta' })).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('berpindah halaman melalui paginasi dan kembali ke halaman 1 saat filter berubah', async () => {
    listMock.mockReset();
    listMock.mockResolvedValueOnce(
      page([pendingCompany], {
        current_page: 1,
        last_page: 2,
        total: 11,
        from: 1,
        to: 10,
      })
    );
    listMock.mockResolvedValueOnce(
      page([secondPending], {
        current_page: 2,
        last_page: 2,
        total: 11,
        from: 11,
        to: 11,
      })
    );
    listMock.mockResolvedValueOnce(page([], { total: 0, from: null, to: null }));

    const user = userEvent.setup();
    render(<AdminCompaniesPage />);

    await screen.findByText('PT Beta');
    expect(screen.getByText('Halaman 1 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ status: 'pending', page: 2 });
    });
    expect(await screen.findByText('PT Omega')).toBeInTheDocument();
    expect(screen.getByText('Halaman 2 dari 2')).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 11–11 dari 11 perusahaan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled();

    await user.selectOptions(screen.getByLabelText('Filter Status'), 'rejected');

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ status: 'rejected', page: 1 });
    });
    expect(await screen.findByText('Tidak Ada Perusahaan yang Cocok')).toBeInTheDocument();
    expect(screen.getByText('Belum ada perusahaan yang ditolak.')).toBeInTheDocument();
  });
});
