import type {
  AccountPayload,
  AdminApplication,
  AdminApplicationFilters,
  AdminCategory,
  AdminCategoryFilters,
  AdminCategoryPayload,
  AdminCompany,
  AdminCompanyFilters,
  AdminJobFilters,
  AdminUser,
  AdminUserFilters,
  Applicant,
  AppNotification,
  Application,
  ApplicationDetail,
  ApplicationStatus,
  Category,
  CompanyApplicantFilters,
  CompanyApplicationDetail,
  CompanyDecisionPayload,
  CompanyJobFilters,
  CompanyProfile,
  CompanyProfilePayload,
  FieldErrors,
  Interview,
  InterviewPayload,
  Job,
  JobFilters,
  JobPayload,
  LoginPayload,
  NotificationFilters,
  Paginated,
  PaginationMeta,
  PasswordPayload,
  PlatformStatistics,
  RegisterPayload,
  StudentApplicationFilters,
  StudentProfile,
  StudentProfilePayload,
  StudentProfileResponse,
  User,
} from '../types/api';

const API_BASE = '/api';
const CSRF_ENDPOINT = '/sanctum/csrf-cookie';

/**
 * Galat API terstruktur: membawa status HTTP dan galat per field (422).
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errors: FieldErrors = {}
  ) {
    super(message);
    this.name = 'ApiError';
  }

  fieldError(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;

  const prefix = `${name}=`;
  const cookie = document.cookie
    .split('; ')
    .find((item) => item.startsWith(prefix));

  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null;
}

let csrfRequest: Promise<void> | null = null;

/**
 * Memastikan cookie XSRF-TOKEN tersedia sebelum request yang mengubah data.
 * Sanctum menetapkan cookie ini lewat GET /sanctum/csrf-cookie.
 */
function ensureCsrfCookie(): Promise<void> {
  if (csrfRequest) return csrfRequest;

  csrfRequest = fetch(CSRF_ENDPOINT, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  }).then((response) => {
    if (!response.ok) {
      csrfRequest = null;
      throw new ApiError(
        response.status,
        'Gagal menyiapkan sesi keamanan. Muat ulang halaman lalu coba lagi.'
      );
    }
  });

  return csrfRequest;
}

/** Reset cache CSRF; dipakai setelah 419 agar token diminta ulang. */
export function resetCsrfCookieCache(): void {
  csrfRequest = null;
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;

  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function toFieldErrors(payload: unknown): FieldErrors {
  if (typeof payload !== 'object' || payload === null || !('errors' in payload)) {
    return {};
  }

  const raw = (payload as { errors: unknown }).errors;
  if (typeof raw !== 'object' || raw === null) return {};

  return Object.fromEntries(
    Object.entries(raw).map(([field, messages]) => [
      field,
      Array.isArray(messages) ? messages.map(String) : [String(messages)],
    ])
  );
}

function errorMessage(payload: unknown, status: number): string {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'message' in payload &&
    typeof (payload as { message: unknown }).message === 'string'
  ) {
    return (payload as { message: string }).message;
  }

  return status >= 500
    ? 'Terjadi galat pada server. Silakan coba lagi.'
    : 'Permintaan tidak dapat diproses.';
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  if (method !== 'GET') {
    await ensureCsrfCookie();
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  const xsrfToken = readCookie('XSRF-TOKEN');
  if (xsrfToken) {
    headers['X-XSRF-TOKEN'] = xsrfToken;
  }

  if (options.body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers,
    body:
      options.body === undefined
        ? undefined
        : isFormData
          ? (options.body as FormData)
          : JSON.stringify(options.body),
  });

  const payload = await parseBody(response);

  if (!response.ok) {
    if (response.status === 419) {
      resetCsrfCookieCache();
    }

    throw new ApiError(
      response.status,
      errorMessage(payload, response.status),
      toFieldErrors(payload)
    );
  }

  return payload as T;
}

