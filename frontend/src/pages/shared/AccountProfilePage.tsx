import React, { useState } from 'react';
import { AlertCircle, KeyRound, User as UserIcon } from 'lucide-react';
import { User } from '../../types/interntrack';
import { formatDateID } from '../../utils/businessRules';

interface AccountProfilePageProps {
  currentUser: User;
  onUpdateName: (name: string) => void;
  onChangePassword: (currentPass: string, newPass: string) => string | null;
}

export const AccountProfilePage: React.FC<AccountProfilePageProps> = ({
  currentUser,
  onUpdateName,
  onChangePassword,
}) => {
  const [name, setName] = useState(currentUser.name);
  const [nameError, setNameError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState('');

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setNameError('Nama lengkap minimal 2 karakter.');
      return;
    }
    setNameError('');
    onUpdateName(name.trim());
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPassError('Seluruh kolom kata sandi wajib diisi.');
      return;
    }
    if (newPassword.length < 6) {
      setPassError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    const err = onChangePassword(currentPassword, newPassword);
    if (err) {
      setPassError(err);
    } else {
      setPassError('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Account Info */}
      <form
        onSubmit={handleSaveName}
        className="rounded-xl border border-[#D8D0BB] bg-white p-6 space-y-4"
      >
        <div className="flex items-center gap-3 border-b border-[#D8D0BB] pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#181D31] text-[#F0E9D2]">
            <UserIcon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181D31]">
              Informasi Akun
            </h2>
            <p className="text-xs text-[#59616B]">
              Terdaftar sejak {formatDateID(currentUser.createdAt)} · Peran:{' '}
              <span className="font-semibold capitalize text-[#181D31]">
                {currentUser.role}
              </span>
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="acc-name"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Nama Akun
            </label>
            <input
              id="acc-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>
          <div>
            <label
              htmlFor="acc-email"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Alamat Email
            </label>
            <input
              id="acc-email"
              type="email"
              disabled
              value={currentUser.email}
              className="w-full rounded-lg border border-[#D8D0BB] bg-[#E6DDC4]/40 px-3.5 py-2.5 text-sm text-[#59616B]"
            />
          </div>
        </div>

        {nameError && (
          <p className="text-xs font-medium text-rose-700">{nameError}</p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
          >
            Simpan Perubahan Nama
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleSavePassword}
        className="rounded-xl border border-[#D8D0BB] bg-white p-6 space-y-4"
      >
        <div className="flex items-center gap-3 border-b border-[#D8D0BB] pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E6DDC4] text-[#181D31]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181D31]">
              Ubah Kata Sandi
            </h2>
            <p className="text-xs text-[#59616B]">
              Masukkan kata sandi saat ini untuk mengonfirmasi perubahan keamanan akun.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="curr-pass"
            className="mb-1.5 block text-xs font-semibold text-[#181D31]"
          >
            Kata Sandi Saat Ini
          </label>
          <input
            id="curr-pass"
            type="password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              setPassError('');
            }}
            className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="new-pass"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Kata Sandi Baru
            </label>
            <input
              id="new-pass"
              type="password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setPassError('');
              }}
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>
          <div>
            <label
              htmlFor="conf-pass"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              id="conf-pass"
              type="password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setPassError('');
              }}
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>
        </div>

        {passError && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{passError}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#181D31]/90"
          >
            Perbarui Kata Sandi
          </button>
        </div>
      </form>
    </div>
  );
};
