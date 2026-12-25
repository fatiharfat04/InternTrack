import { LogOut, UserRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ROLE_HOME, ROLE_LABEL } from '../../types/api';

interface AppLayoutProps {
  children: ReactNode;
}

/**
 * Kerangka halaman dengan navbar sesuai aktor (Tabel 9 SRS): tamu melihat
 * menu Lowongan serta tombol Login/Register, pengguna login melihat menu
 * sesuai role dan tombol Logout.
 */
export function AppLayout({ children }: AppLayoutProps) {
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const home = user === null ? '/' : ROLE_HOME[user.role];

  const navItems: Array<{ to: string; label: string; end: boolean }> =
    user === null
      ? [{ to: '/', label: 'Lowongan', end: true }]
      : [
          { to: home, label: 'Beranda', end: true },
          ...(user.role === 'student'
            ? [
                { to: '/', label: 'Lowongan', end: true },
                { to: '/student/applications', label: 'Lamaran Saya', end: false },
                { to: '/student/interviews', label: 'Jadwal Wawancara', end: false },
                { to: '/student/education', label: 'Profil Pendidikan', end: false },
              ]
            : []),
          ...(user.role === 'company'
            ? [
                { to: '/company/jobs', label: 'Lowongan Saya', end: false },
                { to: '/company/applicants', label: 'Pelamar', end: false },
                { to: '/company/profile', label: 'Profil Perusahaan', end: false },
              ]
            : []),
          ...(user.role === 'admin'
            ? [
                { to: '/admin/users', label: 'Pengguna', end: false },
                { to: '/admin/companies', label: 'Perusahaan', end: false },
                { to: '/admin/categories', label: 'Kategori', end: false },
                { to: '/admin/monitoring', label: 'Lowongan dan Lamaran', end: false },
                { to: '/admin/statistics', label: 'Statistik', end: false },
              ]
            : []),
          { to: '/notifications', label: 'Notifikasi', end: false },
          { to: '/account', label: 'Akun', end: false },
        ];

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await logout();
    } finally {
      setLoggingOut(false);
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F0E9D2]">
      <header className="sticky top-0 z-40 border-b border-[#D8D0BB] bg-[#F0E9D2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <Link
              to={home}
              className="text-lg font-bold tracking-tight text-[#181D31]"
            >
              Intern<span className="text-[#4F6E68]">Track</span>
            </Link>
            <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={`${item.to}-${item.label}`}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#678983]/15 text-[#181D31]'
                        : 'text-[#59616B] hover:bg-[#E6DDC4]/60 hover:text-[#181D31]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {user !== null ? (
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-[#181D31]">{user.name}</p>
                <p className="text-[11px] font-medium uppercase tracking-wide text-[#59616B]">
                  {ROLE_LABEL[user.role]}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#678983]/15 text-[#4F6E68]">
                <UserRound className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {loggingOut ? 'Keluar…' : 'Keluar'}
              </button>
            </div>
          ) : status === 'ready' ? (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Register
              </Link>
            </div>
          ) : (
            <span className="h-9 w-24" aria-hidden="true" />
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-[#D8D0BB] px-4 py-4 text-center text-xs text-[#59616B]">
        InternTrack — sistem manajemen magang dan rekrutmen.
      </footer>
    </div>
  );
}
