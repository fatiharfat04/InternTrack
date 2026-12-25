import {
  AlertCircle,
  ArrowRight,
  Bell,
  BellOff,
  CheckCheck,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { AppNotification, PaginationMeta } from '../../types/api';

function isInternalPath(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//');
}

function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

/**
 * Tautan tindak lanjut notifikasi. Hanya path internal aplikasi atau URL
 * http(s) yang dirender sebagai tautan.
 */
function NotificationActionLink({ url }: { url: string | null }) {
  const trimmed = url?.trim() ?? '';
  if (trimmed === '') return null;

  const className =
    'inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50';

  if (isInternalPath(trimmed)) {
    return (
      <Link to={trimmed} className={className}>
        Buka Halaman Terkait
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    );
  }

  if (isHttpUrl(trimmed)) {
    return (
      <a href={trimmed} target="_blank" rel="noreferrer" className={className}>
        Buka Tautan
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    );
  }

  return null;
}

/**
 * UI-20: notifikasi dalam aplikasi milik pengguna yang login (FR-28; NTF-01,
 * NTF-02) dengan paginasi 10 per halaman dan aksi tandai sudah dibaca.
 */
export function NotificationsPage() {
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [markingId, setMarkingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.notifications
      .list({ page })
      .then((result) => {
        if (!active) return;
        setNotifications(result.items);
        setMeta(result.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setNotifications([]);
        setMeta(null);
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat notifikasi. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const handleMarkAsRead = async (id: string) => {
    setMarkingId(id);
    setNotice('');
    setActionError('');

    try {
      const updated = await api.notifications.markAsRead(id);
      setNotifications((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setNotice('Notifikasi berhasil ditandai sudah dibaca.');
    } catch (caught: unknown) {
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat menandai notifikasi sebagai sudah dibaca. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
          Pemberitahuan
        </p>
        <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <Bell className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          Notifikasi
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
          Lihat pemberitahuan dalam aplikasi dan tandai notifikasi yang sudah Anda baca.
          Pemberitahuan tidak dikirim melalui email.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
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
            ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} notifikasi`
            : 'Tidak ada notifikasi'}
        </p>
      )}

      {loading && <PageLoader label="Memuat notifikasi…" />}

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
            className="mt-4 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !loadError && notifications.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <BellOff className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">Belum Ada Notifikasi</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            Pemberitahuan tentang perubahan status lamaran, jadwal wawancara, lamaran baru, dan
            verifikasi perusahaan akan muncul di sini.
          </p>
        </div>
      )}

      {!loading && !loadError && notifications.length > 0 && (
        <>
          <div className="space-y-4">
            {notifications.map((notification) => {
              const unread = notification.read_at === null;

              return (
                <article
                  key={notification.id}
                  className={`rounded-xl border bg-white p-5 ${
                    unread ? 'border-[#678983]/40' : 'border-[#D8D0BB]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        unread
                          ? 'border-[#678983]/30 bg-[#678983]/15 text-[#4F6E68]'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {unread ? 'Belum dibaca' : 'Sudah dibaca'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#59616B]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDateTime(notification.created_at)}
                    </span>
                  </div>

                  <h2 className="mt-2 text-lg font-semibold text-[#181D31]">
                    {notification.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#59616B]">
                    {notification.message}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BB] pt-4">
                    <NotificationActionLink url={notification.action_url} />

                    {unread ? (
                      <button
                        type="button"
                        onClick={() => handleMarkAsRead(notification.id)}
                        disabled={markingId !== null}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {markingId === notification.id ? 'Menandai…' : 'Tandai Dibaca'}
                      </button>
                    ) : (
                      notification.read_at !== null && (
                        <span className="text-xs text-[#59616B]">
                          Dibaca {formatDateTime(notification.read_at)}
                        </span>
                      )
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {meta && meta.last_page > 1 && (
            <nav
              aria-label="Paginasi notifikasi"
              className="flex flex-wrap items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || meta.current_page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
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
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
