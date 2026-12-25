import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Tags,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import type { AdminCategory, PaginationMeta } from '../../types/api';

/**
 * UI-16: manajemen kategori lowongan oleh Admin (FR-23; CAT-01…CAT-04) dengan
 * daftar berhalaman, tambah, ubah nama, dan hapus (kategori terpakai tidak
 * dapat dihapus, K-09).
 */
export function AdminCategoriesPage() {
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<AdminCategory | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.adminCategories
      .list({ page })
      .then((result) => {
        if (!active) return;
        setCategories(result.items);
        setMeta(result.meta);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setCategories([]);
        setMeta(null);
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat daftar kategori. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, reloadKey]);

  const reloadFromFirstPage = () => {
    if (page !== 1) {
      setPage(1);
    } else {
      setReloadKey((key) => key + 1);
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creating) return;

    setNotice('');
    setActionError('');

    const trimmed = newName.trim();
    if (trimmed === '') {
      setCreateError('Nama kategori wajib diisi.');
      return;
    }

    setCreating(true);
    setCreateError('');

    try {
      const created = await api.adminCategories.create({ name: trimmed });
      setNewName('');
      setNotice(`Kategori "${created.name}" berhasil ditambahkan.`);
      reloadFromFirstPage();
    } catch (caught: unknown) {
      setCreateError(
        caught instanceof ApiError
          ? (caught.fieldError('name') ?? caught.message)
          : 'Tidak dapat menambah kategori. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (category: AdminCategory) => {
    setNotice('');
    setActionError('');
    setEditError('');
    setEditName(category.name);
    setEditTarget(category);
  };

  const closeEdit = () => {
    if (saving) return;
    setEditTarget(null);
    setEditName('');
    setEditError('');
  };

  const handleRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editTarget === null || saving) return;

    const trimmed = editName.trim();
    if (trimmed === '') {
      setEditError('Nama kategori wajib diisi.');
      return;
    }

    if (trimmed === editTarget.name) {
      closeEdit();
      return;
    }

    setSaving(true);
    setEditError('');

    try {
      const updated = await api.adminCategories.update(editTarget.id, { name: trimmed });
      setEditTarget(null);
      setEditName('');
      setNotice(`Kategori "${updated.name}" berhasil diperbarui.`);
      reloadFromFirstPage();
    } catch (caught: unknown) {
      setEditError(
        caught instanceof ApiError
          ? (caught.fieldError('name') ?? caught.message)
          : 'Tidak dapat menyimpan perubahan kategori. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setSaving(false);
    }
  };

  const openDelete = (category: AdminCategory) => {
    setNotice('');
    setActionError('');
    setDeleteTarget(category);
  };

  const handleConfirmDelete = async () => {
    if (deleteTarget === null || deleting) return;

    const target = deleteTarget;
    setDeleting(true);
    setNotice('');
    setActionError('');

    try {
      await api.adminCategories.remove(target.id);
      setDeleteTarget(null);

      const remaining = categories.filter((item) => item.id !== target.id);
      setCategories(remaining);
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

      setNotice(`Kategori "${target.name}" berhasil dihapus.`);
    } catch (caught: unknown) {
      setDeleteTarget(null);
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : 'Tidak dapat menghapus kategori. Periksa koneksi lalu coba lagi.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
          Manajemen Kategori
        </p>
        <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
          <Tags className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
          Kategori Lowongan
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
          Tambah, ubah, dan hapus kategori lowongan. Kategori yang masih dipakai lowongan tidak
          dapat dihapus.
        </p>
      </div>

      <section className="rounded-xl border border-[#D8D0BB] bg-white p-4">
        <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label
              htmlFor="admin-category-new-name"
              className="mb-1 block text-xs font-semibold text-[#181D31]"
            >
              Nama Kategori Baru
            </label>
            <input
              id="admin-category-new-name"
              type="text"
              maxLength={100}
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value);
                setCreateError('');
              }}
              disabled={creating}
              placeholder="Contoh: Pengembangan Web"
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31] disabled:bg-slate-50"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {creating ? 'Menambah…' : 'Tambah Kategori'}
          </button>

          {meta && !loading && !loadError && (
            <p className="ml-auto text-sm text-[#59616B]">
              {meta.total > 0
                ? `Menampilkan ${meta.from ?? 0}–${meta.to ?? 0} dari ${meta.total} kategori`
                : 'Tidak ada kategori'}
            </p>
          )}
        </form>

        {createError && (
          <p role="alert" className="mt-2 text-xs font-medium text-rose-800">
            {createError}
          </p>
        )}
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

      {loading && <PageLoader label="Memuat daftar kategori…" />}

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

      {!loading && !loadError && categories.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <Tags className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">Belum Ada Kategori</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            Tambahkan kategori lowongan agar Company dapat mengelompokkan lowongan yang
            dipublikasikan.
          </p>
        </div>
      )}

      {!loading && !loadError && categories.length > 0 && (
        <>
          <div className="overflow-hidden rounded-xl border border-[#D8D0BB] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                    <th className="px-4 py-3.5">Nama Kategori</th>
                    <th className="px-4 py-3.5">Slug</th>
                    <th className="px-4 py-3.5">Pemakaian</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8D0BB]">
                  {categories.map((category) => {
                    const isUsed = category.jobs_count > 0;

                    return (
                      <tr key={category.id} className="align-top hover:bg-[#F0E9D2]/25">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#181D31]">{category.name}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">{category.slug}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              isUsed
                                ? 'border-[#678983]/40 bg-[#678983]/10 text-[#4F6E68]'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isUsed ? `${category.jobs_count} lowongan` : 'Belum dipakai'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(category)}
                              disabled={saving || deleting}
                              title="Ubah nama kategori"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0BB] bg-white px-3 py-1.5 text-xs font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Ubah
                            </button>

                            <button
                              type="button"
                              onClick={() => openDelete(category)}
                              disabled={isUsed || saving || deleting}
                              title={
                                isUsed
                                  ? 'Kategori yang masih dipakai lowongan tidak dapat dihapus.'
                                  : 'Hapus kategori'
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Hapus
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

      <Modal
        isOpen={editTarget !== null}
        onClose={closeEdit}
        title={`Ubah Kategori: ${editTarget?.name ?? ''}`}
        size="sm"
      >
        {editTarget && (
          <form onSubmit={handleRename} className="space-y-4">
            <div>
              <label
                htmlFor="admin-category-edit-name"
                className="mb-1 block text-xs font-semibold text-[#181D31]"
              >
                Nama Kategori
              </label>
              <input
                id="admin-category-edit-name"
                type="text"
                maxLength={100}
                value={editName}
                onChange={(event) => {
                  setEditName(event.target.value);
                  setEditError('');
                }}
                disabled={saving}
                className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31] disabled:bg-slate-50"
              />
              <p className="mt-1 text-[11px] text-[#59616B]">
                Slug diperbarui otomatis dari nama baru. Maksimal 100 karakter.
              </p>
            </div>

            {editError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{editError}</span>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#D8D0BB] pt-4">
              <button
                type="button"
                onClick={closeEdit}
                disabled={saving}
                className="rounded-lg border border-[#D8D0BB] bg-white px-4 py-2 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#4F6E68] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#3F5A55] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {deleteTarget !== null && (
        <ConfirmDialog
          title="Hapus Kategori?"
          description={`Hapus kategori "${deleteTarget.name}"? Tindakan ini tidak dapat dibatalkan.`}
          confirmLabel="Hapus Kategori"
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        />
      )}
    </div>
  );
}
