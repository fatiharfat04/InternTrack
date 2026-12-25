import {
  ArrowRight,
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardList,
  FileText,
  GraduationCap,
  ShieldCheck,
  Tags,
  UserRound,
  Users,
} from 'lucide-react';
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
 * Beranda setelah login. Tautan cepat diarahkan ke modul yang sudah tersedia;
 * modul lain menyusul sesuai urutan FR di SRS.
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
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F6E68] hover:underline"
          >
            Kelola profil akun
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {user.role === 'student' && (
          <>
            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Profil Pendidikan</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Lengkapi jenjang, status, institusi, jurusan, serta kelas atau semester berjalan
                (atau tahun lulus). Profil yang lengkap menjadi syarat sebelum mengirim lamaran.
              </p>
              <Link
                to="/student/education"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Buka Profil Pendidikan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Lamaran Saya</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Lihat riwayat lamaran, pantau timeline perubahan status, dan batalkan lamaran yang
                belum berstatus akhir.
              </p>
              <Link
                to="/student/applications"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Lihat Lamaran Saya
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Jadwal Wawancara</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Periksa waktu, lokasi atau tautan, dan catatan wawancara yang dijadwalkan
                perusahaan untuk lamaran Anda.
              </p>
              <Link
                to="/student/interviews"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Lihat Jadwal Wawancara
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>
          </>
        )}

        {user.role === 'company' && (
          <>
            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Profil Perusahaan</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Lengkapi nama, deskripsi, dan alamat perusahaan, lalu ajukan verifikasi. Perusahaan
                berstatus Approved dapat mempublikasikan lowongan.
              </p>
              <Link
                to="/company/profile"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Buka Profil Perusahaan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Lowongan Saya</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Buat lowongan sebagai Draft, publikasikan setelah perusahaan terverifikasi, lalu
                tutup atau hapus lowongan yang tidak lagi digunakan.
              </p>
              <Link
                to="/company/jobs"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Kelola Lowongan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <Users className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Pelamar</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Tinjau profil pendidikan dan CV pelamar, perbarui status seleksi, serta jadwalkan
                wawancara untuk lamaran berstatus Shortlisted atau Interview.
              </p>
              <Link
                to="/company/applicants"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Kelola Pelamar
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>
          </>
        )}

        {user.role === 'admin' && (
          <>
            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <Users className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Manajemen Pengguna</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Lihat daftar akun Student, Company, dan Admin, nonaktifkan atau aktifkan akses,
                serta hapus akun yang tidak memiliki lowongan atau lamaran.
              </p>
              <Link
                to="/admin/users"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Kelola Pengguna
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Verifikasi Perusahaan</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Tinjau perusahaan berstatus Pending yang telah mengajukan verifikasi, lalu tetapkan
                disetujui atau ditolak beserta alasannya.
              </p>
              <Link
                to="/admin/companies"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Tinjau Verifikasi
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <Tags className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Manajemen Kategori</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Tambah, ubah, dan hapus kategori lowongan. Kategori yang masih dipakai lowongan
                tidak dapat dihapus.
              </p>
              <Link
                to="/admin/categories"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Kelola Kategori
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">
                  Pemantauan Lowongan dan Lamaran
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Pantau seluruh lowongan dan lamaran lintas perusahaan secara baca-saja, dengan
                filter status, perusahaan, dan lowongan. Berkas CV pelamar tidak dapat diakses
                Admin.
              </p>
              <Link
                to="/admin/monitoring"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Buka Pemantauan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>

            <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
              <div className="flex items-center gap-2 text-[#4F6E68]">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-[#181D31]">Statistik Platform</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
                Lihat grafik jumlah pengguna, perusahaan, lowongan, dan lamaran, lalu ekspor
                ringkasan statistik platform ke dokumen PDF.
              </p>
              <Link
                to="/admin/statistics"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Lihat Statistik
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
