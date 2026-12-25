import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { AdminCategory, PaginationMeta } from '../../types/api';
import { AdminCategoriesPage } from './AdminCategoriesPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      adminCategories: {
        list: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
      },
    },
  };
});

const listMock = vi.mocked(api.adminCategories.list);
const createMock = vi.mocked(api.adminCategories.create);
const updateMock = vi.mocked(api.adminCategories.update);
const removeMock = vi.mocked(api.adminCategories.remove);

const desain: AdminCategory = {
  id: 1,
  name: 'Desain',
  slug: 'desain',
  jobs_count: 3,
};

const keuangan: AdminCategory = {
  id: 2,
  name: 'Keuangan',
  slug: 'keuangan',
  jobs_count: 0,
};

const pemasaran: AdminCategory = {
  id: 3,
  name: 'Pemasaran',
  slug: 'pemasaran',
  jobs_count: 0,
};

function page(items: AdminCategory[], overrides: Partial<PaginationMeta> = {}) {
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

function rowFor(name: string): HTMLElement {
  const row = screen.getByText(name).closest('tr');

  if (row === null) {
    throw new Error(`Baris untuk kategori "${name}" tidak ditemukan.`);
  }

  return row;
}

beforeEach(() => {
  listMock.mockReset();
  createMock.mockReset();
  updateMock.mockReset();
  removeMock.mockReset();
  listMock.mockResolvedValue(page([desain, keuangan]));
});

describe('AdminCategoriesPage', () => {
  it('memuat dan menampilkan kategori dengan jumlah pemakaian serta status tombol hapus', async () => {
    let resolveList!: (value: ReturnType<typeof page>) => void;
    listMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveList = resolve;
      })
    );

    render(<AdminCategoriesPage />);

    expect(screen.getByText('Memuat daftar kategori…')).toBeInTheDocument();

    resolveList(page([desain, keuangan]));

    expect(await screen.findByRole('heading', { name: 'Kategori Lowongan' })).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledWith({ page: 1 });
    expect(screen.getByText('Menampilkan 1–2 dari 2 kategori')).toBeInTheDocument();

    const usedRow = rowFor('Desain');
    expect(within(usedRow).getByText('desain')).toBeInTheDocument();
    expect(within(usedRow).getByText('3 lowongan')).toBeInTheDocument();
    expect(within(usedRow).getByRole('button', { name: 'Ubah' })).toBeEnabled();
    expect(within(usedRow).getByRole('button', { name: 'Hapus' })).toBeDisabled();

    const unusedRow = rowFor('Keuangan');
    expect(within(unusedRow).getByText('Belum dipakai')).toBeInTheDocument();
    expect(within(unusedRow).getByRole('button', { name: 'Hapus' })).toBeEnabled();
  });

  it('menambah kategori dengan nama dipangkas, menampilkan indikator sibuk, lalu memuat ulang daftar', async () => {
    listMock.mockReset();
    listMock.mockResolvedValueOnce(page([keuangan]));
    listMock.mockResolvedValueOnce(page([desain, keuangan, pemasaran]));

    let resolveCreate!: (value: AdminCategory) => void;
    createMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveCreate = resolve;
      })
    );

    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    await screen.findByText('Keuangan');
    await user.type(screen.getByLabelText('Nama Kategori Baru'), '  Pemasaran  ');
    await user.click(screen.getByRole('button', { name: 'Tambah Kategori' }));

    expect(createMock).toHaveBeenCalledWith({ name: 'Pemasaran' });
    expect(screen.getByRole('button', { name: 'Menambah…' })).toBeDisabled();
    expect(screen.getByLabelText('Nama Kategori Baru')).toBeDisabled();

    resolveCreate(pemasaran);

    expect(
      await screen.findByText('Kategori "Pemasaran" berhasil ditambahkan.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nama Kategori Baru')).toHaveValue('');
    await waitFor(() => {
      expect(listMock).toHaveBeenCalledTimes(2);
    });
    expect(listMock).toHaveBeenLastCalledWith({ page: 1 });
    expect(await screen.findByText('Pemasaran')).toBeInTheDocument();
  });

  it('menolak nama kosong dan menampilkan galat validasi server di formulir tambah', async () => {
    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    await screen.findByText('Keuangan');
    const input = screen.getByLabelText('Nama Kategori Baru');

    await user.type(input, '   ');
    await user.click(screen.getByRole('button', { name: 'Tambah Kategori' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Nama kategori wajib diisi.');
    expect(createMock).not.toHaveBeenCalled();

    createMock.mockRejectedValueOnce(
      new ApiError(422, 'Nama kategori sudah digunakan.', {
        name: ['Nama kategori sudah digunakan.'],
      })
    );

    await user.clear(input);
    await user.type(input, 'Desain');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tambah Kategori' }));

    expect(createMock).toHaveBeenCalledWith({ name: 'Desain' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Nama kategori sudah digunakan.');
    expect(input).toHaveValue('Desain');
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it('mengubah nama kategori melalui modal lalu memuat ulang daftar', async () => {
    const akuntansi: AdminCategory = {
      id: 2,
      name: 'Akuntansi',
      slug: 'akuntansi',
      jobs_count: 0,
    };

    listMock.mockReset();
    listMock.mockResolvedValueOnce(page([keuangan]));
    listMock.mockResolvedValueOnce(page([akuntansi]));

    let resolveUpdate!: (value: AdminCategory) => void;
    updateMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveUpdate = resolve;
      })
    );

    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    await screen.findByText('Keuangan');
    await user.click(within(rowFor('Keuangan')).getByRole('button', { name: 'Ubah' }));

    const dialog = screen.getByRole('dialog', { name: 'Ubah Kategori: Keuangan' });
    const input = within(dialog).getByLabelText('Nama Kategori');
    expect(input).toHaveValue('Keuangan');

    await user.clear(input);
    await user.type(input, '  Akuntansi  ');
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }));

    expect(updateMock).toHaveBeenCalledWith(2, { name: 'Akuntansi' });
    expect(within(dialog).getByRole('button', { name: 'Menyimpan…' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Batal' })).toBeDisabled();

    resolveUpdate(akuntansi);

    expect(
      await screen.findByText('Kategori "Akuntansi" berhasil diperbarui.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(listMock).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText('Akuntansi')).toBeInTheDocument();
  });

  it('memvalidasi nama kosong di modal ubah, mempertahankan modal saat server menolak, dan mengosongkan isian saat dibuka ulang', async () => {
    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    await screen.findByText('Keuangan');
    await user.click(within(rowFor('Keuangan')).getByRole('button', { name: 'Ubah' }));

    let dialog = screen.getByRole('dialog', { name: 'Ubah Kategori: Keuangan' });
    const input = within(dialog).getByLabelText('Nama Kategori');

    await user.clear(input);
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent('Nama kategori wajib diisi.');
    expect(updateMock).not.toHaveBeenCalled();

    updateMock.mockRejectedValueOnce(
      new ApiError(422, 'Nama kategori sudah digunakan.', {
        name: ['Nama kategori sudah digunakan.'],
      })
    );

    await user.type(input, 'Desain');
    await user.click(within(dialog).getByRole('button', { name: 'Simpan' }));

    expect(updateMock).toHaveBeenCalledWith(2, { name: 'Desain' });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Nama kategori sudah digunakan.'
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Simpan' })).toBeEnabled();

    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(within(rowFor('Keuangan')).getByRole('button', { name: 'Ubah' }));
    dialog = screen.getByRole('dialog', { name: 'Ubah Kategori: Keuangan' });
    expect(within(dialog).getByLabelText('Nama Kategori')).toHaveValue('Keuangan');
  });

  it('menghapus kategori setelah konfirmasi dan memperbarui daftar serta ringkasan', async () => {
    let resolveRemove!: () => void;
    removeMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRemove = resolve;
      })
    );

    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    await screen.findByText('Keuangan');
    await user.click(within(rowFor('Keuangan')).getByRole('button', { name: 'Hapus' }));

    let dialog = screen.getByRole('dialog', { name: 'Hapus Kategori?' });
    expect(dialog).toHaveTextContent('Hapus kategori "Keuangan"?');
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(removeMock).not.toHaveBeenCalled();

    await user.click(within(rowFor('Keuangan')).getByRole('button', { name: 'Hapus' }));
    dialog = screen.getByRole('dialog', { name: 'Hapus Kategori?' });
    await user.click(within(dialog).getByRole('button', { name: 'Hapus Kategori' }));

    expect(removeMock).toHaveBeenCalledWith(2);
    expect(within(dialog).getByRole('button', { name: 'Memproses…' })).toBeDisabled();

    resolveRemove();

    expect(
      await screen.findByText('Kategori "Keuangan" berhasil dihapus.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Keuangan')).not.toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Desain/ })).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 1–1 dari 1 kategori')).toBeInTheDocument();
  });

  it('menampilkan galat server saat penghapusan gagal dan mempertahankan daftar', async () => {
    listMock.mockResolvedValue(page([keuangan]));
    removeMock.mockRejectedValueOnce(
      new ApiError(409, 'Kategori yang masih dipakai lowongan tidak dapat dihapus.')
    );

    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    await screen.findByText('Keuangan');
    await user.click(within(rowFor('Keuangan')).getByRole('button', { name: 'Hapus' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Hapus Kategori?' })).getByRole('button', {
        name: 'Hapus Kategori',
      })
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Kategori yang masih dipakai lowongan tidak dapat dihapus.'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Keuangan')).toBeInTheDocument();
  });

  it('menampilkan keadaan kosong saat belum ada kategori', async () => {
    listMock.mockResolvedValueOnce(page([], { total: 0, from: null, to: null }));

    render(<AdminCategoriesPage />);

    expect(await screen.findByText('Belum Ada Kategori')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Tambahkan kategori lowongan agar Company dapat mengelompokkan lowongan yang dipublikasikan.'
      )
    ).toBeInTheDocument();
    expect(screen.getAllByText('Tidak ada kategori').length).toBeGreaterThan(0);
  });

  it('menampilkan galat muat dan dapat mencoba lagi', async () => {
    listMock.mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server.'));
    listMock.mockResolvedValueOnce(page([desain]));

    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Terjadi galat pada server.');

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Desain')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('berpindah halaman melalui paginasi dan kembali ke halaman 1 setelah menambah kategori', async () => {
    const akuntansi: AdminCategory = {
      id: 4,
      name: 'Akuntansi',
      slug: 'akuntansi',
      jobs_count: 0,
    };

    listMock.mockReset();
    listMock.mockResolvedValueOnce(
      page([keuangan], { current_page: 1, last_page: 2, total: 11, from: 1, to: 10 })
    );
    listMock.mockResolvedValueOnce(
      page([pemasaran], { current_page: 2, last_page: 2, total: 11, from: 11, to: 11 })
    );
    listMock.mockResolvedValueOnce(
      page([akuntansi, desain, keuangan], {
        current_page: 1,
        last_page: 2,
        total: 12,
        from: 1,
        to: 10,
      })
    );
    createMock.mockResolvedValueOnce(akuntansi);

    const user = userEvent.setup();
    render(<AdminCategoriesPage />);

    await screen.findByText('Keuangan');
    expect(screen.getByText('Halaman 1 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sebelumnya' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));

    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ page: 2 });
    });
    expect(await screen.findByText('Pemasaran')).toBeInTheDocument();
    expect(screen.getByText('Halaman 2 dari 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Berikutnya' })).toBeDisabled();

    await user.type(screen.getByLabelText('Nama Kategori Baru'), 'Akuntansi');
    await user.click(screen.getByRole('button', { name: 'Tambah Kategori' }));

    expect(
      await screen.findByText('Kategori "Akuntansi" berhasil ditambahkan.')
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(listMock).toHaveBeenLastCalledWith({ page: 1 });
    });
    expect(await screen.findByText('Halaman 1 dari 2')).toBeInTheDocument();
    expect(screen.getByText('Akuntansi')).toBeInTheDocument();
  });
});
