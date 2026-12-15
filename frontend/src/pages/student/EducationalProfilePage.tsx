import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, GraduationCap } from 'lucide-react';
import {
  EducationLevel,
  EducationStatus,
  StudentProfile,
} from '../../types/interntrack';
import { evaluateStudentProfileCompletion } from '../../utils/businessRules';

interface EducationalProfilePageProps {
  profile: StudentProfile;
  onSaveProfile: (updated: StudentProfile) => void;
}

export const EducationalProfilePage: React.FC<EducationalProfilePageProps> = ({
  profile,
  onSaveProfile,
}) => {
  const [form, setForm] = useState<StudentProfile>(profile);
  const [error, setError] = useState('');

  const isSchoolLevel =
    form.educationLevel === 'SMA/MA' || form.educationLevel === 'SMK';
  const institutionLabel = isSchoolLevel
    ? 'Nama Sekolah'
    : 'Nama Perguruan Tinggi / Politeknik';
  const periodLabel = isSchoolLevel ? 'Kelas Saat Ini' : 'Semester Saat Ini';
  const idNumberLabel = isSchoolLevel
    ? 'Nomor Induk Siswa (NIS / NISN) — Opsional'
    : 'Nomor Induk Mahasiswa (NIM) — Opsional';
  const gradeLabel = isSchoolLevel
    ? 'Nilai Rata-rata (0–100) — Opsional'
    : 'IPK (0.00–4.00) — Opsional';

  const completion = evaluateStudentProfileCompletion(form);

  const handleLevelChange = (level: EducationLevel) => {
    setForm((prev) => ({
      ...prev,
      educationLevel: level,
    }));
    setError('');
  };

  const handleStatusChange = (status: EducationStatus) => {
    setForm((prev) => ({
      ...prev,
      educationStatus: status,
      currentPeriod: status === 'Sudah lulus' ? '' : prev.currentPeriod,
      graduationYear: status === 'Sedang menempuh' ? '' : prev.graduationYear,
    }));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (form.gradeOrGpa.trim()) {
      const numeric = Number(form.gradeOrGpa);
      if (Number.isNaN(numeric)) {
        setError('Format nilai atau IPK harus berupa angka.');
        return;
      }
      if (isSchoolLevel && (numeric < 0 || numeric > 100)) {
        setError('Nilai rata-rata untuk SMA/MA atau SMK harus di antara 0–100.');
        return;
      }
      if (!isSchoolLevel && (numeric < 0 || numeric > 4)) {
        setError('IPK untuk Diploma atau Sarjana (S1) harus di antara 0.00–4.00.');
        return;
      }
    }

    const result = evaluateStudentProfileCompletion(form);
    if (!result.isComplete) {
      setError(
        `Harap lengkapi kolom wajib berikut: ${result.missingFields.join(', ')}.`
      );
      return;
    }

    onSaveProfile({
      ...form,
      updatedAt: new Date().toISOString(),
    });
    setError('');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Completion Indicator */}
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#181D31] text-[#F0E9D2]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#181D31]">
                Kelengkapan Profil Pendidikan
              </h2>
              <p className="text-xs text-[#59616B]">
                Diperlukan lengkap 100% sebelum Anda dapat melamar lowongan magang.
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${
              completion.isComplete
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {completion.isComplete ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" />
            )}
            <span>{completion.percentage}% Lengkap</span>
          </span>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#E6DDC4]">
          <div
            className={`h-full rounded-full transition-all ${
              completion.isComplete ? 'bg-[#678983]' : 'bg-amber-600'
            }`}
            style={{ width: `${completion.percentage}%` }}
          />
        </div>
        {!completion.isComplete && (
          <p className="mt-2.5 text-xs text-amber-900">
            Belum terisi: {completion.missingFields.join(', ')}.
          </p>
        )}
      </div>

      {/* Dynamic Educational Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#D8D0BB] bg-white p-6 space-y-5"
      >
        <div>
          <h3 className="text-lg font-bold text-[#181D31]">
            Data Pendidikan & Kontak
          </h3>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Formulir menyesuaikan label dan kolom secara dinamis berdasarkan jenjang dan status pendidikan Anda.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edu-level"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Jenjang Pendidikan <span className="text-rose-700">*</span>
            </label>
            <select
              id="edu-level"
              value={form.educationLevel}
              onChange={(e) =>
                handleLevelChange(e.target.value as EducationLevel)
              }
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2.5 text-sm text-[#181D31]"
            >
              <option value="">-- Pilih Jenjang --</option>
              <option value="SMA/MA">SMA/MA</option>
              <option value="SMK">SMK</option>
              <option value="Diploma">Diploma (D1–D4)</option>
              <option value="Sarjana (S1)">Sarjana (S1)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="edu-status"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Status Pendidikan <span className="text-rose-700">*</span>
            </label>
            <select
              id="edu-status"
              value={form.educationStatus}
              onChange={(e) =>
                handleStatusChange(e.target.value as EducationStatus)
              }
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2.5 text-sm text-[#181D31]"
            >
              <option value="">-- Pilih Status --</option>
              <option value="Sedang menempuh">Sedang menempuh</option>
              <option value="Sudah lulus">Sudah lulus</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edu-institution"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              {institutionLabel} <span className="text-rose-700">*</span>
            </label>
            <input
              id="edu-institution"
              type="text"
              value={form.institution}
              onChange={(e) =>
                setForm((p) => ({ ...p, institution: e.target.value }))
              }
              placeholder={
                isSchoolLevel
                  ? 'Contoh: SMK Negeri 1 Jakarta'
                  : 'Contoh: Universitas Indonesia'
              }
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>

          <div>
            <label
              htmlFor="edu-major"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Jurusan / Program Studi <span className="text-rose-700">*</span>
            </label>
            <input
              id="edu-major"
              type="text"
              value={form.major}
              onChange={(e) =>
                setForm((p) => ({ ...p, major: e.target.value }))
              }
              placeholder={
                isSchoolLevel
                  ? 'Contoh: Rekayasa Perangkat Lunak / IPA'
                  : 'Contoh: Sistem Informasi'
              }
              className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edu-id-num"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              {idNumberLabel}
            </label>
            <input
              id="edu-id-num"
              type="text"
              value={form.studentNumber}
              onChange={(e) =>
                setForm((p) => ({ ...p, studentNumber: e.target.value }))
              }
              placeholder={isSchoolLevel ? 'Contoh: 0074819203' : 'Contoh: 2206041892'}
              className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>

          {/* Conditional Field: Current Period vs Graduation Year */}
          {form.educationStatus === 'Sudah lulus' ? (
            <div>
              <label
                htmlFor="edu-grad-year"
                className="mb-1.5 block text-xs font-semibold text-[#181D31]"
              >
                Tahun Lulus <span className="text-rose-700">*</span>
              </label>
              <input
                id="edu-grad-year"
                type="number"
                min={2015}
                max={2030}
                value={form.graduationYear}
                onChange={(e) =>
                  setForm((p) => ({ ...p, graduationYear: e.target.value }))
                }
                placeholder="Contoh: 2026"
                className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
              />
            </div>
          ) : (
            <div>
              <label
                htmlFor="edu-period"
                className="mb-1.5 block text-xs font-semibold text-[#181D31]"
              >
                {periodLabel} <span className="text-rose-700">*</span>
              </label>
              <input
                id="edu-period"
                type="text"
                value={form.currentPeriod}
                onChange={(e) =>
                  setForm((p) => ({ ...p, currentPeriod: e.target.value }))
                }
                placeholder={isSchoolLevel ? 'Contoh: Kelas XII' : 'Contoh: Semester 6'}
                className="w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
              />
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edu-grade"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              {gradeLabel}
            </label>
            <input
              id="edu-grade"
              type="text"
              value={form.gradeOrGpa}
              onChange={(e) =>
                setForm((p) => ({ ...p, gradeOrGpa: e.target.value }))
              }
              placeholder={isSchoolLevel ? 'Contoh: 90.5' : 'Contoh: 3.75'}
              className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>

          <div>
            <label
              htmlFor="edu-phone"
              className="mb-1.5 block text-xs font-semibold text-[#181D31]"
            >
              Nomor Telepon Aktif <span className="text-rose-700">*</span>
            </label>
            <input
              id="edu-phone"
              type="tel"
              value={form.phone}
              onChange={(e) =>
                setForm((p) => ({ ...p, phone: e.target.value }))
              }
              placeholder="Contoh: 081298765432"
              className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3.5 py-2.5 text-sm text-[#181D31]"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end border-t border-[#D8D0BB] pt-4">
          <button
            type="submit"
            className="rounded-lg bg-[#678983] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#52716C]"
          >
            Simpan Profil Pendidikan
          </button>
        </div>
      </form>
    </div>
  );
};
