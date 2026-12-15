import React from 'react';
import { FileDown } from 'lucide-react';
import {
  ApplicationStatus,
  InternTrackDatabase,
} from '../../types/interntrack';
import {
  exportPlatformStatisticsPDF,
  formatDateTimeID,
  getEffectiveJobStatus,
} from '../../utils/businessRules';
import { ChartCard } from '../../components/ui/ChartCard';

interface AdminStatisticsPageProps {
  db: InternTrackDatabase;
  onExportSuccess: () => void;
}

export const AdminStatisticsPage: React.FC<AdminStatisticsPageProps> = ({
  db,
  onExportSuccess,
}) => {
  const generatedLabel = formatDateTimeID(new Date().toISOString());

  const studentCount = db.users.filter((u) => u.role === 'student').length;
  const companyUserCount = db.users.filter((u) => u.role === 'company').length;
  const adminCount = db.users.filter((u) => u.role === 'admin').length;

  const pendingCo = db.companies.filter(
    (c) => c.verificationStatus === 'Pending'
  ).length;
  const approvedCo = db.companies.filter(
    (c) => c.verificationStatus === 'Approved'
  ).length;
  const rejectedCo = db.companies.filter(
    (c) => c.verificationStatus === 'Rejected'
  ).length;

  const publishedJobs = db.jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Published'
  ).length;
  const draftJobs = db.jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Draft'
  ).length;
  const closedJobs = db.jobs.filter(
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

  const handleExportPdf = () => {
    exportPlatformStatisticsPDF(db);
    onExportSuccess();
  };

  return (
    <div className="space-y-6">
      {/* Header & Export PDF button (no Excel per SRS) */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D8D0BB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Statistik Platform & Ekspor Laporan PDF
          </h2>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Analitik agregat lintas pengguna, perusahaan, lowongan, dan lamaran. Dokumen PDF hanya berisi statistik platform.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportPdf}
          className="inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#52716C] shrink-0"
        >
          <FileDown className="h-4 w-4" />
          <span>Export PDF</span>
        </button>
      </div>

      {/* Charts: Bar, Doughnut, Line */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          title="Pengguna Berdasarkan Peran"
          subtitle="Komposisi Student, Company, dan Admin"
          type="doughnut"
          labels={['Student', 'Company', 'Admin']}
          data={[studentCount, companyUserCount, adminCount]}
        />
        <ChartCard
          title="Status Lamaran Platform"
          subtitle="Diagram batang status lamaran saat ini"
          type="bar"
          labels={appStatuses}
          data={appStatuses.map(
            (st) => db.applications.filter((a) => a.status === st).length
          )}
          datasetLabel="Lamaran"
        />
        <ChartCard
          title="Aktivitas Lamaran per Bulan"
          subtitle="Tren pertumbuhan lamaran Q4 2026"
          type="line"
          labels={['Okt 2026', 'Nov 2026', 'Des 2026']}
          data={[
            db.applications.filter((a) => a.appliedAt.startsWith('2026-10'))
              .length,
            db.applications.filter((a) => a.appliedAt.startsWith('2026-11'))
              .length,
            db.applications.filter((a) => a.appliedAt.startsWith('2026-12'))
              .length,
          ]}
          datasetLabel="Lamaran"
        />
      </div>

      {/* Report Preview matching PDF layout */}
      <section className="rounded-xl border border-[#D8D0BB] bg-white overflow-hidden">
        <div className="bg-[#181D31] px-6 py-5 text-[#F0E9D2]">
          <p className="text-xs font-semibold tracking-wide text-[#E6DDC4]/80">
            Pratinjau Dokumen Laporan PDF
          </p>
          <h3 className="mt-1 text-lg font-bold">
            Laporan Statistik Platform InternTrack
          </h3>
          <p className="font-mono-tabular mt-1 text-xs text-[#E6DDC4]/80">
            Tanggal Pembuatan: {generatedLabel}
          </p>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2 border-b border-[#D8D0BB] pb-4 lg:border-b-0 lg:border-r lg:pr-5">
            <h4 className="text-xs font-bold text-[#181D31]">
              1. Pengguna per Peran
            </h4>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#59616B]">Student</span>
                <span className="font-mono-tabular font-semibold">
                  {studentCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#59616B]">Company</span>
                <span className="font-mono-tabular font-semibold">
                  {companyUserCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#59616B]">Admin</span>
                <span className="font-mono-tabular font-semibold">
                  {adminCount}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 border-b border-[#D8D0BB] pb-4 lg:border-b-0 lg:border-r lg:pr-5">
            <h4 className="text-xs font-bold text-[#181D31]">
              2. Verifikasi Perusahaan
            </h4>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#59616B]">Approved</span>
                <span className="font-mono-tabular font-semibold">
                  {approvedCo}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#59616B]">Pending</span>
                <span className="font-mono-tabular font-semibold">
                  {pendingCo}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#59616B]">Rejected</span>
                <span className="font-mono-tabular font-semibold">
                  {rejectedCo}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 border-b border-[#D8D0BB] pb-4 sm:border-b-0 sm:border-r sm:pr-5">
            <h4 className="text-xs font-bold text-[#181D31]">
              3. Status Lowongan
            </h4>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#59616B]">Published</span>
                <span className="font-mono-tabular font-semibold">
                  {publishedJobs}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#59616B]">Draft</span>
                <span className="font-mono-tabular font-semibold">
                  {draftJobs}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#59616B]">Closed</span>
                <span className="font-mono-tabular font-semibold">
                  {closedJobs}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[#181D31]">
              4. Status Lamaran
            </h4>
            <div className="space-y-1 text-xs">
              {appStatuses.map((st) => (
                <div key={st} className="flex justify-between">
                  <span className="text-[#59616B]">{st}</span>
                  <span className="font-mono-tabular font-semibold">
                    {db.applications.filter((a) => a.status === st).length}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
