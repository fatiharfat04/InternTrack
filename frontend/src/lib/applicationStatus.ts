import {
  APPLICATION_STATUS_LABEL,
  type ApplicationStatus,
  type ApplicationStatusHistory,
} from '../types/api';

/**
 * Warna badge status lamaran; status selalu ditampilkan sebagai label teks
 * (tidak hanya dengan warna) sesuai pedoman UI SRS.
 */
export const APPLICATION_STATUS_BADGE_CLASS: Record<ApplicationStatus, string> = {
  submitted: 'border-sky-200 bg-sky-50 text-sky-800',
  reviewing: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  shortlisted: 'border-violet-200 bg-violet-50 text-violet-800',
  interview: 'border-amber-200 bg-amber-50 text-amber-800',
  accepted: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rejected: 'border-rose-200 bg-rose-50 text-rose-800',
  withdrawn: 'border-slate-200 bg-slate-100 text-slate-700',
};

/**
 * Transisi status yang boleh dilakukan Company sesuai matriks SRS Tabel 26
 * (tanpa Withdrawn; Withdrawn hanya oleh Student melalui FR-27).
 */
export const COMPANY_STATUS_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  submitted: ['reviewing', 'rejected'],
  reviewing: ['shortlisted', 'rejected'],
  shortlisted: ['interview', 'rejected'],
  interview: ['accepted', 'rejected'],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

/** Judul satu baris riwayat status untuk timeline (APP-03/APL-02). */
export function applicationHistoryTitle(history: ApplicationStatusHistory): string {
  const nextLabel = APPLICATION_STATUS_LABEL[history.new_status];

  if (history.old_status === null) {
    return `Lamaran dikirim (${nextLabel})`;
  }

  return `${APPLICATION_STATUS_LABEL[history.old_status]} → ${nextLabel}`;
}
