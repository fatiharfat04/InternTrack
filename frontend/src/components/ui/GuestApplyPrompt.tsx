import { LogIn, UserPlus, X } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface GuestApplyPromptProps {
  jobId: number | null;
  jobTitle?: string;
  onClose: () => void;
}

/**
 * UI-21: ajakan Login atau Register saat Pengunjung menekan Lamar.
 * Setelah berhasil masuk/daftar, Pengunjung dikembalikan ke lowongan yang sama
 * (FR-09) dengan formulir lamaran terbuka.
 */
export function GuestApplyPrompt({ jobId, jobTitle, onClose }: GuestApplyPromptProps) {
  const navigate = useNavigate();

  useEffect(() => {
    if (jobId === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jobId, onClose]);

  if (jobId === null) return null;

  const destination = `/jobs/${jobId}?apply=1`;

  const goTo = (path: '/login' | '/register') => {
    onClose();
    navigate(path, { state: { from: destination } });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181D31]/50 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guest-apply-title"
        className="w-full max-w-md rounded-xl border border-[#D8D0BB] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#4F6E68]">
              Lamaran Lowongan
            </p>
            <h2 id="guest-apply-title" className="mt-1 text-lg font-bold text-[#181D31]">
              Masuk untuk Melamar
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ajakan login"
            className="rounded-lg p-1.5 text-[#59616B] transition-colors hover:bg-[#E6DDC4]/60 hover:text-[#181D31]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#59616B]">
          {jobTitle ? (
            <>
              Untuk melamar posisi <span className="font-semibold text-[#181D31]">{jobTitle}</span>,
              silakan login atau daftar akun Student terlebih dahulu.
            </>
          ) : (
            'Untuk melamar lowongan ini, silakan login atau daftar akun Student terlebih dahulu.'
          )}{' '}
          Anda akan diarahkan kembali ke lowongan ini setelah berhasil masuk.
        </p>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => goTo('/login')}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Login
          </button>
          <button
            type="button"
            onClick={() => goTo('/register')}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Register
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-lg px-4 py-2 text-xs font-semibold text-[#59616B] transition-colors hover:bg-[#E6DDC4]/40 hover:text-[#181D31]"
        >
          Batal
        </button>
      </div>
    </div>
  );
}
