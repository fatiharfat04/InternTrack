import React, { useEffect, useState } from 'react';
import {
  AppRoute,
  Application,
  ApplicationStatus,
  ApplicationStatusHistory,
  Company,
  ErrorCode,
  InternTrackDatabase,
  Interview,
  Job,
  JobStatus,
  Notification,
  StudentProfile,
  User,
} from './types/interntrack';
import { INITIAL_MOCK_DATABASE } from './data/mockDatabase';
import {
  evaluateStudentProfileCompletion,
  isJobExpired,
  normalizeProvinceLocation,
} from './utils/businessRules';
import { ToastContainer, ToastMessage } from './components/ui/Toast';
import { PublicLayout } from './components/layout/PublicLayout';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { PublicJobsPage } from './pages/public/PublicJobsPage';
import { JobDetailPage } from './pages/public/JobDetailPage';
import { LoginPage, RegisterPage } from './pages/auth/AuthPages';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { EducationalProfilePage } from './pages/student/EducationalProfilePage';
import { MyApplicationsPage } from './pages/student/MyApplicationsPage';
import { InterviewSchedulePage } from './pages/student/InterviewSchedulePage';
import { AccountProfilePage } from './pages/shared/AccountProfilePage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { CompanyDashboard } from './pages/company/CompanyDashboard';
import { CompanyProfilePage } from './pages/company/CompanyProfilePage';
import { CompanyJobsPage } from './pages/company/CompanyJobsPage';
import { CompanyApplicantsPage } from './pages/company/CompanyApplicantsPage';
import { CompanyCalendarPage } from './pages/company/CompanyCalendarPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminCompaniesPage } from './pages/admin/AdminCompaniesPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminMonitoringPage } from './pages/admin/AdminMonitoringPage';
import { AdminStatisticsPage } from './pages/admin/AdminStatisticsPage';
import { ErrorPage } from './pages/shared/ErrorPages';

const STORAGE_DB_KEY = 'interntrack_db_v1';
const STORAGE_USER_KEY = 'interntrack_current_user_v1';

function loadInitialDb(): InternTrackDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InternTrackDatabase;
      const seedJobsById = new Map(
        INITIAL_MOCK_DATABASE.jobs.map((j) => [j.id, j])
      );
      const seedCompaniesById = new Map(
        INITIAL_MOCK_DATABASE.companies.map((c) => [c.id, c])
      );
      return {
        ...parsed,
        companies: (parsed.companies ?? []).map((comp) => {
          const seed = seedCompaniesById.get(comp.id);
          return {
            ...comp,
            whatsappNumber: comp.whatsappNumber ?? seed?.whatsappNumber ?? '',
            contactEmail: comp.contactEmail ?? seed?.contactEmail ?? '',
          };
        }),
        jobs: (parsed.jobs ?? []).map((job) => {
          const seed = seedJobsById.get(job.id);
          const loc = (job.location ?? '').toLowerCase();
          const inferredWorkMode = loc.includes('remote')
            ? 'Remote'
            : loc.includes('hybrid')
            ? 'Hybrid'
            : 'Onsite';
          const compType =
            job.compensationType ?? seed?.compensationType ?? 'Paid';
          return {
            ...job,
            location: normalizeProvinceLocation(job.location),
            workMode: job.workMode ?? seed?.workMode ?? inferredWorkMode,
            compensationType: compType,
            allowanceAmount:
              compType === 'Paid'
                ? job.allowanceAmount ?? seed?.allowanceAmount ?? 1500000
                : undefined,
          };
        }),
      };
    }
  } catch {
    // Fallback to initial seed
  }
  return INITIAL_MOCK_DATABASE;
}

