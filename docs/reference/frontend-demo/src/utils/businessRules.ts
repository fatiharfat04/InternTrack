import { jsPDF } from 'jspdf';
import {
  ApplicationStatus,
  Company,
  InternTrackDatabase,
  Job,
  JobStatus,
  StudentProfile,
} from '../types/interntrack';

export const TODAY_ISO = '2026-12-08';

export const INDONESIA_PROVINCES: string[] = [
  'Aceh',
  'Bali',
  'Banten',
  'Bengkulu',
  'DI Yogyakarta',
  'DKI Jakarta',
  'Gorontalo',
  'Jambi',
  'Jawa Barat',
  'Jawa Tengah',
  'Jawa Timur',
  'Kalimantan Barat',
  'Kalimantan Selatan',
  'Kalimantan Tengah',
  'Kalimantan Timur',
  'Kalimantan Utara',
  'Kepulauan Bangka Belitung',
  'Kepulauan Riau',
  'Lampung',
  'Maluku',
  'Maluku Utara',
  'Nusa Tenggara Barat',
  'Nusa Tenggara Timur',
  'Papua',
  'Papua Barat',
  'Papua Barat Daya',
  'Papua Pegunungan',
  'Papua Selatan',
  'Papua Tengah',
  'Riau',
  'Sulawesi Barat',
  'Sulawesi Selatan',
  'Sulawesi Tengah',
  'Sulawesi Tenggara',
  'Sulawesi Utara',
  'Sumatera Barat',
  'Sumatera Selatan',
  'Sumatera Utara',
];

export function normalizeProvinceLocation(rawLocation?: string): string {
  const loc = (rawLocation ?? '').trim();
  if (!loc) return 'DKI Jakarta';
  if (INDONESIA_PROVINCES.includes(loc)) return loc;
  const lower = loc.toLowerCase();
  if (lower.includes('jakarta')) return 'DKI Jakarta';
  if (
    lower.includes('bekasi') ||
    lower.includes('cikarang') ||
    lower.includes('bandung') ||
    lower.includes('bogor') ||
    lower.includes('depok')
  ) {
    return 'Jawa Barat';
  }
  if (lower.includes('tangerang') || lower.includes('serang')) return 'Banten';
  if (lower.includes('surabaya') || lower.includes('malang')) return 'Jawa Timur';
  if (lower.includes('semarang') || lower.includes('solo')) return 'Jawa Tengah';
  if (lower.includes('yogyakarta') || lower.includes('jogja')) return 'DI Yogyakarta';
  if (lower.includes('bali') || lower.includes('denpasar')) return 'Bali';
  if (lower.includes('medan')) return 'Sumatera Utara';
  if (lower.includes('makassar')) return 'Sulawesi Selatan';
  return 'DKI Jakarta';
}

