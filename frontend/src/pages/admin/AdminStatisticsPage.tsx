import {
  AlertCircle,
  BarChart3,
  Briefcase,
  Building2,
  FileDown,
  FileText,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChartCard } from '../../components/ui/ChartCard';
import { PageLoader } from '../../components/ui/PageLoader';
import { StatCard } from '../../components/ui/StatCard';
import { ApiError, api } from '../../lib/api';
import {
  APPLICATION_STATUS_LABEL,
  COMPANY_STATUS_LABEL,
  JOB_STATUS_LABEL,
  ROLE_LABEL,
  type ApplicationStatus,
  type CompanyStatus,
  type JobStatus,
  type PlatformStatistics,
  type UserRole,
} from '../../types/api';

const USER_ROLES: UserRole[] = ['student', 'company', 'admin'];
const COMPANY_STATUSES: CompanyStatus[] = ['pending', 'approved', 'rejected'];
const JOB_STATUSES: JobStatus[] = ['draft', 'published', 'closed'];
const APPLICATION_STATUSES: ApplicationStatus[] = [
  'submitted',
  'reviewing',
  'shortlisted',
  'interview',
  'accepted',
  'rejected',
  'withdrawn',
];

const LOAD_ERROR_FALLBACK =
  'Tidak dapat memuat statistik platform. Periksa koneksi lalu coba lagi.';

interface Breakdown {
  title: string;
  items: Array<{ label: string; value: number }>;
  total: number;
}

function sumValues<T extends string>(record: Record<T, number>): number {
  return (Object.keys(record) as T[]).reduce((total, key) => total + record[key], 0);
}

function breakdownFrom<T extends string>(
  title: string,
  record: Record<T, number>,
  keys: T[],
  labels: Record<T, string>
): Breakdown {
  const items = keys.map((key) => ({ label: labels[key], value: record[key] ?? 0 }));

  return {
    title,
    items,
    total: items.reduce((sum, item) => sum + item.value, 0),
  };
}

/**
 * UI-18: statistik platform (grafik Chart.js) dan ekspor PDF oleh Admin
 * (FR-25, FR-29; STA-01, STA-02, K-06). Hanya data agregat, tanpa data
 * pribadi maupun berkas CV.
 */
export function AdminStatisticsPage() {
  const [statistics, setStatistics] = useState<PlatformStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.adminStatistics
      .get()
      .then((result) => {
        if (active) setStatistics(result);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setStatistics(null);
        setLoadError(
          caught instanceof ApiError ? caught.message : LOAD_ERROR_FALLBACK
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const ready = !loading && loadError === '' && statistics !== null;

  const breakdowns: Breakdown[] =
    statistics === null
      ? []
      : [
          breakdownFrom('Rincian Pengguna per Peran', statistics.users, USER_ROLES, ROLE_LABEL),
          breakdownFrom(
            'Rincian Perusahaan per Status',
            statistics.companies,
            COMPANY_STATUSES,
            COMPANY_STATUS_LABEL
          ),
          breakdownFrom(
            'Rincian Lowongan per Status',
            statistics.jobs,
            JOB_STATUSES,
            JOB_STATUS_LABEL
          ),
          breakdownFrom(
            'Rincian Lamaran per Status',
            statistics.applications,
            APPLICATION_STATUSES,
            APPLICATION_STATUS_LABEL
          ),
        ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
          Statistik
        </p>
        <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <BarChart3 className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          Statistik Platform
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
          Ringkasan jumlah pengguna per peran, perusahaan per status, lowongan per status, dan
          lamaran per status berdasarkan data terkini.
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-xl border border-[#D8D0BB] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Statistik Platform &amp; Ekspor Laporan PDF
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#59616B]">
            Unduh ringkasan statistik platform dalam dokumen PDF. Dokumen hanya memuat angka
            agregat tanpa data pribadi pengguna maupun berkas CV.
          </p>
        </div>
        <a
          href={api.adminStatistics.pdfUrl()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
        >
          <FileDown className="h-4 w-4" aria-hidden="true" />
          Ekspor PDF
        </a>
      </section>

      {loading && <PageLoader label="Memuat statistik platform…" />}

      {!loading && loadError !== '' && (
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

      {ready && statistics !== null && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Pengguna"
              value={sumValues(statistics.users)}
              hint="Student, Company, dan Admin"
              icon={Users}
              accent="navy"
            />
            <StatCard
              label="Total Perusahaan"
              value={sumValues(statistics.companies)}
              hint="Pending, Approved, dan Rejected"
              icon={Building2}
              accent="sage"
            />
            <StatCard
              label="Total Lowongan"
              value={sumValues(statistics.jobs)}
              hint="Draft, Published, dan Closed"
              icon={Briefcase}
              accent="amber"
            />
            <StatCard
              label="Total Lamaran"
              value={sumValues(statistics.applications)}
              hint="Seluruh status lamaran"
              icon={FileText}
              accent="emerald"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="Pengguna Berdasarkan Peran"
              subtitle="Komposisi akun Student, Company, dan Admin"
              type="doughnut"
              labels={USER_ROLES.map((role) => ROLE_LABEL[role])}
              data={USER_ROLES.map((role) => statistics.users[role])}
              datasetLabel="Pengguna"
            />
            <ChartCard
              title="Perusahaan Berdasarkan Status"
              subtitle="Status verifikasi seluruh perusahaan mitra"
              type="doughnut"
              labels={COMPANY_STATUSES.map((status) => COMPANY_STATUS_LABEL[status])}
              data={COMPANY_STATUSES.map((status) => statistics.companies[status])}
              datasetLabel="Perusahaan"
            />
            <ChartCard
              title="Lowongan Berdasarkan Status"
              subtitle="Sebaran status seluruh lowongan"
              type="bar"
              labels={JOB_STATUSES.map((status) => JOB_STATUS_LABEL[status])}
              data={JOB_STATUSES.map((status) => statistics.jobs[status])}
              datasetLabel="Lowongan"
            />
            <ChartCard
              title="Lamaran Berdasarkan Status"
              subtitle="Sebaran status seluruh lamaran"
              type="bar"
              labels={APPLICATION_STATUSES.map((status) => APPLICATION_STATUS_LABEL[status])}
              data={APPLICATION_STATUSES.map((status) => statistics.applications[status])}
              datasetLabel="Lamaran"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {breakdowns.map((breakdown) => (
              <section
                key={breakdown.title}
                className="rounded-xl border border-[#D8D0BB] bg-white p-5"
              >
                <h2 className="text-sm font-semibold text-[#181D31]">{breakdown.title}</h2>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {breakdown.items.map((item) => (
                    <div key={item.label} className="flex justify-between gap-4">
                      <dt className="text-[#59616B]">{item.label}</dt>
                      <dd className="font-semibold tabular-nums text-[#181D31]">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                  <div className="flex justify-between gap-4 border-t border-[#D8D0BB] pt-1.5 font-semibold text-[#181D31]">
                    <dt>Total</dt>
                    <dd className="tabular-nums">{breakdown.total}</dd>
                  </div>
                </dl>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
