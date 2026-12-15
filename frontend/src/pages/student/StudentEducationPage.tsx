import { AlertCircle, CheckCircle2, GraduationCap, Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import {
  EDUCATION_LEVEL_LABEL,
  EDUCATION_STATUS_LABEL,
  type EducationLevel,
  type EducationStatus,
  type StudentProfile,
  type StudentProfilePayload,
} from '../../types/api';

type FieldName =
  | 'education_level'
  | 'education_status'
  | 'institution'
  | 'major'
  | 'student_number'
  | 'current_term'
  | 'graduation_year'
  | 'grade_average'
  | 'phone';

type FieldErrors = Partial<Record<FieldName, string>>;

interface FormValues {
  educationLevel: EducationLevel | '';
  educationStatus: EducationStatus | '';
  institution: string;
  major: string;
  studentNumber: string;
  currentTerm: string;
  graduationYear: string;
  gradeAverage: string;
  phone: string;
}

interface LevelGuide {
  institutionLabel: string;
  institutionPlaceholder: string;
  majorLabel: string;
  majorPlaceholder: string;
  termLabel: string;
  termRange: [number, number] | null;
  gradeLabel: string;
  gradeHint: string;
}

const FALLBACK_GUIDE: LevelGuide = {
  institutionLabel: 'Institusi',
  institutionPlaceholder: 'Nama sekolah atau perguruan tinggi',
  majorLabel: 'Jurusan atau Program Studi',
  majorPlaceholder: 'Mis. Teknik Informatika',
  termLabel: 'Kelas atau Semester',
  termRange: null,
  gradeLabel: 'Nilai Rata-rata atau IPK',
  gradeHint: 'Opsional; skala mengikuti jenjang yang dipilih',
};

/** Label dan rentang isian mengikuti Tabel 13 dan 14 SRS. */
const LEVEL_GUIDE: Record<EducationLevel, LevelGuide> = {
  sma: {
    institutionLabel: 'Sekolah',
    institutionPlaceholder: 'Nama sekolah, mis. SMA Negeri 1 Bandung',
    majorLabel: 'Jurusan',
    majorPlaceholder: 'Mis. IPA, IPS, Bahasa',
    termLabel: 'Kelas',
    termRange: [10, 12],
    gradeLabel: 'Nilai Rata-rata Rapor',
    gradeHint: 'Skala 0 sampai 100. Opsional.',
  },
  smk: {
    institutionLabel: 'Sekolah',
    institutionPlaceholder: 'Nama sekolah, mis. SMK Negeri 2 Bandung',
    majorLabel: 'Program Keahlian',
    majorPlaceholder: 'Mis. Rekayasa Perangkat Lunak',
    termLabel: 'Kelas',
    termRange: [10, 13],
    gradeLabel: 'Nilai Rata-rata Rapor',
    gradeHint: 'Skala 0 sampai 100. Opsional.',
  },
  diploma: {
    institutionLabel: 'Perguruan Tinggi',
    institutionPlaceholder: 'Nama kampus, mis. Politeknik Negeri Bandung',
    majorLabel: 'Program Studi',
    majorPlaceholder: 'Mis. Teknik Informatika',
    termLabel: 'Semester',
    termRange: [1, 8],
    gradeLabel: 'IPK',
    gradeHint: 'Skala 0,00 sampai 4,00. Opsional.',
  },
  sarjana: {
    institutionLabel: 'Perguruan Tinggi',
    institutionPlaceholder: 'Nama kampus, mis. Universitas Indonesia',
    majorLabel: 'Program Studi',
    majorPlaceholder: 'Mis. Sistem Informasi',
    termLabel: 'Semester',
    termRange: [1, 14],
    gradeLabel: 'IPK',
    gradeHint: 'Skala 0,00 sampai 4,00. Opsional.',
  },
};

const EMPTY_FORM: FormValues = {
  educationLevel: '',
  educationStatus: '',
  institution: '',
  major: '',
  studentNumber: '',
  currentTerm: '',
  graduationYear: '',
  gradeAverage: '',
  phone: '',
};

const FIELD_NAMES: FieldName[] = [
  'education_level',
  'education_status',
  'institution',
  'major',
  'student_number',
  'current_term',
  'graduation_year',
  'grade_average',
  'phone',
];

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  const level = values.educationLevel;
  const guide = level === '' ? FALLBACK_GUIDE : LEVEL_GUIDE[level];
  const status = values.educationStatus;

  if (level === '') errors.education_level = 'Jenjang pendidikan wajib dipilih.';
  if (status === '') errors.education_status = 'Status pendidikan wajib dipilih.';

  if (values.institution.trim() === '') {
    errors.institution = `${level === '' ? 'Institusi' : guide.institutionLabel} wajib diisi.`;
  }

  if (values.major.trim() === '') {
    errors.major = `${level === '' ? 'Jurusan atau program studi' : guide.majorLabel} wajib diisi.`;
  }

  if (status === 'studying') {
    const term = Number(values.currentTerm);
    const range = guide.termRange;

    if (values.currentTerm.trim() === '') {
      errors.current_term = `${guide.termLabel} wajib diisi saat status sedang menempuh.`;
    } else if (!Number.isInteger(term) || (range !== null && (term < range[0] || term > range[1]))) {
      errors.current_term =
        range !== null
          ? `${guide.termLabel} harus antara ${range[0]} sampai ${range[1]} untuk jenjang yang dipilih.`
          : `${guide.termLabel} harus berupa bilangan bulat.`;
    }
  }

  if (status === 'graduated') {
    const year = Number(values.graduationYear);
    const currentYear = new Date().getFullYear();

    if (values.graduationYear.trim() === '') {
      errors.graduation_year = 'Tahun lulus wajib diisi saat status sudah lulus.';
    } else if (
      !/^\d{4}$/.test(values.graduationYear.trim()) ||
      !Number.isInteger(year) ||
      year > currentYear
    ) {
      errors.graduation_year = 'Tahun lulus harus 4 digit dan tidak melebihi tahun berjalan.';
    }
  }

  if (level !== '' && values.gradeAverage.trim() !== '') {
    const grade = Number(values.gradeAverage.trim().replace(',', '.'));
    const isTertiary = level === 'diploma' || level === 'sarjana';
    const inRange = isTertiary ? grade >= 0 && grade <= 4 : grade >= 0 && grade <= 100;

    if (Number.isNaN(grade) || !inRange) {
      errors.grade_average = isTertiary
        ? 'IPK harus antara 0,00 sampai 4,00.'
        : 'Nilai rata-rata harus antara 0 sampai 100.';
    }
  }

  return errors;
}

