import React from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Lock,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Application,
  ApplicationStatus,
  Company,
  Job,
  User,
} from '../../types/interntrack';
import { getEffectiveJobStatus } from '../../utils/businessRules';
import { ChartCard } from '../../components/ui/ChartCard';
import { StatCard } from '../../components/ui/StatCard';

interface AdminDashboardProps {
  users: User[];
  companies: Company[];
  jobs: Job[];
  applications: Application[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  users,
  companies,
  jobs,
  applications,
}) => {
  const studentCount = users.filter((u) => u.role === 'student').length;
  const companyUserCount = users.filter((u) => u.role === 'company').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;

  const pendingCompanies = companies.filter(
    (c) => c.verificationStatus === 'Pending'
  ).length;
  const approvedCompanies = companies.filter(
    (c) => c.verificationStatus === 'Approved'
  ).length;
  const rejectedCompanies = companies.filter(
    (c) => c.verificationStatus === 'Rejected'
  ).length;

  const publishedJobs = jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Published'
  ).length;
  const draftJobs = jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Draft'
  ).length;
  const closedJobs = jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Closed'
  ).length;

  const appStatuses: ApplicationStatus[] = [
    'Submitted',
    'Reviewing',
    'Shortlisted',
    'Interview',
    'Accepted',
    'Rejected',
    'Withdrawn',
  ];

  return (
    <div className="space-y-6">
      {/* Row 1: Users & Companies */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Pengguna"
          value={users.length}
          icon={Users}
          accent="navy"
        />
        <StatCard
          label="Total Student"
          value={studentCount}
          icon={GraduationCap}
          accent="sage"
        />
        <StatCard
          label="Perusahaan Pending"
          value={pendingCompanies}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Perusahaan Approved"
          value={approvedCompanies}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Perusahaan Rejected"
          value={rejectedCompanies}
          icon={XCircle}
          accent="default"
        />
      </section>

      {/* Row 2: Jobs & Applications */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Profil Perusahaan"
          value={companies.length}
          icon={Building2}
          accent="default"
        />
        <StatCard
          label="Total Lowongan"
          value={jobs.length}
          icon={Briefcase}
          accent="navy"
        />
        <StatCard
          label="Lowongan Published"
          value={publishedJobs}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Lowongan Closed"
          value={closedJobs}
          icon={Lock}
          accent="default"
        />
        <StatCard
          label="Total Lamaran"
          value={applications.length}
          icon={FileText}
          accent="sage"
        />
      </section>

      {/* 4 Charts per SRS UI-03 Admin */}
      <section className="grid gap-6 md:grid-cols-2">
        <ChartCard
          title="Pengguna Berdasarkan Peran"
          subtitle="Distribusi akun Student, Company, dan Admin"
          type="doughnut"
          labels={['Student', 'Company', 'Admin']}
          data={[studentCount, companyUserCount, adminCount]}
        />
        <ChartCard
          title="Perusahaan Berdasarkan Verifikasi"
          subtitle="Pending, Approved, dan Rejected"
          type="bar"
          labels={['Pending', 'Approved', 'Rejected']}
          data={[pendingCompanies, approvedCompanies, rejectedCompanies]}
          datasetLabel="Perusahaan"
          colors={['#D97706', '#678983', '#B91C1C']}
        />
        <ChartCard
          title="Lowongan Berdasarkan Status"
          subtitle="Published, Draft, dan Closed"
          type="doughnut"
          labels={['Published', 'Draft', 'Closed']}
          data={[publishedJobs, draftJobs, closedJobs]}
          colors={['#678983', '#C7B998', '#181D31']}
        />
        <ChartCard
          title="Lamaran Berdasarkan Status"
          subtitle="Seluruh lamaran lintas perusahaan"
          type="bar"
          labels={appStatuses}
          data={appStatuses.map(
            (st) => applications.filter((a) => a.status === st).length
          )}
          datasetLabel="Lamaran"
        />
      </section>
    </div>
  );
};
