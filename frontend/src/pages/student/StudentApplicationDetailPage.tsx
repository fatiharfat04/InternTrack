import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FileText,
  History,
  MapPin,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { APPLICATION_STATUS_BADGE_CLASS } from '../../lib/applicationStatus';
import { formatDate, formatDateTime } from '../../lib/format';
import {
  APPLICATION_STATUS_LABEL,
  isFinalApplicationStatus,
  type ApplicationDetail,
  type ApplicationStatusHistory,
} from '../../types/api';

interface LoadError {
  status?: number;
  message: string;
}

function historyTitle(history: ApplicationStatusHistory): string {
  const nextLabel = APPLICATION_STATUS_LABEL[history.new_status];

  if (history.old_status === null) {
    return `Lamaran dikirim (${nextLabel})`;
  }

  return `${APPLICATION_STATUS_LABEL[history.old_status]} → ${nextLabel}`;
}

/**
 * UI-08: detail lamaran Student dengan timeline status (FR-12; APP-03) dan
 * pembatalan lamaran non-akhir (FR-27; APP-04).
 */
export function StudentApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    let active = true;

    if (id === undefined) {
      setLoading(false);
      setLoadError({ status: 404, message: 'Lamaran tidak ditemukan.' });
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError(null);

    api.studentApplications
      .get(id)
      .then((result) => {
        if (!active) return;
        setDetail(result);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setDetail(null);

        if (caught instanceof ApiError) {
          setLoadError({
            status: caught.status,
            message:
              caught.status === 404
                ? 'Lamaran tidak ditemukan atau bukan milik akun Anda.'
                : caught.message,
          });
        } else {
          setLoadError({
            message: 'Tidak dapat memuat detail lamaran. Periksa koneksi lalu coba lagi.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const handleConfirmWithdraw = async () => {
    if (detail === null) return;

    setWithdrawing(true);
    setActionError('');
    setNotice('');

    try {
      await api.studentApplications.withdraw(detail.id);
      setConfirming(false);
      setNotice('Lamaran berhasil dibatalkan.');
      setReloadKey((key) => key + 1);
    } catch (caught: unknown) {
      setConfirming(false);
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat membatalkan lamaran. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return <PageLoader label="Memuat detail lamaran…" />;
  }

  if (loadError !== null || detail === null) {
    const notFound = loadError?.status === 404;

    return (
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center">
        <p className="text-4xl font-bold tracking-tight text-[#678983]">{notFound ? '404' : '!'}</p>
        <h1 className="mt-3 text-xl font-bold text-[#181D31]">
          {notFound ? 'Lamaran Tidak Ditemukan' : 'Gagal Memuat Lamaran'}
        </h1>
        <p role="alert" className="mx-auto mt-2 max-w-md text-sm text-[#59616B]">
          {loadError?.message ?? 'Lamaran tidak ditemukan.'}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            to="/student/applications"
            className="inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Lamaran Saya
          </Link>
          {!notFound && (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
            >
              Coba Lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  const final = isFinalApplicationStatus(detail.status);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/student/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F6E68] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Lamaran Saya
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
              Detail Lamaran
            </p>
            <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
              <FileText className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
              {detail.job.title}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#59616B]">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              {detail.job.company.name}
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${APPLICATION_STATUS_BADGE_CLASS[detail.status]}`}
          >
            {APPLICATION_STATUS_LABEL[detail.status]}
          </span>
        </div>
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

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="text-base font-semibold text-[#181D31]">Informasi Lamaran</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
            <div>
              <dt className="text-xs text-[#59616B]">Kategori</dt>
              <dd className="font-medium text-[#181D31]">{detail.job.category.name}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
            <div>
              <dt className="text-xs text-[#59616B]">Lokasi</dt>
              <dd className="font-medium text-[#181D31]">{detail.job.location}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
            <div>
              <dt className="text-xs text-[#59616B]">Tanggal Dikirim</dt>
              <dd className="font-medium text-[#181D31]">{formatDateTime(detail.applied_at)}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
            <div>
              <dt className="text-xs text-[#59616B]">Deadline Lowongan</dt>
              <dd className="font-medium text-[#181D31]">{formatDate(detail.job.deadline)}</dd>
            </div>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#181D31]">
          <History className="h-5 w-5 text-[#4F6E68]" aria-hidden="true" />
          Riwayat Status
        </h2>
        <p className="mt-1 text-sm text-[#59616B]">
          Setiap perubahan status lamaran dicatat lengkap beserta waktunya (WIB).
        </p>

        <ol aria-label="Riwayat status lamaran" className="mt-5 space-y-5">
          {detail.histories.map((history, index) => {
            const isLast = index === detail.histories.length - 1;

            return (
              <li key={history.id} className="relative flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      isLast ? 'bg-[#4F6E68]' : 'bg-[#D8D0BB]'
                    }`}
                    aria-hidden="true"
                  />
                  {!isLast && <span className="mt-1 w-px flex-1 bg-[#D8D0BB]" aria-hidden="true" />}
                </div>
                <div className="pb-1">
                  <p className="text-sm font-semibold text-[#181D31]">{historyTitle(history)}</p>
                  <p className="mt-1 text-xs text-[#59616B]">
                    <time dateTime={history.changed_at}>{formatDateTime(history.changed_at)}</time>
                  </p>
                  {history.note !== null && history.note !== '' && (
                    <p className="mt-1.5 rounded-lg bg-[#F0E9D2]/60 px-3 py-2 text-xs text-[#59616B]">
                      Catatan: {history.note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="text-base font-semibold text-[#181D31]">Pembatalan Lamaran</h2>
        {final ? (
          <p className="mt-2 text-sm text-[#59616B]">
            Lamaran ini sudah berstatus akhir ({APPLICATION_STATUS_LABEL[detail.status]}) sehingga
            tidak dapat dibatalkan atau diubah kembali.
          </p>
        ) : (
          <>
            <p className="mt-2 max-w-2xl text-sm text-[#59616B]">
              Anda dapat membatalkan lamaran selama statusnya belum akhir. Setelah dibatalkan,
              status lamaran menjadi Withdrawn dan tidak dapat dikembalikan.
            </p>
            <button
              type="button"
              onClick={() => {
                setActionError('');
                setNotice('');
                setConfirming(true);
              }}
              disabled={withdrawing}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Batalkan Lamaran
            </button>
          </>
        )}
      </section>

      {confirming && (
        <ConfirmDialog
          title="Batalkan Lamaran?"
          description={`Lamaran untuk posisi "${detail.job.title}" di ${detail.job.company.name} akan dibatalkan. Status lamaran tidak dapat dikembalikan setelah dibatalkan.`}
          confirmLabel="Batalkan Lamaran"
          busy={withdrawing}
          onConfirm={handleConfirmWithdraw}
          onCancel={() => {
            if (!withdrawing) setConfirming(false);
          }}
        />
      )}
    </div>
  );
}
