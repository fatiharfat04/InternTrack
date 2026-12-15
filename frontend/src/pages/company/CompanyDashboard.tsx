import React from 'react';
import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileEdit,
  Lock,
  Star,
  Users,
} from 'lucide-react';
import {
  AppRoute,
  Application,
  ApplicationStatus,
  ApplicationStatusHistory,
  Company,
  Interview,
  Job,
} from '../../types/interntrack';
import {
  formatDateTimeID,
  getEffectiveJobStatus,
} from '../../utils/businessRules';
import { ChartCard } from '../../components/ui/ChartCard';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface CompanyDashboardProps {
  company: Company;
  jobs: Job[];
  applications: Application[];
  histories: ApplicationStatusHistory[];
  interviews: Interview[];
  onNavigate: (route: AppRoute) => void;
}

export const CompanyDashboard: React.FC<CompanyDashboardProps> = ({
  company,
  jobs,
  applications,
  histories,
  interviews,
  onNavigate,
}) => {
  const companyJobs = jobs.filter((j) => j.companyId === company.id);
  const companyJobIds = new Set(companyJobs.map((j) => j.id));
  const companyApps = applications.filter((a) => companyJobIds.has(a.jobId));
  const companyAppIds = new Set(companyApps.map((a) => a.id));

  const publishedCount = companyJobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Published'
  ).length;
  const draftCount = companyJobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Draft'
  ).length;
  const closedCount = companyJobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Closed'
  ).length;

  const reviewingCount = companyApps.filter(
    (a) => a.status === 'Reviewing'
  ).length;
  const shortlistedCount = companyApps.filter(
    (a) => a.status === 'Shortlisted'
  ).length;
  const scheduledInterviewsCount = interviews.filter((iv) =>
    companyAppIds.has(iv.applicationId)
  ).length;

  const statusLabels: ApplicationStatus[] = [
    'Submitted',
    'Reviewing',
    'Shortlisted',
    'Interview',
    'Accepted',
    'Rejected',
    'Withdrawn',
  ];
  const statusData = statusLabels.map(
    (st) => companyApps.filter((a) => a.status === st).length
  );

  // Applications over time (by month/week buckets from mock + current dates)
  const timeBuckets = ['Okt 2026', 'Nov 2026', 'Des 2026'];
  const timeCounts = [
    companyApps.filter((a) => a.appliedAt.startsWith('2026-10')).length,
    companyApps.filter((a) => a.appliedAt.startsWith('2026-11')).length,
    companyApps.filter((a) => a.appliedAt.startsWith('2026-12')).length,
  ];

  const jobBarLabels = companyJobs.map((j) =>
    j.title.length > 22 ? `${j.title.slice(0, 20)}…` : j.title
  );
  const jobBarData = companyJobs.map(
    (j) => companyApps.filter((a) => a.jobId === j.id).length
  );

  const recentHistories = histories
    .filter((h) => companyAppIds.has(h.applicationId))
    .sort(
      (a, b) =>
        new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
    )
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Verification Status Banner */}
      {company.verificationStatus !== 'Approved' && (
        <div
          className={`flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center ${
            company.verificationStatus === 'Rejected'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-bold">
                Status Verifikasi Perusahaan: {company.verificationStatus}
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                {company.verificationStatus === 'Pending'
                  ? 'Perusahaan Anda masih menunggu verifikasi Admin. Anda dapat menyusun lowongan sebagai Draft, namun belum dapat mempublikasikan lowongan ke portal publik.'
                  : `Pengajuan verifikasi ditolak: ${company.rejectionReason ?? 'Periksa profil Anda'}. Perbaiki profil perusahaan dan ajukan ulang.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('company-profile')}
            className="rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white shrink-0"
          >
            Kelola Profil Perusahaan
          </button>
        </div>
      )}

      {/* KPI Row 1: Jobs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Lowongan"
          value={companyJobs.length}
          icon={Briefcase}
          accent="navy"
        />
        <StatCard
          label="Lowongan Published"
          value={publishedCount}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Lowongan Draft"
          value={draftCount}
          icon={FileEdit}
          accent="default"
        />
        <StatCard
          label="Lowongan Closed"
          value={closedCount}
          icon={Lock}
          accent="default"
        />
      </section>

      {/* KPI Row 2: Applicants */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Pelamar"
          value={companyApps.length}
          icon={Users}
          accent="navy"
        />
        <StatCard
          label="Sedang Ditinjau (Reviewing)"
          value={reviewingCount}
          icon={Eye}
          accent="sage"
        />
        <StatCard
          label="Kandidat Shortlisted"
          value={shortlistedCount}
          icon={Star}
          accent="amber"
        />
        <StatCard
          label="Wawancara Terjadwal"
          value={scheduledInterviewsCount}
          icon={CalendarClock}
          accent="sage"
        />
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          title="Distribusi Status Lamaran"
          subtitle="Komposisi pelamar pada seluruh posisi perusahaan"
          type="doughnut"
          labels={statusLabels}
          data={statusData}
        />
        <ChartCard
          title="Tren Lamaran Masuk"
          subtitle="Jumlah lamaran diterima per bulan"
          type="line"
          labels={timeBuckets}
          data={timeCounts}
          datasetLabel="Lamaran"
        />
        <ChartCard
          title="Pelamar per Posisi Magang"
          subtitle="Perbandingan jumlah pelamar di tiap lowongan"
          type="bar"
          labels={jobBarLabels.length > 0 ? jobBarLabels : ['Belum ada lowongan']}
          data={jobBarData.length > 0 ? jobBarData : [0]}
          datasetLabel="Pelamar"
        />
      </section>

      {/* Recent Recruitment Activity */}
      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <div className="flex items-center justify-between gap-2 border-b border-[#D8D0BB] pb-3.5">
          <h3 className="text-base font-bold text-[#181D31]">
            Aktivitas Rekrutmen Terbaru
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('company-applicants')}
            className="text-xs font-semibold text-[#4F6E68] hover:underline"
          >
            Kelola Pelamar
          </button>
        </div>

        {recentHistories.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#59616B]">
            Belum ada aktivitas rekrutmen tercatat.
          </p>
        ) : (
          <div className="divide-y divide-[#D8D0BB]">
            {recentHistories.map((h) => {
              const app = companyApps.find((a) => a.id === h.applicationId);
              const job = companyJobs.find((j) => j.id === app?.jobId);
              return (
                <div
                  key={h.id}
                  className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#181D31]">
                      {job?.title ?? 'Lowongan'}
                    </p>
                    <p className="mt-0.5 text-xs text-[#59616B]">
                      {h.note ?? `Status berubah menjadi ${h.toStatus}`} · Oleh{' '}
                      {h.changedByName}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={h.toStatus} />
                    <span className="font-mono-tabular text-xs text-[#59616B]">
                      {formatDateTimeID(h.changedAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
