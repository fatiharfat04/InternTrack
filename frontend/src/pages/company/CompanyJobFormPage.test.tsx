import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { Category, Job } from '../../types/api';
import { CompanyJobFormPage } from './CompanyJobFormPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      categories: { list: vi.fn() },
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

const categoriesMock = vi.mocked(api.categories.list);
const getMock = vi.mocked(api.companyJobs.get);
const createMock = vi.mocked(api.companyJobs.create);
const updateMock = vi.mocked(api.companyJobs.update);

const categories: Category[] = [
  { id: 1, name: 'Teknologi Informasi', slug: 'teknologi-informasi' },
  { id: 2, name: 'Desain', slug: 'desain' },
];

const existingJob: Job = {
  id: 7,
  title: 'Magang Backend Developer',
  description: 'Membangun API dan layanan backend.',
  requirements: 'Menguasai PHP dan SQL.',
  location: 'Bandung',
  quota: 2,
  duration_months: 6,
  deadline: '2026-12-31',
  status: 'draft',
  category: { id: 1, name: 'Teknologi Informasi' },
  company: { id: 5, name: 'PT Maju Bersama' },
};

function LocationDisplay() {
  const location = useLocation();

  return (
    <div data-testid="location-state">
      {location.pathname}|{JSON.stringify(location.state)}
    </div>
  );
}

function renderForm(initialEntry = '/company/jobs/new') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/company/jobs/new" element={<CompanyJobFormPage />} />
        <Route path="/company/jobs/:id/edit" element={<CompanyJobFormPage />} />
        <Route path="/company/jobs" element={<div>daftar lowongan saya</div>} />
      </Routes>
      <LocationDisplay />
    </MemoryRouter>
  );
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Judul Lowongan'), 'Magang Data Analyst');
  await user.selectOptions(screen.getByLabelText('Kategori'), '2');
  await user.type(screen.getByLabelText('Lokasi'), 'DKI Jakarta');
  fireEvent.change(screen.getByLabelText('Deadline'), { target: { value: '2027-01-15' } });
  await user.type(screen.getByLabelText('Deskripsi Lowongan'), 'Mengolah data penjualan.');
}

beforeEach(() => {
  categoriesMock.mockReset();
  getMock.mockReset();
  createMock.mockReset();
  updateMock.mockReset();
  categoriesMock.mockResolvedValue(categories);
});

