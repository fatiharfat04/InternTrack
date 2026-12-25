import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { APPLICATION_STATUS_BADGE_CLASS } from '../../lib/applicationStatus';
import { formatDate, formatDateTime } from '../../lib/format';
import {
  APPLICATION_STATUS_LABEL,
  JOB_STATUS_LABEL,
  type AdminApplication,
  type ApplicationStatus,
  type Job,
  type JobStatus,
  type PaginationMeta,
} from '../../types/api';

type Tab = 'jobs' | 'applications';

type StatusFilter<T extends string> = '' | T;

interface CompanyOption {
  id: number;
  name: string;
}

interface JobOption {
  id: number;
  title: string;
  companyName: string;
}

const JOB_STATUS_BADGE_CLASS: Record<JobStatus, string> = {
  draft: 'border-amber-200 bg-amber-50 text-amber-800',
  published: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  closed: 'border-slate-200 bg-slate-100 text-slate-700',
};

const APPLICATION_STATUSES: ApplicationStatus[] = [
  'submitted',
  'reviewing',
  'shortlisted',
  'interview',
  'accepted',
  'rejected',
  'withdrawn',
];

const JOB_STATUSES: JobStatus[] = ['draft', 'published', 'closed'];

const LOAD_ERROR_FALLBACK =
  'Tidak dapat memuat data pemantauan. Periksa koneksi lalu coba lagi.';

function mergeCompanyOptions(
  current: CompanyOption[],
  incoming: CompanyOption[]
): CompanyOption[] {
  const map = new Map(current.map((item) => [item.id, item]));

  incoming.forEach((item) => {
    if (!map.has(item.id)) {
      map.set(item.id, { id: item.id, name: item.name });
    }
  });

  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'));
}

function mergeJobOptions(current: JobOption[], incoming: JobOption[]): JobOption[] {
  const map = new Map(current.map((item) => [item.id, item]));

  incoming.forEach((item) => {
    if (!map.has(item.id)) {
      map.set(item.id, item);
    }
  });

  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title, 'id'));
}

/**
 * UI-17: pemantauan seluruh lowongan dan lamaran oleh Admin (FR-24, FR-26;
 * MON-01, MON-02). Hanya baca (A-04) dan tanpa akses berkas CV (K-13).
 */
