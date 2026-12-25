import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  MapPin,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { APPLICATION_STATUS_BADGE_CLASS } from '../../lib/applicationStatus';
import { formatDate, formatDateTime } from '../../lib/format';
import {
  APPLICATION_STATUS_LABEL,
  EDUCATION_LEVEL_LABEL,
  EDUCATION_STATUS_LABEL,
  JOB_STATUS_LABEL,
  type Applicant,
  type ApplicationStatus,
  type Job,
  type JobStatus,
  type PaginationMeta,
} from '../../types/api';

type StatusFilter = '' | ApplicationStatus;

interface LoadError {
  status?: number;
  message: string;
}

const STATUS_OPTIONS = Object.entries(APPLICATION_STATUS_LABEL) as Array<
  [ApplicationStatus, string]
>;

const JOB_STATUS_BADGE_CLASS: Record<JobStatus, string> = {
  draft: 'border-amber-200 bg-amber-50 text-amber-800',
  published: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  closed: 'border-slate-200 bg-slate-100 text-slate-700',
};

function educationSummary(applicant: Applicant): string {
  const level = applicant.applicant.education_level
    ? EDUCATION_LEVEL_LABEL[applicant.applicant.education_level]
    : null;
  const status = applicant.applicant.education_status
    ? EDUCATION_STATUS_LABEL[applicant.applicant.education_status]
    : null;

  if (level === null && status === null) return 'Pendidikan belum diisi';

  return [level, status].filter(Boolean).join(' · ');
}

/**
 * UI-12: daftar pelamar pada lowongan milik Company (FR-17; APL-01) dengan
 * filter status lamaran, paginasi 10 per halaman, dan tautan ke detail pelamar.
 */
