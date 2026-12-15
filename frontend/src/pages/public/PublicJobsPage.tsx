import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import {
  Category,
  Company,
  CompensationType,
  Job,
  User,
  WorkMode,
} from '../../types/interntrack';
import {
  formatDateID,
  formatRupiah,
  INDONESIA_PROVINCES,
  isPubliclyVisibleJob,
} from '../../utils/businessRules';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface PublicJobsPageProps {
  currentUser: User | null;
  jobs: Job[];
  companies: Company[];
  categories: Category[];
  appliedJobIds: Set<string>;
  onViewJob: (jobId: string, openApply?: boolean) => void;
}

export const PublicJobsPage: React.FC<PublicJobsPageProps> = ({
  currentUser,
  jobs,
  companies,
  categories,
  appliedJobIds,
  onViewJob,
}) => {
  const [titleQuery, setTitleQuery] = useState('');
  const [companyQuery, setCompanyQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [workModeFilter, setWorkModeFilter] = useState<'all' | WorkMode>('all');
  const [compensationFilter, setCompensationFilter] = useState<
    'all' | CompensationType
  >('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 4;

  const visibleJobs = useMemo(() => {
    return jobs
      .filter((job) => isPubliclyVisibleJob(job, companies))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [jobs, companies]);

  const hasJobsInSelectedProvince = useMemo(() => {
    if (locationFilter === 'all') return true;
    return visibleJobs.some((j) => j.location === locationFilter);
  }, [visibleJobs, locationFilter]);

  const filteredJobs = useMemo(() => {
    return visibleJobs.filter((job) => {
      const company = companies.find((c) => c.id === job.companyId);
      const matchesTitle = job.title
        .toLowerCase()
        .includes(titleQuery.trim().toLowerCase());
      const matchesCompany = (company?.name ?? '')
        .toLowerCase()
        .includes(companyQuery.trim().toLowerCase());
      const matchesCategory =
        categoryFilter === 'all' || job.categoryId === categoryFilter;
      const matchesLocation =
        locationFilter === 'all' || job.location === locationFilter;
      const matchesWorkMode =
        workModeFilter === 'all' ||
        (job.workMode ?? 'Onsite') === workModeFilter;
      const matchesCompensation =
        compensationFilter === 'all' ||
        (job.compensationType ?? 'Paid') === compensationFilter;
      return (
        matchesTitle &&
        matchesCompany &&
        matchesCategory &&
        matchesLocation &&
        matchesWorkMode &&
        matchesCompensation
      );
    });
  }, [
    visibleJobs,
    companies,
    titleQuery,
    companyQuery,
    categoryFilter,
    locationFilter,
    workModeFilter,
    compensationFilter,
  ]);

  const paginatedJobs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredJobs.slice(start, start + pageSize);
  }, [filteredJobs, currentPage]);

  const hasActiveFilters = Boolean(
    titleQuery ||
      companyQuery ||
      categoryFilter !== 'all' ||
      locationFilter !== 'all' ||
      workModeFilter !== 'all' ||
      compensationFilter !== 'all'
  );

  const handleResetFilters = () => {
    setTitleQuery('');
    setCompanyQuery('');
    setCategoryFilter('all');
    setLocationFilter('all');
    setWorkModeFilter('all');
    setCompensationFilter('all');
    setCurrentPage(1);
  };

  return (
    <div className={currentUser ? 'space-y-6' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8'}>
      {/* Editorial Hero only on Public Portal (Pengunjung or non-dashboard view) */}
      {!currentUser && (
        <section className="overflow-hidden rounded-xl border border-[#D8D0BB] bg-white">
          <div className="grid items-stretch lg:grid-cols-12">
            <div className="flex min-w-0 flex-col justify-center p-5 sm:p-10 lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-[#4F6E68]">
                Platform Manajemen Magang & Rekrutmen
              </p>
              <h1
                className="mt-2.5 text-2xl font-bold tracking-tight text-[#181D31] sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Temukan program magang terstruktur dari perusahaan terverifikasi.
              </h1>
              <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-[#59616B] sm:text-base">
                Terbuka untuk pelajar SMA/MA, siswa SMK, mahasiswa Diploma (D1–D4), Sarjana (S1), dan lulusan. Pantau status lamaran dan jadwal wawancara dalam satu alur kerja yang transparan.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#D8D0BB] pt-5 text-xs text-[#59616B]">
                <div className="min-w-0">
                  <span className="font-mono-tabular block text-lg font-bold text-[#181D31]">
                    {visibleJobs.length}
                  </span>
                  <span className="block leading-snug">Lowongan Aktif</span>
                </div>
                <div className="min-w-0 border-l border-[#D8D0BB] pl-3">
                  <span className="font-mono-tabular block text-lg font-bold text-[#181D31]">
                    {companies.filter((c) => c.verificationStatus === 'Approved').length}
                  </span>
                  <span className="block leading-snug">Perusahaan Mitra</span>
                </div>
                <div className="min-w-0 border-l border-[#D8D0BB] pl-3">
                  <span className="font-mono-tabular block text-lg font-bold text-[#181D31]">
                    {categories.length}
                  </span>
                  <span className="block leading-snug">Bidang Keahlian</span>
                </div>
              </div>
            </div>

            <div className="relative min-h-[200px] min-w-0 bg-[#E6DDC4] lg:col-span-5">
              <img
                src="/src/assets/images/hero_internship_studio_1796796991954.jpg"
                alt="Suasana ruang kerja kolaboratif program magang InternTrack"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <section
        aria-label="Pencarian dan filter lowongan magang"
        className="rounded-xl border border-[#D8D0BB] bg-white p-5"
      >
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#181D31]">
              Lowongan Magang Tersedia
            </h2>
            <p className="text-xs text-[#59616B]">
              Menampilkan lowongan berstatus Published yang belum melewati batas waktu pendaftaran, diurutkan dari yang terbaru.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="self-start rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-medium text-[#181D31] hover:bg-[#E6DDC4]/50"
            >
              Reset Filter
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="search-title" className="mb-1 block text-xs font-medium text-[#181D31]">
              Cari Judul Posisi
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#59616B]" />
              <input
                id="search-title"
                type="text"
                value={titleQuery}
                onChange={(e) => {
                  setTitleQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Contoh: Frontend, Analis..."
                className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 py-2 pr-3 pl-9 text-sm text-[#181D31] placeholder:text-[#59616B]/70"
              />
            </div>
          </div>

          <div>
            <label htmlFor="search-company" className="mb-1 block text-xs font-medium text-[#181D31]">
              Cari Perusahaan
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#59616B]" />
              <input
                id="search-company"
                type="text"
                value={companyQuery}
                onChange={(e) => {
                  setCompanyQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Nama perusahaan..."
                className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 py-2 pr-3 pl-9 text-sm text-[#181D31] placeholder:text-[#59616B]/70"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-category" className="mb-1 block text-xs font-medium text-[#181D31]">
              Kategori
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-location" className="mb-1 block text-xs font-medium text-[#181D31]">
              Lokasi (Provinsi)
            </label>
            <select
              id="filter-location"
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="all">Semua Provinsi</option>
              {INDONESIA_PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-work-mode" className="mb-1 block text-xs font-medium text-[#181D31]">
              Sistem Kerja
            </label>
            <select
              id="filter-work-mode"
              value={workModeFilter}
              onChange={(e) => {
                setWorkModeFilter(e.target.value as 'all' | WorkMode);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="all">Semua Sistem Kerja</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">Onsite</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-compensation" className="mb-1 block text-xs font-medium text-[#181D31]">
              Kompensasi
            </label>
            <select
              id="filter-compensation"
              value={compensationFilter}
              onChange={(e) => {
                setCompensationFilter(e.target.value as 'all' | CompensationType);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="all">Semua Kompensasi</option>
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>
        </div>
      </section>

      {/* Listings Grid */}
      {filteredJobs.length === 0 ? (
        locationFilter !== 'all' && !hasJobsInSelectedProvince ? (
          <EmptyState
            title={`Belum ada perusahaan yang mendaftar di ${locationFilter}`}
            description={`Saat ini belum ada perusahaan mitra yang terdaftar dan membuka lowongan magang di Provinsi ${locationFilter}. Silakan pilih provinsi lainnya atau tampilkan seluruh lowongan yang tersedia.`}
            action={
              <button
                type="button"
                onClick={() => {
                  setLocationFilter('all');
                  setCurrentPage(1);
                }}
                className="rounded-lg bg-[#678983] px-4 py-2 text-sm font-medium text-white hover:bg-[#52716C]"
              >
                Tampilkan Semua Provinsi
              </button>
            }
          />
        ) : (
          <EmptyState
            title="Tidak ada lowongan yang sesuai"
            description="Coba ubah kata kunci pencarian atau setel ulang filter kategori dan lokasi untuk melihat lowongan magang lainnya."
            action={
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg bg-[#181D31] px-4 py-2 text-sm font-medium text-white hover:bg-[#181D31]/90"
              >
                Tampilkan Semua Lowongan
              </button>
            }
          />
        )
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            {paginatedJobs.map((job) => {
              const company = companies.find((c) => c.id === job.companyId);
              const category = categories.find((c) => c.id === job.categoryId);
              const alreadyApplied = appliedJobIds.has(job.id);

              return (
                <article
                  key={job.id}
                  className="flex min-w-0 flex-col justify-between rounded-xl border border-[#D8D0BB] bg-white p-4 transition-colors hover:border-[#678983] sm:p-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#181D31] text-sm font-bold text-[#F0E9D2] sm:h-11 sm:w-11">
                          {company?.logoInitials ?? 'IT'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-base font-bold text-[#181D31] leading-snug">
                            {job.title}
                          </h3>
                          <p className="mt-0.5 truncate text-sm font-medium text-[#4F6E68]">
                            {company?.name ?? 'Perusahaan Mitra'}
                          </p>
                        </div>
                      </div>
                      {alreadyApplied && (
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 whitespace-nowrap shrink-0">
                          Sudah Dilamar
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#59616B]">
                      <span>{category?.name ?? 'Umum'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{job.location}</span>
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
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

                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#59616B]">
                      {job.description}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#D8D0BB] pt-3.5 text-xs sm:grid-cols-3">
                      <div className="min-w-0">
                        <span className="flex items-center gap-1 text-[#59616B]">
                          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Kuota
                        </span>
                        <p className="font-mono-tabular mt-0.5 font-semibold text-[#181D31]">
                          {job.quota} posisi
                        </p>
                      </div>
                      <div className="min-w-0">
                        <span className="flex items-center gap-1 text-[#59616B]">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Durasi
                        </span>
                        <p className="font-mono-tabular mt-0.5 font-semibold text-[#181D31]">
                          {job.durationMonths} bulan
                        </p>
                      </div>
                      <div className="col-span-2 min-w-0 sm:col-span-1">
                        <span className="flex items-center gap-1 text-[#59616B]">
                          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Tenggat
                        </span>
                        <p className="font-mono-tabular mt-0.5 font-semibold text-[#181D31]">
                          {formatDateID(job.deadline)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => onViewJob(job.id, false)}
                      className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
                    >
                      Lihat Detail
                    </button>
                    <button
                      type="button"
                      disabled={alreadyApplied}
                      onClick={() => onViewJob(job.id, true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#52716C] disabled:cursor-not-allowed disabled:bg-[#D8D0BB] disabled:text-[#59616B]"
                    >
                      <span>{alreadyApplied ? 'Sudah Dilamar' : 'Lamar Sekarang'}</span>
                      {!alreadyApplied && <ArrowRight className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalItems={filteredJobs.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  );
};
