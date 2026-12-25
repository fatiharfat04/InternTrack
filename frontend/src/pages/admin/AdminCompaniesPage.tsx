import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  MapPin,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import {
  COMPANY_STATUS_LABEL,
  type AdminCompany,
  type CompanyDecision,
  type CompanyStatus,
  type PaginationMeta,
} from '../../types/api';

type StatusFilter = '' | CompanyStatus;

const STATUS_BADGE_CLASS: Record<CompanyStatus, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rejected: 'border-rose-200 bg-rose-50 text-rose-800',
};

const EMPTY_DESCRIPTION: Record<StatusFilter, string> = {
  '': 'Perusahaan yang mendaftar dan mengajukan verifikasi akan muncul di halaman ini.',
  pending: 'Tidak ada perusahaan berstatus Pending yang sedang menunggu peninjauan.',
  approved: 'Belum ada perusahaan yang telah disetujui.',
  rejected: 'Belum ada perusahaan yang ditolak.',
};

function initialsOf(name: string): string {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials === '' ? 'PT' : initials;
}

/**
 * UI-15: verifikasi perusahaan oleh Admin (FR-22; ADV-01, ADV-02, UC-02)
 * dengan filter status, paginasi 10 per halaman, tinjauan data perusahaan,
 * serta keputusan Setujui atau Tolak (alasan wajib).
 */
