import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/api';
import type { User } from '../../types/api';
import { LoginPage } from './LoginPage';

const loginMock = vi.fn<(payload: { email: string; password: string }) => Promise<User>>();

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ login: loginMock }),
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/student" element={<div>beranda student</div>} />
        <Route path="/company" element={<div>beranda company</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  loginMock.mockReset();
});

describe('LoginPage', () => {
  it('menolak submit kosong tanpa memanggil API', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Login' }));

    expect(screen.getByText('Email wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Kata sandi wajib diisi.')).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('menampilkan pesan galat kredensial dari server', async () => {
    const user = userEvent.setup();
    loginMock.mockRejectedValue(
      new ApiError(422, 'Email atau kata sandi salah.', {
        email: ['Email atau kata sandi salah.'],
      })
    );

    renderLogin();

    await user.type(screen.getByLabelText('Alamat Email'), 'budi@example.com');
    await user.type(screen.getByLabelText('Kata Sandi'), 'salah123');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    const alerts = await screen.findAllByText('Email atau kata sandi salah.');
    expect(alerts.length).toBeGreaterThanOrEqual(1);
  });

  it('menampilkan pesan rate limit 429', async () => {
    const user = userEvent.setup();
    loginMock.mockRejectedValue(
      new ApiError(429, 'Terlalu banyak percobaan login. Coba lagi dalam satu menit.')
    );

    renderLogin();

    await user.type(screen.getByLabelText('Alamat Email'), 'budi@example.com');
    await user.type(screen.getByLabelText('Kata Sandi'), 'salah123');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    expect(
      await screen.findByText('Terlalu banyak percobaan login. Coba lagi dalam satu menit.')
    ).toBeInTheDocument();
  });

  it('mengarahkan ke beranda sesuai role setelah login berhasil', async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValue({
      id: 1,
      name: 'Budi',
      email: 'budi@example.com',
      role: 'student',
    });

    renderLogin();

    await user.type(screen.getByLabelText('Alamat Email'), 'budi@example.com');
    await user.type(screen.getByLabelText('Kata Sandi'), 'rahasia123');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByText('beranda student')).toBeInTheDocument();
    });

    expect(loginMock).toHaveBeenCalledWith({
      email: 'budi@example.com',
      password: 'rahasia123',
    });
  });

  it('mengembalikan pengguna ke lowongan tujuan setelah login dari ajakan Lamar', async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValue({
      id: 1,
      name: 'Budi',
      email: 'budi@example.com',
      role: 'student',
    });

    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/login', state: { from: '/jobs/1?apply=1' } }]}
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/jobs/:id" element={<div>halaman lowongan tujuan</div>} />
          <Route path="/student" element={<div>beranda student</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Anda akan diarahkan kembali/)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Alamat Email'), 'budi@example.com');
    await user.type(screen.getByLabelText('Kata Sandi'), 'rahasia123');
    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByText('halaman lowongan tujuan')).toBeInTheDocument();
    });
  });
});