export function AdminMonitoringPage() {
  const [tab, setTab] = useState<Tab>('jobs');

  const [jobStatusFilter, setJobStatusFilter] = useState<StatusFilter<JobStatus>>('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [jobsPage, setJobsPage] = useState(1);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsMeta, setJobsMeta] = useState<PaginationMeta | null>(null);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [jobsReloadKey, setJobsReloadKey] = useState(0);

  const [applicationStatusFilter, setApplicationStatusFilter] =
    useState<StatusFilter<ApplicationStatus>>('');
  const [jobFilter, setJobFilter] = useState('');
  const [applicationsPage, setApplicationsPage] = useState(1);
  const [applications, setApplications] = useState<AdminApplication[]>([]);
  const [applicationsMeta, setApplicationsMeta] = useState<PaginationMeta | null>(null);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState('');
  const [applicationsReloadKey, setApplicationsReloadKey] = useState(0);

  const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([]);
  const [jobOptions, setJobOptions] = useState<JobOption[]>([]);

  useEffect(() => {
    if (tab !== 'jobs') return;

    let active = true;

    setJobsLoading(true);
    setJobsError('');

    api.adminMonitoring
      .jobs({
        status: jobStatusFilter === '' ? undefined : jobStatusFilter,
        company_id: companyFilter === '' ? undefined : Number(companyFilter),
        page: jobsPage,
      })
      .then((result) => {
        if (!active) return;

        setJobs(result.items);
        setJobsMeta(result.meta);
        setCompanyOptions((current) =>
          mergeCompanyOptions(
            current,
            result.items.map((job) => job.company)
          )
        );
        setJobOptions((current) =>
          mergeJobOptions(
            current,
            result.items.map((job) => ({
              id: job.id,
              title: job.title,
              companyName: job.company.name,
            }))
          )
        );
      })
      .catch((caught: unknown) => {
        if (!active) return;

        setJobs([]);
        setJobsMeta(null);
        setJobsError(caught instanceof ApiError ? caught.message : LOAD_ERROR_FALLBACK);
      })
      .finally(() => {
        if (active) setJobsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, jobStatusFilter, companyFilter, jobsPage, jobsReloadKey]);

  useEffect(() => {
    if (tab !== 'applications') return;

    let active = true;

    setApplicationsLoading(true);
    setApplicationsError('');

    api.adminMonitoring
      .applications({
        status: applicationStatusFilter === '' ? undefined : applicationStatusFilter,
        job_id: jobFilter === '' ? undefined : Number(jobFilter),
        page: applicationsPage,
      })
      .then((result) => {
        if (!active) return;

        setApplications(result.items);
        setApplicationsMeta(result.meta);
        setJobOptions((current) =>
          mergeJobOptions(
            current,
            result.items.map((application) => ({
              id: application.job.id,
              title: application.job.title,
              companyName: application.job.company.name,
            }))
          )
        );
      })
      .catch((caught: unknown) => {
        if (!active) return;

        setApplications([]);
        setApplicationsMeta(null);
        setApplicationsError(
          caught instanceof ApiError ? caught.message : LOAD_ERROR_FALLBACK
        );
      })
      .finally(() => {
        if (active) setApplicationsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, applicationStatusFilter, jobFilter, applicationsPage, applicationsReloadKey]);

  const jobsFiltered = jobStatusFilter !== '' || companyFilter !== '';
  const applicationsFiltered =
    applicationStatusFilter !== '' || jobFilter !== '';

  const resetJobFilters = () => {
    setJobStatusFilter('');
    setCompanyFilter('');
    setJobsPage(1);
  };

  const resetApplicationFilters = () => {
    setApplicationStatusFilter('');
    setJobFilter('');
    setApplicationsPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
          Pemantauan
        </p>
        <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <ClipboardList className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          Lowongan dan Lamaran
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
          Pantau seluruh lowongan dan lamaran dari semua perusahaan. Data hanya dapat dilihat
          tanpa aksi ubah, hapus, atau perubahan status.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-[#D8D0BB] bg-[#E6DDC4]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#181D31]" aria-hidden="true" />
          <div className="text-xs leading-relaxed text-[#181D31]">
            <p className="font-bold">Pemantauan Baca-Saja &amp; Perlindungan Berkas CV</p>
            <p className="mt-0.5 text-[#59616B]">
              Sesuai A-04 dan K-05, Admin hanya dapat memantau lowongan dan lamaran lintas
              perusahaan tanpa mengubah data. Sesuai K-13 dan NFR-23, Admin tidak dapat mengakses
              berkas CV pelamar.
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D8D0BB] bg-white px-2.5 py-1 text-xs font-semibold text-[#181D31]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hanya Baca</span>
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Jenis data pemantauan"
        className="inline-flex w-full flex-wrap items-center gap-1 rounded-lg bg-[#E6DDC4]/60 p-1 sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'jobs'}
          onClick={() => setTab('jobs')}
          className={`flex-1 rounded-md px-3.5 py-1.5 text-center text-xs font-semibold transition-colors sm:flex-none ${
            tab === 'jobs'
              ? 'bg-white text-[#181D31] shadow-sm'
              : 'text-[#59616B] hover:text-[#181D31]'
          }`}
        >
          Semua Lowongan
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'applications'}
          onClick={() => setTab('applications')}
          className={`flex-1 rounded-md px-3.5 py-1.5 text-center text-xs font-semibold transition-colors sm:flex-none ${
            tab === 'applications'
              ? 'bg-white text-[#181D31] shadow-sm'
              : 'text-[#59616B] hover:text-[#181D31]'
          }`}
        >
          Semua Lamaran
        </button>
      </div>

      {tab === 'jobs' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#D8D0BB] bg-white p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="admin-monitoring-job-status"
                  className="mb-1 block text-xs font-semibold text-[#181D31]"
                >
                  Filter Status
                </label>
                <select
                  id="admin-monitoring-job-status"
                  value={jobStatusFilter}
                  onChange={(event) => {
                    setJobStatusFilter(event.target.value as StatusFilter<JobStatus>);
                    setJobsPage(1);
                  }}
                  className="w-44 rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
                >
                  <option value="">Semua Status</option>
                  {JOB_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {JOB_STATUS_LABEL[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-monitoring-company"
                  className="mb-1 block text-xs font-semibold text-[#181D31]"
                >
                  Filter Perusahaan
                </label>
                <select
                  id="admin-monitoring-company"
                  value={companyFilter}
                  onChange={(event) => {
                    setCompanyFilter(event.target.value);
                    setJobsPage(1);
                  }}
                  className="w-56 rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
                >
                  <option value="">Semua Perusahaan</option>
                  {companyOptions.map((company) => (
                    <option key={company.id} value={String(company.id)}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              {jobsMeta && !jobsLoading && !jobsError && (
                <p className="ml-auto text-sm text-[#59616B]">
                  {jobsMeta.total > 0
                    ? `Menampilkan ${jobsMeta.from ?? 0}–${jobsMeta.to ?? 0} dari ${jobsMeta.total} lowongan`
                    : 'Tidak ada lowongan'}
                </p>
              )}
            </div>
          </section>

          {jobsLoading && <PageLoader label="Memuat daftar lowongan…" />}

          {!jobsLoading && jobsError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
              <div className="flex items-start gap-2 text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p role="alert" className="text-sm font-medium">
                  {jobsError}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJobsReloadKey((key) => key + 1)}
                className="mt-4 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {!jobsLoading && !jobsError && jobs.length === 0 && (
            <div
              role="status"
              className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
            >
              <ClipboardList
                className="mx-auto h-10 w-10 text-[#678983]"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-base font-semibold text-[#181D31]">
                Tidak Ada Lowongan
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
                {jobsFiltered
                  ? 'Tidak ada lowongan yang cocok dengan filter status atau perusahaan yang dipilih.'
                  : 'Belum ada lowongan yang dibuat oleh Company.'}
              </p>
              {jobsFiltered && (
                <button
                  type="button"
                  onClick={resetJobFilters}
                  className="mt-4 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
                >
                  Tampilkan Semua Lowongan
                </button>
              )}
            </div>
          )}

          {!jobsLoading && !jobsError && jobs.length > 0 && (
            <section className="space-y-4 rounded-xl border border-[#D8D0BB] bg-white p-4 sm:p-5">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                      <th className="px-4 py-3">Lowongan</th>
                      <th className="px-4 py-3">Perusahaan</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Lokasi</th>
                      <th className="px-4 py-3">Tenggat</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8D0BB]">
                    {jobs.map((job) => (
                      <tr key={job.id}>
                        <td className="px-4 py-3">
                          <p className="break-words font-semibold text-[#181D31]">
                            {job.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#59616B]">ID #{job.id}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#59616B]">
                          {job.company.name}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#59616B]">
                          {job.category.name}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#59616B]">{job.location}</td>
                        <td className="px-4 py-3 text-xs text-[#59616B]">
                          {formatDate(job.deadline)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${JOB_STATUS_BADGE_CLASS[job.status]}`}
                          >
                            {JOB_STATUS_LABEL[job.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {jobsMeta && jobsMeta.last_page > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setJobsPage((current) => Math.max(1, current - 1))}
                    disabled={jobsLoading || jobsMeta.current_page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Sebelumnya
                  </button>
                  <span className="text-sm text-[#59616B]">
                    Halaman {jobsMeta.current_page} dari {jobsMeta.last_page}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setJobsPage((current) => Math.min(jobsMeta.last_page, current + 1))
                    }
                    disabled={jobsLoading || jobsMeta.current_page >= jobsMeta.last_page}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Berikutnya
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {tab === 'applications' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#D8D0BB] bg-white p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="admin-monitoring-application-status"
                  className="mb-1 block text-xs font-semibold text-[#181D31]"
                >
                  Filter Status
                </label>
                <select
                  id="admin-monitoring-application-status"
                  value={applicationStatusFilter}
                  onChange={(event) => {
                    setApplicationStatusFilter(
                      event.target.value as StatusFilter<ApplicationStatus>
                    );
                    setApplicationsPage(1);
                  }}
                  className="w-44 rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
                >
                  <option value="">Semua Status</option>
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {APPLICATION_STATUS_LABEL[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="admin-monitoring-job"
                  className="mb-1 block text-xs font-semibold text-[#181D31]"
                >
                  Filter Lowongan
                </label>
                <select
                  id="admin-monitoring-job"
                  value={jobFilter}
                  onChange={(event) => {
                    setJobFilter(event.target.value);
                    setApplicationsPage(1);
                  }}
                  className="w-72 rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
                >
                  <option value="">Semua Lowongan</option>
                  {jobOptions.map((job) => (
                    <option key={job.id} value={String(job.id)}>
                      {job.title} — {job.companyName}
                    </option>
                  ))}
                </select>
              </div>

              {applicationsMeta && !applicationsLoading && !applicationsError && (
                <p className="ml-auto text-sm text-[#59616B]">
                  {applicationsMeta.total > 0
                    ? `Menampilkan ${applicationsMeta.from ?? 0}–${applicationsMeta.to ?? 0} dari ${applicationsMeta.total} lamaran`
                    : 'Tidak ada lamaran'}
                </p>
              )}
            </div>
          </section>

          {applicationsLoading && <PageLoader label="Memuat daftar lamaran…" />}

          {!applicationsLoading && applicationsError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
              <div className="flex items-start gap-2 text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p role="alert" className="text-sm font-medium">
                  {applicationsError}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplicationsReloadKey((key) => key + 1)}
                className="mt-4 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {!applicationsLoading && !applicationsError && applications.length === 0 && (
            <div
              role="status"
              className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
            >
              <ClipboardList
                className="mx-auto h-10 w-10 text-[#678983]"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-base font-semibold text-[#181D31]">
                Tidak Ada Lamaran
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
                {applicationsFiltered
                  ? 'Tidak ada lamaran yang cocok dengan filter status atau lowongan yang dipilih.'
                  : 'Belum ada lamaran yang dikirim oleh Student.'}
              </p>
              {applicationsFiltered && (
                <button
                  type="button"
                  onClick={resetApplicationFilters}
                  className="mt-4 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
                >
                  Tampilkan Semua Lamaran
                </button>
              )}
            </div>
          )}

          {!applicationsLoading && !applicationsError && applications.length > 0 && (
            <section className="space-y-4 rounded-xl border border-[#D8D0BB] bg-white p-4 sm:p-5">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                      <th className="px-4 py-3">Nama Pelamar</th>
                      <th className="px-4 py-3">Lowongan</th>
                      <th className="px-4 py-3">Perusahaan</th>
                      <th className="px-4 py-3">Tanggal Lamar</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Akses Berkas CV</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8D0BB]">
                    {applications.map((application) => (
                      <tr key={application.id}>
                        <td className="px-4 py-3">
                          <p className="break-words font-semibold text-[#181D31]">
                            {application.applicant.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#59616B]">
                            ID #{application.id}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[#181D31]">
                          {application.job.title}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#59616B]">
                          {application.job.company.name}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#59616B]">
                          {formatDateTime(application.applied_at)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${APPLICATION_STATUS_BADGE_CLASS[application.status]}`}
                          >
                            {APPLICATION_STATUS_LABEL[application.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#59616B]">
                          Dibatasi untuk Admin (K-13)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {applicationsMeta && applicationsMeta.last_page > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setApplicationsPage((current) => Math.max(1, current - 1))
                    }
                    disabled={applicationsLoading || applicationsMeta.current_page <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Sebelumnya
                  </button>
                  <span className="text-sm text-[#59616B]">
                    Halaman {applicationsMeta.current_page} dari {applicationsMeta.last_page}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setApplicationsPage((current) =>
                        Math.min(applicationsMeta.last_page, current + 1)
                      )
                    }
                    disabled={
                      applicationsLoading ||
                      applicationsMeta.current_page >= applicationsMeta.last_page
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Berikutnya
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
