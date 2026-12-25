import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import {
  COMPANY_STATUS_LABEL,
  type CompanyProfile,
  type CompanyProfilePayload,
  type CompanyStatus,
} from '../../types/api';

type FieldName = 'name' | 'description' | 'address' | 'website';

type FieldErrors = Partial<Record<FieldName, string>>;

interface FormValues {
  name: string;
  description: string;
  address: string;
  website: string;
}

const FIELD_NAMES: FieldName[] = ['name', 'description', 'address', 'website'];

const EMPTY_FORM: FormValues = {
  name: '',
  description: '',
  address: '',
  website: '',
};

const STATUS_BADGE_CLASS: Record<CompanyStatus, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rejected: 'border-rose-200 bg-rose-50 text-rose-800',
};

function toForm(company: CompanyProfile): FormValues {
  return {
    name: company.name,
    description: company.description ?? '',
    address: company.address ?? '',
    website: company.website ?? '',
  };
}

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (values.name.trim() === '') {
    errors.name = 'Nama perusahaan wajib diisi.';
  }

  const website = values.website.trim();

  if (website !== '') {
    try {
      const parsed = new URL(website);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.website = 'Format situs web tidak valid (contoh: https://perusahaan.com).';
      }
    } catch {
      errors.website = 'Format situs web tidak valid (contoh: https://perusahaan.com).';
    }
  }

  return errors;
}

function statusDescription(company: CompanyProfile): string {
  switch (company.status) {
    case 'approved':
      return 'Perusahaan Anda telah terverifikasi. Lowongan berstatus Draft dapat dipublikasikan.';
    case 'rejected':
      return 'Pengajuan verifikasi ditolak. Perbaiki profil perusahaan lalu ajukan ulang.';
    case 'pending':
      return company.submitted_at !== null
        ? `Pengajuan verifikasi dikirim pada ${formatDateTime(
            company.submitted_at
          )} dan sedang menunggu peninjauan Admin.`
        : 'Profil belum diajukan untuk verifikasi. Lengkapi data wajib lalu ajukan verifikasi.';
  }
}

