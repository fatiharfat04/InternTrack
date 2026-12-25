import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api } from '../../lib/api';
import type { CompanyApplicationDetail, Interview, Job } from '../../types/api';
import { CompanyApplicantDetailPage } from './CompanyApplicantDetailPage';

vi.mock('../../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api')>();

  return {
    ...actual,
    api: {
      ...actual.api,
      companyApplicants: {
        ...actual.api.companyApplicants,
        get: vi.fn(),
        updateStatus: vi.fn(),
      },
      companyInterviews: {
        create: vi.fn(),
        update: vi.fn(),
      },
    },
  };
});

const getMock = vi.mocked(api.companyApplicants.get);
const updateStatusMock = vi.mocked(api.companyApplicants.updateStatus);
const createInterviewMock = vi.mocked(api.companyInterviews.create);
const updateInterviewMock = vi.mocked(api.companyInterviews.update);

const job: Job = {
  id: 5,
  title: 'Magang Backend Developer',
  description: 'Membangun API dan layanan backend.',
  requirements: 'Menguasai PHP dan SQL.',
  location: 'Bandung',
  quota: 2,
  duration_months: 6,
  deadline: '2027-01-31',
  status: 'published',
  category: { id: 3, name: 'Teknologi Informasi' },
  company: { id: 5, name: 'PT Maju Bersama' },
};

const baseDetail: CompanyApplicationDetail = {
  id: 11,
  job,
  status: 'shortlisted',
  applied_at: '2026-12-15T04:00:00.000000Z',
  profile: {
    name: 'Budi Santoso',
    education_level: 'sarjana',
    education_status: 'studying',
    institution: 'Universitas Indonesia',
    major: 'Teknik Informatika',
    student_number: '2106123456',
    current_term: 6,
    graduation_year: null,
    grade_average: 3.75,
    phone: '08123456789',
  },
  histories: [
    {
      id: 1,
      old_status: null,
      new_status: 'submitted',
      changed_at: '2026-12-15T04:00:00.000000Z',
      note: null,
    },
    {
      id: 2,
      old_status: 'submitted',
      new_status: 'shortlisted',
      changed_at: '2026-12-16T04:00:00.000000Z',
      note: 'Lolos seleksi berkas.',
    },
  ],
  interviews: [],
};

const interview: Interview = {
  id: 21,
  scheduled_at: '2026-12-25T03:00:00.000000Z',
  location: 'Kantor Pusat — Ruang Rapat 1',
  notes: 'Bawa portofolio.',
  application: {
    id: 11,
    job,
    status: 'interview',
    applied_at: '2026-12-15T04:00:00.000000Z',
  },
};

const interviewDetail: CompanyApplicationDetail = {
  ...baseDetail,
  status: 'interview',
  histories: [
    ...baseDetail.histories,
    {
      id: 3,
      old_status: 'shortlisted',
      new_status: 'interview',
      changed_at: '2026-12-17T02:00:00.000000Z',
      note: null,
    },
  ],
  interviews: [interview],
};

