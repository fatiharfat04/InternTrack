import React, { useState } from 'react';
import { BriefcaseBusiness, Mail, MapPin, Menu, X } from 'lucide-react';
import { AppRoute, ErrorCode, User } from '../../types/interntrack';
import { Modal } from '../ui/Modal';

interface PublicLayoutProps {
  currentUser: User | null;
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onTriggerError: (code: ErrorCode) => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  currentUser,
  currentRoute,
  onNavigate,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'terms' | 'privacy' | 'guide' | null>(null);

  const dashboardRouteForUser = (): AppRoute => {
    if (!currentUser) return 'login';
    if (currentUser.role === 'student') return 'student-dashboard';
    if (currentUser.role === 'company') return 'company-dashboard';
    return 'admin-dashboard';
  };

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-hidden bg-[#F0E9D2] text-[#181D31]">
      <header className="sticky top-0 z-30 border-b border-[#D8D0BB] bg-[#F0E9D2]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('public-jobs')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#181D31] whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#181D31] text-[#F0E9D2]">
              <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>InternTrack</span>
          </button>

          {/* Zone 2: Primary Public Navigation */}
          <nav
            aria-label="Navigasi Publik"
            className="hidden items-center gap-7 text-sm font-medium text-[#59616B] md:flex"
          >
            <button
              type="button"
              onClick={() => onNavigate('public-jobs')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#181D31] ${
                currentRoute === 'public-jobs' || currentRoute === 'job-detail'
                  ? 'text-[#181D31] underline decoration-[#678983] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Lowongan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#181D31] ${
                currentRoute === 'login'
                  ? 'text-[#181D31] underline decoration-[#678983] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#181D31] ${
                currentRoute === 'register'
                  ? 'text-[#181D31] underline decoration-[#678983] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Register
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="hidden items-center gap-3 md:flex shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => onNavigate(dashboardRouteForUser())}
                className="rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#52716C] whitespace-nowrap shrink-0"
              >
                Buka Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#52716C] whitespace-nowrap shrink-0"
              >
                Daftar Sekarang
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="rounded-lg p-2 text-[#181D31] hover:bg-[#E6DDC4] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#D8D0BB] bg-[#F0E9D2] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  onNavigate('public-jobs');
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#181D31] hover:bg-[#E6DDC4]"
              >
                Lowongan
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('login');
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#181D31] hover:bg-[#E6DDC4]"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('register');
                  setMobileMenuOpen(false);
                }}
                className="rounded-lg bg-[#678983] px-3 py-2.5 text-left text-sm font-semibold text-white"
              >
                Register
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="min-w-0 flex-1">{children}</main>

