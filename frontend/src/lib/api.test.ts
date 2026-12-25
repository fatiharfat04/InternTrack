import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, resetCsrfCookieCache } from './api';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  resetCsrfCookieCache();
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api client', () => {
  it('GET membuka data dan tidak meminta cookie CSRF', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, { data: { id: 1, name: 'Budi', email: 'budi@example.com', role: 'student' } })
    );

    const user = await api.auth.user();

    expect(user.email).toBe('budi@example.com');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/user');

    const options = fetchMock.mock.calls[0][1] as RequestInit;
    expect(options.credentials).toBe('include');
    expect(options.method).toBe('GET');
  });

  it('POST meminta /sanctum/csrf-cookie lalu mengirim X-XSRF-TOKEN', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(200, { data: { id: 2, name: 'HR', email: 'hr@example.com', role: 'company' } }));

    document.cookie = 'XSRF-TOKEN=token-abc; path=/';

    const user = await api.auth.login({ email: 'hr@example.com', password: 'rahasia123' });

    expect(user.role).toBe('company');
    expect(fetchMock.mock.calls[0][0]).toBe('/sanctum/csrf-cookie');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/login');

    const headers = (fetchMock.mock.calls[1][1] as RequestInit).headers as Record<string, string>;
    expect(headers['X-XSRF-TOKEN']).toBe('token-abc');
    expect(headers.Accept).toBe('application/json');
  });

  it('cookie CSRF hanya diminta sekali untuk beberapa request', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(200, { data: { id: 1, name: 'A', email: 'a@example.com', role: 'student' } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await api.auth.login({ email: 'a@example.com', password: 'rahasia123' });
    await api.auth.logout();

    const csrfCalls = fetchMock.mock.calls.filter(([url]) => url === '/sanctum/csrf-cookie');
    expect(csrfCalls).toHaveLength(1);
  });

  it('galat 422 dilempar sebagai ApiError dengan pesan per field', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(422, {
          message: 'Email sudah terdaftar.',
          errors: { email: ['Email sudah terdaftar.'] },
        })
      );

    const promise = api.auth.register({
      name: 'Budi',
      email: 'budi@example.com',
      password: 'rahasia123',
      password_confirmation: 'rahasia123',
      role: 'student',
    });

    await expect(promise).rejects.toBeInstanceOf(ApiError);

    await promise.catch((error: ApiError) => {
      expect(error.status).toBe(422);
      expect(error.fieldError('email')).toBe('Email sudah terdaftar.');
      expect(error.fieldError('password')).toBeUndefined();
    });
  });

  it('respons 204 tidak menghasilkan isi', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(api.auth.logout()).resolves.toBeNull();
  });

  it('galat server tanpa pesan JSON memakai pesan umum', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response('<html>error</html>', { status: 500 }));

    await expect(
      api.account.changePassword({
        current_password: 'lama',
        password: 'baru12345',
        password_confirmation: 'baru12345',
      })
    ).rejects.toMatchObject({
      status: 500,
      message: 'Terjadi galat pada server. Silakan coba lagi.',
    });
  });

  it('studentProfile memetakan data dan is_complete dari EDU-01', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        data: {
          education_level: 'sarjana',
          education_status: 'studying',
          institution: 'Universitas Indonesia',
          major: 'Teknik Informatika',
          student_number: '2106123456',
          current_term: 4,
          graduation_year: null,
          grade_average: 3.75,
          phone: null,
        },
        is_complete: true,
      })
    );

    const result = await api.studentProfile.get();

    expect(fetchMock.mock.calls[0][0]).toBe('/api/student/profile');
    expect(result.isComplete).toBe(true);
    expect(result.profile.institution).toBe('Universitas Indonesia');
    expect(result.profile.grade_average).toBe(3.75);
  });

  it('studentProfile.update mengirim PUT dan memetakan is_complete', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: {
            education_level: 'sma',
            education_status: 'graduated',
            institution: 'SMA Negeri 1 Bandung',
            major: 'IPA',
            student_number: null,
            current_term: null,
            graduation_year: 2024,
            grade_average: null,
            phone: null,
          },
          is_complete: true,
        })
      );

    const result = await api.studentProfile.update({
      education_level: 'sma',
      education_status: 'graduated',
      institution: 'SMA Negeri 1 Bandung',
      major: 'IPA',
      student_number: null,
      current_term: null,
      graduation_year: 2024,
      grade_average: null,
      phone: null,
    });

    expect(fetchMock.mock.calls[1][0]).toBe('/api/student/profile');
    const options = fetchMock.mock.calls[1][1] as RequestInit;
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body as string)).toMatchObject({
      education_level: 'sma',
      graduation_year: 2024,
    });
    expect(result.isComplete).toBe(true);
    expect(result.profile.graduation_year).toBe(2024);
  });

  it('companyProfile.submitVerification mengirim POST dan membuka data', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: {
            id: 3,
            name: 'PT Maju Bersama',
            description: 'Deskripsi',
            address: 'Alamat',
            website: null,
            status: 'pending',
            rejection_reason: null,
            submitted_at: '2026-12-15T03:00:00.000000Z',
            is_profile_complete: true,
          },
        })
      );

    const company = await api.companyProfile.submitVerification();

    expect(fetchMock.mock.calls[1][0]).toBe('/api/company/verification');
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('POST');
    expect(company.status).toBe('pending');
    expect(company.submitted_at).toBe('2026-12-15T03:00:00.000000Z');
  });

  it('jobs.list menyusun query pencarian, filter, dan halaman', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        data: [
          {
            id: 1,
            title: 'Magang Backend Developer',
            description: 'Membangun API.',
            requirements: null,
            location: 'Bandung',
            quota: 2,
            duration_months: 6,
            deadline: '2027-01-31',
            status: 'published',
            category: { id: 1, name: 'Teknologi Informasi' },
            company: { id: 5, name: 'PT Maju Bersama' },
          },
        ],
        meta: {
          current_page: 2,
          last_page: 3,
          per_page: 10,
          total: 21,
          from: 11,
          to: 20,
        },
      })
    );

    const result = await api.jobs.list({
      q: ' backend ',
      category_id: 1,
      location: 'Bandung',
      page: 2,
    });

    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/jobs?q=backend&category_id=1&location=Bandung&page=2'
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0].company.name).toBe('PT Maju Bersama');
    expect(result.meta.current_page).toBe(2);
    expect(result.meta.last_page).toBe(3);
    expect(result.meta.total).toBe(21);

    const options = fetchMock.mock.calls[0][1] as RequestInit;
    expect(options.method).toBe('GET');
    expect(options.credentials).toBe('include');
  });

  it('jobs.list tanpa filter memanggil /api/jobs tanpa query string', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 0, from: null, to: null },
      })
    );

    const result = await api.jobs.list({ q: '   ', location: '' });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/jobs');
    expect(result.items).toEqual([]);
  });

  it('categories.list dan jobs.get membuka data publik tanpa CSRF', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [{ id: 1, name: 'Teknologi Informasi', slug: 'teknologi-informasi' }],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: {
            id: 7,
            title: 'Magang UI/UX',
            description: 'Desain antarmuka.',
            requirements: 'Portofolio.',
            location: 'DKI Jakarta',
            quota: 1,
            duration_months: 3,
            deadline: '2027-02-28',
            status: 'published',
            category: { id: 2, name: 'Desain' },
            company: { id: 8, name: 'Studio Kreatif' },
          },
        })
      );

    const categories = await api.categories.list();
    const job = await api.jobs.get(7);

    expect(fetchMock.mock.calls[0][0]).toBe('/api/categories');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/jobs/7');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(categories[0].slug).toBe('teknologi-informasi');
    expect(job.title).toBe('Magang UI/UX');
  });

  it('jobs.apply meminta CSRF lalu mengirim multipart FormData tanpa Content-Type JSON', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(201, {
          data: {
            id: 10,
            job: {
              id: 5,
              title: 'Magang Backend Developer',
              description: 'Membangun API.',
              requirements: null,
              location: 'Bandung',
              quota: 2,
              duration_months: 6,
              deadline: '2027-01-31',
              status: 'published',
              category: { id: 1, name: 'Teknologi Informasi' },
              company: { id: 5, name: 'PT Maju Bersama' },
            },
            status: 'submitted',
            applied_at: '2026-12-15T04:00:00.000000Z',
          },
        })
      );

    const file = new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' });
    const application = await api.jobs.apply(5, file);

    expect(fetchMock.mock.calls[0][0]).toBe('/sanctum/csrf-cookie');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/jobs/5/applications');

    const options = fetchMock.mock.calls[1][1] as RequestInit;
    expect(options.method).toBe('POST');
    expect(options.body).toBeInstanceOf(FormData);
    expect((options.body as FormData).get('cv')).toBe(file);

    const headers = options.headers as Record<string, string>;
    expect(headers['Content-Type']).toBeUndefined();
    expect(headers.Accept).toBe('application/json');

    expect(application.id).toBe(10);
    expect(application.status).toBe('submitted');
  });

  it('companyApplicants.list menyusun query status dan halaman', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        data: [
          {
            id: 11,
            status: 'shortlisted',
            applied_at: '2026-12-15T04:00:00.000000Z',
            applicant: {
              name: 'Budi Santoso',
              education_level: 'sarjana',
              education_status: 'studying',
              institution: 'Universitas Indonesia',
              major: 'Teknik Informatika',
            },
          },
        ],
        meta: {
          current_page: 2,
          last_page: 3,
          per_page: 10,
          total: 21,
          from: 11,
          to: 20,
        },
      })
    );

    const result = await api.companyApplicants.list(5, {
      status: 'shortlisted',
      page: 2,
    });

    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/company/jobs/5/applications?status=shortlisted&page=2'
    );
    expect(result.items[0].applicant.name).toBe('Budi Santoso');
    expect(result.meta.total).toBe(21);
  });

  it('companyApplicants.get, updateStatus, dan cvUrl memakai rute APL-02, STS-01, APP-05', async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: {
            id: 11,
            job: {
              id: 5,
              title: 'Magang Backend Developer',
              description: 'Membangun API.',
              requirements: null,
              location: 'Bandung',
              quota: 2,
              duration_months: 6,
              deadline: '2027-01-31',
              status: 'published',
              category: { id: 1, name: 'Teknologi Informasi' },
              company: { id: 5, name: 'PT Maju Bersama' },
            },
            status: 'submitted',
            applied_at: '2026-12-15T04:00:00.000000Z',
            profile: {
              name: 'Budi Santoso',
              education_level: 'sarjana',
              education_status: 'studying',
              institution: 'Universitas Indonesia',
              major: 'Teknik Informatika',
              student_number: '2106123456',
              current_term: 4,
              graduation_year: null,
              grade_average: 3.75,
              phone: null,
            },
            histories: [
              {
                id: 1,
                old_status: null,
                new_status: 'submitted',
                changed_at: '2026-12-15T04:00:00.000000Z',
                note: null,
              },
            ],
            interviews: [],
          },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: {
            id: 11,
            job: {
              id: 5,
              title: 'Magang Backend Developer',
              description: 'Membangun API.',
              requirements: null,
              location: 'Bandung',
              quota: 2,
              duration_months: 6,
              deadline: '2027-01-31',
              status: 'published',
              category: { id: 1, name: 'Teknologi Informasi' },
              company: { id: 5, name: 'PT Maju Bersama' },
            },
            status: 'reviewing',
            applied_at: '2026-12-15T04:00:00.000000Z',
          },
        })
      );

    const detail = await api.companyApplicants.get(11);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/company/applications/11');
    expect(detail.profile.name).toBe('Budi Santoso');
    expect(detail.histories).toHaveLength(1);

    const updated = await api.companyApplicants.updateStatus(11, 'reviewing');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/company/applications/11/status');
    const options = fetchMock.mock.calls[2][1] as RequestInit;
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body as string)).toEqual({ status: 'reviewing' });
    expect(updated.status).toBe('reviewing');

    expect(api.companyApplicants.cvUrl(11)).toBe('/api/applications/11/cv');
  });

  it('companyInterviews.create dan update mengirim payload wawancara', async () => {
    const interview = {
      id: 21,
      scheduled_at: '2026-12-25T03:00:00.000000Z',
      location: 'Kantor Pusat — Ruang Rapat 1',
      notes: 'Bawa portofolio.',
      application: {
        id: 11,
        job: {
          id: 5,
          title: 'Magang Backend Developer',
          description: 'Membangun API.',
          requirements: null,
          location: 'Bandung',
          quota: 2,
          duration_months: 6,
          deadline: '2027-01-31',
          status: 'published',
          category: { id: 1, name: 'Teknologi Informasi' },
          company: { id: 5, name: 'PT Maju Bersama' },
        },
        status: 'interview',
        applied_at: '2026-12-15T04:00:00.000000Z',
      },
    };

    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(201, { data: interview }))
      .mockResolvedValueOnce(jsonResponse(200, { data: { ...interview, location: 'Ruang Rapat 2' } }));

    const created = await api.companyInterviews.create(11, {
      scheduled_at: '2026-12-25T03:00:00.000Z',
      location: 'Kantor Pusat — Ruang Rapat 1',
      notes: 'Bawa portofolio.',
    });

    expect(fetchMock.mock.calls[1][0]).toBe('/api/company/applications/11/interviews');
    const createOptions = fetchMock.mock.calls[1][1] as RequestInit;
    expect(createOptions.method).toBe('POST');
    expect(JSON.parse(createOptions.body as string)).toEqual({
      scheduled_at: '2026-12-25T03:00:00.000Z',
      location: 'Kantor Pusat — Ruang Rapat 1',
      notes: 'Bawa portofolio.',
    });
    expect(created.id).toBe(21);

    const updated = await api.companyInterviews.update(21, {
      scheduled_at: '2026-12-25T03:00:00.000Z',
      location: 'Ruang Rapat 2',
      notes: null,
    });

    expect(fetchMock.mock.calls[2][0]).toBe('/api/company/interviews/21');
    const updateOptions = fetchMock.mock.calls[2][1] as RequestInit;
    expect(updateOptions.method).toBe('PUT');
    expect(JSON.parse(updateOptions.body as string)).toEqual({
      scheduled_at: '2026-12-25T03:00:00.000Z',
      location: 'Ruang Rapat 2',
      notes: null,
    });
    expect(updated.location).toBe('Ruang Rapat 2');
  });

  it('notifications.list dan markAsRead memanggil NTF-01 dan NTF-02', async () => {
    const notification = {
      id: '6f1c2a3e-1111-4c4d-9a9a-1234567890ab',
      title: 'Status lamaran diperbarui',
      message:
        'Status lamaran Anda untuk posisi Magang Backend Developer di PT Maju Bersama berubah menjadi Shortlisted.',
      action_url: '/student/applications/11',
      read_at: null,
      created_at: '2026-12-21T02:00:00.000000Z',
    };

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [notification],
          meta: {
            current_page: 2,
            last_page: 2,
            per_page: 10,
            total: 11,
            from: 11,
            to: 11,
          },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: { ...notification, read_at: '2026-12-21T03:00:00.000000Z' },
        })
      );

    const result = await api.notifications.list({ page: 2 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/notifications?page=2');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].title).toBe('Status lamaran diperbarui');
    expect(result.meta.current_page).toBe(2);

    const updated = await api.notifications.markAsRead(notification.id);

    expect(fetchMock.mock.calls[1][0]).toBe('/sanctum/csrf-cookie');
    expect(fetchMock.mock.calls[2][0]).toBe(`/api/notifications/${notification.id}/read`);
    const options = fetchMock.mock.calls[2][1] as RequestInit;
    expect(options.method).toBe('PATCH');
    expect(updated.read_at).toBe('2026-12-21T03:00:00.000000Z');
  });

  it('adminUsers memanggil ADU-01, ADU-02, dan ADU-03 dengan filter serta status aktif', async () => {
    const student = {
      id: 2,
      name: 'Budi Santoso',
      email: 'budi@example.com',
      role: 'student',
      is_active: true,
      created_at: '2026-12-10T02:00:00.000000Z',
    };

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [student],
          meta: {
            current_page: 2,
            last_page: 2,
            per_page: 10,
            total: 11,
            from: 11,
            to: 11,
          },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(200, { data: { ...student, is_active: false } })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const result = await api.adminUsers.list({ role: 'student', q: '  budi  ', page: 2 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/users?role=student&q=budi&page=2');
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(11);

    const updated = await api.adminUsers.updateStatus(student.id, false);

    expect(fetchMock.mock.calls[1][0]).toBe('/sanctum/csrf-cookie');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/admin/users/2');
    const patchOptions = fetchMock.mock.calls[2][1] as RequestInit;
    expect(patchOptions.method).toBe('PATCH');
    expect(JSON.parse(patchOptions.body as string)).toEqual({ is_active: false });
    expect(updated.is_active).toBe(false);

    await expect(api.adminUsers.remove(student.id)).resolves.toBeNull();

    expect(fetchMock.mock.calls[3][0]).toBe('/api/admin/users/2');
    expect((fetchMock.mock.calls[3][1] as RequestInit).method).toBe('DELETE');
  });

  it('adminCompanies memanggil ADV-01 dan ADV-02 dengan filter status serta keputusan', async () => {
    const company = {
      id: 7,
      name: 'PT Maju Bersama',
      description: 'Perusahaan pengembang perangkat lunak.',
      address: 'Jl. Sudirman No. 1, Jakarta',
      website: 'https://majubersama.test',
      status: 'pending',
      rejection_reason: null,
      submitted_at: '2026-12-20T08:00:00.000000Z',
      is_profile_complete: true,
      created_at: '2026-12-18T08:00:00.000000Z',
      user: { id: 5, name: 'Rina Pratama', email: 'rina@majubersama.test' },
    };

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [company],
          meta: {
            current_page: 2,
            last_page: 2,
            per_page: 10,
            total: 11,
            from: 11,
            to: 11,
          },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: {
            ...company,
            status: 'rejected',
            rejection_reason: 'Alamat kurang lengkap.',
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse(200, { data: { ...company, status: 'approved' } })
      );

    const result = await api.adminCompanies.list({ status: 'pending', page: 2 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/companies?status=pending&page=2');
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(11);

    const rejected = await api.adminCompanies.decide(company.id, {
      status: 'rejected',
      rejection_reason: 'Alamat kurang lengkap.',
    });

    expect(fetchMock.mock.calls[1][0]).toBe('/sanctum/csrf-cookie');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/admin/companies/7/decision');
    const rejectOptions = fetchMock.mock.calls[2][1] as RequestInit;
    expect(rejectOptions.method).toBe('POST');
    expect(JSON.parse(rejectOptions.body as string)).toEqual({
      status: 'rejected',
      rejection_reason: 'Alamat kurang lengkap.',
    });
    expect(rejected.status).toBe('rejected');

    const approved = await api.adminCompanies.decide(company.id, { status: 'approved' });

    expect(fetchMock.mock.calls[3][0]).toBe('/api/admin/companies/7/decision');
    const approveOptions = fetchMock.mock.calls[3][1] as RequestInit;
    expect(JSON.parse(approveOptions.body as string)).toEqual({ status: 'approved' });
    expect(approved.status).toBe('approved');
  });

  it('adminCategories memanggil CAT-01…CAT-04 untuk daftar, tambah, ubah, dan hapus', async () => {
    const category = { id: 3, name: 'Desain', slug: 'desain', jobs_count: 2 };

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [category],
          meta: {
            current_page: 2,
            last_page: 2,
            per_page: 10,
            total: 11,
            from: 11,
            to: 11,
          },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(201, {
          data: { id: 4, name: 'Pemasaran', slug: 'pemasaran', jobs_count: 0 },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: { ...category, name: 'Desain Grafis', slug: 'desain-grafis' },
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const result = await api.adminCategories.list({ page: 2 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/categories?page=2');
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(11);

    const created = await api.adminCategories.create({ name: 'Pemasaran' });

    expect(fetchMock.mock.calls[1][0]).toBe('/sanctum/csrf-cookie');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/admin/categories');
    const createOptions = fetchMock.mock.calls[2][1] as RequestInit;
    expect(createOptions.method).toBe('POST');
    expect(JSON.parse(createOptions.body as string)).toEqual({ name: 'Pemasaran' });
    expect(created.slug).toBe('pemasaran');

    const updated = await api.adminCategories.update(category.id, {
      name: 'Desain Grafis',
    });

    expect(fetchMock.mock.calls[3][0]).toBe('/api/admin/categories/3');
    const updateOptions = fetchMock.mock.calls[3][1] as RequestInit;
    expect(updateOptions.method).toBe('PUT');
    expect(JSON.parse(updateOptions.body as string)).toEqual({ name: 'Desain Grafis' });
    expect(updated.slug).toBe('desain-grafis');

    await expect(api.adminCategories.remove(category.id)).resolves.toBeNull();

    expect(fetchMock.mock.calls[4][0]).toBe('/api/admin/categories/3');
    expect((fetchMock.mock.calls[4][1] as RequestInit).method).toBe('DELETE');
  });

  it('adminMonitoring memanggil MON-01 dan MON-02 untuk daftar lowongan dan lamaran', async () => {
    const job = {
      id: 10,
      title: 'Magang Desain Grafis',
      description: 'Membantu tim kreatif.',
      requirements: null,
      location: 'Bandung',
      quota: 2,
      duration_months: 6,
      deadline: '2027-01-15',
      status: 'published',
      category: { id: 1, name: 'Desain' },
      company: { id: 2, name: 'PT Alfa' },
    };
    const application = {
      id: 5,
      status: 'reviewing',
      applied_at: '2026-12-10T08:00:00.000000Z',
      applicant: { name: 'Siti Aminah' },
      job: { id: 10, title: 'Magang Desain Grafis', company: { id: 2, name: 'PT Alfa' } },
    };

    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [job],
          meta: {
            current_page: 3,
            last_page: 3,
            per_page: 10,
            total: 21,
            from: 21,
            to: 21,
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [job],
          meta: {
            current_page: 1,
            last_page: 1,
            per_page: 10,
            total: 1,
            from: 1,
            to: 1,
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [application],
          meta: {
            current_page: 2,
            last_page: 2,
            per_page: 10,
            total: 11,
            from: 11,
            to: 11,
          },
        })
      )

      .mockResolvedValueOnce(
        jsonResponse(200, {
          data: [],
          meta: {
            current_page: 1,
            last_page: 1,
            per_page: 10,
            total: 0,
            from: null,
            to: null,
          },
        })
      );

    const jobs = await api.adminMonitoring.jobs({
      status: 'published',
      company_id: 2,
      page: 3,
    });

    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/admin/jobs?status=published&company_id=2&page=3'
    );
    expect(jobs.items).toHaveLength(1);
    expect(jobs.meta.total).toBe(21);

    const defaultJobs = await api.adminMonitoring.jobs();

    expect(fetchMock.mock.calls[1][0]).toBe('/api/admin/jobs');
    expect(defaultJobs.items).toHaveLength(1);

    const applications = await api.adminMonitoring.applications({
      status: 'reviewing',
      job_id: 10,
      page: 2,
    });

    expect(fetchMock.mock.calls[2][0]).toBe(
      '/api/admin/applications?status=reviewing&job_id=10&page=2'
    );
    expect(applications.items[0].applicant.name).toBe('Siti Aminah');
    expect(applications.meta.total).toBe(11);

    const emptyApplications = await api.adminMonitoring.applications();

    expect(fetchMock.mock.calls[3][0]).toBe('/api/admin/applications');
    expect(emptyApplications.items).toHaveLength(0);
    expect(emptyApplications.meta.from).toBeNull();
  });

  it('adminStatistics.get memuat statistik dan pdfUrl mengarah ke endpoint PDF', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(200, {
        data: {
          users: { student: 4, company: 2, admin: 1 },
          companies: { pending: 1, approved: 1, rejected: 0 },
          jobs: { draft: 1, published: 2, closed: 0 },
          applications: {
            submitted: 1,
            reviewing: 0,
            shortlisted: 0,
            interview: 0,
            accepted: 0,
            rejected: 1,
            withdrawn: 0,
          },
        },
      })
    );

    const statistics = await api.adminStatistics.get();

    expect(fetchMock.mock.calls[0][0]).toBe('/api/admin/statistics');
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('GET');
    expect(statistics.users.student).toBe(4);
    expect(statistics.applications.rejected).toBe(1);
    expect(api.adminStatistics.pdfUrl()).toBe('/api/admin/statistics/pdf');
  });
});
