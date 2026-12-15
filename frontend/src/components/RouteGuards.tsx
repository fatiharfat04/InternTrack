import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { resolvePostAuthPath } from '../lib/redirect';
import type { UserRole } from '../types/api';
import { ForbiddenPage } from '../pages/errors/ForbiddenPage';
import { FullPageLoader } from './ui/PageLoader';

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: UserRole[];
}

/**
 * Route privat: tamu diarahkan ke /login (FR-04), role salah mendapat 403 (UI-19).
 * Otorisasi sebenarnya tetap ditegakkan server-side; ini hanya lapisan UI.
 */
export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <FullPageLoader label="Memeriksa sesi…" />;
  }

  if (user === null) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (roles && !roles.includes(user.role)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}

/**
 * Route hanya untuk tamu (login/register). Pengguna yang sudah masuk
 * diarahkan ke beranda sesuai role.
 */
export function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <FullPageLoader label="Memeriksa sesi…" />;
  }

  if (user !== null) {
    const from = (location.state as { from?: string } | null)?.from;

    return <Navigate to={resolvePostAuthPath(user.role, from)} replace />;
  }

  return <>{children}</>;
}
