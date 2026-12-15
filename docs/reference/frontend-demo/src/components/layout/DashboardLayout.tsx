import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  ChevronDown,
  ClipboardList,
  Eye,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import {
  AppRoute,
  ErrorCode,
  Notification,
  User,
} from '../../types/interntrack';
import { formatDateTimeID } from '../../utils/businessRules';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardLayoutProps {
  currentUser: User;
  currentRoute: AppRoute;
  pageTitle: string;
  breadcrumbs: string[];
  notifications: Notification[];
  onNavigate: (route: AppRoute) => void;
  onMarkNotificationRead: (id: string) => void;
  onLogout: () => void;
  onTriggerError: (code: ErrorCode) => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  currentUser,
  currentRoute,
  pageTitle,
  breadcrumbs,
  notifications,
  onNavigate,
  onMarkNotificationRead,
  onLogout,
  onTriggerError,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const userNotifications = notifications
    .filter((n) => n.userId === currentUser.id)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  const unreadCount = userNotifications.filter((n) => !n.isRead).length;

  const getNavItems = (): NavItem[] => {
    if (currentUser.role === 'student') {
      return [
        { id: 'student-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'public-jobs', label: 'Lowongan', icon: Briefcase },
        { id: 'student-applications', label: 'Lamaran Saya', icon: FileText },
        {
          id: 'student-interviews',
          label: 'Kalender Jadwal',
          icon: CalendarClock,
        },
        {
          id: 'notifications',
          label: 'Notifikasi',
          icon: Bell,
          badge: unreadCount,
        },
        { id: 'student-edu-profile', label: 'Profil Pendidikan', icon: GraduationCap },
        { id: 'account-profile', label: 'Profil Akun', icon: UserIcon },
      ];
    }

    if (currentUser.role === 'company') {
      return [
        { id: 'company-dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'company-jobs', label: 'Lowongan Saya', icon: Briefcase },
        { id: 'company-applicants', label: 'Pelamar', icon: Users },
        {
          id: 'company-calendar',
          label: 'Kalender Jadwal',
          icon: CalendarClock,
        },
        {
          id: 'company-profile',
          label: 'Profil Perusahaan',
          icon: Building2,
        },
        {
          id: 'notifications',
          label: 'Notifikasi',
          icon: Bell,
          badge: unreadCount,
        },
      ];
    }

    // Admin navigation per SRS Section 8
    return [
      { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'admin-users', label: 'Pengguna', icon: Users },
      { id: 'admin-companies', label: 'Perusahaan', icon: ShieldCheck },
      { id: 'admin-categories', label: 'Kategori', icon: FolderKanban },
      {
        id: 'admin-monitoring',
        label: 'Lowongan dan Lamaran',
        icon: ClipboardList,
      },
      { id: 'admin-statistics', label: 'Statistik', icon: BarChart3 },
    ];
  };

  const navItems = getNavItems();
  const roleLabel =
    currentUser.role === 'student'
      ? 'Student'
      : currentUser.role === 'company'
      ? 'Company'
      : 'Administrator';

  const isNavActive = (item: NavItem) => {
    if (item.id === 'public-jobs' && currentRoute === 'job-detail') return true;
    return currentRoute === item.id;
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#181D31] text-[#F0E9D2]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <button
          type="button"
          onClick={() => {
            onNavigate(navItems[0].id);
            setSidebarOpen(false);
          }}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#F0E9D2] whitespace-nowrap"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#678983] text-white">
            <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>InternTrack</span>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup navigasi"
          className="rounded-lg p-1.5 text-[#E6DDC4] hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-white/10 px-5 py-3.5">
        <p className="text-xs text-[#E6DDC4]/75">Peran Aktif</p>
        <p className="mt-0.5 text-sm font-semibold text-white">{roleLabel}</p>
      </div>

      <nav aria-label="Menu Dashboard" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#678983] text-white'
                  : 'text-[#E6DDC4]/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="font-mono-tabular rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1">
        {currentUser.role !== 'student' && (
          <button
            type="button"
            onClick={() => {
              onNavigate('public-jobs');
              setSidebarOpen(false);
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2 text-left text-xs font-medium text-[#E6DDC4]/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Lihat Portal Publik</span>
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-[#E6DDC4] transition-colors hover:bg-rose-500/20 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-hidden bg-[#F0E9D2] text-[#181D31]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="fixed inset-y-0 left-0 z-30 w-64">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#181D31]/55"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-[#D8D0BB] bg-white/95 backdrop-blur-sm">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka menu navigasi"
                className="shrink-0 rounded-lg border border-[#D8D0BB] p-2 text-[#181D31] hover:bg-[#E6DDC4]/50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs text-[#59616B] sm:flex">
                  {breadcrumbs.map((crumb, idx) => (
                    <React.Fragment key={crumb + idx}>
                      {idx > 0 && <span aria-hidden="true">/</span>}
                      <span className={idx === breadcrumbs.length - 1 ? 'font-medium text-[#181D31]' : ''}>
                        {crumb}
                      </span>
                    </React.Fragment>
                  ))}
                </nav>
                <h1 className="truncate text-sm font-bold text-[#181D31] sm:text-lg">
                  {pageTitle}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
              {/* In-app notification dropdown for Student & Company */}
              {currentUser.role !== 'admin' && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((v) => !v);
                      setProfileOpen(false);
                    }}
                    aria-label="Notifikasi in-app"
                    className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8D0BB] bg-white text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="font-mono-tabular absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-md bg-[#678983] px-1 text-[11px] font-semibold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="fixed inset-x-4 top-[4.5rem] z-40 rounded-xl border border-[#D8D0BB] bg-white p-3 shadow-lg sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80">
                      <div className="flex items-center justify-between border-b border-[#D8D0BB] pb-2.5">
                        <span className="text-sm font-semibold text-[#181D31]">
                          Notifikasi Terbaru
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onNavigate('notifications');
                          }}
                          className="text-xs font-medium text-[#4F6E68] hover:underline"
                        >
                          Lihat semua
                        </button>
                      </div>
                      <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                        {userNotifications.length === 0 ? (
                          <p className="py-6 text-center text-xs text-[#59616B]">
                            Belum ada notifikasi.
                          </p>
                        ) : (
                          userNotifications.slice(0, 4).map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                onMarkNotificationRead(n.id);
                                setNotifOpen(false);
                                if (n.targetRoute) onNavigate(n.targetRoute);
                              }}
                              className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                                n.isRead
                                  ? 'border-transparent bg-white hover:bg-[#F0E9D2]/40'
                                  : 'border-[#678983]/30 bg-[#F0E9D2]/50 hover:bg-[#E6DDC4]/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-[#181D31] truncate">
                                  {n.title}
                                </p>
                                {!n.isRead && (
                                  <span className="text-[10px] font-semibold text-[#4F6E68] shrink-0">
                                    Baru
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 line-clamp-2 text-xs text-[#59616B]">
                                {n.description}
                              </p>
                              <p className="mt-1 font-mono-tabular text-[11px] text-[#59616B]">
                                {formatDateTimeID(n.createdAt)}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* User Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-[#D8D0BB] bg-white px-2 py-1.5 text-left transition-colors hover:bg-[#E6DDC4]/40 sm:gap-2.5 sm:px-2.5"
                >
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 rounded-md object-cover"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#181D31] text-xs font-semibold text-[#F0E9D2]">
                      {currentUser.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="hidden text-left sm:block">
                    <p className="max-w-[140px] truncate text-xs font-semibold text-[#181D31]">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-[#59616B]">{roleLabel}</p>
                  </div>
                  <ChevronDown className="h-4 w-4 text-[#59616B]" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 z-40 mt-2 w-56 max-w-[calc(100vw-2rem)] rounded-xl border border-[#D8D0BB] bg-white p-1.5 shadow-lg">
                    <div className="border-b border-[#D8D0BB] px-3 py-2">
                      <p className="truncate text-xs font-semibold text-[#181D31]">
                        {currentUser.name}
                      </p>
                      <p className="truncate text-xs text-[#59616B]">
                        {currentUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('account-profile');
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#181D31] hover:bg-[#E6DDC4]/50"
                    >
                      <UserIcon className="h-3.5 w-3.5" />
                      <span>Pengaturan Akun & Sandi</span>
                    </button>
                    {currentUser.role === 'student' && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onNavigate('student-edu-profile');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#181D31] hover:bg-[#E6DDC4]/50"
                      >
                        <GraduationCap className="h-3.5 w-3.5" />
                        <span>Profil Pendidikan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onTriggerError('403');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#59616B] hover:bg-[#E6DDC4]/50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Pratinjau Halaman 403</span>
                    </button>
                    <div className="my-1 border-t border-[#D8D0BB]" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};