export function CompanyProfilePage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.companyProfile
      .get()
      .then((result) => {
        if (!active) return;
        setCompany(result);
        setValues(toForm(result));
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof ApiError
            ? error.message
            : 'Tidak dapat memuat profil perusahaan. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const fieldError = (field: FieldName) => errors[field] ?? '';

  const clearError = (field: FieldName) => {
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleApiError = (error: unknown) => {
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
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    const payload: CompanyProfilePayload = {
      name: values.name.trim(),
      description: values.description.trim() === '' ? null : values.description.trim(),
      address: values.address.trim() === '' ? null : values.address.trim(),
      website: values.website.trim() === '' ? null : values.website.trim(),
    };

    setSaving(true);

    try {
      const updated = await api.companyProfile.update(payload);
      setCompany(updated);
      setValues(toForm(updated));
      setErrors({});
      setMessage({ type: 'success', text: 'Profil perusahaan berhasil disimpan.' });
    } catch (error) {
      handleApiError(error);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitVerification = async () => {
    setMessage(null);
    setSubmitting(true);

    try {
      const updated = await api.companyProfile.submitVerification();
      setCompany(updated);
      setErrors({});
      setMessage({
        type: 'success',
        text: 'Pengajuan verifikasi berhasil dikirim dan sedang menunggu peninjauan Admin.',
      });
    } catch (error) {
      handleApiError(error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <PageLoader label="Memuat profil perusahaan…" />;
  }

  if (loadError || company === null) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
        <p role="alert" className="text-sm font-medium text-rose-800">
          {loadError || 'Profil perusahaan tidak ditemukan.'}
        </p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="mt-4 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const hasUnsavedChanges = FIELD_NAMES.some(
    (field) =>
      values[field] !==
      (field === 'name'
        ? company.name
        : field === 'description'
          ? (company.description ?? '')
          : field === 'address'
            ? (company.address ?? '')
            : (company.website ?? ''))
  );

  const alreadySubmitted = company.status === 'pending' && company.submitted_at !== null;
  const canSubmitVerification =
    company.is_profile_complete &&
    company.status !== 'approved' &&
    !alreadySubmitted &&
    !hasUnsavedChanges &&
    !saving &&
    !submitting;

  const verificationLabel = submitting
    ? 'Mengirim…'
    : company.status === 'approved'
      ? 'Sudah Terverifikasi'
      : alreadySubmitted
        ? 'Menunggu Peninjauan'
        : company.status === 'rejected'
          ? 'Ajukan Ulang Verifikasi'
          : 'Ajukan Verifikasi';

  const verificationHint = !company.is_profile_complete
    ? 'Lengkapi dan simpan nama, deskripsi, serta alamat perusahaan terlebih dahulu.'
    : hasUnsavedChanges
      ? 'Simpan perubahan terlebih dahulu sebelum mengajukan verifikasi.'
      : company.status === 'approved'
        ? 'Perusahaan sudah terverifikasi; perubahan profil tidak memerlukan verifikasi ulang.'
        : alreadySubmitted
          ? 'Pengajuan sedang menunggu peninjauan Admin.'
          : company.status === 'rejected'
            ? 'Periksa kembali data perusahaan, lalu ajukan ulang verifikasi.'
            : 'Profil lengkap dan siap diajukan untuk verifikasi.';

  const requirements = [
    { label: 'Nama perusahaan', met: company.name.trim() !== '' },
    { label: 'Deskripsi perusahaan', met: (company.description ?? '').trim() !== '' },
    { label: 'Alamat perusahaan', met: (company.address ?? '').trim() !== '' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <Building2 className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          Profil Perusahaan
        </h1>
        <p className="mt-1 text-sm text-[#59616B]">
          Lengkapi profil perusahaan dan ajukan verifikasi agar lowongan dapat dipublikasikan.
        </p>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#181D31]">Status Verifikasi</h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_BADGE_CLASS[company.status]}`}
          >
            {company.status === 'approved' ? (
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : company.status === 'rejected' ? (
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {COMPANY_STATUS_LABEL[company.status]}
          </span>
        </div>

        <p className="mt-2 text-sm text-[#59616B]">{statusDescription(company)}</p>

        {company.status === 'rejected' && company.rejection_reason && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-800">
              Alasan penolakan
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-rose-800">
              {company.rejection_reason}
            </p>
          </div>
        )}

        <div className="mt-5 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#59616B]">
            Kelengkapan profil untuk verifikasi
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm text-[#181D31]">
            {requirements.map((item) => (
              <li key={item.label} className="flex items-center gap-2">
                {item.met ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                )}
                <span>{item.label}</span>
                <span className="text-xs text-[#59616B]">
                  {item.met ? '(sudah diisi)' : '(belum diisi)'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <h2 className="text-base font-semibold text-[#181D31]">Data Perusahaan</h2>

        <form onSubmit={handleSave} noValidate className="mt-5 space-y-5">
          <div>
            <label htmlFor="company-name" className="mb-1 block text-xs font-semibold text-[#181D31]">
              Nama Perusahaan
            </label>
            <input
              id="company-name"
              type="text"
              value={values.name}
              maxLength={255}
              onChange={(event) => {
                setValues((current) => ({ ...current, name: event.target.value }));
                clearError('name');
              }}
              aria-invalid={fieldError('name') ? true : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            <p className="mt-1 text-xs text-[#59616B]">Nama resmi perusahaan atau instansi.</p>
            {fieldError('name') && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {fieldError('name')}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="company-description"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Deskripsi Perusahaan
            </label>
            <textarea
              id="company-description"
              rows={4}
              value={values.description}
              onChange={(event) => {
                setValues((current) => ({ ...current, description: event.target.value }));
                clearError('description');
              }}
              aria-invalid={fieldError('description') ? true : undefined}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            <p className="mt-1 text-xs text-[#59616B]">
              Jelaskan bidang usaha dan kegiatan perusahaan. Wajib untuk pengajuan verifikasi.
            </p>
            {fieldError('description') && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {fieldError('description')}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="company-address"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Alamat Perusahaan
              </label>
              <input
                id="company-address"
                type="text"
                value={values.address}
                maxLength={255}
                onChange={(event) => {
                  setValues((current) => ({ ...current, address: event.target.value }));
                  clearError('address');
                }}
                aria-invalid={fieldError('address') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              <p className="mt-1 text-xs text-[#59616B]">
                Alamat kantor perusahaan. Wajib untuk pengajuan verifikasi.
              </p>
              {fieldError('address') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('address')}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="company-website"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Situs Web
              </label>
              <input
                id="company-website"
                type="url"
                value={values.website}
                maxLength={255}
                placeholder="https://perusahaan.com"
                onChange={(event) => {
                  setValues((current) => ({ ...current, website: event.target.value }));
                  clearError('website');
                }}
                aria-invalid={fieldError('website') ? true : undefined}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2.5 text-sm text-[#181D31]"
              />
              <p className="mt-1 text-xs text-[#59616B]">
                Contoh: https://perusahaan.com. Opsional.
              </p>
              {fieldError('website') && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                  {fieldError('website')}
                </p>
              )}
            </div>
          </div>

          {message && <Message {...message} />}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving || submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4F6E68] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Menyimpan…' : 'Simpan Profil'}
            </button>

            <button
              type="button"
              onClick={handleSubmitVerification}
              disabled={!canSubmitVerification}
              className="inline-flex items-center gap-2 rounded-lg border border-[#678983] bg-white px-4 py-2.5 text-sm font-semibold text-[#4F6E68] transition-colors hover:bg-[#678983]/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {verificationLabel}
            </button>
          </div>

          <p className="text-xs text-[#59616B]">{verificationHint}</p>
        </form>
      </section>
    </div>
  );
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
