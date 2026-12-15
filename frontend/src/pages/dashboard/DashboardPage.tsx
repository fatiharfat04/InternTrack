import { CalendarClock, FileText, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_LABEL } from '../../types/api';

const ROLE_DESCRIPTION = {
  student:
    'Lengkapi profil pendidikan, telusuri lowongan, dan pantau status lamaran Anda.',
  company:
    'Kelola profil perusahaan, publikasikan lowongan, dan proses pelamar magang.',
  admin:
    'Verifikasi perusahaan, kelola pengguna dan kategori, serta pantau statistik platform.',
} as const;

/**
 * Beranda sementara setelah login. Modul dashboard per role dibangun pada fase
 * berikutnya sesuai urutan FR di SRS.
 */
export function DashboardPage() {
  const { user } = useAuth();

  if (user === null) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#181D31]">
          Selamat datang, {user.name}
        </h1>
        <p className="mt-1 text-sm text-[#59616B]">{ROLE_DESCRIPTION[user.role]}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
          <div className="flex items-center gap-2 text-[#4F6E68]">
            <UserRound className="h-4 w-4" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#181D31]">Akun Anda</h2>
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#59616B]">Nama</dt>
              <dd className="font-medium text-[#181D31]">{user.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#59616B]">Email</dt>
              <dd className="break-all font-medium text-[#181D31]">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#59616B]">Peran</dt>
              <dd className="font-medium text-[#181D31]">{ROLE_LABEL[user.role]}</dd>
            </div>
          </dl>
          <Link
            to="/account"
            className="mt-4 inline-flex text-sm font-semibold text-[#4F6E68] hover:underline"
          >
            Kelola profil akun
          </Link>
        </section>

        <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
          <div className="flex items-center gap-2 text-[#4F6E68]">
            <FileText className="h-4 w-4" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#181D31]">Modul berikutnya</h2>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-[#59616B]">
            <li className="flex items-start gap-2">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
              <span>Dashboard, lowongan, lamaran, dan wawancara akan tersedia bertahap.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
              <span>Sesi login aman berbasis cookie; tidak ada token di penyimpanan browser.</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
