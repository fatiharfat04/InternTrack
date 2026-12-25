import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageLoader } from '../../components/ui/PageLoader';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError, api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import {
  ROLE_LABEL,
  type AdminUser,
  type PaginationMeta,
  type UserRole,
} from '../../types/api';

type RoleFilter = '' | UserRole;

interface AppliedFilters {
  q: string;
  role: RoleFilter;
}

const EMPTY_FILTERS: AppliedFilters = { q: '', role: '' };

const STATUS_BADGE_CLASS = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  inactive: 'border-slate-200 bg-slate-100 text-slate-700',
} as const;

/**
 * UI-14: manajemen pengguna oleh Admin (FR-21; ADU-01…ADU-03) dengan
 * pencarian nama/email, filter peran, paginasi 10 per halaman, serta aksi
 * aktifkan/nonaktifkan dan hapus akun.
 */
export function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [searchInput, setSearchInput] = useState('');
  const [roleInput, setRoleInput] = useState<RoleFilter>('');
  const [filters, setFilters] = useState<AppliedFilters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState<{ id: number; action: 'status' | 'delete' } | null>(null);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.adminUsers
      .list({
        q: filters.q,
        role: filters.role === '' ? undefined : filters.role,
        page,
      })
      .then((result) => {
        if (!active) return;
        setUsers(result.items);
        setMeta(result.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setUsers([]);
        setMeta(null);
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat daftar pengguna. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters.q, filters.role, page, reloadKey]);

  const hasActiveFilters = filters.q !== '' || filters.role !== '';

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice('');
    setActionError('');
    setFilters({ q: searchInput.trim(), role: roleInput });
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput('');
    setRoleInput('');
    setFilters(EMPTY_FILTERS);
    setPage(1);
    setNotice('');
    setActionError('');
  };

  const handleToggleStatus = async (user: AdminUser) => {
    setBusy({ id: user.id, action: 'status' });
    setActionError('');
    setNotice('');

    try {
      const updated = await api.adminUsers.updateStatus(user.id, !user.is_active);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setNotice(
        `Akun "${updated.name}" berhasil ${updated.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
    } catch (caught: unknown) {
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat mengubah status pengguna. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (userToDelete === null) return;

    const target = userToDelete;
    setBusy({ id: target.id, action: 'delete' });
    setActionError('');
    setNotice('');

    try {
      await api.adminUsers.remove(target.id);
      setUserToDelete(null);

      const remaining = users.filter((item) => item.id !== target.id);
      setUsers(remaining);
      setMeta((current) => {
        if (current === null) return current;

        const total = Math.max(0, current.total - 1);

        return {
          ...current,
          total,
          from: total === 0 ? null : current.from,
          to: total === 0 ? null : Math.min(current.to ?? total, total),
          last_page: Math.max(1, Math.ceil(total / current.per_page)),
        };
      });
      if (remaining.length === 0 && page > 1) setPage(page - 1);

      setNotice(`Akun "${target.name}" berhasil dihapus.`);
    } catch (caught: unknown) {
      setUserToDelete(null);
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat menghapus pengguna. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
          Manajemen Pengguna
        </p>
        <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <Users className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          Pengguna
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
          Lihat seluruh akun Student, Company, dan Admin, aktifkan atau nonaktifkan akses, serta
          hapus akun yang tidak memiliki lowongan atau lamaran.
        </p>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-4">
        <form onSubmit={handleSearch} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label
              htmlFor="admin-user-search"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Cari Pengguna
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#59616B]"
                aria-hidden="true"
              />
              <input
                id="admin-user-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama atau email…"
                className="w-full rounded-lg border border-[#D8D0BB] bg-white py-2 pr-3 pl-9 text-sm text-[#181D31]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-user-role"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Filter Peran
            </label>
            <select
              id="admin-user-role"
              value={roleInput}
              onChange={(event) => setRoleInput(event.target.value as RoleFilter)}
              className="w-44 rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="">Semua Peran</option>
              <option value="student">Student</option>
              <option value="company">Company</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
          >
            Cari
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
          >
            Reset
          </button>

          {meta && !loading && !loadError && (
            <p className="ml-auto text-sm text-[#59616B]">
              {meta.total > 0
                ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} pengguna`
                : 'Tidak ada pengguna'}
            </p>
          )}
        </form>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {loading && <PageLoader label="Memuat daftar pengguna…" />}

      {!loading && loadError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <div className="flex items-start gap-2 text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p role="alert" className="text-sm font-medium">
              {loadError}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55]"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !loadError && users.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <Users className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">
            {hasActiveFilters ? 'Tidak Ada Pengguna yang Cocok' : 'Belum Ada Pengguna'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            {hasActiveFilters
              ? 'Tidak ada pengguna yang sesuai dengan pencarian atau filter peran tersebut. Ubah kata kunci atau reset filter.'
              : 'Akun Student dan Company yang mendaftar akan muncul di halaman ini.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
            >
              Reset Filter
            </button>
          )}
        </div>
      )}

      {!loading && !loadError && users.length > 0 && (
        <>
          <div className="overflow-hidden rounded-xl border border-[#D8D0BB] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                    <th className="px-4 py-3.5">Nama</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Peran</th>
                    <th className="px-4 py-3.5">Terdaftar</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8D0BB]">
                  {users.map((user) => {
                    const isSelf = currentUser !== null && currentUser.id === user.id;
                    const rowBusy = busy !== null && busy.id === user.id ? busy.action : null;
                    const actionsDisabled = busy !== null;

                    return (
                      <tr key={user.id} className="align-top hover:bg-[#F0E9D2]/25">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#181D31]">{user.name}</p>
                          {isSelf && (
                            <p className="mt-0.5 text-[11px] font-medium text-[#59616B]">
                              Akun Anda
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">{user.email}</td>
                        <td className="px-4 py-3.5 text-xs font-medium text-[#181D31]">
                          {ROLE_LABEL[user.role]}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">
                          {formatDate(user.created_at)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              user.is_active
                                ? STATUS_BADGE_CLASS.active
                                : STATUS_BADGE_CLASS.inactive
                            }`}
                          >
                            {user.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(user)}
                              disabled={isSelf || actionsDisabled}
                              title={
                                isSelf
                                  ? 'Akun Anda sendiri tidak dapat dinonaktifkan.'
                                  : user.is_active
                                    ? 'Nonaktifkan akses pengguna'
                                    : 'Aktifkan kembali akses pengguna'
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3 py-1.5 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {user.is_active ? (
                                <UserX className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                              ) : (
                                <UserCheck
                                  className="h-3.5 w-3.5 text-emerald-700"
                                  aria-hidden="true"
                                />
                              )}
                              {rowBusy === 'status'
                                ? user.is_active
                                  ? 'Menonaktifkan…'
                                  : 'Mengaktifkan…'
                                : user.is_active
                                  ? 'Nonaktifkan'
                                  : 'Aktifkan'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setNotice('');
                                setActionError('');
                                setUserToDelete(user);
                              }}
                              disabled={isSelf || actionsDisabled}
                              title={
                                isSelf
                                  ? 'Akun Anda sendiri tidak dapat dihapus.'
                                  : 'Hapus pengguna'
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {rowBusy === 'delete' ? 'Menghapus…' : 'Hapus'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || meta.current_page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Sebelumnya
              </button>
              <span className="text-sm text-[#59616B]">
                Halaman {meta.current_page} dari {meta.last_page}
              </span>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
                disabled={loading || meta.current_page >= meta.last_page}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] bg-white px-3.5 py-2 text-sm font-medium text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}

      {userToDelete !== null && (
        <ConfirmDialog
          title="Hapus Pengguna?"
          description={`Hapus akun "${userToDelete.name}" (${userToDelete.email}) secara permanen? Tindakan ini tidak dapat dibatalkan.`}
          confirmLabel="Hapus Pengguna"
          busy={busy !== null && busy.id === userToDelete.id && busy.action === 'delete'}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            if (busy === null) setUserToDelete(null);
          }}
        />
      )}
    </div>
  );
}
