import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import {
  JOB_STATUS_LABEL,
  type Job,
  type JobStatus,
  type PaginationMeta,
} from '../../types/api';

const JOB_STATUS_BADGE_CLASS: Record<JobStatus, string> = {
  draft: 'border-amber-200 bg-amber-50 text-amber-800',
  published: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  closed: 'border-slate-200 bg-slate-100 text-slate-700',
};

/**
 * UI-12 (pintu masuk): Company memilih lowongan miliknya sebelum membuka
 * daftar pelamar lowongan tersebut (FR-17).
 */
export function CompanyApplicantJobsPage() {
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.companyJobs
      .list({ page })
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
  }, [page, reloadKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
            Manajemen Pelamar
          </p>
          <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
            <Users className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
            Pelamar
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
            Pilih lowongan milik perusahaan Anda untuk melihat daftar pelamar, profil pendidikan,
            CV, status seleksi, dan jadwal wawancara.
          </p>
        </div>

        <Link
          to="/company/jobs"
          className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
        >
          <Briefcase className="h-4 w-4" aria-hidden="true" />
          Lowongan Saya
        </Link>
      </div>

      {meta && !loading && !loadError && (
        <p className="text-sm text-[#59616B]">
          {meta.total > 0
            ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} lowongan`
            : 'Tidak ada lowongan'}
        </p>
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
            className="mt-4 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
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
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">Belum Ada Lowongan</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            Pelamar akan muncul setelah perusahaan memiliki lowongan. Buat lowongan pertama Anda
            terlebih dahulu.
          </p>
          <Link
            to="/company/jobs/new"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            Buat Lowongan
          </Link>
        </div>
      )}

      {!loading && !loadError && jobs.length > 0 && (
        <>
          <div className="space-y-4">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="rounded-xl border border-[#D8D0BB] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${JOB_STATUS_BADGE_CLASS[job.status]}`}
                      >
                        {JOB_STATUS_LABEL[job.status]}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#678983]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F6E68]">
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                        {job.category.name}
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-[#181D31]">{job.title}</h2>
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
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BB] pt-4">
                  <Link
                    to={`/company/jobs/${job.id}/applicants`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4F6E68]"
                  >
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    Lihat Pelamar
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <nav
              aria-label="Paginasi lowongan pelamar"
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
    </div>
  );
}
