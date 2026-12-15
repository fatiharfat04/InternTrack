import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
  GraduationCap,
  Send,
} from 'lucide-react';
import {
  AppRoute,
  Application,
  Category,
  Company,
  Job,
  StudentProfile,
  User,
} from '../../types/interntrack';
import {
  evaluateStudentProfileCompletion,
  formatDateID,
  formatRupiah,
  isPubliclyVisibleJob,
} from '../../utils/businessRules';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface StudentDashboardProps {
  currentUser: User;
  studentProfile?: StudentProfile;
  applications: Application[];
  jobs: Job[];
  companies: Company[];
  categories: Category[];
  onNavigate: (route: AppRoute) => void;
  onViewJob: (jobId: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  currentUser,
  studentProfile,
  applications,
  jobs,
  companies,
  categories,
  onNavigate,
  onViewJob,
}) => {
  const myApps = applications
    .filter((a) => a.studentUserId === currentUser.id)
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

  const profileEval = evaluateStudentProfileCompletion(studentProfile);

  const submittedCount = myApps.filter((a) => a.status === 'Submitted').length;
  const reviewingCount = myApps.filter(
    (a) => a.status === 'Reviewing' || a.status === 'Shortlisted'
  ).length;
  const interviewCount = myApps.filter((a) => a.status === 'Interview').length;
  const acceptedCount = myApps.filter((a) => a.status === 'Accepted').length;

  const latestJobs = jobs
    .filter((j) => isPubliclyVisibleJob(j, companies))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Welcome & Profile Completion Banner */}
      <section className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#181D31]">
              Selamat datang, {currentUser.name}
            </h2>
            <p className="mt-1 text-sm text-[#59616B]">
              Pantau perkembangan lamaran magang, jadwal wawancara, serta kelengkapan profil pendidikan Anda di sini.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('student-edu-profile')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
            >
              <GraduationCap className="h-4 w-4 text-[#4F6E68]" />
              <span>Profil Pendidikan ({profileEval.percentage}%)</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('public-jobs')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
            >
              <span>Jelajahi Lowongan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-5 border-t border-[#D8D0BB] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-[#181D31]">
              {profileEval.isComplete ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <span>Profil Pendidikan Lengkap — Siap Melamar Lowongan</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-amber-700" />
                  <span>
                    Profil Pendidikan Belum Lengkap — Lengkapi:{' '}
                    {profileEval.missingFields.join(', ')}
                  </span>
                </>
              )}
            </span>
            <span className="font-mono-tabular font-semibold text-[#181D31]">
              {profileEval.percentage}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6DDC4]">
            <div
              className={`h-full rounded-full transition-all ${
                profileEval.isComplete ? 'bg-[#678983]' : 'bg-amber-600'
              }`}
              style={{ width: `${profileEval.percentage}%` }}
            />
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Lamaran"
          value={myApps.length}
          icon={FileText}
          accent="navy"
          onClick={() => onNavigate('student-applications')}
        />
        <StatCard
          label="Submitted"
          value={submittedCount}
          hint="Menunggu tinjauan"
          icon={Send}
          accent="default"
          onClick={() => onNavigate('student-applications')}
        />
        <StatCard
          label="Dalam Peninjauan"
          value={reviewingCount}
          hint="Reviewing & Shortlisted"
          icon={Eye}
          accent="sage"
          onClick={() => onNavigate('student-applications')}
        />
        <StatCard
          label="Undangan Wawancara"
          value={interviewCount}
          icon={CalendarClock}
          accent="amber"
          onClick={() => onNavigate('student-interviews')}
        />
        <StatCard
          label="Diterima"
          value={acceptedCount}
          icon={CheckCircle2}
          accent="emerald"
        />
      </section>

      {/* Activity & Latest Internships */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-[#D8D0BB] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 border-b border-[#D8D0BB] pb-3.5">
            <h3 className="text-base font-bold text-[#181D31]">
              Aktivitas Lamaran Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('student-applications')}
              className="text-xs font-semibold text-[#4F6E68] hover:underline shrink-0"
            >
              Semua Lamaran
            </button>
          </div>

          {myApps.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#59616B]">
                Anda belum mengirim lamaran magang.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('public-jobs')}
                className="mt-3 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white"
              >
                Cari Lowongan Magang
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#D8D0BB]">
              {myApps.slice(0, 4).map((app) => {
                const job = jobs.find((j) => j.id === app.jobId);
                const comp = companies.find((c) => c.id === job?.companyId);
                return (
                  <div
                    key={app.id}
                    className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#181D31]">
                        {job?.title ?? 'Lowongan'}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#59616B]">
                        {comp?.name} · Diperbarui {formatDateID(app.updatedAt)}
                      </p>
                    </div>
                    <div className="self-start sm:self-center">
                      <StatusBadge status={app.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="min-w-0 rounded-xl border border-[#D8D0BB] bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#D8D0BB] pb-3.5">
            <h3 className="text-base font-bold text-[#181D31]">
              Lowongan Magang Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('public-jobs')}
              className="text-xs font-semibold text-[#4F6E68] hover:underline"
            >
              Lihat Semua
            </button>
          </div>

          <div className="divide-y divide-[#D8D0BB]">
            {latestJobs.map((job) => {
              const comp = companies.find((c) => c.id === job.companyId);
              const cat = categories.find((c) => c.id === job.categoryId);
              return (
                <div key={job.id} className="py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#181D31]">
                        {job.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#4F6E68] font-medium">
                        {comp?.name}
                      </p>
                      <p className="mt-1 text-xs text-[#59616B]">
                        {cat?.name} · {job.durationMonths} bln · Tenggat{' '}
                        {formatDateID(job.deadline)}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <StatusBadge status={job.workMode ?? 'Onsite'} compact />
                        <StatusBadge
                          status={job.compensationType ?? 'Paid'}
                          customLabel={
                            (job.compensationType ?? 'Paid') === 'Paid'
                              ? `Paid · ${formatRupiah(job.allowanceAmount)}/bln`
                              : 'Unpaid'
                          }
                          compact
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewJob(job.id)}
                      className="rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50 shrink-0"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
