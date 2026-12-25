import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { GuestOnlyRoute, ProtectedRoute } from './components/RouteGuards';
import { PageLoader } from './components/ui/PageLoader';
import { AccountProfilePage } from './pages/account/AccountProfilePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CompanyApplicantDetailPage } from './pages/company/CompanyApplicantDetailPage';
import { CompanyApplicantJobsPage } from './pages/company/CompanyApplicantJobsPage';
import { CompanyApplicantsPage } from './pages/company/CompanyApplicantsPage';
import { CompanyJobFormPage } from './pages/company/CompanyJobFormPage';
import { CompanyJobsPage } from './pages/company/CompanyJobsPage';
import { CompanyProfilePage } from './pages/company/CompanyProfilePage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import {
  ForbiddenPage,
  NotFoundPage,
  ServerErrorPage,
  SessionExpiredPage,
  TooManyRequestsPage,
} from './pages/errors/ForbiddenPage';
import { JobDetailPage } from './pages/jobs/JobDetailPage';
import { JobListPage } from './pages/jobs/JobListPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { StudentApplicationDetailPage } from './pages/student/StudentApplicationDetailPage';
import { StudentApplicationsPage } from './pages/student/StudentApplicationsPage';
import { StudentEducationPage } from './pages/student/StudentEducationPage';
import { StudentInterviewsPage } from './pages/student/StudentInterviewsPage';
import type { UserRole } from './types/api';

const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((module) => ({
    default: module.AdminCategoriesPage,
  }))
);
const AdminCompaniesPage = lazy(() =>
  import('./pages/admin/AdminCompaniesPage').then((module) => ({
    default: module.AdminCompaniesPage,
  }))
);
const AdminMonitoringPage = lazy(() =>
  import('./pages/admin/AdminMonitoringPage').then((module) => ({
    default: module.AdminMonitoringPage,
  }))
);
const AdminStatisticsPage = lazy(() =>
  import('./pages/admin/AdminStatisticsPage').then((module) => ({
    default: module.AdminStatisticsPage,
  }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((module) => ({
    default: module.AdminUsersPage,
  }))
);

function ProtectedLayout({ children, roles }: { children: ReactNode; roles?: UserRole[] }) {
  return (
    <ProtectedRoute roles={roles}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function LazyPage({ children, label = 'Memuat halaman…' }: { children: ReactNode; label?: string }) {
  return <Suspense fallback={<PageLoader label={label} />}>{children}</Suspense>;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AppLayout>
            <JobListPage />
          </AppLayout>
        }
      />
      <Route
        path="/jobs/:id"
        element={
          <AppLayout>
            <JobDetailPage />
          </AppLayout>
        }
      />

      <Route
        path="/login"
        element={
          <GuestOnlyRoute>
            <LoginPage />
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnlyRoute>
            <RegisterPage />
          </GuestOnlyRoute>
        }
      />

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="/419" element={<SessionExpiredPage />} />
      <Route path="/429" element={<TooManyRequestsPage />} />
      <Route path="/500" element={<ServerErrorPage />} />

      <Route
        path="/student"
        element={
          <ProtectedLayout roles={['student']}>
            <DashboardPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/student/education"
        element={
          <ProtectedLayout roles={['student']}>
            <StudentEducationPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/student/applications"
        element={
          <ProtectedLayout roles={['student']}>
            <StudentApplicationsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/student/applications/:id"
        element={
          <ProtectedLayout roles={['student']}>
            <StudentApplicationDetailPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/student/interviews"
        element={
          <ProtectedLayout roles={['student']}>
            <StudentInterviewsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company"
        element={
          <ProtectedLayout roles={['company']}>
            <DashboardPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company/profile"
        element={
          <ProtectedLayout roles={['company']}>
            <CompanyProfilePage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company/jobs"
        element={
          <ProtectedLayout roles={['company']}>
            <CompanyJobsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company/jobs/new"
        element={
          <ProtectedLayout roles={['company']}>
            <CompanyJobFormPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company/jobs/:id/edit"
        element={
          <ProtectedLayout roles={['company']}>
            <CompanyJobFormPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company/applicants"
        element={
          <ProtectedLayout roles={['company']}>
            <CompanyApplicantJobsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company/jobs/:jobId/applicants"
        element={
          <ProtectedLayout roles={['company']}>
            <CompanyApplicantsPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/company/applicants/:id"
        element={
          <ProtectedLayout roles={['company']}>
            <CompanyApplicantDetailPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedLayout roles={['admin']}>
            <DashboardPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedLayout roles={['admin']}>
            <LazyPage>
              <AdminUsersPage />
            </LazyPage>
          </ProtectedLayout>
        }
      />
      <Route
        path="/admin/companies"
        element={
          <ProtectedLayout roles={['admin']}>
            <LazyPage>
              <AdminCompaniesPage />
            </LazyPage>
          </ProtectedLayout>
        }
      />
      <Route
        path="/admin/categories"
        element={
          <ProtectedLayout roles={['admin']}>
            <LazyPage>
              <AdminCategoriesPage />
            </LazyPage>
          </ProtectedLayout>
        }
      />

      <Route
        path="/admin/monitoring"
        element={
          <ProtectedLayout roles={['admin']}>
            <LazyPage>
              <AdminMonitoringPage />
            </LazyPage>
          </ProtectedLayout>
        }
      />

      <Route
        path="/admin/statistics"
        element={
          <ProtectedLayout roles={['admin']}>
            <LazyPage label="Memuat statistik platform…">
              <AdminStatisticsPage />
            </LazyPage>
          </ProtectedLayout>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedLayout>
            <NotificationsPage />
          </ProtectedLayout>
        }
      />

      <Route
        path="/account"
        element={
          <ProtectedLayout>
            <AccountProfilePage />
          </ProtectedLayout>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
