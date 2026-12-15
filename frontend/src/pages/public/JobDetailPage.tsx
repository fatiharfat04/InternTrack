import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  Laptop,
  Mail,
  MapPin,
  Phone,
  Upload,
  Users,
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
  isJobExpired,
} from '../../utils/businessRules';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface JobDetailPageProps {
  job: Job | undefined;
  company: Company | undefined;
  category: Category | undefined;
  currentUser: User | null;
  studentProfile?: StudentProfile;
  existingApplication?: Application;
  autoOpenApply?: boolean;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
  onRequireAuth: (route: 'login' | 'register', targetJobId: string) => void;
  onSubmitApplication: (payload: {
    jobId: string;
    cvFilename: string;
    cvSizeLabel: string;
    cvSummary: string;
    portfolioUrl: string;
    coverLetter: string;
  }) => void;
}

export const JobDetailPage: React.FC<JobDetailPageProps> = ({
  job,
  company,
  category,
  currentUser,
  studentProfile,
  existingApplication,
  autoOpenApply = false,
  onBack,
  onNavigate,
  onRequireAuth,
  onSubmitApplication,
}) => {
  const [authDialogOpen, setAuthDialogOpen] = useState(
    Boolean(autoOpenApply && !currentUser)
  );
  const [applyModalOpen, setApplyModalOpen] = useState(
    Boolean(autoOpenApply && currentUser?.role === 'student')
  );

  const [cvFilename, setCvFilename] = useState('');
  const [cvSizeLabel, setCvSizeLabel] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [formError, setFormError] = useState('');

  if (!job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-base font-semibold text-[#181D31]">
          Lowongan tidak ditemukan.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-lg bg-[#181D31] px-4 py-2 text-sm font-medium text-white"
        >
          Kembali ke Daftar Lowongan
        </button>
      </div>
    );
  }

  const expired = isJobExpired(job.deadline) || job.status !== 'Published';
  const profileEval = evaluateStudentProfileCompletion(studentProfile);

  const handleApplyClick = () => {
    if (!currentUser) {
      setAuthDialogOpen(true);
      return;
    }
    if (currentUser.role !== 'student') {
      return;
    }
    setApplyModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCvFilename(file.name);
    const kb = Math.max(12, Math.round(file.size / 1024));
    setCvSizeLabel(`${kb} KB`);
    setFormError('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileEval.isComplete) {
      setFormError('Lengkapi profil pendidikan Anda terlebih dahulu sebelum melamar.');
      return;
    }
    if (!cvFilename) {
      setFormError('Berkas CV (PDF) wajib diunggah.');
      return;
    }
    if (coverLetter.trim().length < 20) {
      setFormError('Surat pengantar / motivasi minimal 20 karakter.');
      return;
    }

    onSubmitApplication({
      jobId: job.id,
      cvFilename,
      cvSizeLabel: cvSizeLabel || '320 KB',
      cvSummary: `${studentProfile?.educationLevel} ${studentProfile?.major} di ${studentProfile?.institution}.`,
      portfolioUrl: portfolioUrl.trim(),
      coverLetter: coverLetter.trim(),
    });
    setApplyModalOpen(false);
  };

  return (
    <div className={currentUser ? 'space-y-6' : 'mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6'}>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#181D31] hover:text-[#4F6E68]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Daftar Lowongan</span>
      </button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Job Details */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-[#D8D0BB] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#181D31] text-base font-bold text-[#F0E9D2] sm:h-14 sm:w-14 sm:text-lg">
                  {company?.logoInitials ?? 'IT'}
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="break-words text-xl font-bold text-[#181D31] sm:text-2xl">
                    {job.title}
                  </h1>
                  <p className="mt-1 break-words text-sm font-medium text-[#4F6E68] sm:text-base">
                    {company?.name}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#59616B]">
                    <span>{category?.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>Dipublikasikan {formatDateID(job.createdAt)}</span>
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
                </div>
              </div>
              {expired ? (
                <StatusBadge status="Closed" customLabel="Pendaftaran Ditutup" />
              ) : (
                <StatusBadge status="Published" customLabel="Terbuka" />
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#D8D0BB] py-4 sm:grid-cols-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-[#59616B]">
                  <Users className="h-3.5 w-3.5 shrink-0" /> Kuota
                </p>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#181D31]">
                  {job.quota} peserta
                </p>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-[#59616B]">
                  <Clock className="h-3.5 w-3.5 shrink-0" /> Durasi
                </p>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#181D31]">
                  {job.durationMonths} bulan
                </p>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-[#59616B]">
                  <Calendar className="h-3.5 w-3.5 shrink-0" /> Batas Lamaran
                </p>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#181D31]">
                  {formatDateID(job.deadline)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-[#59616B]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" /> Lokasi
                </p>
                <p className="mt-1 break-words text-sm font-semibold text-[#181D31]">
                  {job.location}
                </p>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-[#59616B]">
                  <Laptop className="h-3.5 w-3.5 shrink-0" /> Sistem Kerja
                </p>
                <p className="mt-1 text-sm font-semibold text-[#181D31]">
                  {job.workMode ?? 'Onsite'}
                </p>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-[#59616B]">
                  <Banknote className="h-3.5 w-3.5 shrink-0" /> Kompensasi
                </p>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#181D31]">
                  {(job.compensationType ?? 'Paid') === 'Paid'
                    ? `Paid · ${formatRupiah(job.allowanceAmount)}/bln`
                    : 'Unpaid'}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#181D31]">
                  Deskripsi Program Magang
                </h2>
                <p className="mt-2 break-words text-sm leading-relaxed text-[#59616B]">
                  {job.description}
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#181D31]">
                  Persyaratan & Kualifikasi
                </h2>
                <p className="mt-2 break-words text-sm leading-relaxed text-[#59616B]">
                  {job.requirements}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Side Column: Company Identity & Apply Action */}
        <div className="min-w-0 space-y-6">
          <div className="rounded-xl border border-[#D8D0BB] bg-white p-6">
            <h2 className="text-base font-bold text-[#181D31]">
              Aksi Lamaran
            </h2>

            {existingApplication ? (
              <div className="mt-4 space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="text-sm font-semibold">
                    Anda sudah melamar posisi ini
                  </span>
                </div>
                <p className="text-xs text-[#59616B]">
                  Status saat ini:{' '}
                  <strong className="text-[#181D31]">
                    {existingApplication.status}
                  </strong>
                  . Sesuai aturan, setiap kandidat hanya dapat melamar satu kali pada lowongan yang sama.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('student-applications')}
                  className="w-full rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#181D31]/90"
                >
                  Lihat di Lamaran Saya
                </button>
              </div>
            ) : expired ? (
              <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-[#181D31]">
                  Lowongan Sudah Ditutup
                </p>
                <p className="text-xs leading-relaxed text-[#59616B]">
                  Batas waktu pendaftaran telah berakhir atau lowongan telah ditutup oleh perusahaan.
                </p>
              </div>
            ) : currentUser && currentUser.role !== 'student' ? (
              <div className="mt-4 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 p-4 text-xs leading-relaxed text-[#59616B]">
                Anda masuk sebagai{' '}
                <strong className="text-[#181D31]">
                  {currentUser.role === 'company' ? 'Perusahaan' : 'Administrator'}
                </strong>
                . Hanya akun Student yang dapat mengajukan lamaran magang.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {currentUser?.role === 'student' && !profileEval.isComplete && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      Profil Pendidikan Belum Lengkap ({profileEval.percentage}%)
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Lengkapi terlebih dahulu: {profileEval.missingFields.join(', ')}.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('student-edu-profile')}
                      className="mt-2 font-semibold text-[#181D31] underline"
                    >
                      Lengkapi Profil Pendidikan →
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleApplyClick}
                  className="w-full rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C]"
                >
                  Lamar Posisi Ini
                </button>
                <p className="text-xs leading-relaxed text-[#59616B]">
                  Pastikan berkas CV berformat PDF dan surat pengantar sudah siap sebelum mengirim lamaran.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#D8D0BB] bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#181D31]">
                Tentang Perusahaan
              </h2>
              {company && <StatusBadge status={company.verificationStatus} />}
            </div>
            <p className="mt-3 text-sm font-semibold text-[#181D31]">
              {company?.name}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#59616B]">
              {company?.description}
            </p>
            <div className="mt-4 space-y-2 border-t border-[#D8D0BB] pt-4 text-xs text-[#59616B]">
              <p className="flex items-start gap-2">
                <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{company?.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate font-medium text-[#4F6E68]">
                  {company?.website}
                </span>
              </p>
              {company?.whatsappNumber && (
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <a
                    href={`https://wa.me/${company.whatsappNumber
                      .replace(/\D/g, '')
                      .replace(/^0/, '62')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-tabular truncate font-medium text-[#4F6E68] hover:underline"
                  >
                    WhatsApp: {company.whatsappNumber}
                  </a>
                </p>
              )}
              {company?.contactEmail && (
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <a
                    href={`mailto:${company.contactEmail}`}
                    className="truncate font-medium text-[#4F6E68] hover:underline"
                  >
                    {company.contactEmail}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* UI-21: Login or Register Invitation Dialog for Visitor */}
      <Modal
        isOpen={authDialogOpen}
        onClose={() => setAuthDialogOpen(false)}
        title="Masuk Diperlukan untuk Melamar"
        subtitle="Simpan tujuan lowongan Anda dan lanjutkan setelah autentikasi."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[#59616B]">
            Untuk melamar posisi <strong className="text-[#181D31]">{job.title}</strong> di{' '}
            <strong className="text-[#181D31]">{company?.name}</strong>, Anda perlu masuk menggunakan akun Student atau mendaftar terlebih dahulu.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setAuthDialogOpen(false);
                onRequireAuth('login', job.id);
              }}
              className="w-full rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#52716C]"
            >
              Login ke Akun Student
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthDialogOpen(false);
                onRequireAuth('register', job.id);
              }}
              className="w-full rounded-lg bg-[#181D31] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#181D31]/90"
            >
              Register Akun Baru
            </button>
            <button
              type="button"
              onClick={() => setAuthDialogOpen(false)}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-medium text-[#181D31] hover:bg-[#E6DDC4]/50"
            >
              Kembali ke Detail Lowongan
            </button>
          </div>
        </div>
      </Modal>

      {/* Student Application Modal */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title={`Lamar: ${job.title}`}
        subtitle={company?.name}
        size="md"
      >
        {!profileEval.isComplete ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">
                Profil Pendidikan Belum Lengkap ({profileEval.percentage}%)
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                Sesuai aturan sistem, Anda wajib melengkapi seluruh kolom wajib pada Profil Pendidikan sebelum mengajukan lamaran magang.
              </p>
              <ul className="mt-2 list-disc pl-5 text-xs space-y-0.5">
                {profileEval.missingFields.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                className="rounded-lg border border-[#D8D0BB] px-4 py-2 text-sm font-medium text-[#181D31]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setApplyModalOpen(false);
                  onNavigate('student-edu-profile');
                }}
                className="rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white hover:bg-[#52716C]"
              >
                Lengkapi Profil Pendidikan
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 p-3.5 text-xs">
              <p className="font-semibold text-[#181D31]">
                Ringkasan Profil Pendidikan Terlampir
              </p>
              <p className="mt-1 text-[#59616B]">
                {studentProfile?.educationLevel} ({studentProfile?.educationStatus}) ·{' '}
                {studentProfile?.institution} · {studentProfile?.major}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#181D31]">
                Unggah CV (PDF) <span className="text-rose-700">*</span>
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-[#678983] bg-[#F0E9D2]/25 px-4 py-3 hover:bg-[#E6DDC4]/35">
                <div className="flex items-center gap-3 min-w-0">
                  <Upload className="h-5 w-5 shrink-0 text-[#4F6E68]" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#181D31]">
                      {cvFilename || 'Pilih berkas CV format .pdf'}
                    </p>
                    <p className="text-xs text-[#59616B]">
                      {cvSizeLabel
                        ? `Ukuran berkas: ${cvSizeLabel}`
                        : 'Maksimal 5 MB · Atau gunakan contoh CV di bawah'}
                    </p>
                  </div>
                </div>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <span className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-[#181D31] border border-[#D8D0BB] shrink-0">
                  Pilih File
                </span>
              </label>
              {!cvFilename && (
                <button
                  type="button"
                  onClick={() => {
                    setCvFilename(
                      `CV_${currentUser?.name.replace(/\s+/g, '_')}_2026.pdf`
                    );
                    setCvSizeLabel('348 KB');
                    setFormError('');
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#4F6E68] hover:underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Gunakan berkas contoh CV_Kandidat_2026.pdf</span>
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="apply-portfolio"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Tautan Portofolio (Opsional)
              </label>
              <input
                id="apply-portfolio"
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://portfolio.anda.id"
                className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>

            <div>
              <label
                htmlFor="apply-cover"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Surat Pengantar / Motivasi <span className="text-rose-700">*</span>
              </label>
              <textarea
                id="apply-cover"
                rows={4}
                value={coverLetter}
                onChange={(e) => {
                  setCoverLetter(e.target.value);
                  setFormError('');
                }}
                placeholder="Jelaskan minat dan kesiapan Anda mengikuti program magang ini..."
                className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>

            {formError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                className="rounded-lg border border-[#D8D0BB] px-4 py-2 text-sm font-medium text-[#181D31] hover:bg-[#E6DDC4]/50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#678983] px-5 py-2 text-sm font-semibold text-white hover:bg-[#52716C]"
              >
                Kirim Lamaran
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