export function StudentEducationPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [isComplete, setIsComplete] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.studentProfile
      .get()
      .then((result) => {
        if (!active) return;
        setValues(fromProfile(result.profile));
        setIsComplete(result.isComplete);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat memuat profil pendidikan. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const guide = values.educationLevel === '' ? FALLBACK_GUIDE : LEVEL_GUIDE[values.educationLevel];
  const status = values.educationStatus;
  const termRange = guide.termRange;

  const fieldError = (field: FieldName) => errors[field] ?? '';

  const clearError = (field: FieldName) => {
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleLevelChange = (value: EducationLevel | '') => {
    setValues((current) => ({ ...current, educationLevel: value }));
    setErrors((current) => ({
      ...current,
      education_level: '',
      current_term: '',
      grade_average: '',
    }));
  };

  const handleStatusChange = (value: EducationStatus | '') => {
    setValues((current) => ({ ...current, educationStatus: value }));
    setErrors((current) => ({
      ...current,
      education_status: '',
      current_term: '',
      graduation_year: '',
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    if (values.educationLevel === '' || values.educationStatus === '') return;

    const payload: StudentProfilePayload = {
      education_level: values.educationLevel,
      education_status: values.educationStatus,
      institution: values.institution.trim(),
      major: values.major.trim(),
      student_number: values.studentNumber.trim() === '' ? null : values.studentNumber.trim(),
      current_term: values.educationStatus === 'studying' ? Number(values.currentTerm) : null,
      graduation_year:
        values.educationStatus === 'graduated' ? Number(values.graduationYear) : null,
      grade_average:
        values.gradeAverage.trim() === ''
          ? null
          : Number(values.gradeAverage.trim().replace(',', '.')),
      phone: values.phone.trim() === '' ? null : values.phone.trim(),
    };

    setSaving(true);

    try {
      const result = await api.studentProfile.update(payload);
      setValues(fromProfile(result.profile));
      setIsComplete(result.isComplete);
      setErrors({});
      setMessage({
        type: 'success',
        text: result.isComplete
          ? 'Profil pendidikan berhasil disimpan. Profil Anda sudah lengkap dan siap digunakan untuk melamar.'
          : 'Profil pendidikan berhasil disimpan. Lengkapi isian wajib agar dapat melamar.',
      });
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped: FieldErrors = {};
        FIELD_NAMES.forEach((field) => {
          const text = error.fieldError(field);
          if (text) mapped[field] = text;
        });
        setErrors(mapped);
        setMessage({ type: 'error', text: error.message });
      } else {
        setMessage({
          type: 'error',
          text: 'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageLoader label="Memuat profil pendidikan…" />;
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
        <p role="alert" className="text-sm font-medium text-rose-800">
          {loadError}
        </p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-4 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#52716C]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#181D31]">
            <GraduationCap className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
            Profil Pendidikan
          </h1>
          <p className="mt-1 text-sm text-[#59616B]">
            Lengkapi data pendidikan Anda. Profil yang lengkap menjadi syarat sebelum mengirim
            lamaran.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            isComplete
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {isComplete ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isComplete ? 'Profil lengkap' : 'Profil belum lengkap'}
        </span>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white/70 p-5">
        <h2 className="text-sm font-semibold text-[#181D31]">Ketentuan Kelengkapan Profil</h2>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#59616B]">
          <li>
            Jenjang, status pendidikan, institusi, dan jurusan atau program studi wajib diisi.
          </li>
          <li>
            Bila sedang menempuh, periode berjalan (kelas atau semester) wajib diisi. Bila sudah
            lulus, tahun lulus wajib diisi.
          </li>
          <li>Nomor induk, nilai rata-rata atau IPK, dan nomor telepon bersifat opsional.</li>
          <li>Profil yang lengkap diperlukan sebelum Anda dapat mengirim lamaran.</li>
        </ul>
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <h2 className="text-base font-semibold text-[#181D31]">Data Pendidikan</h2>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="education-level"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Jenjang Pendidikan
              </label>
              <select
                id="education-level"
                value={values.educationLevel}
                onChange={(event) => handleLevelChange(event.target.value as EducationLevel | '')}
                aria-invalid={fieldError('education_level') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              >
                <option value="">Pilih jenjang</option>
                {(Object.keys(EDUCATION_LEVEL_LABEL) as EducationLevel[]).map((level) => (
                  <option key={level} value={level}>
                    {EDUCATION_LEVEL_LABEL[level]}
                  </option>
                ))}
              </select>
              {fieldError('education_level') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('education_level')}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="education-status"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Status Pendidikan
              </label>
              <select
                id="education-status"
                value={values.educationStatus}
                onChange={(event) =>
                  handleStatusChange(event.target.value as EducationStatus | '')
                }
                aria-invalid={fieldError('education_status') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              >
                <option value="">Pilih status</option>
                {(Object.keys(EDUCATION_STATUS_LABEL) as EducationStatus[]).map((item) => (
                  <option key={item} value={item}>
                    {EDUCATION_STATUS_LABEL[item]}
                  </option>
                ))}
              </select>
              {fieldError('education_status') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('education_status')}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="institution"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                {guide.institutionLabel}
              </label>
              <input
                id="institution"
                type="text"
                value={values.institution}
                placeholder={guide.institutionPlaceholder}
                onChange={(event) => {
                  setValues((current) => ({ ...current, institution: event.target.value }));
                  clearError('institution');
                }}
                aria-invalid={fieldError('institution') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              {fieldError('institution') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('institution')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="major" className="mb-1 block text-xs font-semibold text-[#181D31]">
                {guide.majorLabel}
              </label>
              <input
                id="major"
                type="text"
                value={values.major}
                placeholder={guide.majorPlaceholder}
                onChange={(event) => {
                  setValues((current) => ({ ...current, major: event.target.value }));
                  clearError('major');
                }}
                aria-invalid={fieldError('major') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              {fieldError('major') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('major')}
                </p>
              )}
            </div>
          </div>

          {status !== '' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {status === 'studying' ? (
                <div>
                  <label
                    htmlFor="current-term"
                    className="mb-1 block text-xs font-semibold text-[#181D31]"
                  >
                    {guide.termLabel}
                  </label>
                  <input
                    id="current-term"
                    type="number"
                    inputMode="numeric"
                    step={1}
                    min={termRange?.[0]}
                    max={termRange?.[1]}
                    value={values.currentTerm}
                    placeholder={termRange ? `Mis. ${termRange[0]}` : undefined}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, currentTerm: event.target.value }));
                      clearError('current_term');
                    }}
                    aria-invalid={fieldError('current_term') ? true : undefined}
                    className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
                  />
                  <p className="mt-1 text-xs text-[#59616B]">
                    {termRange
                      ? `${guide.termLabel} ${termRange[0]} sampai ${termRange[1]} untuk jenjang ${
                          values.educationLevel === ''
                            ? '-'
                            : EDUCATION_LEVEL_LABEL[values.educationLevel]
                        }.`
                      : 'Pilih jenjang pendidikan terlebih dahulu.'}
                  </p>
                  {fieldError('current_term') && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                      {fieldError('current_term')}
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="graduation-year"
                    className="mb-1 block text-xs font-semibold text-[#181D31]"
                  >
                    Tahun Lulus
                  </label>
                  <input
                    id="graduation-year"
                    type="number"
                    inputMode="numeric"
                    step={1}
                    value={values.graduationYear}
                    placeholder="Mis. 2026"
                    onChange={(event) => {
                      setValues((current) => ({ ...current, graduationYear: event.target.value }));
                      clearError('graduation_year');
                    }}
                    aria-invalid={fieldError('graduation_year') ? true : undefined}
                    className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
                  />
                  <p className="mt-1 text-xs text-[#59616B]">
                    Empat digit, tidak melebihi tahun berjalan.
                  </p>
                  {fieldError('graduation_year') && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                      {fieldError('graduation_year')}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="grade-average"
                  className="mb-1 block text-xs font-semibold text-[#181D31]"
                >
                  {guide.gradeLabel}
                </label>
                <input
                  id="grade-average"
                  type="text"
                  inputMode="decimal"
                  value={values.gradeAverage}
                  placeholder={values.educationLevel === 'diploma' || values.educationLevel === 'sarjana' ? 'Mis. 3,50' : 'Mis. 85'}
                  onChange={(event) => {
                    setValues((current) => ({ ...current, gradeAverage: event.target.value }));
                    clearError('grade_average');
                  }}
                  aria-invalid={fieldError('grade_average') ? true : undefined}
                  className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
                />
                <p className="mt-1 text-xs text-[#59616B]">{guide.gradeHint}</p>
                {fieldError('grade_average') && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                    {fieldError('grade_average')}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="student-number"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Nomor Induk
              </label>
              <input
                id="student-number"
                type="text"
                value={values.studentNumber}
                placeholder="NIS, NISN, atau NIM"
                maxLength={50}
                onChange={(event) => {
                  setValues((current) => ({ ...current, studentNumber: event.target.value }));
                  clearError('student_number');
                }}
                aria-invalid={fieldError('student_number') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              <p className="mt-1 text-xs text-[#59616B]">
                Nomor induk siswa atau mahasiswa. Opsional.
              </p>
              {fieldError('student_number') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('student_number')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="mb-1 block text-xs font-semibold text-[#181D31]">
                Nomor Telepon
              </label>
              <input
                id="phone"
                type="tel"
                value={values.phone}
                placeholder="08xxxxxxxxxx"
                maxLength={30}
                onChange={(event) => {
                  setValues((current) => ({ ...current, phone: event.target.value }));
                  clearError('phone');
                }}
                aria-invalid={fieldError('phone') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              <p className="mt-1 text-xs text-[#59616B]">Opsional.</p>
              {fieldError('phone') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('phone')}
                </p>
              )}
            </div>
          </div>

          {message && <Message {...message} />}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Menyimpan…' : 'Simpan Profil Pendidikan'}
          </button>
        </form>
      </section>
    </div>
  );
}

function fromProfile(profile: StudentProfile): FormValues {
  return {
    educationLevel: profile.education_level ?? '',
    educationStatus: profile.education_status ?? '',
    institution: profile.institution ?? '',
    major: profile.major ?? '',
    studentNumber: profile.student_number ?? '',
    currentTerm: profile.current_term === null ? '' : String(profile.current_term),
    graduationYear: profile.graduation_year === null ? '' : String(profile.graduation_year),
    gradeAverage: profile.grade_average === null ? '' : String(profile.grade_average),
    phone: profile.phone ?? '',
  };
}

function Message({ type, text }: { type: 'success' | 'error'; text: string }) {
  const isSuccess = type === 'success';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
        isSuccess
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-rose-200 bg-rose-50 text-rose-800'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{text}</span>
    </div>
  );
}
