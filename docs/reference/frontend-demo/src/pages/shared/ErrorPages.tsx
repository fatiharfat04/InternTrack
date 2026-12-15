import React from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  Clock,
  FileQuestion,
  Gauge,
  Home,
  ShieldBan,
} from 'lucide-react';
import { ErrorCode } from '../../types/interntrack';

interface ErrorPageProps {
  code: ErrorCode;
  onSelectCode: (code: ErrorCode) => void;
  onGoHome: () => void;
  onGoBack: () => void;
}

const ERROR_COPY: Record<
  ErrorCode,
  {
    title: string;
    description: string;
    guidance: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  '403': {
    title: 'Akses Ditolak (403 Forbidden)',
    description:
      'Anda tidak memiliki izin untuk membuka halaman atau sumber daya ini. Hak akses dibatasi berdasarkan peran akun dan kepemilikan data.',
    guidance:
      'Pastikan Anda masuk dengan peran akun yang sesuai atau kembali ke beranda dashboard Anda.',
    icon: ShieldBan,
  },
  '404': {
    title: 'Halaman Tidak Ditemukan (404 Not Found)',
    description:
      'Halaman atau data lowongan yang Anda cari tidak tersedia, telah dipindahkan, atau tautan yang dibuka sudah tidak valid.',
    guidance:
      'Periksa kembali alamat tujuan Anda atau jelajahi daftar lowongan aktif pada halaman utama.',
    icon: FileQuestion,
  },
  '419': {
    title: 'Sesi Halaman Kedaluwarsa (419 Page Expired)',
    description:
      'Token keamanan formulir Anda telah kedaluwarsa karena halaman tidak aktif terlalu lama.',
    guidance:
      'Muat ulang halaman atau kembali ke formulir sebelumnya untuk mengirimkan data kembali dengan aman.',
    icon: Clock,
  },
  '429': {
    title: 'Terlalu Banyak Permintaan (429 Too Many Requests)',
    description:
      'Sistem mendeteksi terlalu banyak permintaan dalam waktu singkat dari sesi Anda.',
    guidance:
      'Harap tunggu beberapa saat sebelum mencoba mengirim permintaan kembali.',
    icon: Gauge,
  },
  '500': {
    title: 'Terjadi Gangguan Sistem (500 Internal Server Error)',
    description:
      'Layanan mengalami kendala internal saat memproses permintaan Anda. Data Anda tetap aman.',
    guidance:
      'Silakan coba beberapa saat lagi atau kembali ke halaman utama untuk melanjutkan aktivitas.',
    icon: AlertOctagon,
  },
};

export const ErrorPage: React.FC<ErrorPageProps> = ({
  code,
  onSelectCode,
  onGoHome,
  onGoBack,
}) => {
  const detail = ERROR_COPY[code];
  const Icon = detail.icon;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F0E9D2] px-4 py-12 text-[#181D31]">
      <div className="w-full max-w-xl rounded-xl border border-[#D8D0BB] bg-white p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#181D31] text-[#F0E9D2]">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="font-mono-tabular mt-5 text-sm font-semibold text-[#4F6E68]">
          Kode Status {code}
        </p>
        <h1 className="mt-1.5 text-2xl font-bold text-[#181D31]">
          {detail.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
          {detail.description}
        </p>
        <p className="mt-2 rounded-lg border border-[#D8D0BB] bg-[#E6DDC4]/45 px-4 py-3 text-xs leading-relaxed text-[#181D31]">
          {detail.guidance}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali</span>
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#52716C]"
          >
            <Home className="h-4 w-4" />
            <span>Kembali ke Beranda Aman</span>
          </button>
        </div>

        <div className="mt-8 border-t border-[#D8D0BB] pt-4">
          <p className="mb-2 text-[11px] font-medium text-[#59616B]">
            Pratinjau Halaman Error UI-19 lainnya:
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {(['403', '404', '419', '429', '500'] as ErrorCode[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onSelectCode(c)}
                className={`font-mono-tabular rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  c === code
                    ? 'bg-[#181D31] text-white'
                    : 'border border-[#D8D0BB] bg-white text-[#59616B] hover:text-[#181D31]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