export function CompanyApplicantsPage() {
  const { jobId } = useParams<{ jobId: string }>();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [page, setPage] = useState(1);
  const [job, setJob] = useState<Job | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    if (jobId === undefined) {
      setJob(null);
      setApplicants([]);
      setMeta(null);
      setLoading(false);
      setLoadError({ status: 404, message: 'Lowongan tidak ditemukan.' });
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError(null);

    Promise.all([
      api.companyJobs.get(jobId),
      api.companyApplicants.list(jobId, {
        status: statusFilter === '' ? undefined : statusFilter,
        page,
      }),
    ])
      .then(([jobResult, listResult]) => {
        if (!active) return;
        setJob(jobResult);
        setApplicants(listResult.items);
        setMeta(listResult.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setApplicants([]);
        setMeta(null);

        if (caught instanceof ApiError) {
          if (caught.status === 404) setJob(null);
          setLoadError({
            status: caught.status,
            message:
              caught.status === 404
                ? 'Lowongan tidak ditemukan atau bukan milik perusahaan Anda.'
                : caught.message,
          });
        } else {
          setLoadError({
            message: 'Tidak dapat memuat daftar pelamar. Periksa koneksi lalu coba lagi.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [jobId, statusFilter, page, reloadKey]);

  const currentJob =
    job !== null && jobId !== undefined && String(job.id) === jobId ? job : null;

  if (currentJob === null && loading) {
    return <PageLoader label="Memuat daftar pelamar…" />;
  }

  if (currentJob === null && loadError !== null) {
    const notFound = loadError.status === 404;

    return (
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center">
        <p className="text-4xl font-bold tracking-tight text-[#678983]">{notFound ? '404' : '!'}</p>
        <h1 className="mt-3 text-xl font-bold text-[#181D31]">
          {notFound ? 'Lowongan Tidak Ditemukan' : 'Gagal Memuat Daftar Pelamar'}
        </h1>
        <p role="alert" className="mx-auto mt-2 max-w-md text-sm text-[#59616B]">
          {loadError.message}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            to="/company/applicants"
            className="inline-flex items-center gap-2 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Pilih Lowongan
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

  if (currentJob === null) {
    return null;
  }

  const hasFilter = statusFilter !== '';
  const filterLabel = hasFilter ? APPLICATION_STATUS_LABEL[statusFilter] : '';

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value as StatusFilter);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/company/applicants"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F6E68] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Pilih Lowongan
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
              Daftar Pelamar
            </p>
            <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
              <Users className="h-6 w-6 shrink-0 text-[#4F6E68]" aria-hidden="true" />
              {currentJob.title}
            </h1>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#59616B]">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                {currentJob.company.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                {currentJob.category.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {currentJob.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                Deadline {formatDate(currentJob.deadline)}
              </span>
            </div>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${JOB_STATUS_BADGE_CLASS[currentJob.status]}`}
          >
            {JOB_STATUS_LABEL[currentJob.status]}
          </span>
        </div>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label
              htmlFor="applicant-status-filter"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Filter Status Lamaran
            </label>
            <select
              id="applicant-status-filter"
              value={statusFilter}
              onChange={(event) => handleStatusFilterChange(event.target.value)}
              className="w-56 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm text-[#181D31]"
            >
              <option value="">Semua Status</option>
              {STATUS_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {meta && !loading && !loadError && (
            <p className="text-sm text-[#59616B]">
              {meta.total > 0
                ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} pelamar`
                : 'Tidak ada pelamar'}
            </p>
          )}
        </div>
      </section>

      {loading && <PageLoader label="Memuat daftar pelamar…" />}

      {!loading && loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-start gap-2 text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p role="alert" className="text-sm font-medium">
              {loadError.message}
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

      {!loading && !loadError && applicants.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <Users className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">
            {hasFilter ? `Tidak Ada Pelamar Berstatus ${filterLabel}` : 'Belum Ada Pelamar'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            {hasFilter
              ? 'Belum ada pelamar pada lowongan ini dengan status tersebut. Pilih status lain untuk melihat pelamar lainnya.'
              : 'Belum ada Student yang melamar lowongan ini. Pelamar akan muncul di sini setelah mereka mengirim lamaran.'}
          </p>
          {hasFilter && (
            <button
              type="button"
              onClick={() => handleStatusFilterChange('')}
              className="mt-4 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
            >
              Tampilkan Semua Status
            </button>
          )}
        </div>
      )}

      {!loading && !loadError && applicants.length > 0 && (
        <>
          <div className="space-y-4">
            {applicants.map((applicant) => (
              <article
                key={applicant.id}
                className="rounded-xl border border-[#D8D0BB] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${APPLICATION_STATUS_BADGE_CLASS[applicant.status]}`}
                      >
                        {APPLICATION_STATUS_LABEL[applicant.status]}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#678983]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F6E68]">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Lamaran #{applicant.id}
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-[#181D31]">
                      {applicant.applicant.name}
                    </h2>
                  </div>
                </div>

                <dl className="mt-3 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <GraduationCap
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs text-[#59616B]">Jenjang Pendidikan</dt>
                      <dd className="font-medium text-[#181D31]">
                        {educationSummary(applicant)}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Building2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs text-[#59616B]">Institusi</dt>
                      <dd className="font-medium text-[#181D31]">
                        {applicant.applicant.institution ?? '-'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Briefcase
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs text-[#59616B]">Jurusan/Program</dt>
                      <dd className="font-medium text-[#181D31]">
                        {applicant.applicant.major ?? '-'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CalendarClock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs text-[#59616B]">Tanggal Dikirim</dt>
                      <dd className="font-medium text-[#181D31]">
                        {formatDateTime(applicant.applied_at)}
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BB] pt-4">
                  <Link
                    to={`/company/applicants/${applicant.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3F5A55]"
                  >
                    Lihat Detail
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  {(applicant.status === 'shortlisted' || applicant.status === 'interview') && (
                    <Link
                      to={`/company/applicants/${applicant.id}?schedule=1`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
                    >
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      {applicant.status === 'shortlisted'
                        ? 'Jadwalkan Wawancara'
                        : 'Tambah Jadwal'}
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <nav
              aria-label="Paginasi pelamar"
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
