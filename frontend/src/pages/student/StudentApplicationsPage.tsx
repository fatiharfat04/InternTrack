import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  MapPin,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { APPLICATION_STATUS_BADGE_CLASS } from '../../lib/applicationStatus';
import { formatDateTime } from '../../lib/format';
import {
  APPLICATION_STATUS_LABEL,
  isFinalApplicationStatus,
  type Application,
  type PaginationMeta,
} from '../../types/api';

/**
 * UI-08: riwayat lamaran Student (FR-11, FR-27; APP-02, APP-04) dengan status
 * terkini, tautan timeline, dan pembatalan lamaran yang belum berstatus akhir.
 */
export function StudentApplicationsPage() {
  const [page, setPage] = useState(1);
  const [applications, setApplications] = useState<Application[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.studentApplications
      .list({ page })
      .then((result) => {
        if (!active) return;
        setApplications(result.items);
        setMeta(result.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setApplications([]);
        setMeta(null);
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat daftar lamaran. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const handleConfirmWithdraw = async () => {
    if (withdrawTarget === null) return;

    const target = withdrawTarget;
    setWithdrawing(true);
    setActionError('');
    setNotice('');

    try {
      const updated = await api.studentApplications.withdraw(target.id);
      setApplications((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setWithdrawTarget(null);
      setNotice(`Lamaran untuk posisi "${target.job.title}" berhasil dibatalkan.`);
    } catch (caught: unknown) {
      setWithdrawTarget(null);
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat membatalkan lamaran. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
            Riwayat Lamaran
          </p>
          <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
            <FileText className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
            Lamaran Saya
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
            Pantau status lamaran yang pernah Anda kirim, buka timeline perubahan status, dan
            batalkan lamaran yang belum berstatus akhir.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
        >
          Cari Lowongan
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {meta && !loading && !loadError && (
        <p className="text-sm text-[#59616B]">
          {meta.total > 0
            ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} lamaran`
            : 'Tidak ada lamaran'}
        </p>
      )}

      {loading && <PageLoader label="Memuat daftar lamaran…" />}

      {!loading && loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-start gap-2 text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p role="alert" className="text-sm font-medium">
              {loadError}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !loadError && applications.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <FileText className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">Belum Ada Lamaran</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            Anda belum pernah mengirim lamaran. Telusuri lowongan magang yang tersedia dan kirim
            lamaran dengan CV PDF.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            Cari Lowongan
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}

      {!loading && !loadError && applications.length > 0 && (
        <>
          <div className="space-y-4">
            {applications.map((application) => {
              const final = isFinalApplicationStatus(application.status);

              return (
                <article
                  key={application.id}
                  className="rounded-xl border border-[#D8D0BB] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${APPLICATION_STATUS_BADGE_CLASS[application.status]}`}
                        >
                          {APPLICATION_STATUS_LABEL[application.status]}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#678983]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F6E68]">
                          <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                          {application.job.category.name}
                        </span>
                      </div>
                      <h2 className="mt-2 text-lg font-semibold text-[#181D31]">
                        {application.job.title}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#59616B]">
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                        {application.job.company.name}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#59616B]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {application.job.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      Dikirim {formatDateTime(application.applied_at)}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BB] pt-4">
                    <Link
                      to={`/student/applications/${application.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4F6E68]"
                    >
                      Lihat Detail
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>

                    {!final && (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError('');
                          setNotice('');
                          setWithdrawTarget(application);
                        }}
                        disabled={withdrawing}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Batalkan Lamaran
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {meta && meta.last_page > 1 && (
            <nav
              aria-label="Paginasi lamaran"
              className="flex flex-wrap items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || meta.current_page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Sebelumnya
              </button>
              <span className="text-sm text-[#59616B]">
                Halaman {meta.current_page} dari {meta.last_page}
              </span>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={loading || meta.current_page >= meta.last_page}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}

      {withdrawTarget !== null && (
        <ConfirmDialog
          title="Batalkan Lamaran?"
          description={`Lamaran untuk posisi "${withdrawTarget.job.title}" di ${withdrawTarget.job.company.name} akan dibatalkan. Status lamaran tidak dapat dikembalikan setelah dibatalkan.`}
          confirmLabel="Batalkan Lamaran"
          busy={withdrawing}
          onConfirm={handleConfirmWithdraw}
          onCancel={() => {
            if (!withdrawing) setWithdrawTarget(null);
          }}
        />
      )}
    </div>
  );
}