function renderPage(id = '11', search = '') {
  return render(
    <MemoryRouter initialEntries={[`/company/applicants/${id}${search}`]}>
      <Routes>
        <Route path="/company/applicants/:id" element={<CompanyApplicantDetailPage />} />
        <Route path="/company/jobs/:jobId/applicants" element={<div>daftar pelamar</div>} />
        <Route path="/company/applicants" element={<div>pilih lowongan</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  getMock.mockReset();
  updateStatusMock.mockReset();
  createInterviewMock.mockReset();
  updateInterviewMock.mockReset();
  getMock.mockResolvedValue(baseDetail);
});

describe('CompanyApplicantDetailPage', () => {
  it('menampilkan profil pendidikan, tautan CV privat, riwayat, dan form wawancara untuk Shortlisted', async () => {
    renderPage();

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledWith('11');
    expect(screen.getByText('Universitas Indonesia')).toBeInTheDocument();
    expect(screen.getByText('Teknik Informatika')).toBeInTheDocument();
    expect(screen.getByText('2106123456')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('3,75')).toBeInTheDocument();
    expect(screen.getByText('08123456789')).toBeInTheDocument();

    const cvLink = screen.getByRole('link', { name: /Unduh CV/ });
    expect(cvLink).toHaveAttribute('href', '/api/applications/11/cv');

    expect(screen.getByText('Lamaran dikirim (Submitted)')).toBeInTheDocument();
    expect(screen.getByText('Submitted → Shortlisted')).toBeInTheDocument();
    expect(screen.getByText('Catatan: Lolos seleksi berkas.')).toBeInTheDocument();

    const statusSelect = screen.getByLabelText('Status Seleksi Baru');
    expect(within(statusSelect).getByRole('option', { name: 'Interview' })).toBeInTheDocument();
    expect(within(statusSelect).getByRole('option', { name: 'Rejected' })).toBeInTheDocument();
    expect(
      within(statusSelect).queryByRole('option', { name: 'Accepted' })
    ).not.toBeInTheDocument();

    const form = screen.getByRole('form', { name: 'Form jadwal wawancara' });
    expect(within(form).getByRole('heading', { name: 'Jadwalkan Wawancara' })).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Simpan Jadwal' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Ubah Jadwal' })).not.toBeInTheDocument();
    expect(screen.queryByText('Shortlisted → Interview')).not.toBeInTheDocument();
  });

  it('memperbarui status seleksi lalu memuat ulang detail pelamar', async () => {
    getMock.mockReset();
    getMock.mockResolvedValueOnce({
      ...baseDetail,
      status: 'submitted',
      histories: [baseDetail.histories[0]],
    });
    getMock.mockResolvedValueOnce({ ...baseDetail, status: 'reviewing' });
    updateStatusMock.mockResolvedValue({
      id: 11,
      job,
      status: 'reviewing',
      applied_at: baseDetail.applied_at,
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');
    await user.selectOptions(screen.getByLabelText('Status Seleksi Baru'), 'reviewing');
    await user.click(screen.getByRole('button', { name: 'Simpan Status' }));

    expect(updateStatusMock).toHaveBeenCalledWith(11, 'reviewing');
    expect(
      await screen.findByText('Status lamaran berhasil diperbarui menjadi Reviewing.')
    ).toBeInTheDocument();
    await waitFor(() => expect(getMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('option', { name: 'Shortlisted' })).toBeInTheDocument();
  });

  it('menampilkan pesan konflik 409 saat transisi status ditolak server', async () => {
    getMock.mockResolvedValue({ ...baseDetail, status: 'submitted', histories: [baseDetail.histories[0]] });
    updateStatusMock.mockRejectedValue(
      new ApiError(409, 'Transisi status lamaran tidak diizinkan.')
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');
    await user.selectOptions(screen.getByLabelText('Status Seleksi Baru'), 'reviewing');
    await user.click(screen.getByRole('button', { name: 'Simpan Status' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Transisi status lamaran tidak diizinkan.'
    );
    expect(getMock).toHaveBeenCalledTimes(1);
  });

  it('menjadwalkan wawancara untuk Shortlisted dan mengirim waktu dalam UTC', async () => {
    getMock.mockReset();
    getMock.mockResolvedValueOnce(baseDetail);
    getMock.mockResolvedValueOnce(interviewDetail);
    createInterviewMock.mockResolvedValue(interview);

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');

    fireEvent.change(screen.getByLabelText('Waktu Wawancara (WIB)'), {
      target: { value: '2026-12-25T10:00' },
    });
    await user.type(screen.getByLabelText('Lokasi atau Tautan'), 'Kantor Pusat — Ruang Rapat 1');
    await user.type(screen.getByLabelText('Catatan (Opsional)'), 'Bawa portofolio.');
    await user.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    expect(createInterviewMock).toHaveBeenCalledWith(11, {
      scheduled_at: '2026-12-25T03:00:00.000Z',
      location: 'Kantor Pusat — Ruang Rapat 1',
      notes: 'Bawa portofolio.',
    });
    expect(
      await screen.findByText(
        'Jadwal wawancara berhasil disimpan dan status lamaran menjadi Interview.'
      )
    ).toBeInTheDocument();
    expect(await screen.findByText('Shortlisted → Interview')).toBeInTheDocument();
    expect(screen.getByText('Kantor Pusat — Ruang Rapat 1')).toBeInTheDocument();
    expect(screen.getByText('Bawa portofolio.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ubah Jadwal' })).toBeEnabled();
    expect(screen.queryByRole('form', { name: 'Form jadwal wawancara' })).not.toBeInTheDocument();
  });

  it('membuka formulir tambah jadwal untuk Interview saat dibuka lewat pintasan jadwalkan', async () => {
    getMock.mockResolvedValue(interviewDetail);

    renderPage('11', '?schedule=1');

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    const form = screen.getByRole('form', { name: 'Form jadwal wawancara' });
    expect(
      within(form).getByRole('heading', { name: 'Tambah Jadwal Wawancara' })
    ).toBeInTheDocument();
    expect(screen.getByText('Kantor Pusat — Ruang Rapat 1')).toBeInTheDocument();
  });

  it('tidak membuka formulir jadwal lewat pintasan untuk lamaran berstatus akhir', async () => {
    getMock.mockResolvedValue({
      ...baseDetail,
      status: 'rejected',
      histories: [
        ...baseDetail.histories,
        {
          id: 3,
          old_status: 'shortlisted',
          new_status: 'rejected',
          changed_at: '2026-12-17T02:00:00.000000Z',
          note: null,
        },
      ],
    });

    renderPage('11', '?schedule=1');

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Form jadwal wawancara' })).not.toBeInTheDocument();
  });

  it('mengubah jadwal wawancara saat status Interview dengan nilai awal WIB', async () => {
    getMock.mockReset();
    getMock.mockResolvedValueOnce(interviewDetail);
    getMock.mockResolvedValueOnce({
      ...interviewDetail,
      interviews: [{ ...interview, location: 'Ruang Rapat 2', notes: null }],
    });
    updateInterviewMock.mockResolvedValue({
      ...interview,
      location: 'Ruang Rapat 2',
      notes: null,
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');
    expect(screen.queryByRole('form', { name: 'Form jadwal wawancara' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ubah Jadwal' }));

    expect(screen.getByLabelText('Waktu Wawancara (WIB)')).toHaveValue('2026-12-25T10:00');
    expect(screen.getByLabelText('Lokasi atau Tautan')).toHaveValue('Kantor Pusat — Ruang Rapat 1');
    expect(screen.getByLabelText('Catatan (Opsional)')).toHaveValue('Bawa portofolio.');

    await user.clear(screen.getByLabelText('Lokasi atau Tautan'));
    await user.type(screen.getByLabelText('Lokasi atau Tautan'), 'Ruang Rapat 2');
    await user.clear(screen.getByLabelText('Catatan (Opsional)'));
    await user.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    expect(updateInterviewMock).toHaveBeenCalledWith(21, {
      scheduled_at: '2026-12-25T03:00:00.000Z',
      location: 'Ruang Rapat 2',
      notes: null,
    });
    expect(
      await screen.findByText('Jadwal wawancara berhasil diperbarui.')
    ).toBeInTheDocument();
    expect(await screen.findByText('Ruang Rapat 2')).toBeInTheDocument();
  });

  it('melakukan validasi klien sebelum mengirim jadwal wawancara', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');
    await user.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    expect(await screen.findByText('Waktu wawancara wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Lokasi atau tautan wawancara wajib diisi.')).toBeInTheDocument();
    expect(createInterviewMock).not.toHaveBeenCalled();
  });

  it('menampilkan galat validasi server 422 pada field jadwal wawancara', async () => {
    createInterviewMock.mockRejectedValue(
      new ApiError(422, 'Data yang diberikan tidak valid.', {
        scheduled_at: ['Waktu wawancara harus di masa depan.'],
        location: ['Lokasi wawancara wajib diisi.'],
      })
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');
    fireEvent.change(screen.getByLabelText('Waktu Wawancara (WIB)'), {
      target: { value: '2026-12-25T10:00' },
    });
    await user.type(screen.getByLabelText('Lokasi atau Tautan'), 'Bandung');
    await user.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    expect(
      await screen.findByText('Waktu wawancara harus di masa depan.')
    ).toBeInTheDocument();
    expect(screen.getByText('Lokasi wawancara wajib diisi.')).toBeInTheDocument();
  });

  it('menampilkan pesan konflik 409 dari server pada form wawancara', async () => {
    createInterviewMock.mockRejectedValue(
      new ApiError(
        409,
        'Jadwal wawancara hanya dapat dibuat untuk lamaran berstatus Shortlisted atau Interview.'
      )
    );

    const user = userEvent.setup();
    renderPage();

    await screen.findByText('Budi Santoso');
    fireEvent.change(screen.getByLabelText('Waktu Wawancara (WIB)'), {
      target: { value: '2026-12-25T10:00' },
    });
    await user.type(screen.getByLabelText('Lokasi atau Tautan'), 'Bandung');
    await user.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Jadwal wawancara hanya dapat dibuat untuk lamaran berstatus Shortlisted atau Interview.'
    );
  });

  it('tidak menampilkan form status dan wawancara untuk lamaran berstatus akhir', async () => {
    getMock.mockResolvedValue({
      ...baseDetail,
      status: 'rejected',
      histories: [
        ...baseDetail.histories,
        {
          id: 3,
          old_status: 'shortlisted',
          new_status: 'rejected',
          changed_at: '2026-12-17T02:00:00.000000Z',
          note: null,
        },
      ],
    });

    renderPage();

    expect(await screen.findByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.queryByLabelText('Status Seleksi Baru')).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Lamaran sudah berstatus akhir (Rejected) sehingga status tidak dapat diubah kembali.'
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Jadwalkan Wawancara|Tambah Jadwal Wawancara/ })
    ).not.toBeInTheDocument();
    expect(screen.getByText('Belum ada jadwal wawancara.')).toBeInTheDocument();
    expect(screen.getByText('Shortlisted → Rejected')).toBeInTheDocument();
  });

  it('menampilkan 404 saat lamaran bukan milik lowongan Company', async () => {
    getMock.mockRejectedValue(new ApiError(404, 'Data atau halaman tidak ditemukan.'));

    renderPage('99');

    expect(await screen.findByText('Pelamar Tidak Ditemukan')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Lamaran tidak ditemukan atau bukan milik lowongan perusahaan Anda.'
    );
    expect(screen.getByRole('link', { name: /Kembali ke Pilih Lowongan/ })).toHaveAttribute(
      'href',
      '/company/applicants'
    );
  });
});
