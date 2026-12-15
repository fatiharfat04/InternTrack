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
});
