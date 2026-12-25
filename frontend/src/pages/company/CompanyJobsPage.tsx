import {
  AlertCircle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  Pencil,
  Plus,
  Send,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import {
  JOB_STATUS_LABEL,
  type Job,
  type JobStatus,
  type PaginationMeta,
} from '../../types/api';

type StatusFilter = '' | JobStatus;
type JobAction = 'publish' | 'close' | 'delete';

const STATUS_BADGE_CLASS: Record<JobStatus, string> = {
  draft: 'border-amber-200 bg-amber-50 text-amber-800',
  published: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  closed: 'border-slate-200 bg-slate-100 text-slate-700',
};

/**
 * UI-11: daftar lowongan milik Company (FR-15, FR-16; CJOB-01, CJOB-05, CJOB-06,
 * CJOB-07) dengan filter status, paginasi, publikasi, penutupan, dan hapus.
 */
export function CompanyJobsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [notice, setNotice] = useState(() => {
    const state = location.state as { flash?: unknown } | null;
    return typeof state?.flash === 'string' ? state.flash : '';
  });
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [busy, setBusy] = useState<{ id: number; action: JobAction } | null>(null);
  const [jobToDelete, setJobToDelete] = useState<Job | null>(null);

  useEffect(() => {
    const state = location.state as { flash?: unknown } | null;

    if (typeof state?.flash === 'string') {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.companyJobs
      .list({ status: statusFilter === '' ? undefined : statusFilter, page })
      .then((result) => {
        if (!active) return;
        setJobs(result.items);
        setMeta(result.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setJobs([]);
        setMeta(null);
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat daftar lowongan. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, page, reloadKey]);

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value as StatusFilter);
    setPage(1);
    setActionError('');
    setNotice('');
  };

  const handleStatusAction = async (job: Job, action: 'publish' | 'close') => {
    setBusy({ id: job.id, action });
    setActionError('');
    setNotice('');

    try {
      const updated =
        action === 'publish'
          ? await api.companyJobs.publish(job.id)
          : await api.companyJobs.close(job.id);

      if (statusFilter !== '' && updated.status !== statusFilter) {
        const remaining = jobs.filter((item) => item.id !== updated.id);
        setJobs(remaining);
        setMeta((current) =>
          current ? { ...current, total: Math.max(0, current.total - 1) } : current
        );
        if (remaining.length === 0 && page > 1) setPage(page - 1);
      } else {
        setJobs((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
      }

      setNotice(
        action === 'publish'
          ? `Lowongan "${updated.title}" berhasil dipublikasikan.`
          : `Lowongan "${updated.title}" berhasil ditutup.`
      );
    } catch (caught: unknown) {
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : action === 'publish'
            ? 'Tidak dapat mempublikasikan lowongan. Periksa koneksi lalu coba lagi.'
            : 'Tidak dapat menutup lowongan. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (jobToDelete === null) return;

    const target = jobToDelete;
    setBusy({ id: target.id, action: 'delete' });
    setActionError('');
    setNotice('');

    try {
      await api.companyJobs.remove(target.id);
      setJobToDelete(null);

      const remaining = jobs.filter((item) => item.id !== target.id);
      setJobs(remaining);
      setMeta((current) =>
        current ? { ...current, total: Math.max(0, current.total - 1) } : current
      );
      if (remaining.length === 0 && page > 1) setPage(page - 1);

      setNotice(`Lowongan "${target.title}" berhasil dihapus.`);
    } catch (caught: unknown) {
      setJobToDelete(null);
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat menghapus lowongan. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setBusy(null);
    }
  };

  const hasFilter = statusFilter !== '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
            Manajemen Lowongan
          </p>
          <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
            <Briefcase className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
            Lowongan Saya
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
            Buat lowongan sebagai Draft, publikasikan setelah perusahaan terverifikasi, lalu
            tutup atau hapus lowongan yang tidak lagi digunakan.
          </p>
        </div>

        <Link
          to="/company/jobs/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Buat Lowongan
        </Link>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label
              htmlFor="company-job-status"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Filter Status
            </label>
            <select
              id="company-job-status"
              value={statusFilter}
              onChange={(event) => handleStatusFilterChange(event.target.value)}
              className="w-52 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm text-[#181D31]"
            >
              <option value="">Semua Status</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {meta && !loading && !loadError && (
            <p className="text-sm text-[#59616B]">
              {meta.total > 0
                ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} lowongan`
                : 'Tidak ada lowongan'}
            </p>
          )}
        </div>
      </section>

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

      {loading && <PageLoader label="Memuat daftar lowongan…" />}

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

      {!loading && !loadError && jobs.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <Briefcase className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">
            {hasFilter
              ? `Tidak Ada Lowongan Berstatus ${JOB_STATUS_LABEL[statusFilter]}`
              : 'Belum Ada Lowongan'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            {hasFilter
              ? 'Belum ada lowongan milik perusahaan Anda dengan status tersebut. Pilih status lain atau buat lowongan baru.'
              : 'Mulai dengan membuat lowongan magang pertama Anda. Lowongan tersimpan sebagai Draft sebelum dipublikasikan.'}
          </p>
          {hasFilter ? (
            <button
              type="button"
              onClick={() => handleStatusFilterChange('')}
              className="mt-4 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
            >
              Tampilkan Semua Status
            </button>
          ) : (
            <Link
              to="/company/jobs/new"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Buat Lowongan Pertama
            </Link>
          )}
        </div>
      )}

      {!loading && !loadError && jobs.length > 0 && (
        <>
          <div className="space-y-4">
            {jobs.map((job) => {
              const jobBusy = busy !== null && busy.id === job.id ? busy.action : null;

              return (
                <article
                  key={job.id}
                  className="rounded-xl border border-[#D8D0BB] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASS[job.status]}`}
                        >
                          {JOB_STATUS_LABEL[job.status]}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#678983]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F6E68]">
                          <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                          {job.category.name}
                        </span>
                      </div>
                      <h2 className="mt-2 text-lg font-semibold text-[#181D31]">
                        {job.title}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#59616B]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      Deadline {formatDate(job.deadline)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.quota !== null ? `Kuota ${job.quota} orang` : 'Kuota tidak dibatasi'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.duration_months !== null
                        ? `Durasi ${job.duration_months} bulan`
                        : 'Durasi tidak ditentukan'}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#59616B]">
                    {job.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BB] pt-4">
                    <Link
                      to={`/company/jobs/${job.id}/applicants`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3F5A55]"
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Pelamar
                    </Link>

                    <Link
                      to={`/company/jobs/${job.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Link>

                    {job.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => handleStatusAction(job, 'publish')}
                        disabled={busy !== null}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        {jobBusy === 'publish' ? 'Mempublikasikan…' : 'Publikasikan'}
                      </button>
                    )}

                    {job.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => handleStatusAction(job, 'close')}
                        disabled={busy !== null}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {jobBusy === 'close' ? 'Menutup…' : 'Tutup'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setActionError('');
                        setNotice('');
                        setJobToDelete(job);
                      }}
                      disabled={busy !== null}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {meta && meta.last_page > 1 && (
            <nav
              aria-label="Paginasi lowongan"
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

      {jobToDelete !== null && (
        <ConfirmDialog
          title="Hapus Lowongan?"
          description={`Lowongan "${jobToDelete.title}" akan dihapus permanen. Lowongan yang sudah memiliki lamaran tidak dapat dihapus dan hanya dapat ditutup.`}
          confirmLabel="Hapus Lowongan"
          busy={busy?.action === 'delete' && busy.id === jobToDelete.id}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            if (busy === null) setJobToDelete(null);
          }}
        />
      )}
    </div>
  );
}
