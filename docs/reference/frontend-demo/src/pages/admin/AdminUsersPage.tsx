import React, { useMemo, useState } from 'react';
import { Eye, Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { StudentProfile, User } from '../../types/interntrack';
import { formatDateID } from '../../utils/businessRules';
import { ConfirmModal, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminUsersPageProps {
  currentAdminId: string;
  users: User[];
  studentProfiles: StudentProfile[];
  onToggleActive: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
}

export const AdminUsersPage: React.FC<AdminUsersPageProps> = ({
  currentAdminId,
  users,
  studentProfiles,
  onToggleActive,
  onDeleteUser,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [viewUser, setViewUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const filtered = useMemo(() => {
    return users
      .filter((u) => {
        const matchesSearch =
          u.name.toLowerCase().includes(search.trim().toLowerCase()) ||
          u.email.toLowerCase().includes(search.trim().toLowerCase());
        const matchesRole = roleFilter === 'all' || u.role === roleFilter;
        return matchesSearch && matchesRole;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [users, search, roleFilter]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Manajemen Pengguna Platform
          </h2>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Kelola akun Student, Company, dan akun Administrator yang dibuat melalui database seeder.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#59616B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau email pengguna..."
              className="w-full rounded-lg border border-[#D8D0BB] py-2 pr-3 pl-9 text-sm text-[#181D31]"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
          >
            <option value="all">Semua Peran</option>
            <option value="student">Student</option>
            <option value="company">Company</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-xl border border-[#D8D0BB] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                <th className="px-4 py-3.5">Nama</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Peran</th>
                <th className="px-4 py-3.5">Tanggal Daftar</th>
                <th className="px-4 py-3.5">Status Akun</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D0BB]">
              {filtered.map((user) => {
                const isSelf = user.id === currentAdminId;
                return (
                  <tr key={user.id} className="hover:bg-[#F0E9D2]/25">
                    <td className="px-4 py-3.5 font-semibold text-[#181D31]">
                      {user.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#59616B]">
                      {user.email}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium capitalize text-[#181D31]">
                      {user.role}
                    </td>
                    <td className="font-mono-tabular px-4 py-3.5 text-xs text-[#59616B]">
                      {formatDateID(user.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        status={user.isActive ? 'Active' : 'Inactive'}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewUser(user)}
                          title="Lihat detail pengguna"
                          className="rounded-md border border-[#D8D0BB] p-1.5 text-[#181D31] hover:bg-[#E6DDC4]/50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => onToggleActive(user.id)}
                          title={
                            isSelf
                              ? 'Tidak dapat menonaktifkan akun sendiri'
                              : user.isActive
                              ? 'Nonaktifkan akun'
                              : 'Aktifkan akun'
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8D0BB] px-2.5 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {user.isActive ? (
                            <>
                              <UserX className="h-3.5 w-3.5 text-amber-700" />
                              <span>Nonaktifkan</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
                              <span>Aktifkan</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || user.role === 'admin'}
                          onClick={() => setDeleteTarget(user)}
                          title={
                            isSelf || user.role === 'admin'
                              ? 'Akun Admin seeder tidak dapat dihapus'
                              : 'Hapus pengguna'
                          }
                          className="rounded-md border border-rose-200 bg-rose-50 p-1.5 text-rose-800 hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.map((user) => {
          const isSelf = user.id === currentAdminId;
          return (
            <div
              key={user.id}
              className="rounded-xl border border-[#D8D0BB] bg-white p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#181D31]">{user.name}</p>
                  <p className="text-xs text-[#59616B]">
                    {user.email} · <span className="capitalize">{user.role}</span>
                  </p>
                </div>
                <StatusBadge status={user.isActive ? 'Active' : 'Inactive'} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setViewUser(user)}
                  className="rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31]"
                >
                  Detail
                </button>
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => onToggleActive(user.id)}
                  className="rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31] disabled:opacity-40"
                >
                  {user.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* View User Modal */}
      <Modal
        isOpen={Boolean(viewUser)}
        onClose={() => setViewUser(null)}
        title="Detail Pengguna"
        size="sm"
      >
        {viewUser && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#181D31]">
                {viewUser.name}
              </span>
              <StatusBadge
                status={viewUser.isActive ? 'Active' : 'Inactive'}
              />
            </div>
            <p className="text-[#59616B]">
              Email: <span className="text-[#181D31]">{viewUser.email}</span>
            </p>
            <p className="text-[#59616B]">
              Peran:{' '}
              <span className="capitalize font-semibold text-[#181D31]">
                {viewUser.role}
              </span>
            </p>
            <p className="text-[#59616B]">
              Tanggal Daftar:{' '}
              <span className="font-mono-tabular text-[#181D31]">
                {formatDateID(viewUser.createdAt)}
              </span>
            </p>

            {viewUser.role === 'student' &&
              (() => {
                const sp = studentProfiles.find(
                  (p) => p.userId === viewUser.id
                );
                if (!sp) return null;
                return (
                  <div className="border-t border-[#D8D0BB] pt-3 space-y-1">
                    <p className="font-semibold text-[#181D31]">
                      Ringkasan Pendidikan
                    </p>
                    <p className="text-[#59616B]">
                      {sp.educationLevel || '-'} · {sp.institution || '-'} ·{' '}
                      {sp.major || '-'}
                    </p>
                  </div>
                );
              })()}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteUser(deleteTarget.id);
        }}
        title="Hapus Akun Pengguna?"
        message={`Anda yakin ingin menghapus akun "${deleteTarget?.name}" secara permanen?`}
        confirmLabel="Ya, Hapus Pengguna"
        variant="danger"
      />
    </div>
  );
};
