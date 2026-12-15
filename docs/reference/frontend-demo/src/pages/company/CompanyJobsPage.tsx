import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Eye,
  Lock,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import {
  Application,
  Category,
  Company,
  CompensationType,
  Job,
  JobStatus,
  WorkMode,
} from '../../types/interntrack';
import {
  formatDateID,
  formatRupiah,
  getEffectiveJobStatus,
  INDONESIA_PROVINCES,
  isJobExpired,
  normalizeProvinceLocation,
} from '../../utils/businessRules';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmModal, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface CompanyJobsPageProps {
  company: Company;
  jobs: Job[];
  categories: Category[];
  applications: Application[];
  onSaveJob: (job: Omit<Job, 'id' | 'createdAt'>, existingId?: string) => void;
  onChangeJobStatus: (jobId: string, status: JobStatus) => void;
  onDeleteJob: (jobId: string) => void;
}

export const CompanyJobsPage: React.FC<CompanyJobsPageProps> = ({
  company,
  jobs,
  categories,
  applications,
  onSaveJob,
  onChangeJobStatus,
  onDeleteJob,
}) => {
  const companyJobs = useMemo(
    () =>
      jobs
        .filter((j) => j.companyId === company.id)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [jobs, company.id]
  );

  const [statusFilter, setStatusFilter] = useState<'all' | JobStatus>('all');

  const statusCounts = useMemo(() => {
    const counts = { all: companyJobs.length, Draft: 0, Published: 0, Closed: 0 };
    companyJobs.forEach((j) => {
      const eff = getEffectiveJobStatus(j);
      counts[eff] += 1;
    });
    return counts;
  }, [companyJobs]);

  const filteredJobs = useMemo(() => {
    if (statusFilter === 'all') return companyJobs;
    return companyJobs.filter((j) => getEffectiveJobStatus(j) === statusFilter);
  }, [companyJobs, statusFilter]);

  const isApproved = company.verificationStatus === 'Approved';

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [viewingJob, setViewingJob] = useState<Job | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);
  const [closeTarget, setCloseTarget] = useState<Job | null>(null);

  const [formState, setFormState] = useState<{
    title: string;
    categoryId: string;
    description: string;
    requirements: string;
    location: string;
    workMode: WorkMode;
    compensationType: CompensationType;
    allowanceAmount: string;
    quota: number;
    durationMonths: number;
    deadline: string;
  }>({
    title: '',
    categoryId: categories[0]?.id ?? '',
    description: '',
    requirements: '',
    location: 'DKI Jakarta',
    workMode: 'Onsite',
    compensationType: 'Paid',
    allowanceAmount: '1500000',
    quota: 2,
    durationMonths: 3,
    deadline: '2027-02-28',
  });
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    setEditingJob(null);
    setFormState({
      title: '',
      categoryId: categories[0]?.id ?? '',
      description: '',
      requirements: '',
      location: 'DKI Jakarta',
      workMode: 'Onsite',
      compensationType: 'Paid',
      allowanceAmount: '1500000',
      quota: 2,
      durationMonths: 3,
      deadline: '2027-02-28',
    });
    setFormError('');
    setFormModalOpen(true);
  };

  const openEditModal = (job: Job) => {
    setEditingJob(job);
    setFormState({
      title: job.title,
      categoryId: job.categoryId,
      description: job.description,
      requirements: job.requirements,
      location: normalizeProvinceLocation(job.location),
      workMode: job.workMode ?? 'Onsite',
      compensationType: job.compensationType ?? 'Paid',
      allowanceAmount:
        (job.compensationType ?? 'Paid') === 'Paid'
          ? String(job.allowanceAmount ?? 1500000)
          : '',
      quota: job.quota,
      durationMonths: job.durationMonths,
      deadline: job.deadline,
    });
    setFormError('');
    setFormModalOpen(true);
  };

  const handleSave = (targetStatus: JobStatus) => {
    if (
      !formState.title.trim() ||
      !formState.categoryId ||
      !formState.description.trim() ||
      !formState.requirements.trim() ||
      !formState.location.trim() ||
      !formState.deadline
    ) {
      setFormError('Semua kolom wajib pada formulir lowongan harus diisi.');
      return;
    }
    const parsedAllowance = Number(formState.allowanceAmount);
    if (
      formState.compensationType === 'Paid' &&
      (!Number.isFinite(parsedAllowance) || parsedAllowance <= 0)
    ) {
      setFormError(
        'Nominal kompensasi dalam Rupiah wajib diisi dan lebih dari Rp 0 untuk lowongan Paid.'
      );
      return;
    }
    if (formState.quota < 1 || formState.durationMonths < 1) {
      setFormError('Kuota dan durasi magang minimal 1.');
      return;
    }
    if (targetStatus === 'Published' && !isApproved) {
      setFormError(
        'Perusahaan belum berstatus Approved. Simpan sebagai Draft terlebih dahulu.'
      );
      return;
    }
    if (targetStatus === 'Published' && isJobExpired(formState.deadline)) {
      setFormError(
        'Tenggat pendaftaran sudah lewat. Pilih tanggal mendatang untuk mempublikasikan.'
      );
      return;
    }

    onSaveJob(
      {
        companyId: company.id,
        categoryId: formState.categoryId,
        title: formState.title.trim(),
        description: formState.description.trim(),
        requirements: formState.requirements.trim(),
        location: formState.location,
        workMode: formState.workMode,
        compensationType: formState.compensationType,
        allowanceAmount:
          formState.compensationType === 'Paid' ? parsedAllowance : undefined,
        quota: Number(formState.quota),
        durationMonths: Number(formState.durationMonths),
        deadline: formState.deadline,
        status: targetStatus,
      },
      editingJob?.id
    );
    setFormModalOpen(false);
  };

  const renderCompensationLabel = (job: Job) =>
    (job.compensationType ?? 'Paid') === 'Paid'
      ? `Paid · ${formatRupiah(job.allowanceAmount)}`
      : 'Unpaid';

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D8D0BB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Manajemen Lowongan Magang
          </h2>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Kelola lowongan milik {company.name}. Lowongan yang sudah memiliki pelamar tidak dapat dihapus dan hanya dapat ditutup.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C] shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Buat Lowongan Baru</span>
        </button>
      </div>

      {/* Filter Status Tabs (Semua, Draft, Published, Closed) */}
      {companyJobs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8D0BB] bg-white px-4 py-3">
          <span className="text-xs font-semibold text-[#181D31]">
            Filter Status Lowongan:
          </span>
          <div className="flex w-full flex-wrap items-center gap-1.5 rounded-lg bg-[#E6DDC4]/60 p-1 sm:w-auto">
            {(
              [
                { key: 'all', label: `Semua (${statusCounts.all})` },
                { key: 'Draft', label: `Draft (${statusCounts.Draft})` },
                { key: 'Published', label: `Published (${statusCounts.Published})` },
                { key: 'Closed', label: `Closed (${statusCounts.Closed})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusFilter(opt.key)}
                className={`flex-1 rounded-md px-3 py-1.5 text-center text-xs font-semibold whitespace-nowrap transition-colors sm:flex-none ${
                  statusFilter === opt.key
                    ? 'bg-white text-[#181D31] shadow-sm'
                    : 'text-[#59616B] hover:text-[#181D31]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!isApproved && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Status perusahaan Anda saat ini <strong>{company.verificationStatus}</strong>. Anda hanya dapat menyimpan lowongan sebagai <strong>Draft</strong> hingga Admin menyetujui verifikasi perusahaan Anda.
          </span>
        </div>
      )}

      {companyJobs.length === 0 ? (
        <EmptyState
          title="Belum ada lowongan dibuat"
          description="Mulai buat lowongan magang pertama untuk perusahaan Anda."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white"
            >
              Buat Lowongan
            </button>
          }
        />
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          title={`Tidak ada lowongan berstatus ${statusFilter}`}
          description="Belum ada lowongan yang sesuai dengan filter status yang dipilih."
          action={
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white"
            >
              Tampilkan Semua Lowongan
            </button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-[#D8D0BB] bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                    <th className="px-4 py-3.5">Judul Lowongan</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5">Provinsi</th>
                    <th className="px-4 py-3.5">Skema</th>
                    <th className="px-4 py-3.5 text-right">Kuota</th>
                    <th className="px-4 py-3.5">Tenggat</th>
                    <th className="px-4 py-3.5 text-right">Durasi</th>
                    <th className="px-4 py-3.5 text-right">Pelamar</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8D0BB]">
                  {filteredJobs.map((job) => {
                    const cat = categories.find((c) => c.id === job.categoryId);
                    const applicantCount = applications.filter(
                      (a) => a.jobId === job.id
                    ).length;
                    const effectiveStatus = getEffectiveJobStatus(job);
                    const expired = isJobExpired(job.deadline);
                    const canDelete = applicantCount === 0;

                    return (
                      <tr key={job.id} className="hover:bg-[#F0E9D2]/25">
                        <td className="px-4 py-3.5 font-semibold text-[#181D31]">
                          {job.title}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">
                          {cat?.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">
                          {job.location}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            <StatusBadge status={job.workMode ?? 'Onsite'} compact />
                            <StatusBadge
                              status={job.compensationType ?? 'Paid'}
                              customLabel={renderCompensationLabel(job)}
                              compact
                            />
                          </div>
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 text-right text-xs text-[#181D31]">
                          {job.quota}
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 text-xs text-[#59616B]">
                          {formatDateID(job.deadline)}
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 text-right text-xs text-[#181D31]">
                          {job.durationMonths} bln
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 text-right text-xs font-semibold text-[#181D31]">
                          {applicantCount}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge
                            status={effectiveStatus}
                            customLabel={
                              expired && job.status === 'Published'
                                ? 'Closed (Kedaluwarsa)'
                                : effectiveStatus
                            }
                          />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewingJob(job)}
                              title="Lihat detail"
                              className="rounded-md border border-[#D8D0BB] p-1.5 text-[#181D31] hover:bg-[#E6DDC4]/50"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(job)}
                              title="Edit lowongan"
                              className="rounded-md border border-[#D8D0BB] p-1.5 text-[#181D31] hover:bg-[#E6DDC4]/50"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            {effectiveStatus === 'Draft' && (
                              <button
                                type="button"
                                disabled={!isApproved || expired}
                                onClick={() =>
                                  onChangeJobStatus(job.id, 'Published')
                                }
                                title={
                                  !isApproved
                                    ? 'Perusahaan harus Approved untuk mempublikasikan'
                                    : expired
                                    ? 'Tenggat sudah lewat'
                                    : 'Publikasikan lowongan'
                                }
                                className="rounded-md bg-[#678983] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#52716C] disabled:cursor-not-allowed disabled:bg-[#D8D0BB] disabled:text-[#59616B]"
                              >
                                Publish
                              </button>
                            )}
                            {effectiveStatus === 'Published' && (
                              <button
                                type="button"
                                onClick={() => setCloseTarget(job)}
                                title="Tutup lowongan"
                                className="inline-flex items-center gap-1 rounded-md border border-[#D8D0BB] px-2.5 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
                              >
                                <Lock className="h-3 w-3" />
                                <span>Close</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={!canDelete}
                              onClick={() => setDeleteTarget(job)}
                              title={
                                canDelete
                                  ? 'Hapus lowongan'
                                  : 'Lowongan yang sudah memiliki pelamar tidak dapat dihapus; gunakan Close.'
                              }
                              className="rounded-md border border-rose-200 bg-rose-50 p-1.5 text-rose-800 hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile/Tablet Cards */}
          <div className="space-y-3 lg:hidden">
            {filteredJobs.map((job) => {
              const cat = categories.find((c) => c.id === job.categoryId);
              const applicantCount = applications.filter(
                (a) => a.jobId === job.id
              ).length;
              const effectiveStatus = getEffectiveJobStatus(job);
              const expired = isJobExpired(job.deadline);
              const canDelete = applicantCount === 0;

              return (
                <div
                  key={job.id}
                  className="rounded-xl border border-[#D8D0BB] bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-bold text-[#181D31]">
                        {job.title}
                      </h3>
                      <p className="text-xs text-[#59616B]">
                        {cat?.name} · {job.location}
                      </p>
                    </div>
                    <StatusBadge status={effectiveStatus} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={job.workMode ?? 'Onsite'} compact />
                    <StatusBadge
                      status={job.compensationType ?? 'Paid'}
                      customLabel={renderCompensationLabel(job)}
                      compact
                    />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#59616B]">
                    <span>Kuota: {job.quota}</span>
                    <span>Durasi: {job.durationMonths} bln</span>
                    <span>Tenggat: {formatDateID(job.deadline)}</span>
                    <span>Pelamar: {applicantCount}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setViewingJob(job)}
                      className="rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31]"
                    >
                      Detail
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(job)}
                      className="rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31]"
                    >
                      Edit
                    </button>
                    {effectiveStatus === 'Draft' && (
                      <button
                        type="button"
                        disabled={!isApproved || expired}
                        onClick={() => onChangeJobStatus(job.id, 'Published')}
                        className="rounded-lg bg-[#678983] px-3 py-1.5 text-xs font-semibold text-white disabled:bg-[#D8D0BB] disabled:text-[#59616B]"
                      >
                        Publish
                      </button>
                    )}
                    {effectiveStatus === 'Published' && (
                      <button
                        type="button"
                        onClick={() => setCloseTarget(job)}
                        className="rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31]"
                      >
                        Close
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => setDeleteTarget(job)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 disabled:opacity-40"
                    >
                      {canDelete ? 'Hapus' : 'Terkunci'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create / Edit Job Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingJob ? 'Edit Lowongan Magang' : 'Buat Lowongan Magang Baru'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Judul Lowongan <span className="text-rose-700">*</span>
              </label>
              <input
                type="text"
                value={formState.title}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Contoh: Backend Developer Intern"
                className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Kategori <span className="text-rose-700">*</span>
              </label>
              <select
                value={formState.categoryId}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, categoryId: e.target.value }))
                }
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#181D31]">
              Deskripsi Pekerjaan <span className="text-rose-700">*</span>
            </label>
            <textarea
              rows={3}
              value={formState.description}
              onChange={(e) =>
                setFormState((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#181D31]">
              Persyaratan Kandidat <span className="text-rose-700">*</span>
            </label>
            <textarea
              rows={3}
              value={formState.requirements}
              onChange={(e) =>
                setFormState((p) => ({ ...p, requirements: e.target.value }))
              }
              className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#181D31]">
                Sistem Kerja <span className="text-rose-700">*</span>
              </span>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilih sistem kerja">
                {(['Remote', 'Hybrid', 'Onsite'] as WorkMode[]).map((mode) => {
                  const selected = formState.workMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setFormState((p) => ({ ...p, workMode: mode }))
                      }
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#678983] bg-[#678983] text-white'
                          : 'border-[#D8D0BB] bg-white text-[#181D31] hover:bg-[#E6DDC4]/40'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#181D31]">
                Kompensasi <span className="text-rose-700">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pilih kompensasi">
                {(['Paid', 'Unpaid'] as CompensationType[]).map((compType) => {
                  const selected = formState.compensationType === compType;
                  return (
                    <button
                      key={compType}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setFormState((p) => ({
                          ...p,
                          compensationType: compType,
                          allowanceAmount:
                            compType === 'Paid'
                              ? p.allowanceAmount || '1500000'
                              : '',
                        }));
                        setFormError('');
                      }}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#181D31] bg-[#181D31] text-white'
                          : 'border-[#D8D0BB] bg-white text-[#181D31] hover:bg-[#E6DDC4]/40'
                      }`}
                    >
                      {compType}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {formState.compensationType === 'Paid' && (
            <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/30 p-3.5">
              <label
                htmlFor="job-allowance"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Nominal Kompensasi / Bulan (Rupiah){' '}
                <span className="text-rose-700">*</span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-2 left-3 text-sm font-semibold text-[#59616B]">
                  Rp
                </span>
                <input
                  id="job-allowance"
                  type="number"
                  min={50000}
                  step={50000}
                  value={formState.allowanceAmount}
                  onChange={(e) => {
                    setFormState((p) => ({
                      ...p,
                      allowanceAmount: e.target.value,
                    }));
                    setFormError('');
                  }}
                  placeholder="1500000"
                  className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] bg-white py-2 pr-3 pl-9 text-sm text-[#181D31]"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#59616B]">
                Pratinjau:{' '}
                <strong className="font-mono-tabular text-[#181D31]">
                  {Number(formState.allowanceAmount) > 0
                    ? `${formatRupiah(Number(formState.allowanceAmount))} / bulan`
                    : 'Masukkan nominal dalam Rupiah'}
                </strong>
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Lokasi (Provinsi) <span className="text-rose-700">*</span>
              </label>
              <select
                value={formState.location}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, location: e.target.value }))
                }
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
              >
                {INDONESIA_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Kuota Tersedia
              </label>
              <input
                type="number"
                min={1}
                value={formState.quota}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    quota: Number(e.target.value),
                  }))
                }
                className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Durasi (Bulan)
              </label>
              <input
                type="number"
                min={1}
                value={formState.durationMonths}
                onChange={(e) =>
                  setFormState((p) => ({
                    ...p,
                    durationMonths: Number(e.target.value),
                  }))
                }
                className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Batas Pendaftaran
              </label>
              <input
                type="date"
                value={formState.deadline}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, deadline: e.target.value }))
                }
                className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>
          </div>

          {formError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#D8D0BB] pt-4">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="rounded-lg border border-[#D8D0BB] px-4 py-2 text-xs font-semibold text-[#181D31]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => handleSave('Draft')}
              className="rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#181D31]/90"
            >
              Simpan sebagai Draft
            </button>
            <button
              type="button"
              disabled={!isApproved}
              onClick={() => handleSave('Published')}
              title={
                !isApproved
                  ? 'Perusahaan harus berstatus Approved untuk mempublikasikan lowongan.'
                  : 'Publikasikan lowongan sekarang'
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C] disabled:cursor-not-allowed disabled:bg-[#D8D0BB] disabled:text-[#59616B]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Publish</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* View Job Detail Modal */}
      <Modal
        isOpen={Boolean(viewingJob)}
        onClose={() => setViewingJob(null)}
        title={viewingJob?.title ?? 'Detail Lowongan'}
        size="md"
      >
        {viewingJob && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#59616B]">
                {categories.find((c) => c.id === viewingJob.categoryId)?.name} ·{' '}
                {viewingJob.location}
              </span>
              <StatusBadge status={getEffectiveJobStatus(viewingJob)} />
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={viewingJob.workMode ?? 'Onsite'} compact />
              <StatusBadge
                status={viewingJob.compensationType ?? 'Paid'}
                customLabel={renderCompensationLabel(viewingJob)}
                compact
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#181D31]">Deskripsi</p>
              <p className="mt-1 text-xs leading-relaxed text-[#59616B]">
                {viewingJob.description}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#181D31]">Persyaratan</p>
              <p className="mt-1 text-xs leading-relaxed text-[#59616B]">
                {viewingJob.requirements}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-3 text-xs sm:grid-cols-3">
              <div>
                <span className="text-[#59616B]">Sistem Kerja</span>
                <p className="font-semibold text-[#181D31]">
                  {viewingJob.workMode ?? 'Onsite'}
                </p>
              </div>
              <div>
                <span className="text-[#59616B]">Kompensasi</span>
                <p className="font-mono-tabular font-semibold text-[#181D31]">
                  {(viewingJob.compensationType ?? 'Paid') === 'Paid'
                    ? `${formatRupiah(viewingJob.allowanceAmount)}/bln`
                    : 'Unpaid'}
                </p>
              </div>
              <div>
                <span className="text-[#59616B]">Kuota</span>
                <p className="font-mono-tabular font-semibold text-[#181D31]">
                  {viewingJob.quota} orang
                </p>
              </div>
              <div>
                <span className="text-[#59616B]">Durasi</span>
                <p className="font-mono-tabular font-semibold text-[#181D31]">
                  {viewingJob.durationMonths} bulan
                </p>
              </div>
              <div>
                <span className="text-[#59616B]">Tenggat</span>
                <p className="font-mono-tabular font-semibold text-[#181D31]">
                  {formatDateID(viewingJob.deadline)}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Close Job */}
      <ConfirmModal
        isOpen={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        onConfirm={() => {
          if (closeTarget) onChangeJobStatus(closeTarget.id, 'Closed');
        }}
        title="Tutup Lowongan Magang?"
        message={`Lowongan "${closeTarget?.title}" akan berstatus Closed dan tidak lagi muncul pada pencarian publik.`}
        confirmLabel="Ya, Tutup Lowongan"
      />

      {/* Confirm Delete Job */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteJob(deleteTarget.id);
        }}
        title="Hapus Lowongan Magang?"
        message={`Lowongan "${deleteTarget?.title}" belum memiliki pelamar sehingga dapat dihapus permanen. Lanjutkan?`}
        confirmLabel="Ya, Hapus"
        variant="danger"
      />
    </div>
  );
};
