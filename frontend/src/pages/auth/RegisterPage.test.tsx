import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RegisterPayload, User } from '../../types/api';
import { RegisterPage } from './RegisterPage';

const registerMock = vi.fn<(payload: RegisterPayload) => Promise<User>>();

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ register: registerMock }),
}));

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/student" element={<div>beranda student</div>} />
        <Route path="/company" element={<div>beranda company</div>} />
      </Routes>
    </MemoryRouter>
  );
}

async function fillForm(password = 'rahasia123', confirmation = 'rahasia123') {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText('Nama Lengkap'), 'Budi Santoso');
  await user.type(screen.getByLabelText('Email'), 'budi@example.com');
  await user.type(screen.getByLabelText('Kata Sandi'), password);
  await user.type(screen.getByLabelText('Konfirmasi Kata Sandi'), confirmation);

  return user;
}

beforeEach(() => {
  registerMock.mockReset();
});

describe('RegisterPage', () => {
  it('menolak kata sandi kurang dari 8 karakter', async () => {
    renderRegister();

    const user = await fillForm('pendek', 'pendek');
    await user.click(screen.getByRole('button', { name: 'Daftar' }));

    expect(screen.getByText('Kata sandi minimal 8 karakter.')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('menolak konfirmasi kata sandi yang berbeda', async () => {
    renderRegister();

    const user = await fillForm('rahasia123', 'beda12345');
    await user.click(screen.getByRole('button', { name: 'Daftar' }));

    expect(screen.getByText('Konfirmasi kata sandi tidak sama.')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('mengirim role company dan mengarahkan ke beranda company', async () => {
    registerMock.mockResolvedValue({
      id: 2,
      name: 'PT Maju',
      email: 'hr@maju.test',
      role: 'company',
    });

    renderRegister();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Company/ }));
    await user.type(screen.getByLabelText('Nama PIC / Penanggung Jawab'), 'PT Maju');
    await user.type(screen.getByLabelText('Email'), 'hr@maju.test');
    await user.type(screen.getByLabelText('Kata Sandi'), 'rahasia123');
    await user.type(screen.getByLabelText('Konfirmasi Kata Sandi'), 'rahasia123');
    await user.click(screen.getByRole('button', { name: 'Daftar' }));

    await waitFor(() => {
      expect(screen.getByText('beranda company')).toBeInTheDocument();
    });

    expect(registerMock).toHaveBeenCalledWith({
      name: 'PT Maju',
      email: 'hr@maju.test',
      password: 'rahasia123',
      password_confirmation: 'rahasia123',
      role: 'company',
    });
  });

  it('menampilkan galat email duplikat dari server', async () => {
    const { ApiError } = await import('../../lib/api');
    registerMock.mockRejectedValue(
      new ApiError(422, 'Email sudah terdaftar.', { email: ['Email sudah terdaftar.'] })
    );

    renderRegister();

    const user = await fillForm();
    await user.click(screen.getByRole('button', { name: 'Daftar' }));

    const messages = await screen.findAllByText('Email sudah terdaftar.');
    expect(messages.length).toBeGreaterThanOrEqual(1);
  });

  it('mengembalikan pengguna ke lowongan tujuan setelah registrasi dari ajakan Lamar', async () => {
    registerMock.mockResolvedValue({
      id: 3,
      name: 'Budi Santoso',
      email: 'budi@example.com',
      role: 'student',
    });

    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/register', state: { from: '/jobs/1?apply=1' } }]}
      >
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/jobs/:id" element={<div>halaman lowongan tujuan</div>} />
          <Route path="/student" element={<div>beranda student</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Anda akan diarahkan kembali ke lowongan/)).toBeInTheDocument();

    const user = await fillForm();
    await user.click(screen.getByRole('button', { name: 'Daftar' }));

    await waitFor(() => {
      expect(screen.getByText('halaman lowongan tujuan')).toBeInTheDocument();
    });
  });
});
