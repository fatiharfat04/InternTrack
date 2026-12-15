import type {
  AccountPayload,
  CompanyProfile,
  CompanyProfilePayload,
  FieldErrors,
  LoginPayload,
  PasswordPayload,
  RegisterPayload,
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

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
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
};
