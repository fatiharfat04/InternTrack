import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  GraduationCap,
} from 'lucide-react';
import { AppRoute } from '../../types/interntrack';

interface LoginPageProps {
  pendingJobTitle?: string;
  onLogin: (email: string, password: string) => string | null;
  onNavigate: (route: AppRoute) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  pendingJobTitle,
  onLogin,
  onNavigate,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }
    const err = onLogin(email.trim(), password);
    if (err) setError(err);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#181D31]">Masuk ke InternTrack</h1>
        <p className="mt-1.5 text-sm text-[#59616B]">
          Gunakan akun Student, Company, atau Administrator terdaftar Anda.
        </p>

        {pendingJobTitle && (
          <div className="mt-4 rounded-lg border border-[#678983]/40 bg-[#F0E9D2]/50 p-3 text-xs text-[#181D31]">
            Setelah masuk sebagai Student, Anda akan diarahkan kembali ke lowongan{' '}
            <strong>{pendingJobTitle}</strong>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-xs font-semibold text-[#181D31]">
              Alamat Email
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder="nama@domain.ac.id"
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1 block text-xs font-semibold text-[#181D31]">
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="Masukkan kata sandi"
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C]"
          >
            Login
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#59616B]">
          Belum memiliki akun?{' '}
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="font-semibold text-[#4F6E68] hover:underline"
          >
            Daftar sebagai Student atau Company
          </button>
        </p>
      </div>
    </div>
  );
};

interface RegisterPageProps {
  pendingJobTitle?: string;
  onRegister: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'company';
  }) => string | null;
  onNavigate: (route: AppRoute) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  pendingJobTitle,
  onRegister,
  onNavigate,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [role, setRole] = useState<'student' | 'company'>('student');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setError('Seluruh kolom pendaftaran wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (!agreed) {
      setError('Anda harus menyetujui syarat dan ketentuan InternTrack.');
      return;
    }
    const err = onRegister({
      name: name.trim(),
      email: email.trim(),
      password,
      role,
    });
    if (err) setError(err);
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#181D31]">
          Daftar Akun InternTrack
        </h1>
        <p className="mt-1.5 text-sm text-[#59616B]">
          Pendaftaran publik hanya tersedia untuk peran Student dan Company. Akun Admin dikelola melalui database seeder.
        </p>

        {pendingJobTitle && (
          <div className="mt-4 rounded-lg border border-[#678983]/40 bg-[#F0E9D2]/50 p-3 text-xs text-[#181D31]">
            Daftar sebagai Student untuk melanjutkan lamaran pada{' '}
            <strong>{pendingJobTitle}</strong>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#181D31]">
              Pilih Peran Akun
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`flex items-center gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                  role === 'student'
                    ? 'border-[#678983] bg-[#678983]/10 text-[#181D31]'
                    : 'border-[#D8D0BB] bg-white text-[#59616B] hover:bg-[#F0E9D2]/40'
                }`}
              >
                <GraduationCap className="h-5 w-5 shrink-0 text-[#4F6E68]" />
                <div>
                  <p className="text-sm font-semibold text-[#181D31]">Student</p>
                  <p className="text-[11px] text-[#59616B]">
                    SMA/SMK, Diploma, S1 & Lulusan
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('company')}
                className={`flex items-center gap-2.5 rounded-lg border p-3 text-left transition-colors ${
                  role === 'company'
                    ? 'border-[#678983] bg-[#678983]/10 text-[#181D31]'
                    : 'border-[#D8D0BB] bg-white text-[#59616B] hover:bg-[#F0E9D2]/40'
                }`}
              >
                <Building2 className="h-5 w-5 shrink-0 text-[#4F6E68]" />
                <div>
                  <p className="text-sm font-semibold text-[#181D31]">Company</p>
                  <p className="text-[11px] text-[#59616B]">
                    Perusahaan / Mitra Magang
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-name" className="mb-1 block text-xs font-semibold text-[#181D31]">
              {role === 'company' ? 'Nama PIC / Penanggung Jawab' : 'Nama Lengkap'}
            </label>
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder={role === 'company' ? 'Nama lengkap HR / PIC' : 'Nama sesuai identitas'}
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-xs font-semibold text-[#181D31]">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder="nama@domain.id"
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-pass" className="mb-1 block text-xs font-semibold text-[#181D31]">
                Kata Sandi
              </label>
              <input
                id="reg-pass"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Min. 6 karakter"
                className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
              />
            </div>
            <div>
              <label htmlFor="reg-pass-conf" className="mb-1 block text-xs font-semibold text-[#181D31]">
                Konfirmasi Kata Sandi
              </label>
              <input
                id="reg-pass-conf"
                type="password"
                value={passwordConfirm}
                onChange={(e) => {
                  setPasswordConfirm(e.target.value);
                  setError('');
                }}
                placeholder="Ulangi kata sandi"
                className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 p-3 text-xs text-[#59616B]">
            {role === 'student'
              ? 'Setelah mendaftar, Anda akan diarahkan untuk melengkapi Profil Pendidikan sebelum dapat melamar lowongan.'
              : 'Profil perusahaan akan berstatus Pending hingga dilengkapi, diajukan, dan diverifikasi oleh Admin sebelum dapat mempublikasikan lowongan.'}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#59616B]">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                setError('');
              }}
              className="mt-0.5 h-4 w-4 rounded border-[#D8D0BB] accent-[#678983]"
            />
            <span>
              Saya menyetujui Syarat & Ketentuan serta Kebijakan Privasi penggunaan platform InternTrack.
            </span>
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C]"
          >
            Register
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#59616B]">
          Sudah punya akun?{' '}
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="font-semibold text-[#4F6E68] hover:underline"
          >
            Login di sini
          </button>
        </p>
      </div>
    </div>
  );
};
