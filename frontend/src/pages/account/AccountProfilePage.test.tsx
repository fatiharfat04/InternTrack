import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ApiError } from '../../lib/api';
import type { AccountPayload, PasswordPayload, User } from '../../types/api';
import { AccountProfilePage } from './AccountProfilePage';

const accountMock = vi.hoisted(() => ({
  user: { id: 1, name: 'Budi', email: 'budi@example.com', role: 'student' } as User,
  updateAccount: vi.fn<(payload: AccountPayload) => Promise<User>>(),
  changePassword: vi.fn<(payload: PasswordPayload) => Promise<void>>(),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => accountMock,
}));

beforeEach(() => {
  accountMock.updateAccount.mockReset();
  accountMock.changePassword.mockReset();
});

describe('AccountProfilePage', () => {
  it('menyimpan nama dan email lalu menampilkan pesan sukses', async () => {
    accountMock.updateAccount.mockImplementation(async (payload) => ({
      ...accountMock.user,
      ...payload,
    }));

    const user = userEvent.setup();
    render(<AccountProfilePage />);

    const nameInput = screen.getByLabelText('Nama');
    await user.clear(nameInput);
    await user.type(nameInput, 'Budi Santoso');
    await user.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    expect(await screen.findByText('Profil akun berhasil diperbarui.')).toBeInTheDocument();
    expect(accountMock.updateAccount).toHaveBeenCalledWith({
      name: 'Budi Santoso',
      email: 'budi@example.com',
    });
  });

  it('menampilkan galat email duplikat per field', async () => {
    accountMock.updateAccount.mockRejectedValue(
      new ApiError(422, 'Email sudah digunakan akun lain.', {
        email: ['Email sudah digunakan akun lain.'],
      })
    );

    const user = userEvent.setup();
    render(<AccountProfilePage />);

    await user.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    const messages = await screen.findAllByText('Email sudah digunakan akun lain.');
    expect(messages.length).toBeGreaterThanOrEqual(1);
  });

  it('menolak ubah kata sandi bila konfirmasi berbeda', async () => {
    const user = userEvent.setup();
    render(<AccountProfilePage />);

    await user.type(screen.getByLabelText('Kata Sandi Saat Ini'), 'rahasia123');
    await user.type(screen.getByLabelText('Kata Sandi Baru'), 'barusekali123');
    await user.type(screen.getByLabelText('Konfirmasi Kata Sandi Baru'), 'beda12345');
    await user.click(screen.getByRole('button', { name: 'Perbarui Kata Sandi' }));

    expect(screen.getByText('Konfirmasi kata sandi baru tidak sama.')).toBeInTheDocument();
    expect(accountMock.changePassword).not.toHaveBeenCalled();
  });

  it('menampilkan sukses setelah kata sandi diubah', async () => {
    accountMock.changePassword.mockResolvedValue();

    const user = userEvent.setup();
    render(<AccountProfilePage />);

    await user.type(screen.getByLabelText('Kata Sandi Saat Ini'), 'rahasia123');
    await user.type(screen.getByLabelText('Kata Sandi Baru'), 'barusekali123');
    await user.type(screen.getByLabelText('Konfirmasi Kata Sandi Baru'), 'barusekali123');
    await user.click(screen.getByRole('button', { name: 'Perbarui Kata Sandi' }));

    expect(await screen.findByText('Kata sandi berhasil diperbarui.')).toBeInTheDocument();
    expect(accountMock.changePassword).toHaveBeenCalledWith({
      current_password: 'rahasia123',
      password: 'barusekali123',
      password_confirmation: 'barusekali123',
    });
  });
});