export function AdminCompaniesPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [page, setPage] = useState(1);

  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
    const [reviewTarget, setReviewTarget] = useState<AdminCompany | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [modalError, setModalError] = useState('');
  const [busy, setBusy] = useState<CompanyDecision | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.adminCompanies
      .list({
        status: statusFilter === '' ? undefined : statusFilter,
        page,
      })
      .then((result) => {
        if (!active) return;
        setCompanies(result.items);
        setMeta(result.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setCompanies([]);
        setMeta(null);
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat daftar perusahaan. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, page, reloadKey]);

  const handleStatusChange = (value: StatusFilter) => {
    setStatusFilter(value);
    setPage(1);
    setNotice('');
  };

  const openReview = (company: AdminCompany) => {
    setNotice('');
    setModalError('');
    setRejectReason('');
    setReviewTarget(company);
  };

  const closeModal = () => {
    if (busy !== null) return;
    setReviewTarget(null);
    setRejectReason('');
    setModalError('');
  };

  const handleDecision = async (decision: CompanyDecision) => {
    if (reviewTarget === null || busy !== null) return;

    const trimmedReason = rejectReason.trim();
    if (decision === 'rejected' && trimmedReason === '') {
      setModalError('Alasan penolakan wajib diisi.');
      return;
    }

    setBusy(decision);
    setModalError('');

    try {
      const updated = await api.adminCompanies.decide(
        reviewTarget.id,
        decision === 'rejected'
          ? { status: 'rejected', rejection_reason: trimmedReason }
          : { status: 'approved' }
      );

      const matchesFilter = statusFilter === '' || statusFilter === updated.status;

      if (matchesFilter) {
        setCompanies((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
      } else {
        const remaining = companies.filter((item) => item.id !== updated.id);
        setCompanies(remaining);
        setMeta((current) => {
          if (current === null) return current;

          const total = Math.max(0, current.total - 1);

          return {
            ...current,
            total,
            from: total === 0 ? null : current.from,
            to: total === 0 ? null : Math.min(current.to ?? total, total),
            last_page: Math.max(1, Math.ceil(total / current.per_page)),
          };
        });
        if (remaining.length === 0 && page > 1) setPage(page - 1);
      }

      setReviewTarget(null);
      setRejectReason('');
      setNotice(
        `Pengajuan verifikasi "${updated.name}" berhasil ${
          updated.status === 'approved' ? 'disetujui' : 'ditolak'
        }.`
      );
    } catch (caught: unknown) {
      setModalError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat menyimpan keputusan verifikasi. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
          Verifikasi Perusahaan
        </p>
        <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <ShieldCheck className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          Verifikasi Perusahaan
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
          Tinjau perusahaan yang telah mengajukan verifikasi, lalu tetapkan disetujui atau
          ditolak. Penolakan wajib disertai alasan agar perusahaan dapat memperbaiki profilnya.
        </p>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="admin-company-status"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Filter Status
            </label>
            <select
              id="admin-company-status"
              value={statusFilter}
              onChange={(event) => handleStatusChange(event.target.value as StatusFilter)}
              className="w-44 rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="">Semua Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {meta && !loading && !loadError && (
            <p className="ml-auto text-sm text-[#59616B]">
              {meta.total > 0
                ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} perusahaan`
                : 'Tidak ada perusahaan'}
            </p>
          )}
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {loading && <PageLoader label="Memuat daftar perusahaan…" />}

      {!loading && loadError && (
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

      {!loading && !loadError && companies.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <ShieldCheck className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">
            {statusFilter === ''
              ? 'Belum Ada Perusahaan'
              : 'Tidak Ada Perusahaan yang Cocok'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            {EMPTY_DESCRIPTION[statusFilter]}
          </p>
          {statusFilter !== '' && (
            <button
              type="button"
              onClick={() => handleStatusChange('')}
              className="mt-4 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
            >
              Tampilkan Semua Status
            </button>
          )}
        </div>
      )}

      {!loading && !loadError && companies.length > 0 && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {companies.map((company) => (
              <article
                key={company.id}
                aria-labelledby={`company-name-${company.id}`}
                className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-[#D8D0BB] bg-white p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#181D31] text-sm font-bold text-[#F0E9D2]"
                        aria-hidden="true"
                      >
                        {initialsOf(company.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3
                          id={`company-name-${company.id}`}
                          className="break-words text-base font-bold text-[#181D31]"
                        >
                          {company.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#59616B]">
                          Diajukan:{' '}
                          {company.submitted_at
                            ? formatDateTime(company.submitted_at)
                            : 'Belum diajukan'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASS[company.status]}`}
                    >
                      {COMPANY_STATUS_LABEL[company.status]}
                    </span>
                  </div>

                  <p className="mt-3 break-words text-xs leading-relaxed text-[#59616B]">
                    {company.description ?? 'Belum ada deskripsi.'}
                  </p>

                  <div className="mt-3 space-y-1.5 border-t border-[#D8D0BB] pt-3 text-xs text-[#59616B]">
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="break-words">
                        {company.address ?? 'Alamat belum diisi'}
                      </span>
                    </p>
                    <p className="flex items-start gap-2">
                      <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {company.website !== null && company.website !== '' ? (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noreferrer"
                          className="break-all font-medium text-[#4F6E68] hover:underline"
                        >
                          {company.website}
                        </a>
                      ) : (
                        <span>Website belum diisi</span>
                      )}
                    </p>
                    <p className="flex items-start gap-2">
                      <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="break-words">
                        {company.user.name ?? '-'}
                        {company.user.email ? ` · ${company.user.email}` : ''}
                      </span>
                    </p>
                  </div>

                  {company.status === 'rejected' && company.rejection_reason && (
                    <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                      <strong>Alasan penolakan:</strong> {company.rejection_reason}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-[#D8D0BB] pt-3">
                  {company.status === 'pending' && company.submitted_at !== null ? (
                    <button
                      type="button"
                      onClick={() => openReview(company)}
                      disabled={busy !== null}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#181D31]/90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Tinjau
                    </button>
                  ) : company.status === 'pending' ? (
                    <p className="text-xs font-medium text-[#59616B]">
                      Belum mengajukan verifikasi
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-[#59616B]">
                      {company.status === 'approved'
                        ? 'Verifikasi disetujui'
                        : 'Verifikasi ditolak'}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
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
                onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
                disabled={loading || meta.current_page >= meta.last_page}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={reviewTarget !== null}
        onClose={closeModal}
        title={`Tinjau Verifikasi: ${reviewTarget?.name ?? ''}`}
        subtitle={reviewTarget?.user.email ?? undefined}
        size="md"
      >
        {reviewTarget && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-4 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-[#181D31]">Status saat ini</span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASS[reviewTarget.status]}`}
                >
                  {COMPANY_STATUS_LABEL[reviewTarget.status]}
                </span>
              </div>
              <p className="leading-relaxed text-[#59616B]">
                {reviewTarget.description ?? 'Belum ada deskripsi.'}
              </p>
              <p className="text-[#181D31]">
                <strong>Alamat:</strong> {reviewTarget.address ?? 'Belum diisi'}
              </p>
              <p className="text-[#181D31]">
                <strong>Website:</strong> {reviewTarget.website ?? 'Belum diisi'}
              </p>
              <p className="text-[#181D31]">
                <strong>Pemilik akun:</strong> {reviewTarget.user.name ?? '-'} (
                {reviewTarget.user.email ?? '-'})
              </p>
              <p className="text-[#181D31]">
                <strong>Diajukan:</strong>{' '}
                {reviewTarget.submitted_at
                  ? formatDateTime(reviewTarget.submitted_at)
                  : 'Belum diajukan'}
              </p>
            </div>

            <div>
              <label
                htmlFor="rejection-reason"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Alasan Penolakan
              </label>
              <textarea
                id="rejection-reason"
                rows={3}
                maxLength={1000}
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value);
                  setModalError('');
                }}
                disabled={busy !== null}
                placeholder="Jelaskan alasan penolakan yang perlu diperbaiki perusahaan…"
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31] disabled:bg-slate-50"
              />
              <p className="mt-1 text-[11px] text-[#59616B]">
                Wajib diisi jika memilih Tolak. Maksimal 1000 karakter.
              </p>
            </div>

            {modalError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#D8D0BB] pt-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={busy !== null}
                className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDecision('rejected')}
                disabled={busy !== null}
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === 'rejected' ? 'Menolak…' : 'Tolak'}
              </button>
              <button
                type="button"
                onClick={() => handleDecision('approved')}
                disabled={busy !== null}
                className="rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === 'approved' ? 'Menyetujui…' : 'Setujui'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
