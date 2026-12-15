import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { GuestOnlyRoute, ProtectedRoute } from './components/RouteGuards';
import { FullPageLoader } from './components/ui/PageLoader';
import { useAuth } from './contexts/AuthContext';
import { AccountProfilePage } from './pages/account/AccountProfilePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CompanyProfilePage } from './pages/company/CompanyProfilePage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { NotFoundPage } from './pages/errors/ForbiddenPage';
import { StudentEducationPage } from './pages/student/StudentEducationPage';
import { ROLE_HOME, type UserRole } from './types/api';

function HomeRedirect() {
  const { user, status } = useAuth();

  if (status === 'loading') {
    return <FullPageLoader label="Memuat InternTrack…" />;
  }

  return <Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />;
}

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
      <Route path="/" element={<HomeRedirect />} />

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
        path="/admin"
        element={
          <ProtectedLayout roles={['admin']}>
            <DashboardPage />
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
