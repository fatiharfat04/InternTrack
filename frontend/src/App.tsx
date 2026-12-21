import type { ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { GuestOnlyRoute, ProtectedRoute } from './components/RouteGuards';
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
import { NotFoundPage } from './pages/errors/ForbiddenPage';
import { JobDetailPage } from './pages/jobs/JobDetailPage';
import { JobListPage } from './pages/jobs/JobListPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { StudentApplicationDetailPage } from './pages/student/StudentApplicationDetailPage';
import { StudentApplicationsPage } from './pages/student/StudentApplicationsPage';
import { StudentEducationPage } from './pages/student/StudentEducationPage';
import { StudentInterviewsPage } from './pages/student/StudentInterviewsPage';
import type { UserRole } from './types/api';

function ProtectedLayout({ children, roles }: { children: ReactNode; roles?: UserRole[] }) {
  return (
    <ProtectedRoute roles={roles}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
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
