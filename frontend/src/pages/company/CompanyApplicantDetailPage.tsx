import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  GraduationCap,
  History,
  MapPin,
  Pencil,
  Plus,
  StickyNote,
  UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import {
  APPLICATION_STATUS_BADGE_CLASS,
  COMPANY_STATUS_TRANSITIONS,
  applicationHistoryTitle,
} from '../../lib/applicationStatus';
import {
  formatDate,
  formatDateTime,
  toWibDateTimeInput,
  wibDateTimeInputToIso,
} from '../../lib/format';
import {
  APPLICATION_STATUS_LABEL,
  EDUCATION_LEVEL_LABEL,
  EDUCATION_STATUS_LABEL,
  type ApplicationStatus,
  type CompanyApplicationDetail,
  type Interview,
} from '../../types/api';

interface LoadError {
  status?: number;
  message: string;
}

type InterviewFormMode = { mode: 'create' } | { mode: 'edit'; interviewId: number };

interface InterviewErrors {
  scheduled_at?: string;
  location?: string;
  notes?: string;
  form?: string;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31] placeholder:text-[#59616B]/70 focus:border-[#678983] focus:outline-none focus:ring-2 focus:ring-[#678983]/25';

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

function formatGrade(value: number | null): string {
  if (value === null) return '-';

  return value.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

/**
 * UI-12/UI-13: detail pelamar (profil pendidikan, CV privat, riwayat status)
 * serta pengelolaan status seleksi (FR-19) dan jadwal wawancara (FR-20).
 */
export function CompanyApplicantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const scheduleRequested = searchParams.get('schedule') === '1';
  const scheduleRequestConsumed = useRef(false);

  const [detail, setDetail] = useState<CompanyApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus | ''>('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusFieldError, setStatusFieldError] = useState('');

  const [interviewFormMode, setInterviewFormMode] = useState<InterviewFormMode | null>(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [interviewSaving, setInterviewSaving] = useState(false);
  const [interviewErrors, setInterviewErrors] = useState<InterviewErrors>({});

  useEffect(() => {
    let active = true;

    if (id === undefined) {
      setLoading(false);
      setLoadError({ status: 404, message: 'Pelamar tidak ditemukan.' });
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError(null);

    api.companyApplicants
      .get(id)
      .then((result) => {
        if (!active) return;
        setDetail(result);
        setSelectedStatus('');
        setStatusFieldError('');
        setScheduledAt('');
        setLocation('');
        setNotes('');
        setInterviewErrors({});

        const canScheduleNow =
          result.status === 'shortlisted' || result.status === 'interview';
        const shouldOpenCreate =
          result.status === 'shortlisted' ||
          (result.status === 'interview' && result.interviews.length === 0) ||
          (canScheduleNow && scheduleRequested && !scheduleRequestConsumed.current);
        scheduleRequestConsumed.current = true;
        setInterviewFormMode(shouldOpenCreate ? { mode: 'create' } : null);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setDetail(null);

        if (caught instanceof ApiError) {
          setLoadError({
            status: caught.status,
            message:
              caught.status === 404
                ? 'Lamaran tidak ditemukan atau bukan milik lowongan perusahaan Anda.'
                : caught.message,
          });
        } else {
          setLoadError({
            message: 'Tidak dapat memuat detail pelamar. Periksa koneksi lalu coba lagi.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const resetInterviewFields = () => {
    setScheduledAt('');
    setLocation('');
    setNotes('');
    setInterviewErrors({});
  };

  const openCreateForm = () => {
    resetInterviewFields();
    setActionError('');
    setNotice('');
    setInterviewFormMode({ mode: 'create' });
  };

  const openEditForm = (interview: Interview) => {
    resetInterviewFields();
    setActionError('');
    setNotice('');
    setScheduledAt(toWibDateTimeInput(interview.scheduled_at));
    setLocation(interview.location);
    setNotes(interview.notes ?? '');
    setInterviewFormMode({ mode: 'edit', interviewId: interview.id });
  };

  const closeInterviewForm = () => {
    resetInterviewFields();
    setInterviewFormMode(null);
  };

  const handleStatusSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (detail === null) return;

    if (selectedStatus === '') {
      setStatusFieldError('Pilih status seleksi baru terlebih dahulu.');
      return;
    }

    setStatusSaving(true);
    setActionError('');
    setNotice('');
    setStatusFieldError('');

    try {
      const updated = await api.companyApplicants.updateStatus(detail.id, selectedStatus);
      setNotice(
        `Status lamaran berhasil diperbarui menjadi ${APPLICATION_STATUS_LABEL[updated.status]}.`
      );
      setReloadKey((key) => key + 1);
    } catch (caught: unknown) {
      if (caught instanceof ApiError) {
        const fieldMessage = caught.fieldError('status');

        if (fieldMessage !== undefined) {
          setStatusFieldError(fieldMessage);
        } else {
          setActionError(caught.message);
        }
      } else {
        setActionError(
          'Tidak dapat memperbarui status lamaran. Periksa koneksi lalu coba lagi.'
        );
      }
    } finally {
      setStatusSaving(false);
    }
  };

  const handleInterviewSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (detail === null || interviewFormMode === null) return;

    const errors: InterviewErrors = {};
    const iso = wibDateTimeInputToIso(scheduledAt);

    if (scheduledAt.trim() === '') {
      errors.scheduled_at = 'Waktu wawancara wajib diisi.';
    } else if (iso === '') {
      errors.scheduled_at = 'Waktu wawancara tidak valid.';
    }

    if (location.trim() === '') {
      errors.location = 'Lokasi atau tautan wawancara wajib diisi.';
    }

    if (Object.keys(errors).length > 0) {
      setInterviewErrors(errors);
      return;
    }

    setInterviewSaving(true);
    setInterviewErrors({});
    setActionError('');
    setNotice('');

    const payload = {
      scheduled_at: iso,
      location: location.trim(),
      notes: notes.trim() === '' ? null : notes.trim(),
    };

    try {
      if (interviewFormMode.mode === 'edit') {
        await api.companyInterviews.update(interviewFormMode.interviewId, payload);
        setNotice('Jadwal wawancara berhasil diperbarui.');
      } else {
        await api.companyInterviews.create(detail.id, payload);
        setNotice(
          detail.status === 'shortlisted'
            ? 'Jadwal wawancara berhasil disimpan dan status lamaran menjadi Interview.'
            : 'Jadwal wawancara berhasil ditambahkan.'
        );
      }

      setReloadKey((key) => key + 1);
    } catch (caught: unknown) {
      if (caught instanceof ApiError) {
        const scheduledError = caught.fieldError('scheduled_at');
        const locationError = caught.fieldError('location');
        const notesError = caught.fieldError('notes');
        const hasFieldError =
          scheduledError !== undefined ||
          locationError !== undefined ||
          notesError !== undefined;

        setInterviewErrors({
          scheduled_at: scheduledError,
          location: locationError,
          notes: notesError,
          form: hasFieldError ? undefined : caught.message,
        });
      } else {
        setInterviewErrors({
          form: 'Tidak dapat menyimpan jadwal wawancara. Periksa koneksi lalu coba lagi.',
        });
      }
    } finally {
      setInterviewSaving(false);
    }
  };

  if (loading) {
    return <PageLoader label="Memuat detail pelamar…" />;
  }

  if (loadError !== null || detail === null) {
    const notFound = loadError?.status === 404;

    return (
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center">
        <p className="text-4xl font-bold tracking-tight text-[#678983]">{notFound ? '404' : '!'}</p>
        <h1 className="mt-3 text-xl font-bold text-[#181D31]">
          {notFound ? 'Pelamar Tidak Ditemukan' : 'Gagal Memuat Pelamar'}
        </h1>
        <p role="alert" className="mx-auto mt-2 max-w-md text-sm text-[#59616B]">
          {loadError?.message ?? 'Pelamar tidak ditemukan.'}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            to="/company/applicants"
            className="inline-flex items-center gap-2 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Pilih Lowongan
          </Link>
          {!notFound && (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
            >
              Coba Lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  const allowedStatuses = COMPANY_STATUS_TRANSITIONS[detail.status];
  const canSchedule = detail.status === 'shortlisted' || detail.status === 'interview';
  const canEditInterviews = detail.status === 'interview';
  const isEditingInterview = interviewFormMode?.mode === 'edit';
  const educationStatus = detail.profile.education_status;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/company/jobs/${detail.job.id}/applicants`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F6E68] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Daftar Pelamar
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
              Detail Pelamar
            </p>
            <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
              <UserRound className="h-6 w-6 shrink-0 text-[#4F6E68]" aria-hidden="true" />
              {detail.profile.name}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#59616B]">
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                {detail.job.title}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                {detail.job.company.name}
              </span>
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${APPLICATION_STATUS_BADGE_CLASS[detail.status]}`}
          >
            {APPLICATION_STATUS_LABEL[detail.status]}
          </span>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="text-base font-semibold text-[#181D31]">Informasi Lamaran</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#59616B]">Kategori</dt>
            <dd className="font-medium text-[#181D31]">{detail.job.category.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">Lokasi Lowongan</dt>
            <dd className="font-medium text-[#181D31]">{detail.job.location}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">Tanggal Dikirim</dt>
            <dd className="font-medium text-[#181D31]">
              {formatDateTime(detail.applied_at)} WIB
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">Deadline Lowongan</dt>
            <dd className="font-medium text-[#181D31]">{formatDate(detail.job.deadline)}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#181D31]">
          <GraduationCap className="h-5 w-5 text-[#4F6E68]" aria-hidden="true" />
          Profil Pendidikan Pelamar
        </h2>

        <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#59616B]">Jenjang Pendidikan</dt>
            <dd className="font-medium text-[#181D31]">
              {detail.profile.education_level !== null
                ? EDUCATION_LEVEL_LABEL[detail.profile.education_level]
                : '-'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">Status Pendidikan</dt>
            <dd className="font-medium text-[#181D31]">
              {educationStatus !== null ? EDUCATION_STATUS_LABEL[educationStatus] : '-'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">Institusi</dt>
            <dd className="font-medium text-[#181D31]">{detail.profile.institution ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">Jurusan/Program Studi</dt>
            <dd className="font-medium text-[#181D31]">{detail.profile.major ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">NIM/NIS</dt>
            <dd className="font-medium text-[#181D31]">
              {detail.profile.student_number ?? '-'}
            </dd>
          </div>
          {educationStatus === 'graduated' ? (
            <div>
              <dt className="text-xs text-[#59616B]">Tahun Lulus</dt>
              <dd className="font-medium text-[#181D31]">
                {detail.profile.graduation_year ?? '-'}
              </dd>
            </div>
          ) : (
            <div>
              <dt className="text-xs text-[#59616B]">Kelas/Semester</dt>
              <dd className="font-medium text-[#181D31]">
                {detail.profile.current_term ?? '-'}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-[#59616B]">Rata-rata Nilai</dt>
            <dd className="font-medium text-[#181D31]">
              {formatGrade(detail.profile.grade_average)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#59616B]">Telepon</dt>
            <dd className="font-medium text-[#181D31]">{detail.profile.phone ?? '-'}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#D8D0BB] pt-4">
          <a
            href={api.companyApplicants.cvUrl(detail.id)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh CV (PDF)
          </a>
          <p className="max-w-md text-xs text-[#59616B]">
            Berkas CV bersifat privat dan hanya dapat diakses oleh pelamar serta perusahaan pemilik
            lowongan.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="text-base font-semibold text-[#181D31]">Ubah Status Seleksi</h2>
        <p className="mt-1 text-sm text-[#59616B]">
          Setiap perubahan status dicatat pada riwayat dan Student menerima notifikasi.
        </p>

        {allowedStatuses.length === 0 ? (
          <p className="mt-3 rounded-lg bg-[#F0E9D2]/60 px-3.5 py-3 text-sm text-[#59616B]">
            {detail.status === 'withdrawn'
              ? 'Lamaran telah dibatalkan oleh Student sehingga tidak dapat diubah oleh Company.'
              : `Lamaran sudah berstatus akhir (${APPLICATION_STATUS_LABEL[detail.status]}) sehingga status tidak dapat diubah kembali.`}
          </p>
        ) : (
          <form onSubmit={handleStatusSubmit} noValidate className="mt-4 space-y-4">
            <div className="max-w-sm">
              <label
                htmlFor="applicant-new-status"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Status Seleksi Baru
              </label>
              <select
                id="applicant-new-status"
                value={selectedStatus}
                onChange={(event) => {
                  setSelectedStatus(event.target.value as ApplicationStatus | '');
                  setStatusFieldError('');
                }}
                aria-invalid={statusFieldError !== '' ? true : undefined}
                aria-describedby={statusFieldError !== '' ? 'applicant-status-error' : undefined}
                className={INPUT_CLASS}
              >
                <option value="">Pilih status baru</option>
                {allowedStatuses.map((status) => (
                  <option key={status} value={status}>
                    {APPLICATION_STATUS_LABEL[status]}
                  </option>
                ))}
              </select>
              {statusFieldError !== '' && (
                <p
                  id="applicant-status-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {statusFieldError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={statusSaving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {statusSaving ? 'Menyimpan…' : 'Simpan Status'}
            </button>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#181D31]">
          <CalendarClock className="h-5 w-5 text-[#4F6E68]" aria-hidden="true" />
          Jadwal Wawancara
        </h2>
        <p className="mt-1 text-sm text-[#59616B]">
          {detail.status === 'shortlisted'
            ? 'Simpan jadwal wawancara untuk mengubah status lamaran menjadi Interview secara otomatis. Waktu yang dipilih menggunakan zona WIB (Asia/Jakarta).'
            : detail.status === 'interview'
              ? 'Lamaran berstatus Interview. Anda dapat menambah jadwal wawancara baru atau mengubah jadwal yang sudah ada. Waktu menggunakan zona WIB (Asia/Jakarta).'
              : 'Jadwal wawancara hanya dapat dibuat saat lamaran berstatus Shortlisted atau Interview. Pembatalan wawancara tidak tersedia.'}
        </p>

        {detail.interviews.length > 0 ? (
          <ol aria-label="Daftar jadwal wawancara" className="mt-4 space-y-3">
            {detail.interviews.map((interview) => (
              <li
                key={interview.id}
                className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <p className="flex items-start gap-2 text-sm font-semibold text-[#181D31]">
                      <CalendarClock
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                        aria-hidden="true"
                      />
                      <time dateTime={interview.scheduled_at}>
                        {formatDateTime(interview.scheduled_at)} WIB
                      </time>
                    </p>
                    <p className="flex items-start gap-2 text-sm text-[#59616B]">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">
                        <span className="font-medium text-[#181D31]">Lokasi atau Tautan: </span>
                        {isHttpUrl(interview.location) ? (
                          <a
                            href={interview.location}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 break-all text-[#4F6E68] underline hover:text-[#181D31]"
                          >
                            {interview.location}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          interview.location
                        )}
                      </span>
                    </p>
                    <p className="flex items-start gap-2 text-sm text-[#59616B]">
                      <StickyNote
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                        aria-hidden="true"
                      />
                      <span className="whitespace-pre-line break-words">
                        <span className="font-medium text-[#181D31]">Catatan: </span>
                        {interview.notes !== null && interview.notes !== ''
                          ? interview.notes
                          : '-'}
                      </span>
                    </p>
                  </div>

                  {canEditInterviews && (
                    <button
                      type="button"
                      onClick={() => openEditForm(interview)}
                      disabled={interviewSaving}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Ubah Jadwal
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          !canSchedule && <p className="mt-3 text-sm text-[#59616B]">Belum ada jadwal wawancara.</p>
        )}

        {interviewFormMode !== null && (
          <form
            aria-label={
              isEditingInterview ? 'Form ubah jadwal wawancara' : 'Form jadwal wawancara'
            }
            onSubmit={handleInterviewSubmit}
            noValidate
            className="mt-4 space-y-4 rounded-xl border border-[#D8D0BB] bg-[#F0E9D2]/30 p-4"
          >
            <h3 className="text-sm font-semibold text-[#181D31]">
              {isEditingInterview
                ? 'Ubah Jadwal Wawancara'
                : detail.status === 'shortlisted'
                  ? 'Jadwalkan Wawancara'
                  : 'Tambah Jadwal Wawancara'}
            </h3>

            {interviewErrors.form !== undefined && interviewErrors.form !== '' && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{interviewErrors.form}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="interview-scheduled-at"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Waktu Wawancara (WIB)
              </label>
              <input
                id="interview-scheduled-at"
                type="datetime-local"
                step={60}
                value={scheduledAt}
                onChange={(event) => setScheduledAt(event.target.value)}
                aria-invalid={interviewErrors.scheduled_at !== undefined ? true : undefined}
                aria-describedby={
                  interviewErrors.scheduled_at !== undefined
                    ? 'interview-scheduled-at-error'
                    : undefined
                }
                className={INPUT_CLASS}
              />
              {interviewErrors.scheduled_at !== undefined && (
                <p
                  id="interview-scheduled-at-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {interviewErrors.scheduled_at}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="interview-location"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Lokasi atau Tautan
              </label>
              <input
                id="interview-location"
                type="text"
                maxLength={255}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Kantor Pusat — Ruang Rapat 1 atau https://meet.example.com/..."
                aria-invalid={interviewErrors.location !== undefined ? true : undefined}
                aria-describedby={
                  interviewErrors.location !== undefined ? 'interview-location-error' : undefined
                }
                className={INPUT_CLASS}
              />
              {interviewErrors.location !== undefined && (
                <p
                  id="interview-location-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {interviewErrors.location}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="interview-notes"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Catatan (Opsional)
              </label>
              <textarea
                id="interview-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                aria-invalid={interviewErrors.notes !== undefined ? true : undefined}
                aria-describedby={
                  interviewErrors.notes !== undefined ? 'interview-notes-error' : undefined
                }
                className={INPUT_CLASS}
              />
              {interviewErrors.notes !== undefined && (
                <p
                  id="interview-notes-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-rose-700"
                >
                  {interviewErrors.notes}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={interviewSaving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {interviewSaving
                  ? 'Menyimpan…'
                  : isEditingInterview
                    ? 'Simpan Perubahan'
                    : 'Simpan Jadwal'}
              </button>
              <button
                type="button"
                onClick={closeInterviewForm}
                disabled={interviewSaving}
                className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {interviewFormMode === null && canSchedule && (
          <button
            type="button"
            onClick={openCreateForm}
            disabled={interviewSaving}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {detail.status === 'shortlisted'
              ? 'Jadwalkan Wawancara'
              : 'Tambah Jadwal Wawancara'}
          </button>
        )}
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#181D31]">
          <History className="h-5 w-5 text-[#4F6E68]" aria-hidden="true" />
          Riwayat Status
        </h2>
        <p className="mt-1 text-sm text-[#59616B]">
          Setiap perubahan status lamaran dicatat lengkap beserta waktunya (WIB).
        </p>

        <ol aria-label="Riwayat status lamaran" className="mt-5 space-y-5">
          {detail.histories.map((history, index) => {
            const isLast = index === detail.histories.length - 1;

            return (
              <li key={history.id} className="relative flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      isLast ? 'bg-[#4F6E68]' : 'bg-[#D8D0BB]'
                    }`}
                    aria-hidden="true"
                  />
                  {!isLast && <span className="mt-1 w-px flex-1 bg-[#D8D0BB]" aria-hidden="true" />}
                </div>
                <div className="pb-1">
                  <p className="text-sm font-semibold text-[#181D31]">
                    {applicationHistoryTitle(history)}
                  </p>
                  <p className="mt-1 text-xs text-[#59616B]">
                    <time dateTime={history.changed_at}>{formatDateTime(history.changed_at)}</time>
                  </p>
                  {history.note !== null && history.note !== '' && (
                    <p className="mt-1.5 rounded-lg bg-[#F0E9D2]/60 px-3 py-2 text-xs text-[#59616B]">
                      Catatan: {history.note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
