import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { Application, Job, StudentProfile, User } from '../../types/api';
import { JobDetailPage } from './JobDetailPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      jobs: { list: vi.fn(), get: vi.fn(), apply: vi.fn() },
      studentProfile: { get: vi.fn(), update: vi.fn() },
    },
  };
});

const authState = vi.hoisted(() => ({
  current: {
    user: null as User | null,
    status: 'ready' as 'loading' | 'ready',
    logout: async () => {},
  },
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => authState.current,
}));

const getJobMock = vi.mocked(api.jobs.get);
const applyMock = vi.mocked(api.jobs.apply);
const getProfileMock = vi.mocked(api.studentProfile.get);

const studentUser: User = {
  id: 11,
  name: 'Budi Santoso',
  email: 'budi@example.com',
  role: 'student',
};

const companyUser: User = {
  id: 12,
  name: 'HR Maju',
  email: 'hr@maju.test',
  role: 'company',
};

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

const completeProfile: StudentProfile = {
  education_level: 'sarjana',
  education_status: 'studying',
  institution: 'Universitas Indonesia',
  major: 'Teknik Informatika',
  student_number: '2106123456',
  current_term: 4,
  graduation_year: null,
  grade_average: 3.75,
  phone: null,
};

const job: Job = {
  id: 1,
  title: 'Magang Backend Developer',
  description: 'Membangun API dan mengelola basis data untuk aplikasi internal.',
  requirements: 'Menguasai PHP dan SQL.',
  location: 'Bandung',
  quota: 2,
  duration_months: 6,
  deadline: '2027-01-31',
  status: 'published',
  category: { id: 1, name: 'Teknologi Informasi' },
  company: { id: 5, name: 'PT Maju Bersama' },
};

const application: Application = {
  id: 10,
  job,
  status: 'submitted',
  applied_at: '2026-12-15T04:00:00.000000Z',
};

function LocationProbe() {
  const location = useLocation();

  return (
    <div data-testid="location-probe">
      {location.pathname}
      {location.search}|{JSON.stringify(location.state)}
    </div>
  );
}

function renderDetail(initialEntry = '/jobs/1') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/login" element={<LocationProbe />} />
        <Route path="/register" element={<LocationProbe />} />
        <Route path="/" element={<div>daftar lowongan</div>} />
        <Route path="/student/education" element={<div>profil pendidikan</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  getJobMock.mockReset();
  applyMock.mockReset();
  getProfileMock.mockReset();
  authState.current = { user: null, status: 'ready', logout: async () => {} };
  getJobMock.mockResolvedValue(job);
  getProfileMock.mockResolvedValue({ profile: completeProfile, isComplete: true });
  applyMock.mockResolvedValue(application);
});