      <footer className="mt-12 border-t border-[#181D31]/15 bg-[#181D31] text-[#E6DDC4]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand & Official Identity */}
            <div className="min-w-0 space-y-4 sm:col-span-2 lg:col-span-6">
              <button
                type="button"
                onClick={() => onNavigate('public-jobs')}
                className="flex items-center gap-2.5 text-left text-lg font-bold tracking-tight text-[#F0E9D2]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#678983] text-white">
                  <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>InternTrack</span>
              </button>
              <p className="max-w-md text-xs leading-relaxed text-[#E6DDC4]/80 sm:text-sm">
                Internship Management & Recruitment Platform resmi yang menghubungkan siswa SMA/MA dan SMK, mahasiswa Diploma (D1–D4), Sarjana (S1), lulusan, institusi pendidikan, dan perusahaan mitra terverifikasi.
              </p>
              <div className="space-y-1.5 pt-1 text-xs text-[#E6DDC4]/80">
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#9DB5B0]" aria-hidden="true" />
                  <span>sekretariat@interntrack.id</span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9DB5B0]" aria-hidden="true" />
                  <span>Jl. Jend. Sudirman Kav. 52–53, Jakarta Selatan</span>
                </p>
              </div>
            </div>

            {/* Portal Navigation */}
            <div className="min-w-0 space-y-3 lg:col-span-3">
              <h2 className="text-xs font-bold tracking-wide text-[#F0E9D2]">
                Portal Publik
              </h2>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('public-jobs')}
                    className="text-[#E6DDC4]/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    Lowongan Magang
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="text-[#E6DDC4]/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    Login Akun
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="text-[#E6DDC4]/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    Register Student & Company
                  </button>
                </li>
              </ul>
            </div>

            {/* Official Governance & Policies */}
            <div className="min-w-0 space-y-3 lg:col-span-3">
              <h2 className="text-xs font-bold tracking-wide text-[#F0E9D2]">
                Tata Kelola & Kebijakan
              </h2>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('guide')}
                    className="text-[#E6DDC4]/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    Panduan Pendaftaran & Verifikasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('terms')}
                    className="text-[#E6DDC4]/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    Syarat & Ketentuan Layanan
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('privacy')}
                    className="text-[#E6DDC4]/80 transition-colors hover:text-white hover:underline underline-offset-4"
                  >
                    Kebijakan Privasi & Perlindungan CV
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-[#E6DDC4]/75 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 InternTrack. Seluruh hak cipta dilindungi.</p>
            <p>Platform Manajemen Magang & Rekrutmen Terverifikasi</p>
          </div>
        </div>
      </footer>

      {/* Official Policy / Guide Modal */}
      <Modal
        isOpen={Boolean(infoModal)}
        onClose={() => setInfoModal(null)}
        title={
          infoModal === 'terms'
            ? 'Syarat & Ketentuan Layanan InternTrack'
            : infoModal === 'privacy'
            ? 'Kebijakan Privasi & Perlindungan Berkas CV'
            : 'Panduan Pendaftaran & Verifikasi Perusahaan'
        }
        size="md"
      >
        {infoModal === 'terms' && (
          <div className="space-y-3 text-xs leading-relaxed text-[#59616B]">
            <p>
              1. Pendaftaran publik InternTrack hanya diperuntukkan bagi peran <strong className="text-[#181D31]">Student</strong> (SMA/MA, SMK, Diploma, Sarjana, dan lulusan) serta <strong className="text-[#181D31]">Company</strong>.
            </p>
            <p>
              2. Kandidat wajib melengkapi Profil Pendidikan sebelum mengajukan lamaran dan hanya dapat mengirim satu lamaran aktif per lowongan sebelum tenggat waktu berakhir.
            </p>
            <p>
              3. Perusahaan wajib memperoleh persetujuan verifikasi Admin (<strong className="text-[#181D31]">Approved</strong>) sebelum dapat mempublikasikan lowongan magang ke portal publik.
            </p>
          </div>
        )}
        {infoModal === 'privacy' && (
          <div className="space-y-3 text-xs leading-relaxed text-[#59616B]">
            <p>
              InternTrack menjaga kerahasiaan data pribadi dan berkas Curriculum Vitae (CV) pelamar. Akses pratinjau maupun pengunduhan berkas CV hanya diberikan kepada perusahaan pemilik lowongan yang dilamar.
            </p>
            <p>
              Administrator platform hanya melakukan pemantauan agregat serta status rekrutmen secara baca-saja dan tidak memiliki akses terhadap berkas CV kandidat.
            </p>
          </div>
        )}
        {infoModal === 'guide' && (
          <div className="space-y-3 text-xs leading-relaxed text-[#59616B]">
            <p>
              <strong className="text-[#181D31]">Untuk Student:</strong> Daftarkan akun Student, lengkapi seluruh kolom Profil Pendidikan (jenjang, status studi, institusi, jurusan, periode/tahun lulus, dan telepon), lalu ajukan lamaran beserta CV PDF pada lowongan yang tersedia.
            </p>
            <p>
              <strong className="text-[#181D31]">Untuk Company:</strong> Daftarkan akun Company, lengkapi identitas resmi perusahaan pada menu Profil Perusahaan, ajukan verifikasi ke Admin, dan mulai kelola lowongan serta jadwal wawancara kandidat setelah disetujui.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};
