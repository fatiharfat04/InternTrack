import React, { useMemo, useState } from 'react';
import { Lock, Search, ShieldAlert } from 'lucide-react';
import {
  Application,
  Category,
  Company,
  Job,
  User,
} from '../../types/interntrack';
import {
  formatDateID,
  formatRupiah,
  getEffectiveJobStatus,
} from '../../utils/businessRules';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminMonitoringPageProps {
  jobs: Job[];
  applications: Application[];
  companies: Company[];
  categories: Category[];
  users: User[];
}

export const AdminMonitoringPage: React.FC<AdminMonitoringPageProps> = ({
  jobs,
  applications,
  companies,
  categories,
  users,
}) => {
  const [activeTab, setActiveTab] = useState<'jobs' | 'applications'>('jobs');
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const filteredJobs = useMemo(() => {
    return jobs
      .filter((job) => {
        const comp = companies.find((c) => c.id === job.companyId);
        const effStatus = getEffectiveJobStatus(job);
        const matchSearch =
          job.title.toLowerCase().includes(search.trim().toLowerCase()) ||
          (comp?.name ?? '').toLowerCase().includes(search.trim().toLowerCase());
        const matchCompany =
          companyFilter === 'all' || job.companyId === companyFilter;
        const matchStatus =
          statusFilter === 'all' || effStatus === statusFilter;
        return matchSearch && matchCompany && matchStatus;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [jobs, companies, search, companyFilter, statusFilter]);

  const filteredApps = useMemo(() => {
    return applications
      .filter((app) => {
        const job = jobs.find((j) => j.id === app.jobId);
        const comp = companies.find((c) => c.id === job?.companyId);
        const stu = users.find((u) => u.id === app.studentUserId);
        const matchSearch =
          (stu?.name ?? '').toLowerCase().includes(search.trim().toLowerCase()) ||
          (job?.title ?? '').toLowerCase().includes(search.trim().toLowerCase()) ||
          (comp?.name ?? '').toLowerCase().includes(search.trim().toLowerCase());
        const matchCompany =
          companyFilter === 'all' || job?.companyId === companyFilter;
        const matchJob = jobFilter === 'all' || app.jobId === jobFilter;
        const matchStatus =
          statusFilter === 'all' || app.status === statusFilter;
        return matchSearch && matchCompany && matchJob && matchStatus;
      })
      .sort(
        (a, b) =>
          new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
      );
  }, [applications, jobs, companies, users, search, companyFilter, jobFilter, statusFilter]);

  const activeItems = activeTab === 'jobs' ? filteredJobs : filteredApps;
  const pagedJobs = filteredJobs.slice((page - 1) * pageSize, page * pageSize);
  const pagedApps = filteredApps.slice((page - 1) * pageSize, page * pageSize);

  const switchTab = (tab: 'jobs' | 'applications') => {
    setActiveTab(tab);
    setStatusFilter('all');
    setJobFilter('all');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Strict Read-only & Privacy Notice (BR-13 & BR-20) */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D8D0BB] bg-[#E6DDC4]/60 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#181D31]" />
          <div className="text-xs leading-relaxed text-[#181D31]">
            <p className="font-bold">
              Mode Pemantauan Baca-Saja & Perlindungan Privasi Berkas CV
            </p>
            <p className="mt-0.5 text-[#59616B]">
              Sesuai BR-13 dan BR-20, Administrator dapat memantau seluruh lowongan dan status lamaran lintas perusahaan, namun tidak dapat mengubah data maupun mengakses tautan/pratinjau berkas CV pelamar.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D8D0BB] bg-white px-2.5 py-1 text-xs font-semibold text-[#181D31] shrink-0">
          <Lock className="h-3.5 w-3.5" />
          <span>Read-Only</span>
        </span>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full flex-wrap items-center gap-1 rounded-lg bg-[#E6DDC4]/60 p-1 sm:w-auto">
            <button
              type="button"
              onClick={() => switchTab('jobs')}
              className={`flex-1 rounded-md px-3.5 py-1.5 text-center text-xs font-semibold transition-colors sm:flex-none ${
                activeTab === 'jobs'
                  ? 'bg-white text-[#181D31] shadow-sm'
                  : 'text-[#59616B] hover:text-[#181D31]'
              }`}
            >
              Semua Lowongan ({jobs.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('applications')}
              className={`flex-1 rounded-md px-3.5 py-1.5 text-center text-xs font-semibold transition-colors sm:flex-none ${
                activeTab === 'applications'
                  ? 'bg-white text-[#181D31] shadow-sm'
                  : 'text-[#59616B] hover:text-[#181D31]'
              }`}
            >
              Semua Lamaran ({applications.length})
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#59616B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={
                activeTab === 'jobs'
                  ? 'Cari posisi atau perusahaan...'
                  : 'Cari pelamar, posisi, perusahaan...'
              }
              className="w-full rounded-lg border border-[#D8D0BB] py-2 pr-3 pl-9 text-sm text-[#181D31]"
            />
          </div>

          <select
            value={companyFilter}
            onChange={(e) => {
              setCompanyFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
          >
            <option value="all">Semua Perusahaan</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {activeTab === 'applications' && (
            <select
              value={jobFilter}
              onChange={(e) => {
                setJobFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="all">Semua Lowongan</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
          >
            <option value="all">Semua Status</option>
            {activeTab === 'jobs'
              ? ['Draft', 'Published', 'Closed'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))
              : [
                  'Submitted',
                  'Reviewing',
                  'Shortlisted',
                  'Interview',
                  'Accepted',
                  'Rejected',
                  'Withdrawn',
                ].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
          </select>
        </div>
      </div>

      {/* Table Output */}
      {activeItems.length === 0 ? (
        <EmptyState
          title="Data tidak ditemukan"
          description="Sesuaikan kata kunci pencarian atau filter untuk melihat data pemantauan."
        />
      ) : (
        <div className="min-w-0 rounded-xl border border-[#D8D0BB] bg-white p-4 space-y-4 sm:p-5">
          {activeTab === 'jobs' ? (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                      <th className="px-4 py-3">Lowongan</th>
                      <th className="px-4 py-3">Perusahaan</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Skema</th>
                      <th className="px-4 py-3">Tenggat</th>
                      <th className="px-4 py-3 text-right">Pelamar</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8D0BB]">
                    {pagedJobs.map((job) => {
                      const comp = companies.find((c) => c.id === job.companyId);
                      const cat = categories.find((c) => c.id === job.categoryId);
                      const appCount = applications.filter(
                        (a) => a.jobId === job.id
                      ).length;

                      return (
                        <tr key={job.id}>
                          <td className="px-4 py-3 font-semibold text-[#181D31]">
                            {job.title}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#59616B]">
                            {comp?.name}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#59616B]">
                            {cat?.name}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <StatusBadge status={job.workMode ?? 'Onsite'} compact />
                              <StatusBadge
                                status={job.compensationType ?? 'Paid'}
                                customLabel={
                                  (job.compensationType ?? 'Paid') === 'Paid'
                                    ? `Paid · ${formatRupiah(job.allowanceAmount)}`
                                    : 'Unpaid'
                                }
                                compact
                              />
                            </div>
                          </td>
                          <td className="font-mono-tabular px-4 py-3 text-xs text-[#59616B]">
                            {formatDateID(job.deadline)}
                          </td>
                          <td className="font-mono-tabular px-4 py-3 text-right text-xs font-semibold text-[#181D31]">
                            {appCount}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={getEffectiveJobStatus(job)} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 md:hidden">
                {pagedJobs.map((job) => {
                  const comp = companies.find((c) => c.id === job.companyId);
                  const cat = categories.find((c) => c.id === job.categoryId);
                  const appCount = applications.filter(
                    (a) => a.jobId === job.id
                  ).length;

                  return (
                    <div
                      key={job.id}
                      className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-bold text-[#181D31]">
                            {job.title}
                          </p>
                          <p className="truncate text-xs text-[#59616B]">
                            {comp?.name}
                          </p>
                        </div>
                        <StatusBadge status={getEffectiveJobStatus(job)} />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={job.workMode ?? 'Onsite'} compact />
                        <StatusBadge
                          status={job.compensationType ?? 'Paid'}
                          customLabel={
                            (job.compensationType ?? 'Paid') === 'Paid'
                              ? `Paid · ${formatRupiah(job.allowanceAmount)}`
                              : 'Unpaid'
                          }
                          compact
                        />
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#59616B]">
                        <span>{cat?.name}</span>
                        <span>·</span>
                        <span>Tenggat {formatDateID(job.deadline)}</span>
                        <span>·</span>
                        <span className="font-mono-tabular font-semibold text-[#181D31]">
                          {appCount} pelamar
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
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
                    {pagedApps.map((app) => {
                      const student = users.find(
                        (u) => u.id === app.studentUserId
                      );
                      const job = jobs.find((j) => j.id === app.jobId);
                      const comp = companies.find((c) => c.id === job?.companyId);

                      return (
                        <tr key={app.id}>
                          <td className="px-4 py-3 font-semibold text-[#181D31]">
                            {student?.name}
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-[#181D31]">
                            {job?.title}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#59616B]">
                            {comp?.name}
                          </td>
                          <td className="font-mono-tabular px-4 py-3 text-xs text-[#59616B]">
                            {formatDateID(app.appliedAt)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={app.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-[#59616B]">
                            Dibatasi untuk Admin (BR-13)
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 md:hidden">
                {pagedApps.map((app) => {
                  const student = users.find((u) => u.id === app.studentUserId);
                  const job = jobs.find((j) => j.id === app.jobId);
                  const comp = companies.find((c) => c.id === job?.companyId);

                  return (
                    <div
                      key={app.id}
                      className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#181D31]">
                            {student?.name}
                          </p>
                          <p className="break-words text-xs font-medium text-[#4F6E68]">
                            {job?.title}
                          </p>
                        </div>
                        <StatusBadge status={app.status} />
                      </div>
                      <p className="text-xs text-[#59616B]">
                        {comp?.name} · {formatDateID(app.appliedAt)}
                      </p>
                      <p className="text-[11px] text-[#59616B]">
                        Akses CV dibatasi untuk Admin (BR-13)
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <Pagination
            currentPage={page}
            totalItems={activeItems.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
};
