import React from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { AppRoute, Notification, User } from '../../types/interntrack';
import { formatDateTimeID } from '../../utils/businessRules';
import { EmptyState } from '../../components/ui/EmptyState';

interface NotificationsPageProps {
  currentUser: User;
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  currentUser,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}) => {
  const userNotifs = notifications
    .filter((n) => n.userId === currentUser.id)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const unreadCount = userNotifs.filter((n) => !n.isRead).length;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8D0BB] bg-white p-5">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Notifikasi In-App
          </h2>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Pemberitahuan otomatis di dalam aplikasi untuk perubahan status lamaran dan penjadwalan wawancara (tanpa email eksternal).
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
          >
            <CheckCheck className="h-4 w-4 text-[#4F6E68]" />
            <span>Tandai Semua Sudah Dibaca ({unreadCount})</span>
          </button>
        )}
      </div>

      {userNotifs.length === 0 ? (
        <EmptyState
          title="Belum ada notifikasi"
          description="Notifikasi in-app akan muncul secara otomatis saat ada pembaruan status lamaran atau jadwal wawancara baru."
        />
      ) : (
        <div className="space-y-3">
          {userNotifs.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-4 transition-colors ${
                n.isRead
                  ? 'border-[#D8D0BB] bg-white'
                  : 'border-[#678983] bg-[#FFFFFF]'
              }`}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      n.isRead
                        ? 'bg-[#E6DDC4]/60 text-[#59616B]'
                        : 'bg-[#678983]/15 text-[#4F6E68]'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#181D31]">
                        {n.title}
                      </h3>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                          n.isRead
                            ? 'border-slate-200 bg-slate-50 text-slate-600'
                            : 'border-[#678983]/40 bg-[#678983]/15 text-[#395550]'
                        }`}
                      >
                        {n.isRead ? 'Sudah Dibaca' : 'Belum Dibaca'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[#59616B]">
                      {n.description}
                    </p>
                    <p className="font-mono-tabular mt-2 text-xs text-[#59616B]">
                      {formatDateTimeID(n.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
                    >
                      <Check className="h-3.5 w-3.5 text-[#4F6E68]" />
                      <span>Tandai Dibaca</span>
                    </button>
                  )}
                  {n.targetRoute && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.isRead) onMarkRead(n.id);
                        onNavigate(n.targetRoute!);
                      }}
                      className="rounded-lg bg-[#181D31] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#181D31]/90"
                    >
                      Buka
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
