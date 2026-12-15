import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { CompanyProfile } from '../../types/api';
import { CompanyProfilePage } from './CompanyProfilePage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      companyProfile: {
        get: vi.fn(),
        update: vi.fn(),
        submitVerification: vi.fn(),
      },
    },
  };
});

const getMock = vi.mocked(api.companyProfile.get);
const updateMock = vi.mocked(api.companyProfile.update);
const submitMock = vi.mocked(api.companyProfile.submitVerification);

const completeCompany: CompanyProfile = {
  id: 1,
  name: 'PT Maju Bersama',
  description: 'Perusahaan pengembang perangkat lunak.',
  address: 'Jl. Sudirman No. 1, Jakarta',
  website: 'https://majubersama.test',
  status: 'pending',
  rejection_reason: null,
  submitted_at: null,
  is_profile_complete: true,
};

const incompleteCompany: CompanyProfile = {
  ...completeCompany,
  description: null,
  address: null,
  website: null,
  is_profile_complete: false,
};

beforeEach(() => {
  getMock.mockReset();
  updateMock.mockReset();
  submitMock.mockReset();
  getMock.mockResolvedValue(completeCompany);
});

describe('CompanyProfilePage', () => {
  it('memuat profil perusahaan berstatus Pending yang siap diajukan', async () => {
    render(<CompanyProfilePage />);

    expect(await screen.findByLabelText('Nama Perusahaan')).toHaveValue('PT Maju Bersama');
    expect(screen.getByLabelText('Deskripsi Perusahaan')).toHaveValue(
      'Perusahaan pengembang perangkat lunak.'
    );
    expect(screen.getByLabelText('Alamat Perusahaan')).toHaveValue('Jl. Sudirman No. 1, Jakarta');
    expect(screen.getByLabelText('Situs Web')).toHaveValue('https://majubersama.test');
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getAllByText('(sudah diisi)')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Ajukan Verifikasi' })).toBeEnabled();
    expect(getMock).toHaveBeenCalledTimes(1);
  });

  it('menyimpan profil perusahaan dan memperbarui kelengkapan', async () => {
    getMock.mockResolvedValue(incompleteCompany);
    updateMock.mockResolvedValue({
      ...completeCompany,
      description: 'Perusahaan teknologi informasi.',
      address: 'Jl. Merdeka No. 10, Bandung',
      website: 'https://majubersama.test',
    });

    const user = userEvent.setup();
    render(<CompanyProfilePage />);

    await screen.findByLabelText('Nama Perusahaan');
    expect(screen.getByRole('button', { name: 'Ajukan Verifikasi' })).toBeDisabled();
    expect(
      screen.getByText(
        'Lengkapi dan simpan nama, deskripsi, serta alamat perusahaan terlebih dahulu.'
      )
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Deskripsi Perusahaan'), 'Perusahaan teknologi informasi.');
    await user.type(screen.getByLabelText('Alamat Perusahaan'), 'Jl. Merdeka No. 10, Bandung');
    await user.type(screen.getByLabelText('Situs Web'), 'https://majubersama.test');
    await user.click(screen.getByRole('button', { name: 'Simpan Profil' }));

    expect(await screen.findByText('Profil perusahaan berhasil disimpan.')).toBeInTheDocument();
    expect(updateMock).toHaveBeenCalledWith({
      name: 'PT Maju Bersama',
      description: 'Perusahaan teknologi informasi.',
      address: 'Jl. Merdeka No. 10, Bandung',
      website: 'https://majubersama.test',
    });
    expect(screen.getAllByText('(sudah diisi)')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Ajukan Verifikasi' })).toBeEnabled();
  });

  it('mengajukan verifikasi berhasil dan memperbarui status menjadi menunggu peninjauan', async () => {
    submitMock.mockResolvedValue({
      ...completeCompany,
      submitted_at: '2026-12-15T03:00:00.000000Z',
    });

    const user = userEvent.setup();
    render(<CompanyProfilePage />);

    await screen.findByLabelText('Nama Perusahaan');
    await user.click(screen.getByRole('button', { name: 'Ajukan Verifikasi' }));

    expect(
      await screen.findByText(
        'Pengajuan verifikasi berhasil dikirim dan sedang menunggu peninjauan Admin.'
      )
    ).toBeInTheDocument();
    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Menunggu Peninjauan' })).toBeDisabled();
    expect(screen.getByText(/Pengajuan verifikasi dikirim pada/)).toBeInTheDocument();
    expect(
      screen.getByText('Pengajuan sedang menunggu peninjauan Admin.')
    ).toBeInTheDocument();
  });

  it('menampilkan alasan penolakan dan mengizinkan pengajuan ulang', async () => {
    getMock.mockResolvedValue({
      ...completeCompany,
      status: 'rejected',
      rejection_reason: 'Alamat perusahaan kurang lengkap.',
      submitted_at: '2026-12-01T02:00:00.000000Z',
    });
    submitMock.mockResolvedValue({
      ...completeCompany,
      status: 'pending',
      rejection_reason: null,
      submitted_at: '2026-12-15T03:00:00.000000Z',
    });

    const user = userEvent.setup();
    render(<CompanyProfilePage />);

    await screen.findByText('Rejected');
    expect(screen.getByText('Alasan penolakan')).toBeInTheDocument();
    expect(screen.getByText('Alamat perusahaan kurang lengkap.')).toBeInTheDocument();

    const resubmit = screen.getByRole('button', { name: 'Ajukan Ulang Verifikasi' });
    expect(resubmit).toBeEnabled();

    await user.click(resubmit);

    expect(
      await screen.findByText(
        'Pengajuan verifikasi berhasil dikirim dan sedang menunggu peninjauan Admin.'
      )
    ).toBeInTheDocument();
    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.queryByText('Alasan penolakan')).not.toBeInTheDocument();
  });

  it('menonaktifkan pengajuan verifikasi untuk perusahaan yang sudah Approved', async () => {
    getMock.mockResolvedValue({
      ...completeCompany,
      status: 'approved',
      submitted_at: '2026-12-01T02:00:00.000000Z',
    });

    render(<CompanyProfilePage />);

    expect(await screen.findByText('Approved')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sudah Terverifikasi' })).toBeDisabled();
    expect(
      screen.getByText('Perusahaan sudah terverifikasi; perubahan profil tidak memerlukan verifikasi ulang.')
    ).toBeInTheDocument();
  });

  it('menonaktifkan tombol verifikasi saat ada perubahan yang belum disimpan', async () => {
    updateMock.mockResolvedValue({
      ...completeCompany,
      name: 'PT Maju Jaya',
    });

    const user = userEvent.setup();
    render(<CompanyProfilePage />);

    const nameInput = await screen.findByLabelText('Nama Perusahaan');
    await user.clear(nameInput);
    await user.type(nameInput, 'PT Maju Jaya');

    expect(screen.getByRole('button', { name: 'Ajukan Verifikasi' })).toBeDisabled();
    expect(
      screen.getByText('Simpan perubahan terlebih dahulu sebelum mengajukan verifikasi.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Simpan Profil' }));

    expect(await screen.findByText('Profil perusahaan berhasil disimpan.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajukan Verifikasi' })).toBeEnabled();
  });

  it('menolak website tidak valid tanpa memanggil API', async () => {
    const user = userEvent.setup();
    render(<CompanyProfilePage />);

    const website = await screen.findByLabelText('Situs Web');
    await user.clear(website);
    await user.type(website, 'bukan-url');
    await user.click(screen.getByRole('button', { name: 'Simpan Profil' }));

    expect(
      screen.getByText('Format situs web tidak valid (contoh: https://perusahaan.com).')
    ).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('menampilkan galat validasi 422 dari server saat menyimpan', async () => {
    updateMock.mockRejectedValue(
      new ApiError(422, 'Nama perusahaan sudah digunakan.', {
        name: ['Nama perusahaan sudah digunakan.'],
      })
    );

    const user = userEvent.setup();
    render(<CompanyProfilePage />);

    const nameInput = await screen.findByLabelText('Nama Perusahaan');
    await user.clear(nameInput);
    await user.type(nameInput, 'PT Lain');
    await user.click(screen.getByRole('button', { name: 'Simpan Profil' }));

    const messages = await screen.findAllByText('Nama perusahaan sudah digunakan.');
    expect(messages.length).toBeGreaterThanOrEqual(1);
  });

  it('menampilkan galat 409 dari server saat pengajuan verifikasi ditolak', async () => {
    submitMock.mockRejectedValue(
      new ApiError(409, 'Pengajuan verifikasi sedang menunggu peninjauan Admin.')
    );

    const user = userEvent.setup();
    render(<CompanyProfilePage />);

    await screen.findByLabelText('Nama Perusahaan');
    await user.click(screen.getByRole('button', { name: 'Ajukan Verifikasi' }));

    expect(
      await screen.findByText('Pengajuan verifikasi sedang menunggu peninjauan Admin.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajukan Verifikasi' })).toBeEnabled();
  });
});
