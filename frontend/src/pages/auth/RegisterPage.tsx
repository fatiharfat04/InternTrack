import { AlertCircle, Building2, GraduationCap } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../../components/ui/PageLoader';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../lib/api';
import { resolvePostAuthPath, safeRedirectPath } from '../../lib/redirect';
import type { RegisterRole } from '../../types/api';

type FieldName = 'name' | 'email' | 'password' | 'password_confirmation' | 'role';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from;
  const hasRedirect = safeRedirectPath(redirectTo) !== null;

  const [role, setRole] = useState<RegisterRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const clearError = (field: FieldName) => {
    setFieldErrors((current) => ({ ...current, [field]: '' }));
  };

  const validate = (): boolean => {
    const nextErrors: Partial<Record<FieldName, string>> = {};

    if (name.trim() === '') nextErrors.name = 'Nama wajib diisi.';
    if (email.trim() === '') nextErrors.email = 'Email wajib diisi.';
    if (password.length < 8) {
      nextErrors.password = 'Kata sandi minimal 8 karakter.';
    }
    if (password !== passwordConfirmation) {
      nextErrors.password_confirmation = 'Konfirmasi kata sandi tidak sama.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');

    if (!validate()) return;

    setSubmitting(true);

    try {
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        role,
      });

      navigate(resolvePostAuthPath(user.role, redirectTo), { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);

        const mapped: Partial<Record<FieldName, string>> = {};
        (['name', 'email', 'password', 'password_confirmation', 'role'] as FieldName[]).forEach(
          (field) => {
            const message = error.fieldError(field);
            if (message) mapped[field] = message;
          }
        );
        setFieldErrors(mapped);
      } else {
        setFormError('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-xl rounded-xl border border-[#D8D0BB] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#181D31]">Daftar Akun InternTrack</h1>
        <p className="mt-1.5 text-sm text-[#59616B]">
          Pendaftaran publik hanya untuk Student dan Company. Akun Admin dibuat oleh
          administrator sistem.
        </p>

        {hasRedirect && (
          <div className="mt-4 rounded-lg border border-[#678983]/40 bg-[#F0E9D2]/50 p-3 text-xs text-[#181D31]">
            Anda akan diarahkan kembali ke lowongan yang Anda tuju setelah pendaftaran berhasil.
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <fieldset>
            <legend className="mb-1.5 block text-xs font-semibold text-[#181D31]">
              Pilih Peran Akun
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setRole('student');
                  clearError('role');
                }}
                aria-pressed={role === 'student'}
                className={`flex items-center gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                  role === 'student'
                    ? 'border-[#678983] bg-[#678983]/10 text-[#181D31]'
                    : 'border-[#D8D0BB] bg-white text-[#59616B] hover:bg-[#F0E9D2]/40'
                }`}
              >
                <GraduationCap className="h-5 w-5 shrink-0 text-[#4F6E68]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[#181D31]">Student</span>
                  <span className="block text-[11px] text-[#59616B]">
                    SMA/SMK, Diploma, S1 & Lulusan
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('company');
                  clearError('role');
                }}
                aria-pressed={role === 'company'}
                className={`flex items-center gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                  role === 'company'
                    ? 'border-[#678983] bg-[#678983]/10 text-[#181D31]'
                    : 'border-[#D8D0BB] bg-white text-[#59616B] hover:bg-[#F0E9D2]/40'
                }`}
              >
                <Building2 className="h-5 w-5 shrink-0 text-[#4F6E68]" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[#181D31]">Company</span>
                  <span className="block text-[11px] text-[#59616B]">
                    Perusahaan / Mitra Magang
                  </span>
                </span>
              </button>
            </div>
            {fieldErrors.role && (
              <p className="mt-1 text-xs text-rose-700">{fieldErrors.role}</p>
            )}
          </fieldset>

          <div>
            <label htmlFor="reg-name" className="mb-1 block text-xs font-semibold text-[#181D31]">
              {role === 'company' ? 'Nama PIC / Penanggung Jawab' : 'Nama Lengkap'}
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError('name');
              }}
              placeholder={
                role === 'company' ? 'Nama lengkap HR / PIC' : 'Nama sesuai identitas'
              }
              aria-invalid={fieldErrors.name ? true : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-rose-700">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-xs font-semibold text-[#181D31]">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearError('email');
              }}
              placeholder="nama@domain.id"
              aria-invalid={fieldErrors.email ? true : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-700">{fieldErrors.email}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="mb-1 block text-xs font-semibold text-[#181D31]">
                Kata Sandi
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearError('password');
                }}
                placeholder="Minimal 8 karakter"
                aria-invalid={fieldErrors.password ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-700">{fieldErrors.password}</p>
              )}
            </div>
            <div>
              <label
                htmlFor="reg-password-confirmation"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Konfirmasi Kata Sandi
              </label>
              <input
                id="reg-password-confirmation"
                type="password"
                autoComplete="new-password"
                value={passwordConfirmation}
                onChange={(event) => {
                  setPasswordConfirmation(event.target.value);
                  clearError('password_confirmation');
                }}
                placeholder="Ulangi kata sandi"
                aria-invalid={fieldErrors.password_confirmation ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              {fieldErrors.password_confirmation && (
                <p className="mt-1 text-xs text-rose-700">
                  {fieldErrors.password_confirmation}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 p-3 text-xs leading-relaxed text-[#59616B]">
            {role === 'student'
              ? 'Setelah mendaftar, lengkapi Profil Pendidikan sebelum dapat melamar lowongan.'
              : 'Profil perusahaan berstatus Pending hingga dilengkapi dan diverifikasi Admin sebelum dapat mempublikasikan lowongan.'}
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Memproses…' : 'Daftar'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#59616B]">
          Sudah punya akun?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-[#4F6E68] hover:underline"
          >
            Login di sini
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
