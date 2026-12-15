import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { StudentProfile, StudentProfileResponse } from '../../types/api';
import { StudentEducationPage } from './StudentEducationPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      studentProfile: {
        get: vi.fn(),
        update: vi.fn(),
      },
    },
  };
});

const getMock = vi.mocked(api.studentProfile.get);
const updateMock = vi.mocked(api.studentProfile.update);

const emptyProfile: StudentProfile = {
  education_level: null,
  education_status: null,
  institution: null,
  major: null,
  student_number: null,
  current_term: null,
  graduation_year: null,
  grade_average: null,
  phone: null,
};

function response(
  profile: Partial<StudentProfile>,
  isComplete: boolean
): StudentProfileResponse {
  return { profile: { ...emptyProfile, ...profile }, isComplete };
}

beforeEach(() => {
  getMock.mockReset();
  updateMock.mockReset();
  getMock.mockResolvedValue(response({}, false));
});

describe('StudentEducationPage', () => {
  it('memuat profil kosong dan menampilkan status belum lengkap', async () => {
    render(<StudentEducationPage />);

    expect(await screen.findByText('Profil belum lengkap')).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Jenjang Pendidikan')).toHaveValue('');
    expect(screen.getByLabelText('Status Pendidikan')).toHaveValue('');
  });

  it('menampilkan isian profil yang sudah tersimpan', async () => {
    getMock.mockResolvedValue(
      response(
        {
          education_level: 'sarjana',
          education_status: 'studying',
          institution: 'Universitas Indonesia',
          major: 'Teknik Informatika',
          student_number: '2106123456',
          current_term: 6,
          grade_average: 3.75,
          phone: '081234567890',
        },
        true
      )
    );

    render(<StudentEducationPage />);

    expect(await screen.findByLabelText('Jenjang Pendidikan')).toHaveValue('sarjana');
    expect(screen.getByLabelText('Status Pendidikan')).toHaveValue('studying');
    expect(screen.getByLabelText('Perguruan Tinggi')).toHaveValue('Universitas Indonesia');
    expect(screen.getByLabelText('Program Studi')).toHaveValue('Teknik Informatika');
    expect(screen.getByLabelText('Semester')).toHaveValue(6);
    expect(screen.getByLabelText('IPK')).toHaveValue('3.75');
    expect(screen.getByLabelText('Nomor Induk')).toHaveValue('2106123456');
    expect(screen.getByText('Profil lengkap')).toBeInTheDocument();
  });

  it('mengubah label dan isian mengikuti jenjang yang dipilih', async () => {
    const user = userEvent.setup();
    render(<StudentEducationPage />);

    const level = await screen.findByLabelText('Jenjang Pendidikan');
    const status = screen.getByLabelText('Status Pendidikan');

    await user.selectOptions(level, 'sma');
    expect(screen.getByLabelText('Sekolah')).toBeInTheDocument();
    expect(screen.getByLabelText('Jurusan')).toBeInTheDocument();

    await user.selectOptions(status, 'studying');
    expect(screen.getByLabelText('Kelas')).toBeInTheDocument();
    expect(
      screen.getByText('Kelas 10 sampai 12 untuk jenjang SMA/MA.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nilai Rata-rata Rapor')).toBeInTheDocument();
    expect(screen.queryByLabelText('Tahun Lulus')).not.toBeInTheDocument();

    await user.selectOptions(level, 'diploma');
    expect(screen.getByLabelText('Perguruan Tinggi')).toBeInTheDocument();
    expect(screen.getByLabelText('Program Studi')).toBeInTheDocument();
    expect(screen.getByLabelText('Semester')).toBeInTheDocument();
    expect(screen.getByLabelText('IPK')).toBeInTheDocument();
    expect(
      screen.getByText('Semester 1 sampai 8 untuk jenjang Diploma (D1–D4).')
    ).toBeInTheDocument();
  });

  it('menampilkan tahun lulus saat status sudah lulus dan menyembunyikan periode berjalan', async () => {
    const user = userEvent.setup();
    render(<StudentEducationPage />);

    const status = await screen.findByLabelText('Status Pendidikan');
    await user.selectOptions(status, 'graduated');

    expect(screen.getByLabelText('Tahun Lulus')).toBeInTheDocument();
    expect(screen.queryByLabelText('Semester')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Kelas')).not.toBeInTheDocument();
  });

  it('menolak submit kosong tanpa memanggil API', async () => {
    const user = userEvent.setup();
    render(<StudentEducationPage />);

    await user.click(
      await screen.findByRole('button', { name: 'Simpan Profil Pendidikan' })
    );

    expect(screen.getByText('Jenjang pendidikan wajib dipilih.')).toBeInTheDocument();
    expect(screen.getByText('Status pendidikan wajib dipilih.')).toBeInTheDocument();
    expect(screen.getByText('Institusi wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Jurusan atau program studi wajib diisi.')).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('menolak periode berjalan di luar rentang jenjang', async () => {
    const user = userEvent.setup();
    render(<StudentEducationPage />);

    await user.selectOptions(await screen.findByLabelText('Jenjang Pendidikan'), 'sma');
    await user.selectOptions(screen.getByLabelText('Status Pendidikan'), 'studying');
    await user.type(screen.getByLabelText('Sekolah'), 'SMA Negeri 1 Bandung');
    await user.type(screen.getByLabelText('Jurusan'), 'IPA');
    await user.type(screen.getByLabelText('Kelas'), '13');
    await user.click(screen.getByRole('button', { name: 'Simpan Profil Pendidikan' }));

    expect(
      screen.getByText('Kelas harus antara 10 sampai 12 untuk jenjang yang dipilih.')
    ).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('menolak tahun lulus lebih dari tahun berjalan', async () => {
    const user = userEvent.setup();
    render(<StudentEducationPage />);

    await user.selectOptions(await screen.findByLabelText('Jenjang Pendidikan'), 'sarjana');
    await user.selectOptions(screen.getByLabelText('Status Pendidikan'), 'graduated');
    await user.type(screen.getByLabelText('Perguruan Tinggi'), 'Universitas Indonesia');
    await user.type(screen.getByLabelText('Program Studi'), 'Sistem Informasi');
    await user.type(screen.getByLabelText('Tahun Lulus'), String(new Date().getFullYear() + 1));
    await user.click(screen.getByRole('button', { name: 'Simpan Profil Pendidikan' }));

    expect(
      screen.getByText('Tahun lulus harus 4 digit dan tidak melebihi tahun berjalan.')
    ).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it('menyimpan profil sedang menempuh dengan payload sesuai dan menampilkan sukses', async () => {
    updateMock.mockResolvedValue(
      response(
        {
          education_level: 'sarjana',
          education_status: 'studying',
          institution: 'Universitas Indonesia',
          major: 'Teknik Informatika',
          student_number: '2106123456',
          current_term: 4,
          grade_average: 3.75,
          phone: '081234567890',
        },
        true
      )
    );

    const user = userEvent.setup();
    render(<StudentEducationPage />);

    await user.selectOptions(await screen.findByLabelText('Jenjang Pendidikan'), 'sarjana');
    await user.selectOptions(screen.getByLabelText('Status Pendidikan'), 'studying');
    await user.type(screen.getByLabelText('Perguruan Tinggi'), 'Universitas Indonesia');
    await user.type(screen.getByLabelText('Program Studi'), 'Teknik Informatika');
    await user.type(screen.getByLabelText('Semester'), '4');
    await user.type(screen.getByLabelText('IPK'), '3,75');
    await user.type(screen.getByLabelText('Nomor Induk'), '2106123456');
    await user.type(screen.getByLabelText('Nomor Telepon'), '081234567890');
    await user.click(screen.getByRole('button', { name: 'Simpan Profil Pendidikan' }));

    expect(
      await screen.findByText(/Profil pendidikan berhasil disimpan\./)
    ).toBeInTheDocument();
    expect(screen.getByText('Profil lengkap')).toBeInTheDocument();
    expect(updateMock).toHaveBeenCalledWith({
      education_level: 'sarjana',
      education_status: 'studying',
      institution: 'Universitas Indonesia',
      major: 'Teknik Informatika',
      student_number: '2106123456',
      current_term: 4,
      graduation_year: null,
      grade_average: 3.75,
      phone: '081234567890',
    });
  });

  it('mengirim tahun lulus dan mengosongkan periode berjalan untuk status sudah lulus', async () => {
    updateMock.mockResolvedValue(
      response(
        {
          education_level: 'diploma',
          education_status: 'graduated',
          institution: 'Politeknik Negeri Bandung',
          major: 'Teknik Informatika',
          graduation_year: 2025,
          grade_average: 3.5,
        },
        true
      )
    );

    const user = userEvent.setup();
    render(<StudentEducationPage />);

    await user.selectOptions(await screen.findByLabelText('Jenjang Pendidikan'), 'diploma');
    await user.selectOptions(screen.getByLabelText('Status Pendidikan'), 'graduated');
    await user.type(screen.getByLabelText('Perguruan Tinggi'), 'Politeknik Negeri Bandung');
    await user.type(screen.getByLabelText('Program Studi'), 'Teknik Informatika');
    await user.type(screen.getByLabelText('Tahun Lulus'), '2025');
    await user.type(screen.getByLabelText('IPK'), '3.5');
    await user.click(screen.getByRole('button', { name: 'Simpan Profil Pendidikan' }));

    expect(await screen.findByText(/Profil pendidikan berhasil disimpan\./)).toBeInTheDocument();
    expect(updateMock).toHaveBeenCalledWith({
      education_level: 'diploma',
      education_status: 'graduated',
      institution: 'Politeknik Negeri Bandung',
      major: 'Teknik Informatika',
      student_number: null,
      current_term: null,
      graduation_year: 2025,
      grade_average: 3.5,
      phone: null,
    });
  });

  it('menampilkan galat validasi 422 dari server per field', async () => {
    updateMock.mockRejectedValue(
      new ApiError(422, 'Jurusan tidak valid untuk jenjang yang dipilih.', {
        major: ['Jurusan tidak valid untuk jenjang yang dipilih.'],
      })
    );

    const user = userEvent.setup();
    render(<StudentEducationPage />);

    await user.selectOptions(await screen.findByLabelText('Jenjang Pendidikan'), 'sarjana');
    await user.selectOptions(screen.getByLabelText('Status Pendidikan'), 'studying');
    await user.type(screen.getByLabelText('Perguruan Tinggi'), 'Universitas Indonesia');
    await user.type(screen.getByLabelText('Program Studi'), 'Teknik Informatika');
    await user.type(screen.getByLabelText('Semester'), '4');
    await user.click(screen.getByRole('button', { name: 'Simpan Profil Pendidikan' }));

    const messages = await screen.findAllByText('Jurusan tidak valid untuk jenjang yang dipilih.');
    expect(messages.length).toBeGreaterThanOrEqual(1);
  });

  it('menampilkan galat muat lalu dapat mencoba lagi', async () => {
    getMock
      .mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server. Silakan coba lagi.'))
      .mockResolvedValueOnce(response({}, false));

    const user = userEvent.setup();
    render(<StudentEducationPage />);

    expect(
      await screen.findByText('Terjadi galat pada server. Silakan coba lagi.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(await screen.findByText('Profil belum lengkap')).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledTimes(2);
  });
});
