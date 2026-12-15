import { AlertCircle, CheckCircle2, KeyRound, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../lib/api';
import { ROLE_LABEL } from '../../types/api';

export function AccountProfilePage() {
  const { user, updateAccount, changePassword } = useAuth();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [passwordMessage, setPasswordMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  if (user === null) return null;

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileMessage(null);

    const nextErrors: Record<string, string> = {};
    if (name.trim() === '') nextErrors.name = 'Nama wajib diisi.';
    if (email.trim() === '') nextErrors.email = 'Email wajib diisi.';

    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      return;
    }

    setSavingProfile(true);

    try {
      const updated = await updateAccount({ name: name.trim(), email: email.trim() });
      setName(updated.name);
      setEmail(updated.email);
      setProfileErrors({});
      setProfileMessage({ type: 'success', text: 'Profil akun berhasil diperbarui.' });
    } catch (error) {
      if (error instanceof ApiError) {
        setProfileErrors({
          ...(error.fieldError('name') ? { name: error.fieldError('name')! } : {}),
          ...(error.fieldError('email') ? { email: error.fieldError('email')! } : {}),
        });
        setProfileMessage({ type: 'error', text: error.message });
      } else {
        setProfileMessage({
          type: 'error',
          text: 'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
        });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordMessage(null);

    const nextErrors: Record<string, string> = {};
    if (currentPassword === '') nextErrors.current_password = 'Kata sandi saat ini wajib diisi.';
    if (newPassword.length < 8) nextErrors.password = 'Kata sandi baru minimal 8 karakter.';
    if (newPassword !== confirmPassword) {
      nextErrors.password_confirmation = 'Konfirmasi kata sandi baru tidak sama.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      return;
    }

    setSavingPassword(true);

    try {
      await changePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordErrors({});
      setPasswordMessage({ type: 'success', text: 'Kata sandi berhasil diperbarui.' });
    } catch (error) {
      if (error instanceof ApiError) {
        setPasswordErrors({
          ...(error.fieldError('current_password')
            ? { current_password: error.fieldError('current_password')! }
            : {}),
          ...(error.fieldError('password') ? { password: error.fieldError('password')! } : {}),
          ...(error.fieldError('password_confirmation')
            ? { password_confirmation: error.fieldError('password_confirmation')! }
            : {}),
        });
        setPasswordMessage({ type: 'error', text: error.message });
      } else {
        setPasswordMessage({
          type: 'error',
          text: 'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
        });
      }
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#181D31]">Profil Akun</h1>
        <p className="mt-1 text-sm text-[#59616B]">
          Kelola nama, email, dan kata sandi akun Anda.
        </p>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#678983]/15 px-3 py-1 text-xs font-semibold text-[#4F6E68]">
          <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
          {ROLE_LABEL[user.role]}
        </span>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <h2 className="text-base font-semibold text-[#181D31]">Data Akun</h2>
        <p className="mt-1 text-xs text-[#59616B]">
          Email dipakai untuk login. Peran akun tidak dapat diubah dari halaman ini.
        </p>

        <form onSubmit={handleProfileSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="account-name" className="mb-1 block text-xs font-semibold text-[#181D31]">
              Nama
            </label>
            <input
              id="account-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setProfileErrors((current) => ({ ...current, name: '' }));
              }}
              aria-invalid={profileErrors.name ? true : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            {profileErrors.name && <p className="mt-1 text-xs text-rose-700">{profileErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="account-email" className="mb-1 block text-xs font-semibold text-[#181D31]">
              Email
            </label>
            <input
              id="account-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setProfileErrors((current) => ({ ...current, email: '' }));
              }}
              aria-invalid={profileErrors.email ? true : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            {profileErrors.email && <p className="mt-1 text-xs text-rose-700">{profileErrors.email}</p>}
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold text-[#181D31]">Peran</span>
            <p className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 px-3.5 py-2.5 text-sm text-[#59616B]">
              {ROLE_LABEL[user.role]}
            </p>
          </div>

          {profileMessage && <Message {...profileMessage} />}

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {savingProfile ? 'Menyimpan…' : 'Simpan Perubahan'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#181D31]">
          <KeyRound className="h-4 w-4 text-[#4F6E68]" aria-hidden="true" />
          Ubah Kata Sandi
        </h2>
        <p className="mt-1 text-xs text-[#59616B]">
          Masukkan kata sandi saat ini untuk mengonfirmasi perubahan.
        </p>

        <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="current-password"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Kata Sandi Saat Ini
            </label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setPasswordErrors((current) => ({ ...current, current_password: '' }));
              }}
              aria-invalid={passwordErrors.current_password ? true : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            {passwordErrors.current_password && (
              <p className="mt-1 text-xs text-rose-700">{passwordErrors.current_password}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-password" className="mb-1 block text-xs font-semibold text-[#181D31]">
                Kata Sandi Baru
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  setPasswordErrors((current) => ({ ...current, password: '' }));
                }}
                aria-invalid={passwordErrors.password ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              {passwordErrors.password && (
                <p className="mt-1 text-xs text-rose-700">{passwordErrors.password}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setPasswordErrors((current) => ({ ...current, password_confirmation: '' }));
                }}
                aria-invalid={passwordErrors.password_confirmation ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              {passwordErrors.password_confirmation && (
                <p className="mt-1 text-xs text-rose-700">
                  {passwordErrors.password_confirmation}
                </p>
              )}
            </div>
          </div>

          {passwordMessage && <Message {...passwordMessage} />}

          <button
            type="submit"
            disabled={savingPassword}
            className="rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {savingPassword ? 'Menyimpan…' : 'Perbarui Kata Sandi'}
          </button>
        </form>
      </section>
    </div>
  );
}

function Message({ type, text }: { type: 'success' | 'error'; text: string }) {
  const isSuccess = type === 'success';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
        isSuccess
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-rose-200 bg-rose-50 text-rose-800'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{text}</span>
    </div>
  );
}