describe('JobDetailPage', () => {
  it('menampilkan informasi lengkap lowongan untuk tamu', async () => {
    renderDetail();

    expect(
      await screen.findByRole('heading', { name: 'Magang Backend Developer', level: 1 })
    ).toBeInTheDocument();
    expect(screen.getAllByText('PT Maju Bersama').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Teknologi Informasi').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Bandung').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('31 Januari 2027').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('6 bulan')).toBeInTheDocument();
    expect(screen.getByText('2 orang')).toBeInTheDocument();
    expect(screen.getByText(job.description)).toBeInTheDocument();
    expect(screen.getByText('Menguasai PHP dan SQL.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lamar' })).toBeEnabled();
    expect(screen.getByText(/Melamar wajib login sebagai Student/)).toBeInTheDocument();
    expect(getProfileMock).not.toHaveBeenCalled();
  });

  it('menampilkan keadaan lowongan tidak ditemukan (404)', async () => {
    getJobMock.mockRejectedValue(new ApiError(404, 'Data atau halaman tidak ditemukan.'));

    renderDetail();

    expect(
      await screen.findByRole('heading', { name: 'Lowongan Tidak Ditemukan' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Lowongan tidak ditemukan atau sudah tidak aktif.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Kembali ke Daftar Lowongan/ })
    ).toHaveAttribute('href', '/');
    expect(screen.queryByRole('button', { name: 'Coba Lagi' })).not.toBeInTheDocument();
  });

  it('menampilkan galat muat lalu dapat mencoba lagi', async () => {
    getJobMock
      .mockRejectedValueOnce(new ApiError(500, 'Terjadi galat pada server. Silakan coba lagi.'))
      .mockResolvedValueOnce(job);
    const user = userEvent.setup();

    renderDetail();

    expect(
      await screen.findByText('Terjadi galat pada server. Silakan coba lagi.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Coba Lagi' }));

    expect(
      await screen.findByRole('heading', { name: 'Magang Backend Developer', level: 1 })
    ).toBeInTheDocument();
    expect(getJobMock).toHaveBeenCalledTimes(2);
  });

  it('tamu menekan Lamar melihat ajakan Login/Register dan diarahkan ke Register dengan tujuan lowongan', async () => {
    const user = userEvent.setup();
    renderDetail();

    await screen.findByRole('heading', { name: 'Magang Backend Developer', level: 1 });
    await user.click(screen.getByRole('button', { name: 'Lamar' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Masuk untuk Melamar')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Login' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Register' }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent(
        '/register|{"from":"/jobs/1?apply=1"}'
      );
    });
  });

  it('Student dengan profil pendidikan belum lengkap diarahkan ke halaman profil pendidikan', async () => {
    authState.current = { user: studentUser, status: 'ready', logout: async () => {} };
    getProfileMock.mockResolvedValue({ profile: emptyProfile, isComplete: false });

    renderDetail('/jobs/1?apply=1');

    expect(await screen.findByRole('heading', { name: 'Formulir Lamaran' })).toBeInTheDocument();
    expect(
      await screen.findByText(/Profil pendidikan Anda belum lengkap/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Lengkapi Profil Pendidikan' })
    ).toHaveAttribute('href', '/student/education');
    expect(screen.queryByLabelText(/Berkas CV/)).not.toBeInTheDocument();
    expect(applyMock).not.toHaveBeenCalled();
  });

  it('Student klik Lamar pada detail membuka formulir lamaran', async () => {
    authState.current = { user: studentUser, status: 'ready', logout: async () => {} };
    const user = userEvent.setup();

    renderDetail();

    await screen.findByRole('heading', { name: 'Magang Backend Developer', level: 1 });
    expect(screen.queryByRole('heading', { name: 'Formulir Lamaran' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lamar' }));

    expect(await screen.findByRole('heading', { name: 'Formulir Lamaran' })).toBeInTheDocument();
    expect(await screen.findByLabelText(/Berkas CV/)).toBeInTheDocument();
  });

  it('Student dengan profil lengkap dapat mengirim lamaran PDF dan melihat status Submitted', async () => {
    authState.current = { user: studentUser, status: 'ready', logout: async () => {} };
    const user = userEvent.setup();

    renderDetail('/jobs/1?apply=1');

    expect(await screen.findByRole('heading', { name: 'Formulir Lamaran' })).toBeInTheDocument();
    const input = await screen.findByLabelText(/Berkas CV/);

    await user.click(screen.getByRole('button', { name: 'Kirim Lamaran' }));
    expect(await screen.findByText('Berkas CV wajib dipilih.')).toBeInTheDocument();
    expect(applyMock).not.toHaveBeenCalled();

    const file = new File(['%PDF-1.4 isi cv'], 'cv-budi.pdf', { type: 'application/pdf' });
    await user.upload(input, file);
    expect(screen.getByText(/Berkas dipilih: cv-budi\.pdf/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Kirim Lamaran' }));

    await waitFor(() => {
      expect(applyMock).toHaveBeenCalledWith(1, file);
    });
    expect(await screen.findByText(/Lamaran berhasil dikirim/)).toBeInTheDocument();
    expect(screen.getByText(/Status lamaran: Submitted/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lamaran Terkirim' })).toBeDisabled();
  });

  it('menolak berkas bukan PDF dan berkas lebih dari 2 MB tanpa memanggil API', async () => {
    authState.current = { user: studentUser, status: 'ready', logout: async () => {} };
    const user = userEvent.setup();

    renderDetail('/jobs/1?apply=1');

    const input = await screen.findByLabelText(/Berkas CV/);

    fireEvent.change(input, {
      target: { files: [new File(['bukan pdf'], 'cv.txt', { type: 'text/plain' })] },
    });
    expect(await screen.findByText('Berkas CV harus berupa PDF.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Kirim Lamaran' }));
    expect(applyMock).not.toHaveBeenCalled();

    const oversized = new File(
      [new Uint8Array(2 * 1024 * 1024 + 1)],
      'cv-besar.pdf',
      { type: 'application/pdf' }
    );
    fireEvent.change(input, { target: { files: [oversized] } });
    expect(await screen.findByText('Ukuran berkas CV maksimal 2 MB.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Kirim Lamaran' }));
    expect(applyMock).not.toHaveBeenCalled();
  });

  it('menampilkan galat validasi 422 dari server pada berkas CV', async () => {
    authState.current = { user: studentUser, status: 'ready', logout: async () => {} };
    applyMock.mockRejectedValue(
      new ApiError(422, 'Berkas CV tidak valid.', {
        cv: ['Berkas CV harus berupa PDF.'],
      })
    );
    const user = userEvent.setup();

    renderDetail('/jobs/1?apply=1');

    const input = await screen.findByLabelText(/Berkas CV/);
    const file = new File(['%PDF-1.4 isi cv'], 'cv-budi.pdf', { type: 'application/pdf' });
    await user.upload(input, file);
    await user.click(screen.getByRole('button', { name: 'Kirim Lamaran' }));

    expect(await screen.findByText('Berkas CV tidak valid.')).toBeInTheDocument();
    expect(screen.getByText('Berkas CV harus berupa PDF.')).toBeInTheDocument();
  });

  it('menampilkan pesan 409 bila lamaran ganda atau lowongan tidak tersedia', async () => {
    authState.current = { user: studentUser, status: 'ready', logout: async () => {} };
    applyMock.mockRejectedValue(new ApiError(409, 'Anda sudah pernah melamar lowongan ini.'));
    const user = userEvent.setup();

    renderDetail('/jobs/1?apply=1');

    const input = await screen.findByLabelText(/Berkas CV/);
    const file = new File(['%PDF-1.4 isi cv'], 'cv-budi.pdf', { type: 'application/pdf' });
    await user.upload(input, file);
    await user.click(screen.getByRole('button', { name: 'Kirim Lamaran' }));

    expect(
      await screen.findByText('Anda sudah pernah melamar lowongan ini.')
    ).toBeInTheDocument();
  });

  it('pengguna Company hanya mendapat pemberitahuan bahwa melamar khusus Student', async () => {
    authState.current = { user: companyUser, status: 'ready', logout: async () => {} };
    const user = userEvent.setup();

    renderDetail();

    await screen.findByRole('heading', { name: 'Magang Backend Developer', level: 1 });
    expect(getProfileMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Lamar' }));

    expect(
      await screen.findByText('Hanya akun Student yang dapat mengirim lamaran.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Formulir Lamaran' })).not.toBeInTheDocument();
  });
});