describe('CompanyJobFormPage', () => {
  it('membuat lowongan baru dan mengalihkan ke daftar dengan pesan berhasil', async () => {
    createMock.mockResolvedValue({
      ...existingJob,
      id: 9,
      title: 'Magang Data Analyst',
      category: { id: 2, name: 'Desain' },
    });

    const user = userEvent.setup();
    renderForm();

    await screen.findByLabelText('Judul Lowongan');
    expect(getMock).not.toHaveBeenCalled();
    expect(screen.getByRole('option', { name: 'Teknologi Informasi' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Desain' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simpan sebagai Draft' })).toBeInTheDocument();

    await fillRequiredFields(user);
    await user.type(screen.getByLabelText('Kuota (orang)'), '3');
    await user.type(screen.getByLabelText('Durasi (bulan)'), '4');
    await user.type(screen.getByLabelText('Persyaratan'), 'Menguasai SQL.');
    await user.click(screen.getByRole('button', { name: 'Simpan sebagai Draft' }));

    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith({
        title: 'Magang Data Analyst',
        description: 'Mengolah data penjualan.',
        requirements: 'Menguasai SQL.',
        category_id: 2,
        location: 'DKI Jakarta',
        quota: 3,
        duration_months: 4,
        deadline: '2027-01-15',
      })
    );
    expect(await screen.findByText('daftar lowongan saya')).toBeInTheDocument();
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      '/company/jobs|{"flash":"Lowongan \\"Magang Data Analyst\\" berhasil disimpan sebagai Draft."}'
    );
  });

  it('mengirim field opsional kosong sebagai null saat membuat lowongan', async () => {
    createMock.mockResolvedValue({
      ...existingJob,
      id: 10,
      requirements: null,
      quota: null,
      duration_months: null,
    });

    const user = userEvent.setup();
    renderForm();

    await screen.findByLabelText('Judul Lowongan');
    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Simpan sebagai Draft' }));

    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith(
        expect.objectContaining({
          requirements: null,
          quota: null,
          duration_months: null,
        })
      )
    );
  });

  it('memvalidasi field wajib tanpa memanggil API', async () => {
    const user = userEvent.setup();
    renderForm();

    await screen.findByLabelText('Judul Lowongan');
    await user.click(screen.getByRole('button', { name: 'Simpan sebagai Draft' }));

    expect(screen.getByText('Judul lowongan wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Kategori wajib dipilih.')).toBeInTheDocument();
    expect(screen.getByText('Lokasi wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Deskripsi lowongan wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Deadline wajib diisi.')).toBeInTheDocument();
    expect(createMock).not.toHaveBeenCalled();
  });

  it('memuat lowongan yang akan diedit dan menyimpan perubahannya', async () => {
    getMock.mockResolvedValue(existingJob);
    updateMock.mockResolvedValue({
      ...existingJob,
      title: 'Magang Backend Senior',
      location: 'DKI Jakarta',
      status: 'published',
    });

    const user = userEvent.setup();
    renderForm('/company/jobs/7/edit');

    expect(await screen.findByDisplayValue('Magang Backend Developer')).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledWith('7');
    expect(screen.getByLabelText('Kategori')).toHaveValue('1');
    expect(screen.getByLabelText('Kuota (orang)')).toHaveValue(2);
    expect(screen.getByLabelText('Durasi (bulan)')).toHaveValue(6);
    expect(screen.getByLabelText('Deadline')).toHaveValue('2026-12-31');
    expect(screen.getByLabelText('Persyaratan')).toHaveValue('Menguasai PHP dan SQL.');
    expect(screen.getByText(/Status saat ini/)).toHaveTextContent('draft');
    expect(screen.queryByText('published')).not.toBeInTheDocument();

    const title = screen.getByLabelText('Judul Lowongan');
    await user.clear(title);
    await user.type(title, 'Magang Backend Senior');
    const location = screen.getByLabelText('Lokasi');
    await user.clear(location);
    await user.type(location, 'DKI Jakarta');
    await user.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith('7', {
        title: 'Magang Backend Senior',
        description: 'Membangun API dan layanan backend.',
        requirements: 'Menguasai PHP dan SQL.',
        category_id: 1,
        location: 'DKI Jakarta',
        quota: 2,
        duration_months: 6,
        deadline: '2026-12-31',
      })
    );
    expect(await screen.findByText('daftar lowongan saya')).toBeInTheDocument();
    expect(screen.getByTestId('location-state')).toHaveTextContent(
      'Lowongan \\"Magang Backend Senior\\" berhasil diperbarui.'
    );
  });

  it('menampilkan galat validasi 422 dari server pada field terkait', async () => {
    createMock.mockRejectedValue(
      new ApiError(422, 'Data yang diberikan tidak valid.', {
        title: ['Judul lowongan sudah digunakan.'],
        deadline: ['Deadline harus berupa tanggal yang valid dengan format YYYY-MM-DD.'],
      })
    );

    const user = userEvent.setup();
    renderForm();

    await screen.findByLabelText('Judul Lowongan');
    await fillRequiredFields(user);
    await user.click(screen.getByRole('button', { name: 'Simpan sebagai Draft' }));

    expect(await screen.findByText('Judul lowongan sudah digunakan.')).toBeInTheDocument();
    expect(
      screen.getByText('Deadline harus berupa tanggal yang valid dengan format YYYY-MM-DD.')
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Data yang diberikan tidak valid.');
  });

  it('menampilkan galat saat lowongan yang diedit tidak ditemukan', async () => {
    getMock.mockRejectedValue(new ApiError(404, 'Lowongan tidak ditemukan.'));

    renderForm('/company/jobs/999/edit');

    expect(await screen.findByRole('alert')).toHaveTextContent('Lowongan tidak ditemukan.');
    expect(screen.getByRole('button', { name: 'Coba Lagi' })).toBeInTheDocument();
  });
});
