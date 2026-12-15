import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  Send,
  XCircle,
} from 'lucide-react';
import { Company } from '../../types/interntrack';
import {
  formatDateTimeID,
  isCompanyProfileComplete,
  isValidBusinessWhatsapp,
  isValidOfficialGmail,
} from '../../utils/businessRules';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface CompanyProfilePageProps {
  company: Company;
  onSaveProfile: (updated: Company, submitForVerification: boolean) => void;
}

export const CompanyProfilePage: React.FC<CompanyProfilePageProps> = ({
  company,
  onSaveProfile,
}) => {
  const [form, setForm] = useState({
    name: company.name,
    description: company.description,
    address: company.address,
    website: company.website,
    whatsappNumber: company.whatsappNumber ?? '',
    contactEmail: company.contactEmail ?? '',
  });
  const [error, setError] = useState('');

  const draftCompany: Company = {
    ...company,
    ...form,
    whatsappNumber: form.whatsappNumber.trim(),
    contactEmail: form.contactEmail.trim(),
    logoInitials:
      form.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || company.logoInitials,
  };

  const completeness = isCompanyProfileComplete(draftCompany);

  const handleSaveOnly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Nama perusahaan wajib diisi.');
      return;
    }
    if (!isValidBusinessWhatsapp(form.whatsappNumber)) {
      setError(
        'Nomor WhatsApp Bisnis wajib diisi dengan format angka yang valid (10–15 digit, contoh: 081234567890).'
      );
      return;
    }
    if (!isValidOfficialGmail(form.contactEmail)) {
      setError(
        'Gmail resmi perusahaan wajib diisi menggunakan alamat @gmail.com yang valid.'
      );
      return;
    }
    setError('');
    onSaveProfile(draftCompany, false);
  };

  const handleSubmitVerification = () => {
    if (!completeness.isComplete) {
      setError(
        `Lengkapi seluruh profil sebelum mengajukan verifikasi: ${completeness.missingFields.join(', ')}.`
      );
      return;
    }
    setError('');
    onSaveProfile(draftCompany, true);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Verification Status Card */}
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#181D31] text-base font-bold text-[#F0E9D2]">
              {draftCompany.logoInitials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#181D31]">
                Status Verifikasi Perusahaan
              </h2>
              <p className="mt-0.5 text-xs text-[#59616B]">
                Hanya perusahaan berstatus Approved yang dapat mempublikasikan lowongan magang ke portal publik.
              </p>
            </div>
          </div>
          <StatusBadge status={company.verificationStatus} />
        </div>

        <div className="mt-4 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-4 text-xs leading-relaxed text-[#181D31]">
          {company.verificationStatus === 'Approved' && (
            <p className="flex items-start gap-2 text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                Perusahaan Anda telah diverifikasi oleh Admin{' '}
                {company.verifiedAt ? `pada ${formatDateTimeID(company.verifiedAt)}` : ''}. Anda dapat membuat dan mempublikasikan lowongan magang.
              </span>
            </p>
          )}
          {company.verificationStatus === 'Pending' && (
            <p className="flex items-start gap-2 text-amber-900">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                {company.submittedForReview
                  ? `Pengajuan verifikasi telah dikirim (${formatDateTimeID(company.submittedAt ?? '')}) dan sedang menunggu tinjauan Admin.`
                  : 'Profil perusahaan belum diajukan untuk verifikasi. Lengkapi data di bawah lalu klik "Ajukan Verifikasi".'}
              </span>
            </p>
          )}
          {company.verificationStatus === 'Rejected' && (
            <div className="space-y-1.5 text-rose-900">
              <p className="flex items-center gap-2 font-semibold">
                <XCircle className="h-4 w-4 shrink-0 text-rose-700" />
                <span>Pengajuan Verifikasi Ditolak</span>
              </p>
              <p>
                <strong>Alasan Admin:</strong>{' '}
                {company.rejectionReason || 'Data profil belum memenuhi kriteria.'}
              </p>
              <p className="text-[#59616B]">
                Silakan perbaiki informasi perusahaan di bawah, lalu ajukan ulang untuk diverifikasi kembali oleh Admin.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Company Profile Form */}
      <form
        onSubmit={handleSaveOnly}
        className="rounded-xl border border-[#D8D0BB] bg-white p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5 border-b border-[#D8D0BB] pb-3.5">
          <Building2 className="h-5 w-5 text-[#4F6E68]" />
          <h3 className="text-base font-bold text-[#181D31]">
            Identitas & Profil Perusahaan
          </h3>
        </div>

        <div>
          <label
            htmlFor="comp-name"
            className="mb-1.5 block text-xs font-semibold text-[#181D31]"
          >
            Nama Perusahaan <span className="text-rose-700">*</span>
          </label>
          <input
            id="comp-name"
            type="text"
            value={form.name}
            onChange={(e) => {
              setForm((p) => ({ ...p, name: e.target.value }));
              setError('');
            }}
            className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
          />
        </div>

        <div>
          <label
            htmlFor="comp-desc"
            className="mb-1.5 block text-xs font-semibold text-[#181D31]"
          >
            Deskripsi Perusahaan <span className="text-rose-700">*</span>
          </label>
          <textarea
            id="comp-desc"
            rows={4}
            value={form.description}
            onChange={(e) => {
              setForm((p) => ({ ...p, description: e.target.value }));
              setError('');
            }}
            placeholder="Jelaskan bidang usaha, budaya kerja, dan fokus program magang perusahaan (minimal 20 karakter)..."
            className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
          />
        </div>

        <div>
          <label
            htmlFor="comp-addr"
            className="mb-1.5 block text-xs font-semibold text-[#181D31]"
          >
            Alamat Lengkap <span className="text-rose-700">*</span>
          </label>
          <input
            id="comp-addr"
            type="text"
            value={form.address}
            onChange={(e) => {
              setForm((p) => ({ ...p, address: e.target.value }));
              setError('');
            }}
            placeholder="Jalan, nomor gedung, kota"
            className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
          />
        </div>

        <div>
          <label
            htmlFor="comp-web"
            className="mb-1.5 block text-xs font-semibold text-[#181D31]"
          >
            Website Resmi <span className="text-rose-700">*</span>
          </label>
          <input
            id="comp-web"
            type="url"
            value={form.website}
            onChange={(e) => {
              setForm((p) => ({ ...p, website: e.target.value }));
              setError('');
            }}
            placeholder="https://perusahaan.co.id"
            className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="comp-wa"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#181D31]"
            >
              <Phone className="h-3.5 w-3.5 text-[#4F6E68]" />
              <span>
                Nomor WhatsApp Bisnis <span className="text-rose-700">*</span>
              </span>
            </label>
            <input
              id="comp-wa"
              type="tel"
              value={form.whatsappNumber}
              onChange={(e) => {
                setForm((p) => ({ ...p, whatsappNumber: e.target.value }));
                setError('');
              }}
              placeholder="Contoh: 081234567890"
              className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            <p className="mt-1 text-[11px] text-[#59616B]">
              Digunakan pelamar dan Admin untuk komunikasi resmi rekrutmen.
            </p>
          </div>

          <div>
            <label
              htmlFor="comp-gmail"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#181D31]"
            >
              <Mail className="h-3.5 w-3.5 text-[#4F6E68]" />
              <span>
                Gmail Resmi Perusahaan <span className="text-rose-700">*</span>
              </span>
            </label>
            <input
              id="comp-gmail"
              type="email"
              value={form.contactEmail}
              onChange={(e) => {
                setForm((p) => ({ ...p, contactEmail: e.target.value }));
                setError('');
              }}
              placeholder="Contoh: hr.perusahaan@gmail.com"
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
            <p className="mt-1 text-[11px] text-[#59616B]">
              Wajib menggunakan alamat Gmail resmi aktif (@gmail.com).
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#D8D0BB] pt-4">
          <button
            type="submit"
            className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
          >
            Simpan Profil
          </button>

          {(company.verificationStatus === 'Rejected' ||
            (company.verificationStatus === 'Pending' &&
              !company.submittedForReview)) && (
            <button
              type="button"
              onClick={handleSubmitVerification}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {company.verificationStatus === 'Rejected'
                  ? 'Perbaiki & Ajukan Ulang Verifikasi'
                  : 'Ajukan Verifikasi ke Admin'}
              </span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
