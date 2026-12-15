import { Link } from 'react-router-dom';
import { AuthShell } from '../../components/ui/PageLoader';

interface ErrorPageProps {
  code: string;
  title: string;
  description: string;
}

function ErrorPageShell({ code, title, description }: ErrorPageProps) {
  return (
    <AuthShell>
      <div className="w-full max-w-lg rounded-xl border border-[#D8D0BB] bg-white p-8 text-center">
        <p className="text-4xl font-bold tracking-tight text-[#678983]">{code}</p>
        <h1 className="mt-3 text-xl font-bold text-[#181D31]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#59616B]">{description}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#52716C]"
          >
            Kembali ke Beranda
          </Link>
          <Link
            to="/login"
            className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
          >
            Halaman Login
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

/** UI-19 403: pengguna tidak memiliki izin untuk halaman/role ini. */
export function ForbiddenPage() {
  return (
    <ErrorPageShell
      code="403"
      title="Akses Ditolak"
      description="Akun Anda tidak memiliki izin untuk membuka halaman ini. Jika menurut Anda ini keliru, hubungi Administrator."
    />
  );
}

export function NotFoundPage() {
  return (
    <ErrorPageShell
      code="404"
      title="Halaman Tidak Ditemukan"
      description="Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan."
    />
  );
}