export function formatRupiah(amount?: number): string {
  if (!amount || amount <= 0) return 'Rp 0';
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export function isValidBusinessWhatsapp(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidOfficialGmail(value: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(value.trim());
}

export const FINAL_APPLICATION_STATUSES: ApplicationStatus[] = [
  'Accepted',
  'Rejected',
  'Withdrawn',
];

export function isFinalStatus(status: ApplicationStatus): boolean {
  return FINAL_APPLICATION_STATUSES.includes(status);
}

/**
 * BR-16 & BR-17: Company can schedule interviews only for Shortlisted or Interview.
 */
export function canScheduleInterview(status: ApplicationStatus): boolean {
  return status === 'Shortlisted' || status === 'Interview';
}

/**
 * UI-13: Allowed recruitment status transitions per SRS.
 */
export function getAllowedNextStatuses(
  current: ApplicationStatus
): ApplicationStatus[] {
  if (isFinalStatus(current)) {
    return [];
  }
  switch (current) {
    case 'Submitted':
      return ['Reviewing', 'Rejected'];
    case 'Reviewing':
      return ['Shortlisted', 'Rejected'];
    case 'Shortlisted':
      return ['Interview', 'Rejected'];
    case 'Interview':
      return ['Accepted', 'Rejected'];
    default:
      return [];
  }
}

/**
 * BR-7 & UI-11: Automatically treat Published jobs past their deadline as Closed.
 */
export function isJobExpired(deadline: string): boolean {
  return deadline < TODAY_ISO;
}

export function getEffectiveJobStatus(job: Job): JobStatus {
  if (job.status === 'Published' && isJobExpired(job.deadline)) {
    return 'Closed';
  }
  return job.status;
}

export function isPubliclyVisibleJob(job: Job, companies: Company[]): boolean {
  const company = companies.find((c) => c.id === job.companyId);
  if (!company || company.verificationStatus !== 'Approved') {
    return false;
  }
  return job.status === 'Published' && !isJobExpired(job.deadline);
}

/**
 * BR-6 & UI-05: Student educational profile completeness evaluation.
 */
export interface ProfileCompletionResult {
  isComplete: boolean;
  percentage: number;
  missingFields: string[];
}

export function evaluateStudentProfileCompletion(
  profile?: StudentProfile
): ProfileCompletionResult {
  if (!profile) {
    return {
      isComplete: false,
      percentage: 0,
      missingFields: [
        'Jenjang Pendidikan',
        'Status Pendidikan',
        'Institusi Pendidikan',
        'Jurusan / Program Studi',
        'Periode Akademik / Tahun Lulus',
        'Nomor Telepon',
      ],
    };
  }

  const missing: string[] = [];
  const checks: boolean[] = [];

  const hasLevel = Boolean(profile.educationLevel);
  checks.push(hasLevel);
  if (!hasLevel) missing.push('Jenjang Pendidikan');

  const hasStatus = Boolean(profile.educationStatus);
  checks.push(hasStatus);
  if (!hasStatus) missing.push('Status Pendidikan');

  const hasInstitution = profile.institution.trim().length > 0;
  checks.push(hasInstitution);
  if (!hasInstitution) {
    missing.push(
      profile.educationLevel === 'SMA/MA' || profile.educationLevel === 'SMK'
        ? 'Nama Sekolah'
        : 'Nama Perguruan Tinggi / Institusi'
    );
  }

  const hasMajor = profile.major.trim().length > 0;
  checks.push(hasMajor);
  if (!hasMajor) missing.push('Jurusan / Program Studi');

  if (profile.educationStatus === 'Sedang menempuh') {
    const hasPeriod = profile.currentPeriod.trim().length > 0;
    checks.push(hasPeriod);
    if (!hasPeriod) {
      missing.push(
        profile.educationLevel === 'SMA/MA' || profile.educationLevel === 'SMK'
          ? 'Kelas Saat Ini'
          : 'Semester Saat Ini'
      );
    }
  } else if (profile.educationStatus === 'Sudah lulus') {
    const hasGrad = profile.graduationYear.trim().length > 0;
    checks.push(hasGrad);
    if (!hasGrad) missing.push('Tahun Lulus');
  } else {
    checks.push(false);
    missing.push('Periode Akademik atau Tahun Lulus');
  }

  const hasPhone = profile.phone.trim().length >= 8;
  checks.push(hasPhone);
  if (!hasPhone) missing.push('Nomor Telepon Aktif');

  const passed = checks.filter(Boolean).length;
  const percentage = Math.round((passed / checks.length) * 100);

  return {
    isComplete: missing.length === 0,
    percentage,
    missingFields: missing,
  };
}

/**
 * UI-10: Company profile completeness before submitting for verification.
 */
export function isCompanyProfileComplete(company?: Company): {
  isComplete: boolean;
  missingFields: string[];
} {
  if (!company) {
    return { isComplete: false, missingFields: ['Profil Perusahaan'] };
  }
  const missing: string[] = [];
  if (!company.name.trim()) missing.push('Nama Perusahaan');
  if (company.description.trim().length < 20)
    missing.push('Deskripsi Perusahaan (min. 20 karakter)');
  if (!company.address.trim()) missing.push('Alamat Perusahaan');
  if (!company.website.trim()) missing.push('Website Perusahaan');
  if (!isValidBusinessWhatsapp(company.whatsappNumber ?? ''))
    missing.push('Nomor WhatsApp Bisnis (10–15 digit)');
  if (!isValidOfficialGmail(company.contactEmail ?? ''))
    missing.push('Gmail Resmi Perusahaan (@gmail.com)');

  return { isComplete: missing.length === 0, missingFields: missing };
}

export function slugifyCategory(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function formatDateID(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTimeID(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

/**
 * UI-18: Generate Platform Statistics PDF report (no Excel, statistics only).
 */
export function exportPlatformStatisticsPDF(db: InternTrackDatabase): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const generatedAt = formatDateTimeID(new Date().toISOString());

  // Header band
  doc.setFillColor(24, 29, 49); // Midnight Navy #181D31
  doc.rect(0, 0, 210, 36, 'F');
  doc.setTextColor(240, 233, 210); // Cream #F0E9D2
  doc.setFontSize(20);
  doc.text('InternTrack', 18, 16);
  doc.setFontSize(11);
  doc.text('Laporan Statistik Platform Manajemen Magang & Rekrutmen', 18, 24);
  doc.setFontSize(9);
  doc.text(`Tanggal Pembuatan: ${generatedAt}`, 18, 30);

  let y = 48;
  doc.setTextColor(24, 29, 49);

  const section = (title: string, rows: Array<[string, number]>) => {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 18, y);
    y += 3;
    doc.setDrawColor(216, 208, 187);
    doc.line(18, y, 192, y);
    y += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    rows.forEach(([label, count]) => {
      doc.text(label, 20, y);
      doc.text(String(count), 188, y, { align: 'right' });
      y += 6.5;
    });
    y += 5;
  };

  const students = db.users.filter((u) => u.role === 'student').length;
  const companies = db.users.filter((u) => u.role === 'company').length;
  const admins = db.users.filter((u) => u.role === 'admin').length;

  section('1. Pengguna Berdasarkan Peran', [
    ['Total Pengguna Terdaftar', db.users.length],
    ['Student (Pelajar / Mahasiswa / Lulusan)', students],
    ['Company (Akun Perusahaan)', companies],
    ['Admin (Pengelola Platform)', admins],
  ]);

  const pendingCo = db.companies.filter(
    (c) => c.verificationStatus === 'Pending'
  ).length;
  const approvedCo = db.companies.filter(
    (c) => c.verificationStatus === 'Approved'
  ).length;
  const rejectedCo = db.companies.filter(
    (c) => c.verificationStatus === 'Rejected'
  ).length;

  section('2. Perusahaan Berdasarkan Status Verifikasi', [
    ['Total Profil Perusahaan', db.companies.length],
    ['Approved (Terverifikasi)', approvedCo],
    ['Pending (Menunggu Verifikasi)', pendingCo],
    ['Rejected (Ditolak)', rejectedCo],
  ]);

  const draftJobs = db.jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Draft'
  ).length;
  const publishedJobs = db.jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Published'
  ).length;
  const closedJobs = db.jobs.filter(
    (j) => getEffectiveJobStatus(j) === 'Closed'
  ).length;

  section('3. Lowongan Magang Berdasarkan Status', [
    ['Total Lowongan', db.jobs.length],
    ['Published (Aktif)', publishedJobs],
    ['Draft', draftJobs],
    ['Closed (Ditutup / Kedaluwarsa)', closedJobs],
  ]);

  const appStatuses: ApplicationStatus[] = [
    'Submitted',
    'Reviewing',
    'Shortlisted',
    'Interview',
    'Accepted',
    'Rejected',
    'Withdrawn',
  ];
  section(
    '4. Lamaran Magang Berdasarkan Status',
    [
      ['Total Lamaran Masuk', db.applications.length] as [string, number],
      ...appStatuses.map(
        (st) =>
          [
            `Status ${st}`,
            db.applications.filter((a) => a.status === st).length,
          ] as [string, number]
      ),
    ]
  );

  doc.setFontSize(8.5);
  doc.setTextColor(89, 97, 107);
  doc.text(
    'Dokumen ini dihasilkan oleh sistem InternTrack dan hanya memuat statistik agregat platform tanpa data pribadi atau berkas CV pelamar.',
    18,
    284
  );

  doc.save(`InternTrack-Statistik-Platform-${TODAY_ISO}.pdf`);
}
