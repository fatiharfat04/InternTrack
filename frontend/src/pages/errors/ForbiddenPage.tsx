import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AuthShell } from '../../components/ui/PageLoader';

interface ErrorPageProps {
  code: string;
  title: string;
  description: string;
  actions?: ReactNode;
}

const PRIMARY_BUTTON =
  'rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]';
const SECONDARY_BUTTON =
  'rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50';

function reloadPage(): void {
  window.location.reload();
}

function DefaultActions() {
  return (
    <>
      <Link to="/" className={PRIMARY_BUTTON}>
        Kembali ke Beranda
      </Link>
      <Link to="/login" className={SECONDARY_BUTTON}>
        Halaman Login
      </Link>
    </>
  );
}

function ErrorPageShell({ code, title, description, actions }: ErrorPageProps) {
  return (
    <AuthShell>
      <div className="w-full max-w-lg rounded-xl border border-[#D8D0BB] bg-white p-8 text-center">
        <p className="text-4xl font-bold tracking-tight text-[#4F6E68]">{code}</p>
        <h1 className="mt-3 text-xl font-bold text-[#181D31]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#59616B]">{description}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {actions ?? <DefaultActions />}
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

/** UI-19 404: halaman atau data tidak ditemukan. */
export function NotFoundPage() {
  return (
    <ErrorPageShell
      code="404"
      title="Halaman Tidak Ditemukan"
      description="Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan."
    />
  );
}

/** UI-19 419: token CSRF/sesi formulir berakhir. */
export function SessionExpiredPage() {
  return (
    <ErrorPageShell
      code="419"
      title="Sesi Formulir Berakhir"
      description="Sesi formulir Anda telah berakhir atau token keamanan tidak valid. Muat ulang halaman lalu coba lagi."
      actions={
        <>
          <button type="button" onClick={reloadPage} className={PRIMARY_BUTTON}>
            Muat Ulang Halaman
          </button>
          <Link to="/login" className={SECONDARY_BUTTON}>
            Masuk Kembali
          </Link>
        </>
      }
    />
  );
}

/** UI-19 429: permintaan dibatasi sementara (rate limit). */
export function TooManyRequestsPage() {
  return (
    <ErrorPageShell
      code="429"
      title="Terlalu Banyak Permintaan"
      description="Anda telah melakukan terlalu banyak permintaan dalam waktu singkat. Tunggu beberapa saat lalu coba lagi."
      actions={
        <>
          <button type="button" onClick={reloadPage} className={PRIMARY_BUTTON}>
            Coba Lagi
          </button>
          <Link to="/" className={SECONDARY_BUTTON}>
            Kembali ke Beranda
          </Link>
        </>
      }
    />
  );
}

/** UI-19 500: galat tak terduga pada server. */
export function ServerErrorPage() {
  return (
    <ErrorPageShell
      code="500"
      title="Terjadi Kesalahan Server"
      description="Server mengalami kendala saat memproses permintaan Anda. Silakan muat ulang halaman atau coba beberapa saat lagi."
      actions={
        <>
          <button type="button" onClick={reloadPage} className={PRIMARY_BUTTON}>
            Muat Ulang Halaman
          </button>
          <Link to="/" className={SECONDARY_BUTTON}>
            Kembali ke Beranda
          </Link>
        </>
      }
    />
  );
}
