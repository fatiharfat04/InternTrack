import { AlertCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../../components/ui/PageLoader';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../lib/api';
import { ROLE_HOME } from '../../types/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');

    const nextErrors: Record<string, string> = {};
    if (email.trim() === '') nextErrors.email = 'Email wajib diisi.';
    if (password === '') nextErrors.password = 'Kata sandi wajib diisi.';

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);

    try {
      const user = await login({ email: email.trim(), password });
      const destination =
        redirectTo && redirectTo !== '/login' && redirectTo !== '/register'
          ? redirectTo
          : ROLE_HOME[user.role];

      navigate(destination, { replace: true });
    } catch (error) {
      setFieldErrors({});

      if (error instanceof ApiError) {
        setFormError(error.message);

        const emailError = error.fieldError('email');
        const passwordError = error.fieldError('password');
        if (emailError || passwordError) {
          setFieldErrors({
            ...(emailError ? { email: emailError } : {}),
            ...(passwordError ? { password: passwordError } : {}),
          });
        }
      } else {
        setFormError('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-lg rounded-xl border border-[#D8D0BB] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#181D31]">Masuk ke InternTrack</h1>
        <p className="mt-1.5 text-sm text-[#59616B]">
          Gunakan akun Student, Company, atau Administrator terdaftar Anda.
        </p>

        {redirectTo && redirectTo !== '/login' && redirectTo !== '/register' && (
          <div className="mt-4 rounded-lg border border-[#678983]/40 bg-[#F0E9D2]/50 p-3 text-xs text-[#181D31]">
            Anda akan diarahkan kembali ke halaman yang Anda tuju setelah masuk.
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Alamat Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setFieldErrors((current) => ({ ...current, email: '' }));
              }}
              placeholder="nama@domain.ac.id"
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            {fieldErrors.email && (
              <p id="login-email-error" className="mt-1 text-xs text-rose-700">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, password: '' }));
              }}
              placeholder="Masukkan kata sandi"
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            {fieldErrors.password && (
              <p id="login-password-error" className="mt-1 text-xs text-rose-700">
                {fieldErrors.password}
              </p>
            )}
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
            {submitting ? 'Memproses…' : 'Login'}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-[#59616B]">
            Demi keamanan, percobaan login yang gagal dibatasi 5 kali per menit.
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-[#59616B]">
          Belum memiliki akun?{' '}
          <Link to="/register" className="font-semibold text-[#4F6E68] hover:underline">
            Daftar sebagai Student atau Company
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
