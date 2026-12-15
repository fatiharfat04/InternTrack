import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FileText,
  GraduationCap,
  MapPin,
  Send,
  Upload,
  Users,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { GuestApplyPrompt } from '../../components/ui/GuestApplyPrompt';
import { PageLoader } from '../../components/ui/PageLoader';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError, api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { APPLICATION_STATUS_LABEL, type Job } from '../../types/api';

const MAX_CV_BYTES = 2 * 1024 * 1024;

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

interface LoadError {
  status?: number;
  message: string;
}

/**
 * UI-07: detail lowongan publik dan formulir lamaran Student (FR-09, FR-10).
 * Tamu yang menekan Lamar menerima ajakan Login/Register (UI-21) dan kembali
 * ke lowongan ini setelah masuk. Student dengan profil belum lengkap diarahkan
 * ke halaman profil pendidikan (BR-11).
 */
export function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const applyRequested = searchParams.get('apply') === '1';

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [showPrompt, setShowPrompt] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const [applyOpen, setApplyOpen] = useState(applyRequested);

  const [profileComplete, setProfileComplete] = useState<boolean | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileReloadKey, setProfileReloadKey] = useState(0);

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvError, setCvError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applied, setApplied] = useState(false);

  const userId = user?.id;
  const userRole = user?.role;

  useEffect(() => {
    if (applyRequested) setApplyOpen(true);
  }, [applyRequested]);

  useEffect(() => {
    setApplied(false);
    setCvFile(null);
    setCvError('');
    setSubmitError('');
    setActionNotice('');
  }, [id]);

  useEffect(() => {
    let active = true;

    if (id === undefined) {
      setLoading(false);
      setLoadError({ status: 404, message: 'Lowongan tidak ditemukan atau sudah tidak aktif.' });
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError(null);

    api.jobs
      .get(id)
      .then((result) => {
        if (!active) return;
        setJob(result);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setJob(null);

        if (caught instanceof ApiError) {
          setLoadError({
            status: caught.status,
            message:
              caught.status === 404
                ? 'Lowongan tidak ditemukan atau sudah tidak aktif.'
                : caught.message,
          });
        } else {
          setLoadError({
            message: 'Tidak dapat memuat detail lowongan. Periksa koneksi lalu coba lagi.',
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

  useEffect(() => {
    let active = true;

    if (userRole !== 'student') {
      setProfileComplete(null);
      setProfileError('');
      setProfileLoading(false);

      return () => {
        active = false;
      };
    }

    setProfileLoading(true);
    setProfileError('');

    api.studentProfile
      .get()
      .then((result) => {
        if (!active) return;
        setProfileComplete(result.isComplete);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setProfileComplete(null);
        setProfileError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memeriksa kelengkapan profil pendidikan. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, userRole, profileReloadKey]);

  if (loading) {
    return <PageLoader label="Memuat detail lowongan…" />;
  }

  if (loadError !== null || job === null) {
    const notFound = loadError?.status === 404;

    return (
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center">
        <p className="text-4xl font-bold tracking-tight text-[#678983]">{notFound ? '404' : '!'}</p>
        <h1 className="mt-3 text-xl font-bold text-[#181D31]">
          {notFound ? 'Lowongan Tidak Ditemukan' : 'Gagal Memuat Lowongan'}
        </h1>
        <p role="alert" className="mx-auto mt-2 max-w-md text-sm text-[#59616B]">
          {loadError?.message ?? 'Lowongan tidak ditemukan.'}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Daftar Lowongan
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

  const handleLamar = () => {
    setActionNotice('');

    if (user === null) {
      setShowPrompt(true);
      return;
    }

    if (user.role !== 'student') {
      setActionNotice('Hanya akun Student yang dapat mengirim lamaran.');
      return;
    }

    setApplyOpen(true);

    if (!applyRequested) {
      const next = new URLSearchParams(searchParams);
      next.set('apply', '1');
      setSearchParams(next, { replace: true });
    }
  };

  const handleCvChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setCvFile(file);
    setCvError('');
    setSubmitError('');

    if (file === null) return;

    if (!isPdfFile(file)) {
      setCvError('Berkas CV harus berupa PDF.');
      return;
    }

    if (file.size > MAX_CV_BYTES) {
      setCvError('Ukuran berkas CV maksimal 2 MB.');
    }
  };

  const handleSubmitApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCvError('');
    setSubmitError('');

    if (cvFile === null) {
      setCvError('Berkas CV wajib dipilih.');
      return;
    }

    if (!isPdfFile(cvFile)) {
      setCvError('Berkas CV harus berupa PDF.');
      return;
    }

    if (cvFile.size > MAX_CV_BYTES) {
      setCvError('Ukuran berkas CV maksimal 2 MB.');
      return;
    }

    setSubmitting(true);

    try {
      await api.jobs.apply(job.id, cvFile);
      setApplied(true);
      setCvFile(null);
      setCvError('');
      setSubmitError('');
    } catch (caught: unknown) {
      if (caught instanceof ApiError) {
        const cvMessage = caught.fieldError('cv');
        if (cvMessage) setCvError(cvMessage);
        setSubmitError(caught.message);

        if (
          caught.status === 409 &&
          caught.message.toLowerCase().includes('profil pendidikan belum lengkap')
        ) {
          setProfileComplete(false);
        }
      } else {
        setSubmitError('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const checkingProfile =
    profileLoading || (profileComplete === null && profileError === '');

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F6E68] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Kembali ke Daftar Lowongan
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <article className="rounded-2xl border border-[#D8D0BB] bg-white p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#678983]/15 px-2.5 py-1 text-[11px] font-semibold text-[#4F6E68]">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                {job.category.name}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-[#181D31] sm:text-3xl">{job.title}</h1>
            <p className="mt-2 flex items-center gap-2 text-sm font-medium text-[#59616B]">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {job.company.name}
            </p>

            <dl className="mt-6 grid gap-4 border-y border-[#D8D0BB] py-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold text-[#59616B]">Lokasi</dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#181D31]">{job.location}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarClock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold text-[#59616B]">Batas Lamaran</dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#181D31]">
                    {formatDate(job.deadline)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold text-[#59616B]">Durasi</dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#181D31]">
                    {job.duration_months !== null ? `${job.duration_months} bulan` : '-'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold text-[#59616B]">Kuota</dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#181D31]">
                    {job.quota !== null ? `${job.quota} orang` : 'Tidak ditentukan'}
                  </dd>
                </div>
              </div>
            </dl>

            <section className="mt-6">
              <h2 className="text-base font-semibold text-[#181D31]">Deskripsi Lowongan</h2>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-[#59616B]">
                {job.description}
              </p>
            </section>

            <section className="mt-6">
              <h2 className="text-base font-semibold text-[#181D31]">Persyaratan</h2>
              {job.requirements ? (
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-[#59616B]">
                  {job.requirements}
                </p>
              ) : (
                <p className="mt-2 text-sm text-[#59616B]">
                  Tidak ada persyaratan khusus yang dicantumkan.
                </p>
              )}
            </section>
          </article>

          {user?.role === 'student' && applyOpen && (
            <section
              id="form-lamaran"
              aria-labelledby="form-lamaran-title"
              className="rounded-2xl border border-[#D8D0BB] bg-white p-6 sm:p-7"
            >
              <h2
                id="form-lamaran-title"
                className="flex items-center gap-2 text-base font-semibold text-[#181D31]"
              >
                <FileText className="h-5 w-5 text-[#4F6E68]" aria-hidden="true" />
                Formulir Lamaran
              </h2>

              {checkingProfile && (
                <p role="status" className="mt-4 text-sm text-[#59616B]">
                  Memeriksa kelengkapan profil pendidikan…
                </p>
              )}

              {!checkingProfile && profileError !== '' && (
                <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-4">
                  <p role="alert" className="flex items-start gap-2 text-sm font-medium text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {profileError}
                  </p>
                  <button
                    type="button"
                    onClick={() => setProfileReloadKey((key) => key + 1)}
                    className="mt-3 rounded-lg bg-[#678983] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4F6E68]"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {!checkingProfile && profileError === '' && profileComplete === false && (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="flex items-start gap-2 text-sm leading-relaxed font-medium text-amber-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    Profil pendidikan Anda belum lengkap. Lengkapi profil pendidikan terlebih
                    dahulu sebelum mengirim lamaran.
                  </p>
                  <Link
                    to="/student/education"
                    className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#678983] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4F6E68]"
                  >
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    Lengkapi Profil Pendidikan
                  </Link>
                </div>
              )}

              {!checkingProfile && profileError === '' && profileComplete === true && (
                <>
                  {applied ? (
                    <div
                      role="status"
                      className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4"
                    >
                      <p className="flex items-start gap-2 text-sm font-medium text-emerald-800">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Lamaran berhasil dikirim. Status lamaran:{' '}
                          {APPLICATION_STATUS_LABEL.submitted}. Perusahaan akan meninjau lamaran
                          Anda.
                        </span>
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitApplication} noValidate className="mt-4 space-y-4">
                      <p className="text-sm leading-relaxed text-[#59616B]">
                        Unggah CV berformat PDF dengan ukuran maksimum 2 MB. Setiap Student hanya
                        dapat mengirim satu lamaran pada lowongan yang sama.
                      </p>

                      <div>
                        <label
                          htmlFor="cv-upload"
                          className="mb-1.5 block text-xs font-semibold text-[#181D31]"
                        >
                          Berkas CV (PDF, maks. 2 MB)
                        </label>
                        <input
                          id="cv-upload"
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={handleCvChange}
                          aria-invalid={cvError !== '' ? true : undefined}
                          aria-describedby={cvError !== '' ? 'cv-upload-error' : undefined}
                          className="block w-full cursor-pointer rounded-lg border border-[#D8D0BB] bg-white text-sm text-[#59616B] file:mr-3 file:cursor-pointer file:rounded-l-lg file:border-0 file:bg-[#E6DDC4] file:px-4 file:py-2.5 file:text-xs file:font-semibold file:text-[#181D31]"
                        />
                        {cvFile !== null && (
                          <p className="mt-1.5 text-xs text-[#59616B]">
                            Berkas dipilih: {cvFile.name}
                          </p>
                        )}
                        {cvError !== '' && (
                          <p
                            id="cv-upload-error"
                            role="alert"
                            className="mt-1.5 text-xs font-medium text-rose-700"
                          >
                            {cvError}
                          </p>
                        )}
                      </div>

                      {submitError !== '' && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{submitError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submitting ? (
                          <Upload className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Send className="h-4 w-4" aria-hidden="true" />
                        )}
                        {submitting ? 'Mengirim Lamaran…' : 'Kirim Lamaran'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </section>
          )}
        </div>

        <aside>
          <div className="rounded-xl border border-[#D8D0BB] bg-white p-5 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold text-[#181D31]">Ringkasan Lowongan</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold text-[#59616B]">Perusahaan</dt>
                <dd className="mt-0.5 font-medium text-[#181D31]">{job.company.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#59616B]">Kategori</dt>
                <dd className="mt-0.5 font-medium text-[#181D31]">{job.category.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#59616B]">Lokasi</dt>
                <dd className="mt-0.5 font-medium text-[#181D31]">{job.location}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#59616B]">Batas Lamaran</dt>
                <dd className="mt-0.5 font-medium text-[#181D31]">{formatDate(job.deadline)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={handleLamar}
              disabled={applied}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {applied ? 'Lamaran Terkirim' : 'Lamar'}
            </button>

            {user === null && (
              <p className="mt-2 text-xs leading-relaxed text-[#59616B]">
                Melamar wajib login sebagai Student. Anda akan kembali ke lowongan ini setelah
                masuk.
              </p>
            )}

            {actionNotice !== '' && (
              <p role="alert" className="mt-3 text-xs font-medium text-rose-700">
                {actionNotice}
              </p>
            )}
          </div>
        </aside>
      </div>

      <GuestApplyPrompt
        jobId={showPrompt ? job.id : null}
        jobTitle={job.title}
        onClose={() => setShowPrompt(false)}
      />
    </div>
  );
}
