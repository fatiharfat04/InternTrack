import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FilterX,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GuestApplyPrompt } from '../../components/ui/GuestApplyPrompt';
import { PageLoader } from '../../components/ui/PageLoader';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError, api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { Category, Job, PaginationMeta } from '../../types/api';

interface AppliedFilters {
  q: string;
  category_id?: number;
  location: string;
}

const EMPTY_FILTERS: AppliedFilters = { q: '', location: '' };

/**
 * UI-06: daftar lowongan publik (FR-07, FR-08) dengan pencarian, filter
 * kategori/lokasi, paginasi, serta ajakan Login/Register saat tamu melamar.
 */
export function JobListPage() {
  const { user, status } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [filters, setFilters] = useState<AppliedFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [promptJob, setPromptJob] = useState<Job | null>(null);

  useEffect(() => {
    let active = true;

    api.categories
      .list()
      .then((result) => {
        if (active) setCategories(result);
      })
      .catch(() => {
        if (active) setCategories([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    api.jobs
      .list({
        q: filters.q,
        category_id: filters.category_id,
        location: filters.location,
        page,
      })
      .then((result) => {
        if (!active) return;
        setJobs(result.items);
        setMeta(result.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setJobs([]);
        setMeta(null);
        setError(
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
  }, [filters.q, filters.category_id, filters.location, page, reloadKey]);

  const hasActiveFilters =
    filters.q !== '' || filters.category_id !== undefined || filters.location !== '';

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilters({
      q: searchInput.trim(),
      category_id: categoryInput === '' ? undefined : Number(categoryInput),
      location: locationInput.trim(),
    });
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput('');
    setCategoryInput('');
    setLocationInput('');
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const handleLamar = (job: Job) => {
    if (user === null) {
      setPromptJob(job);
      return;
    }

    if (user.role === 'student') {
      navigate(`/jobs/${job.id}?apply=1`);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#D8D0BB] bg-white p-6 sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
          Lowongan Magang
        </p>
        <h1 className="mt-1.5 text-2xl font-bold text-[#181D31] sm:text-3xl">
          Temukan Lowongan Magang yang Tepat
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#59616B]">
          Telusuri lowongan aktif dari perusahaan terverifikasi. Gunakan pencarian judul lowongan
          atau nama perusahaan, lalu saring berdasarkan kategori dan lokasi.
        </p>

        <form onSubmit={handleSearch} role="search" className="mt-6 space-y-4">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <label
                htmlFor="job-search"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Cari Lowongan atau Perusahaan
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#59616B]"
                  aria-hidden="true"
                />
                <input
                  id="job-search"
                  type="search"
                  value={searchInput}
                  maxLength={100}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Mis. Backend Developer atau PT Maju"
                  className="w-full rounded-lg border border-[#D8D0BB] bg-white py-2.5 pr-3.5 pl-9 text-sm text-[#181D31]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="job-category"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Kategori
              </label>
              <select
                id="job-category"
                value={categoryInput}
                onChange={(event) => setCategoryInput(event.target.value)}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              >
                <option value="">Semua kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="job-location"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Lokasi
              </label>
              <input
                id="job-location"
                type="text"
                value={locationInput}
                maxLength={100}
                onChange={(event) => setLocationInput(event.target.value)}
                placeholder="Mis. Bandung atau Jakarta"
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Memuat…' : 'Cari'}
            </button>

            {(searchInput !== '' ||
              categoryInput !== '' ||
              locationInput !== '' ||
              hasActiveFilters) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
              >
                <FilterX className="h-4 w-4" aria-hidden="true" />
                Reset Filter
              </button>
            )}
          </div>
        </form>
      </section>

      {loading && <PageLoader label="Memuat daftar lowongan…" />}

      {!loading && error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-start gap-2 text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p role="alert" className="text-sm font-medium">
              {error}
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

      {!loading && !error && jobs.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <Briefcase className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">
            {hasActiveFilters
              ? 'Lowongan Tidak Ditemukan'
              : 'Belum Ada Lowongan Aktif'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            {hasActiveFilters
              ? 'Tidak ada lowongan aktif yang sesuai dengan pencarian atau filter Anda. Coba ubah kata kunci, kategori, atau lokasi.'
              : 'Saat ini belum ada lowongan Published yang belum melewati deadline. Silakan periksa kembali nanti.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
            >
              <FilterX className="h-4 w-4" aria-hidden="true" />
              Reset Filter
            </button>
          )}
        </div>
      )}

      {!loading && !error && jobs.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-[#59616B]">
              {meta && meta.total > 0
                ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} lowongan`
                : `${jobs.length} lowongan`}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-[#4F6E68] hover:underline"
              >
                Hapus semua filter
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col rounded-xl border border-[#D8D0BB] bg-white p-5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#678983]/15 px-2.5 py-1 text-[11px] font-semibold text-[#4F6E68]">
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                    {job.category.name}
                  </span>
                </div>

                <h2 className="mt-3 text-base font-semibold text-[#181D31]">
                  <Link
                    to={`/jobs/${job.id}`}
                    className="transition-colors hover:text-[#4F6E68] hover:underline"
                  >
                    {job.title}
                  </Link>
                </h2>

                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#59616B]">
                  <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {job.company.name}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#59616B]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    Batas lamaran {formatDate(job.deadline)}
                  </span>
                  {job.duration_months !== null && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.duration_months} bulan
                    </span>
                  )}
                  {job.quota !== null && (
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Kuota {job.quota} orang
                    </span>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#59616B]">
                  {job.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BB] pt-4">
                  <Link
                    to={`/jobs/${job.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
                  >
                    Lihat Detail
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  {(user === null || user.role === 'student') && (
                    <button
                      type="button"
                      onClick={() => handleLamar(job)}
                      className="rounded-lg bg-[#678983] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4F6E68]"
                    >
                      Lamar
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <nav
              aria-label="Paginasi lowongan"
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

      {promptJob !== null && (
        <GuestApplyPrompt
          jobId={promptJob.id}
          jobTitle={promptJob.title}
          onClose={() => setPromptJob(null)}
        />
      )}
    </div>
  );
}