export default function App() {
  const [db, setDb] = useState<InternTrackDatabase>(() => loadInitialDb());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_USER_KEY);
    } catch {
      return null;
    }
  });

  const currentUser: User | null =
    db.users.find((u) => u.id === currentUserId && u.isActive) ?? null;

  const [route, setRoute] = useState<AppRoute>(() => {
    if (!currentUserId) return 'public-jobs';
    const u = INITIAL_MOCK_DATABASE.users.find((x) => x.id === currentUserId);
    if (u?.role === 'student') return 'student-dashboard';
    if (u?.role === 'company') return 'company-dashboard';
    if (u?.role === 'admin') return 'admin-dashboard';
    return 'public-jobs';
  });

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [openApplyOnDetail, setOpenApplyOnDetail] = useState(false);
  const [pendingJobId, setPendingJobId] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<ErrorCode>('404');
  const [previousRoute, setPreviousRoute] = useState<AppRoute>('public-jobs');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(STORAGE_USER_KEY, currentUserId);
      } else {
        localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch {
      // Ignore
    }
  }, [currentUserId]);

  const showToast = (
    title: string,
    description?: string,
    type: ToastMessage['type'] = 'success'
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const navigate = (nextRoute: AppRoute) => {
    // Role-based route guard (triggers UI-19 403 Forbidden if unauthorized)
    const studentOnly: AppRoute[] = [
      'student-dashboard',
      'student-applications',
      'student-interviews',
      'student-edu-profile',
    ];
    const companyOnly: AppRoute[] = [
      'company-dashboard',
      'company-jobs',
      'company-applicants',
      'company-calendar',
      'company-profile',
    ];
    const adminOnly: AppRoute[] = [
      'admin-dashboard',
      'admin-users',
      'admin-companies',
      'admin-categories',
      'admin-monitoring',
      'admin-statistics',
    ];

    if (
      studentOnly.includes(nextRoute) &&
      currentUser?.role !== 'student'
    ) {
      triggerError('403');
      return;
    }
    if (
      companyOnly.includes(nextRoute) &&
      currentUser?.role !== 'company'
    ) {
      triggerError('403');
      return;
    }
    if (adminOnly.includes(nextRoute) && currentUser?.role !== 'admin') {
      triggerError('403');
      return;
    }
    if (
      (nextRoute === 'account-profile' || nextRoute === 'notifications') &&
      !currentUser
    ) {
      triggerError('403');
      return;
    }

    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerError = (code: ErrorCode) => {
    setPreviousRoute(route === 'error' ? 'public-jobs' : route);
    setErrorCode(code);
    setRoute('error');
  };

  const getHomeRouteForUser = (user: User | null): AppRoute => {
    if (!user) return 'public-jobs';
    if (user.role === 'student') return 'student-dashboard';
    if (user.role === 'company') return 'company-dashboard';
    return 'admin-dashboard';
  };

  // Authentication handlers
  const handleLogin = (email: string, password: string): string | null => {
    const found = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (!found || found.password !== password) {
      return 'Email atau kata sandi tidak sesuai.';
    }
    if (!found.isActive) {
      return 'Akun ini sedang dinonaktifkan oleh Administrator.';
    }
    setCurrentUserId(found.id);
    showToast('Berhasil Masuk', `Selamat datang kembali, ${found.name}.`);

    if (pendingJobId && found.role === 'student') {
      setSelectedJobId(pendingJobId);
      setOpenApplyOnDetail(true);
      setPendingJobId(null);
      setRoute('job-detail');
    } else {
      setPendingJobId(null);
      setRoute(getHomeRouteForUser(found));
    }
    return null;
  };

  const handleRegister = (payload: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'company';
  }): string | null => {
    const exists = db.users.some(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase()
    );
    if (exists) {
      return 'Alamat email sudah terdaftar. Silakan gunakan email lain atau login.';
    }

    const userId = `usr-${Date.now()}`;
    const now = new Date().toISOString();
    const newUser: User = {
      id: userId,
      name: payload.name,
      email: payload.email,
      password: payload.password,
      role: payload.role,
      isActive: true,
      createdAt: now,
    };

    const nextDb: InternTrackDatabase = {
      ...db,
      users: [...db.users, newUser],
    };

    if (payload.role === 'student') {
      const emptyStudentProfile: StudentProfile = {
        id: `sp-${Date.now()}`,
        userId,
        educationLevel: '',
        educationStatus: '',
        institution: '',
        major: '',
        studentNumber: '',
        currentPeriod: '',
        graduationYear: '',
        gradeOrGpa: '',
        phone: '',
        updatedAt: now,
      };
      nextDb.studentProfiles = [...db.studentProfiles, emptyStudentProfile];
    } else {
      const newCompany: Company = {
        id: `comp-${Date.now()}`,
        userId,
        name: `${payload.name} Company`,
        description: '',
        address: '',
        website: '',
        whatsappNumber: '',
        contactEmail: '',
        verificationStatus: 'Pending',
        submittedForReview: false,
        logoInitials: payload.name.slice(0, 2).toUpperCase(),
      };
      nextDb.companies = [...db.companies, newCompany];
    }

    setDb(nextDb);
    setCurrentUserId(userId);
    showToast(
      'Pendaftaran Berhasil',
      payload.role === 'student'
        ? 'Silakan lengkapi Profil Pendidikan Anda untuk mulai melamar.'
        : 'Lengkapi Profil Perusahaan dan ajukan verifikasi ke Admin.'
    );

    if (pendingJobId && payload.role === 'student') {
      setSelectedJobId(pendingJobId);
      setOpenApplyOnDetail(true);
      setPendingJobId(null);
      setRoute('job-detail');
    } else {
      setPendingJobId(null);
      setRoute(
        payload.role === 'student' ? 'student-edu-profile' : 'company-profile'
      );
    }
    return null;
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setPendingJobId(null);
    setSelectedJobId(null);
    setRoute('public-jobs');
    showToast('Anda telah keluar', 'Sesi berhasil diakhiri.', 'info');
  };

  // Student handlers
  const handleSaveStudentProfile = (updated: StudentProfile) => {
    setDb((prev) => ({
      ...prev,
      studentProfiles: prev.studentProfiles.some((p) => p.id === updated.id)
        ? prev.studentProfiles.map((p) => (p.id === updated.id ? updated : p))
        : [...prev.studentProfiles, updated],
    }));
    showToast(
      'Profil Pendidikan Disimpan',
      'Anda sekarang memenuhi syarat untuk melamar lowongan magang.'
    );
  };

  const handleSubmitApplication = (payload: {
    jobId: string;
    cvFilename: string;
    cvSizeLabel: string;
    cvSummary: string;
    portfolioUrl: string;
    coverLetter: string;
  }) => {
    if (!currentUser || currentUser.role !== 'student') return;
    const job = db.jobs.find((j) => j.id === payload.jobId);
    const company = db.companies.find((c) => c.id === job?.companyId);
    const profile = db.studentProfiles.find(
      (sp) => sp.userId === currentUser.id
    );

    if (!job || isJobExpired(job.deadline) || job.status !== 'Published') {
      showToast('Lamaran Ditolak', 'Lowongan sudah melewati batas waktu atau ditutup.', 'error');
      return;
    }
    if (!evaluateStudentProfileCompletion(profile).isComplete) {
      showToast('Profil Belum Lengkap', 'Lengkapi profil pendidikan sebelum melamar.', 'error');
      return;
    }
    if (
      db.applications.some(
        (a) => a.jobId === payload.jobId && a.studentUserId === currentUser.id
      )
    ) {
      showToast('Sudah Dilamar', 'Anda hanya dapat melamar satu kali untuk posisi ini.', 'error');
      return;
    }

    const now = new Date().toISOString();
    const appId = `app-${Date.now()}`;
    const newApp: Application = {
      id: appId,
      jobId: payload.jobId,
      studentUserId: currentUser.id,
      status: 'Submitted',
      cvFilename: payload.cvFilename,
      cvSizeLabel: payload.cvSizeLabel,
      cvSummary: payload.cvSummary,
      portfolioUrl: payload.portfolioUrl || undefined,
      coverLetter: payload.coverLetter,
      appliedAt: now,
      updatedAt: now,
    };

    const newHistory: ApplicationStatusHistory = {
      id: `hist-${Date.now()}`,
      applicationId: appId,
      toStatus: 'Submitted',
      note: 'Lamaran berhasil dikirim oleh kandidat.',
      changedByRole: 'student',
      changedByName: currentUser.name,
      changedAt: now,
    };

    const companyNotif: Notification | null = company
      ? {
          id: `notif-${Date.now()}`,
          userId: company.userId,
          title: 'Pelamar Baru Masuk',
          description: `${currentUser.name} mengajukan lamaran untuk posisi ${job.title}.`,
          isRead: false,
          createdAt: now,
          targetRoute: 'company-applicants',
        }
      : null;

    setDb((prev) => ({
      ...prev,
      applications: [...prev.applications, newApp],
      histories: [...prev.histories, newHistory],
      notifications: companyNotif
        ? [...prev.notifications, companyNotif]
        : prev.notifications,
    }));

    showToast(
      'Lamaran Terkirim',
      `Lamaran Anda untuk ${job.title} berhasil dikirim.`
    );
  };

  const handleWithdrawApplication = (applicationId: string) => {
    if (!currentUser) return;
    const app = db.applications.find((a) => a.id === applicationId);
    if (!app || app.studentUserId !== currentUser.id) return;

    const now = new Date().toISOString();
    const history: ApplicationStatusHistory = {
      id: `hist-${Date.now()}`,
      applicationId,
      fromStatus: app.status,
      toStatus: 'Withdrawn',
      note: 'Lamaran dibatalkan oleh kandidat.',
      changedByRole: 'student',
      changedByName: currentUser.name,
      changedAt: now,
    };

    setDb((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId
          ? { ...a, status: 'Withdrawn', updatedAt: now }
          : a
      ),
      histories: [...prev.histories, history],
    }));

    showToast('Lamaran Dibatalkan', 'Status lamaran diperbarui menjadi Withdrawn.', 'info');
  };

  // Account & Notification handlers
  const handleUpdateAccountName = (name: string) => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, name } : u
      ),
    }));
    showToast('Nama Akun Diperbarui', `Nama akun diubah menjadi ${name}.`);
  };

  const handleChangePassword = (
    currPass: string,
    newPass: string
  ): string | null => {
    if (!currentUser) return 'Sesi tidak valid.';
    if (currentUser.password !== currPass) {
      return 'Kata sandi saat ini tidak sesuai.';
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, password: newPass } : u
      ),
    }));
    showToast('Kata Sandi Diperbarui', 'Gunakan kata sandi baru pada sesi berikutnya.');
    return null;
  };

  const handleMarkNotificationRead = (id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, isRead: true } : n
      ),
    }));
    showToast('Semua Notifikasi Ditandai Dibaca');
  };

  // Company handlers
  const handleSaveCompanyProfile = (
    updated: Company,
    submitForVerification: boolean
  ) => {
    const now = new Date().toISOString();
    const finalCompany: Company = submitForVerification
      ? {
          ...updated,
          verificationStatus: 'Pending',
          submittedForReview: true,
          submittedAt: now,
          rejectionReason: undefined,
        }
      : updated;

    setDb((prev) => ({
      ...prev,
      companies: prev.companies.map((c) =>
        c.id === finalCompany.id ? finalCompany : c
      ),
    }));

    showToast(
      submitForVerification
        ? 'Verifikasi Diajukan'
        : 'Profil Perusahaan Disimpan',
      submitForVerification
        ? 'Profil perusahaan Anda masuk ke antrean peninjauan Admin.'
        : 'Perubahan profil perusahaan telah disimpan.'
    );
  };

  const handleSaveJob = (
    jobData: Omit<Job, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setDb((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === existingId ? { ...j, ...jobData } : j
        ),
      }));
      showToast('Lowongan Diperbarui', jobData.title);
    } else {
      const newJob: Job = {
        ...jobData,
        id: `job-${Date.now()}`,
        createdAt: now,
      };
      setDb((prev) => ({ ...prev, jobs: [newJob, ...prev.jobs] }));
      showToast('Lowongan Dibuat', `${jobData.title} (${jobData.status})`);
    }
  };

  const handleChangeJobStatus = (jobId: string, status: JobStatus) => {
    setDb((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, status } : j)),
    }));
    showToast('Status Lowongan Diperbarui', `Status lowongan kini ${status}.`);
  };

  const handleDeleteJob = (jobId: string) => {
    const hasApps = db.applications.some((a) => a.jobId === jobId);
    if (hasApps) {
      showToast('Tidak Dapat Dihapus', 'Lowongan yang memiliki pelamar hanya dapat ditutup.', 'error');
      return;
    }
    setDb((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((j) => j.id !== jobId),
    }));
    showToast('Lowongan Dihapus');
  };

  const handleUpdateApplicationStatus = (
    applicationId: string,
    nextStatus: ApplicationStatus,
    note: string
  ) => {
    if (!currentUser) return;
    const app = db.applications.find((a) => a.id === applicationId);
    if (!app) return;
    const job = db.jobs.find((j) => j.id === app.jobId);
    const company = db.companies.find((c) => c.id === job?.companyId);

    const now = new Date().toISOString();
    const history: ApplicationStatusHistory = {
      id: `hist-${Date.now()}`,
      applicationId,
      fromStatus: app.status,
      toStatus: nextStatus,
      note: note || `Status diperbarui menjadi ${nextStatus}.`,
      changedByRole: 'company',
      changedByName: currentUser.name,
      changedAt: now,
    };

    const studentNotif: Notification = {
      id: `notif-${Date.now()}`,
      userId: app.studentUserId,
      title: `Status Lamaran Diperbarui: ${nextStatus}`,
      description: `${company?.name ?? 'Perusahaan'} memperbarui status lamaran Anda pada posisi ${job?.title ?? ''} menjadi ${nextStatus}.`,
      isRead: false,
      createdAt: now,
      targetRoute: 'student-applications',
    };

    setDb((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId
          ? { ...a, status: nextStatus, updatedAt: now }
          : a
      ),
      histories: [...prev.histories, history],
      notifications: [...prev.notifications, studentNotif],
    }));

    showToast(
      'Status Pelamar Diperbarui',
      `Status diubah ke ${nextStatus} dan notifikasi dikirim ke Student.`
    );
  };

  const handleScheduleInterview = (payload: {
    applicationId: string;
    date: string;
    time: string;
    locationOrLink: string;
    notes: string;
  }) => {
    if (!currentUser) return;
    const app = db.applications.find((a) => a.id === payload.applicationId);
    if (!app) return;
    const job = db.jobs.find((j) => j.id === app.jobId);
    const company = db.companies.find((c) => c.id === job?.companyId);

    const now = new Date().toISOString();
    const newInterview: Interview = {
      id: `int-${Date.now()}`,
      applicationId: payload.applicationId,
      date: payload.date,
      time: payload.time,
      locationOrLink: payload.locationOrLink,
      notes: payload.notes || undefined,
      createdAt: now,
    };

    // BR-17: Shortlisted automatically changes to Interview
    const statusChanged = app.status === 'Shortlisted';
    const nextStatus: ApplicationStatus = statusChanged
      ? 'Interview'
      : app.status;

    const newHistory: ApplicationStatusHistory | null = statusChanged
      ? {
          id: `hist-${Date.now()}`,
          applicationId: app.id,
          fromStatus: 'Shortlisted',
          toStatus: 'Interview',
          note: `Wawancara dijadwalkan pada ${payload.date} pukul ${payload.time} WIB.`,
          changedByRole: 'company',
          changedByName: currentUser.name,
          changedAt: now,
        }
      : null;

    const studentNotif: Notification = {
      id: `notif-${Date.now() + 1}`,
      userId: app.studentUserId,
      title: 'Undangan Wawancara Dijadwalkan',
      description: `${company?.name ?? 'Perusahaan'} menjadwalkan wawancara untuk ${job?.title ?? ''} pada ${payload.date} pukul ${payload.time} WIB.`,
      isRead: false,
      createdAt: now,
      targetRoute: 'student-interviews',
    };

    setDb((prev) => ({
      ...prev,
      interviews: [...prev.interviews, newInterview],
      applications: prev.applications.map((a) =>
        a.id === app.id ? { ...a, status: nextStatus, updatedAt: now } : a
      ),
      histories: newHistory ? [...prev.histories, newHistory] : prev.histories,
      notifications: [...prev.notifications, studentNotif],
    }));

    showToast(
      'Wawancara Dijadwalkan',
      statusChanged
        ? 'Status kandidat otomatis berubah menjadi Interview dan notifikasi telah dikirim.'
        : 'Jadwal wawancara baru ditambahkan dan notifikasi dikirim ke kandidat.'
    );
  };

  // Admin handlers
  const handleToggleUserActive = (userId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, isActive: !u.isActive } : u
      ),
    }));
    showToast('Status Akun Pengguna Diperbarui');
  };

  const handleDeleteUser = (userId: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      studentProfiles: prev.studentProfiles.filter(
        (sp) => sp.userId !== userId
      ),
    }));
    showToast('Akun Pengguna Dihapus');
  };

  const handleApproveCompany = (companyId: string) => {
    const now = new Date().toISOString();
    const target = db.companies.find((c) => c.id === companyId);
    setDb((prev) => ({
      ...prev,
      companies: prev.companies.map((c) =>
        c.id === companyId
          ? {
              ...c,
              verificationStatus: 'Approved',
              verifiedAt: now,
              rejectionReason: undefined,
            }
          : c
      ),
      notifications: target
        ? [
            ...prev.notifications,
            {
              id: `notif-${Date.now()}`,
              userId: target.userId,
              title: 'Perusahaan Diverifikasi (Approved)',
              description:
                'Selamat! Profil perusahaan Anda telah disetujui oleh Admin dan sekarang dapat mempublikasikan lowongan magang.',
              isRead: false,
              createdAt: now,
              targetRoute: 'company-jobs',
            },
          ]
        : prev.notifications,
    }));
    showToast('Perusahaan Disetujui (Approved)');
  };

  const handleRejectCompany = (companyId: string, reason: string) => {
    const now = new Date().toISOString();
    const target = db.companies.find((c) => c.id === companyId);
    setDb((prev) => ({
      ...prev,
      companies: prev.companies.map((c) =>
        c.id === companyId
          ? {
              ...c,
              verificationStatus: 'Rejected',
              rejectionReason: reason,
            }
          : c
      ),
      notifications: target
        ? [
            ...prev.notifications,
            {
              id: `notif-${Date.now()}`,
              userId: target.userId,
              title: 'Pengajuan Verifikasi Ditolak',
              description: `Mohon perbaiki profil perusahaan Anda. Alasan: ${reason}`,
              isRead: false,
              createdAt: now,
              targetRoute: 'company-profile',
            },
          ]
        : prev.notifications,
    }));
    showToast('Pengajuan Verifikasi Ditolak', 'Alasan telah dicatat dan dikirim ke perusahaan.', 'info');
  };

  const handleSaveCategory = (
    name: string,
    slug: string,
    existingId?: string
  ) => {
    if (existingId) {
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === existingId ? { ...c, name, slug } : c
        ),
      }));
      showToast('Kategori Diperbarui', name);
    } else {
      setDb((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          { id: `cat-${Date.now()}`, name, slug },
        ],
      }));
      showToast('Kategori Ditambahkan', name);
    }
  };

  const handleDeleteCategory = (categoryId: string) => {
    const used = db.jobs.some((j) => j.categoryId === categoryId);
    if (used) {
      showToast('Kategori Sedang Digunakan', 'Kategori yang digunakan lowongan tidak dapat dihapus.', 'error');
      return;
    }
    setDb((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== categoryId),
    }));
    showToast('Kategori Dihapus');
  };

  // Error Page View (UI-19)
  if (route === 'error') {
    return (
      <>
        <ErrorPage
          code={errorCode}
          onSelectCode={setErrorCode}
          onGoHome={() => setRoute(getHomeRouteForUser(currentUser))}
          onGoBack={() => setRoute(previousRoute)}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) =>
            setToasts((prev) => prev.filter((t) => t.id !== id))
          }
        />
      </>
    );
  }

  // Helper data bindings for current actor
  const currentStudentProfile = currentUser
    ? db.studentProfiles.find((sp) => sp.userId === currentUser.id)
    : undefined;
  const currentCompany = currentUser
    ? db.companies.find((c) => c.userId === currentUser.id)
    : undefined;
  const appliedJobIds = new Set(
    currentUser?.role === 'student'
      ? db.applications
          .filter((a) => a.studentUserId === currentUser.id)
          .map((a) => a.jobId)
      : []
  );

  // Public Pages (when unauthenticated or explicitly viewing login/register)
  const isPublicAuthPage = route === 'login' || route === 'register';
  const usePublicLayout = !currentUser || isPublicAuthPage;

  if (usePublicLayout) {
    const pendingJobTitle = pendingJobId
      ? db.jobs.find((j) => j.id === pendingJobId)?.title
      : undefined;

    return (
      <>
        <PublicLayout
          currentUser={currentUser}
          currentRoute={route}
          onNavigate={navigate}
          onTriggerError={triggerError}
        >
          {route === 'login' && (
            <LoginPage
              pendingJobTitle={pendingJobTitle}
              onLogin={handleLogin}
              onNavigate={navigate}
            />
          )}
          {route === 'register' && (
            <RegisterPage
              pendingJobTitle={pendingJobTitle}
              onRegister={handleRegister}
              onNavigate={navigate}
            />
          )}
          {route === 'job-detail' && (
            <JobDetailPage
              job={db.jobs.find((j) => j.id === selectedJobId)}
              company={db.companies.find(
                (c) =>
                  c.id ===
                  db.jobs.find((j) => j.id === selectedJobId)?.companyId
              )}
              category={db.categories.find(
                (c) =>
                  c.id ===
                  db.jobs.find((j) => j.id === selectedJobId)?.categoryId
              )}
              currentUser={currentUser}
              studentProfile={currentStudentProfile}
              existingApplication={db.applications.find(
                (a) =>
                  a.jobId === selectedJobId &&
                  a.studentUserId === currentUser?.id
              )}
              autoOpenApply={openApplyOnDetail}
              onBack={() => setRoute('public-jobs')}
              onNavigate={navigate}
              onRequireAuth={(authRoute, targetJobId) => {
                setPendingJobId(targetJobId);
                setRoute(authRoute);
              }}
              onSubmitApplication={handleSubmitApplication}
            />
          )}
          {(route === 'public-jobs' ||
            (!isPublicAuthPage && route !== 'job-detail')) && (
            <PublicJobsPage
              currentUser={currentUser}
              jobs={db.jobs}
              companies={db.companies}
              categories={db.categories}
              appliedJobIds={appliedJobIds}
              onViewJob={(jobId, openApply = false) => {
                setSelectedJobId(jobId);
                setOpenApplyOnDetail(openApply);
                setRoute('job-detail');
              }}
            />
          )}
        </PublicLayout>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) =>
            setToasts((prev) => prev.filter((t) => t.id !== id))
          }
        />
      </>
    );
  }

  // Authenticated Dashboard Meta
  const getHeaderMeta = (): { title: string; breadcrumbs: string[] } => {
    switch (route) {
      case 'student-dashboard':
        return { title: 'Dashboard Student', breadcrumbs: ['Student', 'Dashboard'] };
      case 'public-jobs':
        return { title: 'Lowongan Magang', breadcrumbs: ['Student', 'Lowongan'] };
      case 'job-detail':
        return {
          title: 'Detail Lowongan Magang',
          breadcrumbs: ['Student', 'Lowongan', 'Detail'],
        };
      case 'student-applications':
        return {
          title: 'Lamaran Saya',
          breadcrumbs: ['Student', 'Lamaran Saya'],
        };
      case 'student-interviews':
        return {
          title: 'Kalender & Jadwal Wawancara',
          breadcrumbs: ['Student', 'Kalender Jadwal'],
        };
      case 'student-edu-profile':
        return {
          title: 'Profil Pendidikan',
          breadcrumbs: ['Student', 'Profil Pendidikan'],
        };
      case 'account-profile':
        return {
          title: 'Profil Akun & Kata Sandi',
          breadcrumbs: ['Akun', 'Pengaturan'],
        };
      case 'notifications':
        return {
          title: 'Notifikasi In-App',
          breadcrumbs: ['Notifikasi'],
        };
      case 'company-dashboard':
        return {
          title: 'Dashboard Perusahaan',
          breadcrumbs: ['Company', 'Dashboard'],
        };
      case 'company-jobs':
        return {
          title: 'Lowongan Saya',
          breadcrumbs: ['Company', 'Lowongan Saya'],
        };
      case 'company-applicants':
        return {
          title: 'Pelamar & Rekrutmen',
          breadcrumbs: ['Company', 'Pelamar'],
        };
      case 'company-calendar':
        return {
          title: 'Kalender Jadwal Wawancara',
          breadcrumbs: ['Company', 'Kalender Jadwal'],
        };
      case 'company-profile':
        return {
          title: 'Profil & Verifikasi Perusahaan',
          breadcrumbs: ['Company', 'Profil Perusahaan'],
        };
      case 'admin-dashboard':
        return {
          title: 'Dashboard Administrator',
          breadcrumbs: ['Admin', 'Dashboard'],
        };
      case 'admin-users':
        return {
          title: 'Manajemen Pengguna',
          breadcrumbs: ['Admin', 'Pengguna'],
        };
      case 'admin-companies':
        return {
          title: 'Verifikasi Perusahaan',
          breadcrumbs: ['Admin', 'Perusahaan'],
        };
      case 'admin-categories':
        return {
          title: 'Manajemen Kategori',
          breadcrumbs: ['Admin', 'Kategori'],
        };
      case 'admin-monitoring':
        return {
          title: 'Monitoring Lowongan & Lamaran',
          breadcrumbs: ['Admin', 'Lowongan dan Lamaran'],
        };
      case 'admin-statistics':
        return {
          title: 'Statistik Platform & Ekspor PDF',
          breadcrumbs: ['Admin', 'Statistik'],
        };
      default:
        return { title: 'Dashboard', breadcrumbs: ['InternTrack'] };
    }
  };

  const headerMeta = getHeaderMeta();

  return (
    <>
      <DashboardLayout
        currentUser={currentUser}
        currentRoute={route}
        pageTitle={headerMeta.title}
        breadcrumbs={headerMeta.breadcrumbs}
        notifications={db.notifications}
        onNavigate={navigate}
        onMarkNotificationRead={handleMarkNotificationRead}
        onLogout={handleLogout}
        onTriggerError={triggerError}
      >
        {/* Student Pages */}
        {route === 'student-dashboard' && currentUser.role === 'student' && (
          <StudentDashboard
            currentUser={currentUser}
            studentProfile={currentStudentProfile}
            applications={db.applications}
            jobs={db.jobs}
            companies={db.companies}
            categories={db.categories}
            onNavigate={navigate}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              setOpenApplyOnDetail(false);
              setRoute('job-detail');
            }}
          />
        )}

        {route === 'student-edu-profile' &&
          currentUser.role === 'student' &&
          currentStudentProfile && (
            <EducationalProfilePage
              profile={currentStudentProfile}
              onSaveProfile={handleSaveStudentProfile}
            />
          )}

        {route === 'student-applications' && currentUser.role === 'student' && (
          <MyApplicationsPage
            currentUser={currentUser}
            applications={db.applications}
            histories={db.histories}
            jobs={db.jobs}
            companies={db.companies}
            onWithdrawApplication={handleWithdrawApplication}
            onNavigate={navigate}
          />
        )}

        {route === 'student-interviews' && currentUser.role === 'student' && (
          <InterviewSchedulePage
            currentUser={currentUser}
            interviews={db.interviews}
            applications={db.applications}
            jobs={db.jobs}
            companies={db.companies}
            onNavigate={navigate}
            onViewJob={(jobId) => {
              setSelectedJobId(jobId);
              setOpenApplyOnDetail(false);
              setRoute('job-detail');
            }}
          />
        )}

        {/* Public Jobs / Detail viewed while authenticated */}
        {route === 'public-jobs' && (
          <PublicJobsPage
            currentUser={currentUser}
            jobs={db.jobs}
            companies={db.companies}
            categories={db.categories}
            appliedJobIds={appliedJobIds}
            onViewJob={(jobId, openApply = false) => {
              setSelectedJobId(jobId);
              setOpenApplyOnDetail(openApply);
              setRoute('job-detail');
            }}
          />
        )}

        {route === 'job-detail' && (
          <JobDetailPage
            job={db.jobs.find((j) => j.id === selectedJobId)}
            company={db.companies.find(
              (c) =>
                c.id === db.jobs.find((j) => j.id === selectedJobId)?.companyId
            )}
            category={db.categories.find(
              (c) =>
                c.id ===
                db.jobs.find((j) => j.id === selectedJobId)?.categoryId
            )}
            currentUser={currentUser}
            studentProfile={currentStudentProfile}
            existingApplication={db.applications.find(
              (a) =>
                a.jobId === selectedJobId &&
                a.studentUserId === currentUser.id
            )}
            autoOpenApply={openApplyOnDetail}
            onBack={() => setRoute('public-jobs')}
            onNavigate={navigate}
            onRequireAuth={(authRoute, targetJobId) => {
              setPendingJobId(targetJobId);
              setRoute(authRoute);
            }}
            onSubmitApplication={handleSubmitApplication}
          />
        )}

        {/* Shared Pages */}
        {route === 'account-profile' && (
          <AccountProfilePage
            currentUser={currentUser}
            onUpdateName={handleUpdateAccountName}
            onChangePassword={handleChangePassword}
          />
        )}

        {route === 'notifications' && (
          <NotificationsPage
            currentUser={currentUser}
            notifications={db.notifications}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onNavigate={navigate}
          />
        )}

        {/* Company Pages */}
        {route === 'company-dashboard' && currentCompany && (
          <CompanyDashboard
            company={currentCompany}
            jobs={db.jobs}
            applications={db.applications}
            histories={db.histories}
            interviews={db.interviews}
            onNavigate={navigate}
          />
        )}

        {route === 'company-profile' && currentCompany && (
          <CompanyProfilePage
            company={currentCompany}
            onSaveProfile={handleSaveCompanyProfile}
          />
        )}

        {route === 'company-jobs' && currentCompany && (
          <CompanyJobsPage
            company={currentCompany}
            jobs={db.jobs}
            categories={db.categories}
            applications={db.applications}
            onSaveJob={handleSaveJob}
            onChangeJobStatus={handleChangeJobStatus}
            onDeleteJob={handleDeleteJob}
          />
        )}

        {route === 'company-applicants' && currentCompany && (
          <CompanyApplicantsPage
            company={currentCompany}
            jobs={db.jobs}
            applications={db.applications}
            histories={db.histories}
            interviews={db.interviews}
            users={db.users}
            studentProfiles={db.studentProfiles}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
            onScheduleInterview={handleScheduleInterview}
            onShowToast={(title, desc) => showToast(title, desc)}
          />
        )}

        {route === 'company-calendar' && currentCompany && (
          <CompanyCalendarPage
            company={currentCompany}
            jobs={db.jobs}
            applications={db.applications}
            interviews={db.interviews}
            users={db.users}
            onNavigate={navigate}
          />
        )}

        {/* Admin Pages */}
        {route === 'admin-dashboard' && currentUser.role === 'admin' && (
          <AdminDashboard
            users={db.users}
            companies={db.companies}
            jobs={db.jobs}
            applications={db.applications}
          />
        )}

        {route === 'admin-users' && currentUser.role === 'admin' && (
          <AdminUsersPage
            currentAdminId={currentUser.id}
            users={db.users}
            studentProfiles={db.studentProfiles}
            onToggleActive={handleToggleUserActive}
            onDeleteUser={handleDeleteUser}
          />
        )}

        {route === 'admin-companies' && currentUser.role === 'admin' && (
          <AdminCompaniesPage
            companies={db.companies}
            onApproveCompany={handleApproveCompany}
            onRejectCompany={handleRejectCompany}
          />
        )}

        {route === 'admin-categories' && currentUser.role === 'admin' && (
          <AdminCategoriesPage
            categories={db.categories}
            jobs={db.jobs}
            onSaveCategory={handleSaveCategory}
            onDeleteCategory={handleDeleteCategory}
          />
        )}

        {route === 'admin-monitoring' && currentUser.role === 'admin' && (
          <AdminMonitoringPage
            jobs={db.jobs}
            applications={db.applications}
            companies={db.companies}
            categories={db.categories}
            users={db.users}
          />
        )}

        {route === 'admin-statistics' && currentUser.role === 'admin' && (
          <AdminStatisticsPage
            db={db}
            onExportSuccess={() =>
              showToast(
                'PDF Statistik Diekspor',
                'Dokumen statistik platform berhasil diunduh.'
              )
            }
          />
        )}
      </DashboardLayout>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </>
  );
}
