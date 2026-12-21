import { AlertCircle, ArrowLeft, Briefcase, Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import type { Category, FieldErrors, Job, JobPayload } from '../../types/api';

interface FormValues {
  title: string;
  categoryId: string;
  location: string;
  quota: string;
  duration: string;
  deadline: string;
  description: string;
  requirements: string;
}

const EMPTY_FORM: FormValues = {
  title: '',
  categoryId: '',
  location: '',
  quota: '',
  duration: '',
  deadline: '',
  description: '',
  requirements: '',
};

const FIELD_CLASS =
  'w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31] placeholder:text-[#59616B]/70 focus:border-[#678983] focus:outline-none focus:ring-2 focus:ring-[#678983]/25';

function toForm(job: Job): FormValues {
  return {
    title: job.title,
    categoryId: String(job.category.id),
    location: job.location,
    quota: job.quota !== null ? String(job.quota) : '',
    duration: job.duration_months !== null ? String(job.duration_months) : '',
    deadline: job.deadline,
    description: job.description,
    requirements: job.requirements ?? '',
  };
}

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (values.title.trim() === '') {
    errors.title = ['Judul lowongan wajib diisi.'];
  } else if (values.title.trim().length > 255) {
    errors.title = ['Judul lowongan maksimal 255 karakter.'];
  }

  if (values.categoryId === '') {
    errors.category_id = ['Kategori wajib dipilih.'];
  }

  if (values.location.trim() === '') {
    errors.location = ['Lokasi wajib diisi.'];
  } else if (values.location.trim().length > 255) {
    errors.location = ['Lokasi maksimal 255 karakter.'];
  }

  if (values.description.trim() === '') {
    errors.description = ['Deskripsi lowongan wajib diisi.'];
  }

  if (values.quota.trim() !== '') {
    const quota = Number(values.quota.trim());
    if (!Number.isInteger(quota) || quota < 1 || quota > 65535) {
      errors.quota = ['Kuota harus bilangan bulat antara 1 sampai 65535.'];
    }
  }

  if (values.duration.trim() !== '') {
    const duration = Number(values.duration.trim());
    if (!Number.isInteger(duration) || duration < 1 || duration > 255) {
      errors.duration_months = ['Durasi harus bilangan bulat antara 1 sampai 255 bulan.'];
    }
  }

  if (values.deadline.trim() === '') {
    errors.deadline = ['Deadline wajib diisi.'];
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.deadline.trim())) {
    errors.deadline = ['Deadline harus berupa tanggal dengan format YYYY-MM-DD.'];
  }

  return errors;
}

/**
 * Formulir buat/edit lowongan Company (FR-15, FR-16; CJOB-02, CJOB-03, CJOB-04).
 * Lowongan baru selalu tersimpan sebagai Draft; status tidak diubah dari form.
 */