function unwrap<T>(payload: unknown): T {
  return (payload as { data: T }).data;
}

function unwrapPaginated<T>(payload: unknown): Paginated<T> {
  const source = payload as { data: T[]; meta: PaginationMeta };

  return { items: source.data, meta: source.meta };
}

function withQuery(
  path: string,
  params: Record<string, string | number | undefined>
): string {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined) return;
    if (typeof value === 'string' && value.trim() === '') return;
    search.set(key, String(value));
  });

  const query = search.toString();

  return query === '' ? path : `${path}?${query}`;
}

export const api = {
  auth: {
    csrf: ensureCsrfCookie,
    login: async (payload: LoginPayload): Promise<User> =>
      unwrap<User>(await request('/login', { method: 'POST', body: payload })),
    register: async (payload: RegisterPayload): Promise<User> =>
      unwrap<User>(await request('/register', { method: 'POST', body: payload })),
    logout: (): Promise<void> => request('/logout', { method: 'POST' }),
    user: async (): Promise<User> => unwrap<User>(await request('/user')),
  },

  account: {
    update: async (payload: AccountPayload): Promise<User> =>
      unwrap<User>(await request('/account', { method: 'PATCH', body: payload })),
    changePassword: (payload: PasswordPayload): Promise<void> =>
      request('/account/password', { method: 'PUT', body: payload }),
  },

  /** FR-06 / UI-05: profil pendidikan Student (EDU-01, EDU-02). */
  studentProfile: {
    get: async (): Promise<StudentProfileResponse> => {
      const payload = await request<{ data: StudentProfile; is_complete: boolean }>(
        '/student/profile'
      );

      return { profile: payload.data, isComplete: payload.is_complete };
    },
    update: async (payload: StudentProfilePayload): Promise<StudentProfileResponse> => {
      const response = await request<{ data: StudentProfile; is_complete: boolean }>(
        '/student/profile',
        { method: 'PUT', body: payload }
      );

      return { profile: response.data, isComplete: response.is_complete };
    },
  },

  /** FR-14 / UI-10: profil perusahaan dan pengajuan verifikasi. */
  companyProfile: {
    get: async (): Promise<CompanyProfile> =>
      unwrap<CompanyProfile>(await request('/company/profile')),
    update: async (payload: CompanyProfilePayload): Promise<CompanyProfile> =>
      unwrap<CompanyProfile>(await request('/company/profile', { method: 'PUT', body: payload })),
    submitVerification: async (): Promise<CompanyProfile> =>
      unwrap<CompanyProfile>(await request('/company/verification', { method: 'POST' })),
  },

  /** FR-08 / CAT-00: kategori publik untuk filter lowongan. */
  categories: {
    list: async (): Promise<Category[]> =>
      unwrap<Category[]>(await request('/categories')),
  },

  /** FR-07–FR-10 / UI-06, UI-07: lowongan publik dan pengajuan lamaran. */
  jobs: {
    list: async (filters: JobFilters = {}): Promise<Paginated<Job>> => {
      const path = withQuery('/jobs', {
        q: filters.q?.trim(),
        category_id: filters.category_id,
        location: filters.location?.trim(),
        page: filters.page,
      });

      return unwrapPaginated<Job>(await request(path));
    },
    get: async (id: number | string): Promise<Job> =>
      unwrap<Job>(await request(`/jobs/${id}`)),
    apply: async (id: number | string, cv: File): Promise<Application> => {
      const form = new FormData();
      form.append('cv', cv);

      return unwrap<Application>(
        await request(`/jobs/${id}/applications`, { method: 'POST', body: form })
      );
    },
  },

  /** FR-15–FR-16 / UI-11: manajemen lowongan milik Company (CJOB-01…07). */
  companyJobs: {
    list: async (filters: CompanyJobFilters = {}): Promise<Paginated<Job>> => {
      const path = withQuery('/company/jobs', {
        status: filters.status,
        page: filters.page,
      });

      return unwrapPaginated<Job>(await request(path));
    },
    get: async (id: number | string): Promise<Job> =>
      unwrap<Job>(await request(`/company/jobs/${id}`)),
    create: async (payload: JobPayload): Promise<Job> =>
      unwrap<Job>(await request('/company/jobs', { method: 'POST', body: payload })),
    update: async (id: number | string, payload: JobPayload): Promise<Job> =>
      unwrap<Job>(await request(`/company/jobs/${id}`, { method: 'PUT', body: payload })),
    remove: (id: number | string): Promise<void> =>
      request<void>(`/company/jobs/${id}`, { method: 'DELETE' }),
    publish: async (id: number | string): Promise<Job> =>
      unwrap<Job>(await request(`/company/jobs/${id}/publish`, { method: 'POST' })),
    close: async (id: number | string): Promise<Job> =>
      unwrap<Job>(await request(`/company/jobs/${id}/close`, { method: 'POST' })),
  },

  /** FR-11, FR-12, FR-27 / UI-08: riwayat, detail, dan pembatalan lamaran Student. */
  studentApplications: {
    list: async (filters: StudentApplicationFilters = {}): Promise<Paginated<Application>> => {
      const path = withQuery('/student/applications', { page: filters.page });

      return unwrapPaginated<Application>(await request(path));
    },
    get: async (id: number | string): Promise<ApplicationDetail> =>
      unwrap<ApplicationDetail>(await request(`/student/applications/${id}`)),
    withdraw: async (id: number | string): Promise<Application> =>
      unwrap<Application>(
        await request(`/student/applications/${id}/withdraw`, { method: 'POST' })
      ),
  },

  /** FR-13 / UI-09: jadwal wawancara milik Student (INT-01). */
  studentInterviews: {
    list: async (): Promise<Interview[]> =>
      unwrap<Interview[]>(await request('/student/interviews')),
  },

  /** FR-17, FR-18 / UI-12: daftar dan detail pelamar pada lowongan Company. */
  companyApplicants: {
    list: async (
      jobId: number | string,
      filters: CompanyApplicantFilters = {}
    ): Promise<Paginated<Applicant>> => {
      const path = withQuery(`/company/jobs/${jobId}/applications`, {
        status: filters.status,
        page: filters.page,
      });

      return unwrapPaginated<Applicant>(await request(path));
    },
    get: async (applicationId: number | string): Promise<CompanyApplicationDetail> =>
      unwrap<CompanyApplicationDetail>(await request(`/company/applications/${applicationId}`)),
    /** FR-19 / UI-13: ubah status seleksi (STS-01). */
    updateStatus: async (
      applicationId: number | string,
      status: ApplicationStatus
    ): Promise<Application> =>
      unwrap<Application>(
        await request(`/company/applications/${applicationId}/status`, {
          method: 'PATCH',
          body: { status },
        })
      ),
    /** FR-18 / APP-05: URL unduhan CV privat (cookie sesi ikut terkirim). */
    cvUrl: (applicationId: number | string): string =>
      `${API_BASE}/applications/${applicationId}/cv`,
  },

  /** FR-20 / UI-13: penjadwalan wawancara oleh Company (INT-02, INT-03). */
  companyInterviews: {
    create: async (
      applicationId: number | string,
      payload: InterviewPayload
    ): Promise<Interview> =>
      unwrap<Interview>(
        await request(`/company/applications/${applicationId}/interviews`, {
          method: 'POST',
          body: payload,
        })
      ),
    update: async (interviewId: number | string, payload: InterviewPayload): Promise<Interview> =>
      unwrap<Interview>(
        await request(`/company/interviews/${interviewId}`, {
          method: 'PUT',
          body: payload,
        })
      ),
  },

  /** FR-28 / UI-20: notifikasi dalam aplikasi milik pengguna (NTF-01, NTF-02). */
  notifications: {
    list: async (filters: NotificationFilters = {}): Promise<Paginated<AppNotification>> => {
      const path = withQuery('/notifications', { page: filters.page });

      return unwrapPaginated<AppNotification>(await request(path));
    },
    markAsRead: async (id: string): Promise<AppNotification> =>
      unwrap<AppNotification>(
        await request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' })
      ),
  },

  /** FR-21 / UI-14: manajemen pengguna oleh Admin (ADU-01…ADU-03). */
  adminUsers: {
    list: async (filters: AdminUserFilters = {}): Promise<Paginated<AdminUser>> => {
      const path = withQuery('/admin/users', {
        role: filters.role,
        q: filters.q?.trim(),
        page: filters.page,
      });

      return unwrapPaginated<AdminUser>(await request(path));
    },
    updateStatus: async (id: number | string, isActive: boolean): Promise<AdminUser> =>
      unwrap<AdminUser>(
        await request(`/admin/users/${id}`, {
          method: 'PATCH',
          body: { is_active: isActive },
        })
      ),
    remove: (id: number | string): Promise<void> =>
      request<void>(`/admin/users/${id}`, { method: 'DELETE' }),
  },

  /** FR-22 / UI-15: verifikasi perusahaan oleh Admin (ADV-01, ADV-02). */
  adminCompanies: {
    list: async (filters: AdminCompanyFilters = {}): Promise<Paginated<AdminCompany>> => {
      const path = withQuery('/admin/companies', {
        status: filters.status,
        page: filters.page,
      });

      return unwrapPaginated<AdminCompany>(await request(path));
    },
    decide: async (
      id: number | string,
      payload: CompanyDecisionPayload
    ): Promise<AdminCompany> =>
      unwrap<AdminCompany>(
        await request(`/admin/companies/${id}/decision`, {
          method: 'POST',
          body: payload,
        })
      ),
  },

  /** FR-23 / UI-16: manajemen kategori oleh Admin (CAT-01…CAT-04). */
  adminCategories: {
    list: async (filters: AdminCategoryFilters = {}): Promise<Paginated<AdminCategory>> => {
      const path = withQuery('/admin/categories', { page: filters.page });

      return unwrapPaginated<AdminCategory>(await request(path));
    },
    create: async (payload: AdminCategoryPayload): Promise<AdminCategory> =>
      unwrap<AdminCategory>(
        await request('/admin/categories', {
          method: 'POST',
          body: payload,
        })
      ),
    update: async (
      id: number | string,
      payload: AdminCategoryPayload
    ): Promise<AdminCategory> =>
      unwrap<AdminCategory>(
        await request(`/admin/categories/${id}`, {
          method: 'PUT',
          body: payload,
        })
      ),
    remove: (id: number | string): Promise<void> =>
      request<void>(`/admin/categories/${id}`, { method: 'DELETE' }),
  },

  /** FR-24, FR-26 / UI-17: pemantauan lowongan dan lamaran oleh Admin (MON-01, MON-02). */
  adminMonitoring: {
    jobs: async (filters: AdminJobFilters = {}): Promise<Paginated<Job>> => {
      const path = withQuery('/admin/jobs', {
        status: filters.status,
        company_id: filters.company_id,
        page: filters.page,
      });

      return unwrapPaginated<Job>(await request(path));
    },
    applications: async (
      filters: AdminApplicationFilters = {}
    ): Promise<Paginated<AdminApplication>> => {
      const path = withQuery('/admin/applications', {
        status: filters.status,
        job_id: filters.job_id,
        page: filters.page,
      });

      return unwrapPaginated<AdminApplication>(await request(path));
    },
  },

  /** FR-25, FR-29 / UI-18: statistik platform dan ekspor PDF Admin (STA-01, STA-02). */
  adminStatistics: {
    get: async (): Promise<PlatformStatistics> =>
      unwrap<PlatformStatistics>(await request('/admin/statistics')),
    pdfUrl: (): string => `${API_BASE}/admin/statistics/pdf`,
  },
};