export function CompanyJobFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = id !== undefined;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [categories, setCategories] = useState<Category[]>([]);
  const [job, setJob] = useState<Job | null>(null);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{ type: 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    const load = async () => {
      const categoryList = await api.categories.list();

      if (!active) return;

      setCategories(categoryList);

      if (isEdit && id !== undefined) {
        const existing = await api.companyJobs.get(id);
        if (!active) return;
        setJob(existing);
        setValues(toForm(existing));
      } else {
        setJob(null);
        setValues(EMPTY_FORM);
      }
    };

    load()
      .catch((caught: unknown) => {
        if (!active) return;
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat formulir lowongan. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isEdit, reloadKey]);

  const setField = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const fieldError = (field: string): string => errors[field]?.[0] ?? '';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    const payload: JobPayload = {
      title: values.title.trim(),
      description: values.description.trim(),
      requirements: values.requirements.trim() === '' ? null : values.requirements.trim(),
      category_id: Number(values.categoryId),
      location: values.location.trim(),
      quota: values.quota.trim() === '' ? null : Number(values.quota.trim()),
      duration_months: values.duration.trim() === '' ? null : Number(values.duration.trim()),
      deadline: values.deadline.trim(),
    };

    setSaving(true);

    try {
      const saved = isEdit && id !== undefined
        ? await api.companyJobs.update(id, payload)
        : await api.companyJobs.create(payload);

      navigate('/company/jobs', {
        replace: true,
        state: {
          flash: isEdit
            ? `Lowongan "${saved.title}" berhasil diperbarui.`
            : `Lowongan "${saved.title}" berhasil disimpan sebagai Draft.`,
        },
      });
    } catch (caught: unknown) {
      if (caught instanceof ApiError) {
        const mapped: FieldErrors = {};
        Object.keys(caught.errors).forEach((field) => {
          mapped[field] = caught.errors[field];
        });
        setErrors(mapped);
        setMessage({ type: 'error', text: caught.message });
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
    return <PageLoader label="Memuat formulir lowongan…" />;
  }

  if (loadError) {
    return (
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
          className="mt-4 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/company/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F6E68] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Lowongan Saya
        </Link>
        <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <Briefcase className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          {isEdit ? 'Edit Lowongan' : 'Buat Lowongan Baru'}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
          {isEdit
            ? 'Perbarui informasi lowongan. Perubahan tidak mengubah status lowongan.'
            : 'Lowongan baru disimpan sebagai Draft. Publikasikan dari daftar Lowongan Saya setelah perusahaan berstatus Approved.'}
        </p>
      </div>

      {isEdit && job !== null && (
        <div className="rounded-xl border border-[#D8D0BB] bg-white px-4 py-3 text-sm text-[#59616B]">
          Status saat ini:{' '}
          <span className="font-semibold text-[#181D31]">{job.status}</span>
        </div>
      )}

      {message !== null && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{message.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-[#D8D0BB] bg-white p-5 sm:p-6"
      >
        <div>
          <label htmlFor="job-title" className="mb-1.5 block text-sm font-semibold text-[#181D31]">
            Judul Lowongan
          </label>
          <input
            id="job-title"
            type="text"
            value={values.title}
            onChange={(event) => setField('title', event.target.value)}
            aria-invalid={fieldError('title') !== ''}
            aria-describedby={fieldError('title') ? 'job-title-error' : undefined}
            placeholder="Contoh: Magang Backend Developer"
            className={FIELD_CLASS}
          />
          {fieldError('title') !== '' && (
            <p id="job-title-error" className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldError('title')}
            </p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="job-category"
              className="mb-1.5 block text-sm font-semibold text-[#181D31]"
            >
              Kategori
            </label>
            <select
              id="job-category"
              value={values.categoryId}
              onChange={(event) => setField('categoryId', event.target.value)}
              aria-invalid={fieldError('category_id') !== ''}
              aria-describedby={fieldError('category_id') ? 'job-category-error' : undefined}
              className={FIELD_CLASS}
            >
              <option value="">Pilih kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {fieldError('category_id') !== '' && (
              <p id="job-category-error" className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldError('category_id')}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-location"
              className="mb-1.5 block text-sm font-semibold text-[#181D31]"
            >
              Lokasi
            </label>
            <input
              id="job-location"
              type="text"
              value={values.location}
              onChange={(event) => setField('location', event.target.value)}
              aria-invalid={fieldError('location') !== ''}
              aria-describedby={fieldError('location') ? 'job-location-error' : undefined}
              placeholder="Contoh: DKI Jakarta"
              className={FIELD_CLASS}
            />
            {fieldError('location') !== '' && (
              <p id="job-location-error" className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldError('location')}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="job-quota"
              className="mb-1.5 block text-sm font-semibold text-[#181D31]"
            >
              Kuota (orang)
            </label>
            <input
              id="job-quota"
              type="number"
              min={1}
              max={65535}
              value={values.quota}
              onChange={(event) => setField('quota', event.target.value)}
              aria-invalid={fieldError('quota') !== ''}
              aria-describedby={fieldError('quota') ? 'job-quota-error' : undefined}
              placeholder="Opsional"
              className={FIELD_CLASS}
            />
            {fieldError('quota') !== '' && (
              <p id="job-quota-error" className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldError('quota')}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-duration"
              className="mb-1.5 block text-sm font-semibold text-[#181D31]"
            >
              Durasi (bulan)
            </label>
            <input
              id="job-duration"
              type="number"
              min={1}
              max={255}
              value={values.duration}
              onChange={(event) => setField('duration', event.target.value)}
              aria-invalid={fieldError('duration_months') !== ''}
              aria-describedby={fieldError('duration_months') ? 'job-duration-error' : undefined}
              placeholder="Opsional"
              className={FIELD_CLASS}
            />
            {fieldError('duration_months') !== '' && (
              <p id="job-duration-error" className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldError('duration_months')}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-deadline"
              className="mb-1.5 block text-sm font-semibold text-[#181D31]"
            >
              Deadline
            </label>
            <input
              id="job-deadline"
              type="date"
              value={values.deadline}
              onChange={(event) => setField('deadline', event.target.value)}
              aria-invalid={fieldError('deadline') !== ''}
              aria-describedby={fieldError('deadline') ? 'job-deadline-error' : undefined}
              className={FIELD_CLASS}
            />
            {fieldError('deadline') !== '' && (
              <p id="job-deadline-error" className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldError('deadline')}
              </p>
            )}
            <p className="mt-1.5 text-xs text-[#59616B]">
              Lamaran ditutup pukul 23:59 WIB pada tanggal deadline.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="job-description"
            className="mb-1.5 block text-sm font-semibold text-[#181D31]"
          >
            Deskripsi Lowongan
          </label>
          <textarea
            id="job-description"
            rows={5}
            value={values.description}
            onChange={(event) => setField('description', event.target.value)}
            aria-invalid={fieldError('description') !== ''}
            aria-describedby={fieldError('description') ? 'job-description-error' : undefined}
            placeholder="Jelaskan peran, tanggung jawab, dan lingkup pekerjaan magang."
            className={FIELD_CLASS}
          />
          {fieldError('description') !== '' && (
            <p id="job-description-error" className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldError('description')}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="job-requirements"
            className="mb-1.5 block text-sm font-semibold text-[#181D31]"
          >
            Persyaratan
          </label>
          <textarea
            id="job-requirements"
            rows={4}
            value={values.requirements}
            onChange={(event) => setField('requirements', event.target.value)}
            aria-invalid={fieldError('requirements') !== ''}
            aria-describedby={fieldError('requirements') ? 'job-requirements-error' : undefined}
            placeholder="Opsional. Contoh: Menguasai PHP, SQL, dan Git."
            className={FIELD_CLASS}
          />
          {fieldError('requirements') !== '' && (
            <p id="job-requirements-error" className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldError('requirements')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#D8D0BB] pt-5">
          <Link
            to="/company/jobs"
            className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving
              ? 'Menyimpan…'
              : isEdit
                ? 'Simpan Perubahan'
                : 'Simpan sebagai Draft'}
          </button>
        </div>
      </form>
    </div>
  );
}
