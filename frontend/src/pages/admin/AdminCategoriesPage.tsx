import React, { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { Category, Job } from '../../types/interntrack';
import { slugifyCategory } from '../../utils/businessRules';
import { ConfirmModal, Modal } from '../../components/ui/Modal';

interface AdminCategoriesPageProps {
  categories: Category[];
  jobs: Job[];
  onSaveCategory: (name: string, slug: string, existingId?: string) => void;
  onDeleteCategory: (categoryId: string) => void;
}

export const AdminCategoriesPage: React.FC<AdminCategoriesPageProps> = ({
  categories,
  jobs,
  onSaveCategory,
  onDeleteCategory,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama kategori wajib diisi.');
      return;
    }
    const finalSlug = slug.trim() || slugifyCategory(name);
    onSaveCategory(name.trim(), finalSlug, editing?.id);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D8D0BB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Manajemen Kategori Magang
          </h2>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Kategori yang masih digunakan oleh lowongan aktif maupun arsip tidak dapat dihapus (BR-19).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C] shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-xl border border-[#D8D0BB] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                <th className="px-5 py-3.5">Nama Kategori</th>
                <th className="px-5 py-3.5">Slug</th>
                <th className="px-5 py-3.5 text-right">Lowongan Terkait</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D0BB]">
              {categories.map((cat) => {
                const jobCount = jobs.filter(
                  (j) => j.categoryId === cat.id
                ).length;
                const inUse = jobCount > 0;

                return (
                  <tr key={cat.id} className="hover:bg-[#F0E9D2]/25">
                    <td className="px-5 py-3.5 font-semibold text-[#181D31]">
                      {cat.name}
                    </td>
                    <td className="font-mono-tabular px-5 py-3.5 text-xs text-[#59616B]">
                      {cat.slug}
                    </td>
                    <td className="font-mono-tabular px-5 py-3.5 text-right text-xs font-semibold text-[#181D31]">
                      {jobCount}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8D0BB] px-2.5 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={inUse}
                          onClick={() => setDeleteTarget(cat)}
                          title={
                            inUse
                              ? `Tidak dapat dihapus karena masih digunakan oleh ${jobCount} lowongan.`
                              : 'Hapus kategori'
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{inUse ? 'Digunakan' : 'Hapus'}</span>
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
        {categories.map((cat) => {
          const jobCount = jobs.filter((j) => j.categoryId === cat.id).length;
          const inUse = jobCount > 0;
          return (
            <div
              key={cat.id}
              className="rounded-xl border border-[#D8D0BB] bg-white p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#181D31]">
                    {cat.name}
                  </p>
                  <p className="font-mono-tabular truncate text-xs text-[#59616B]">
                    {cat.slug}
                  </p>
                </div>
                <span className="font-mono-tabular rounded-md border border-[#D8D0BB] bg-[#F0E9D2]/50 px-2 py-0.5 text-xs font-semibold text-[#181D31] shrink-0">
                  {jobCount} lowongan
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D8D0BB] px-3 py-2 text-xs font-semibold text-[#181D31]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={inUse}
                  onClick={() => setDeleteTarget(cat)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{inUse ? 'Digunakan' : 'Hapus'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kategori' : 'Tambah Kategori Baru'}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#181D31]">
              Nama Kategori <span className="text-rose-700">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                const val = e.target.value;
                setName(val);
                if (!editing) setSlug(slugifyCategory(val));
                setError('');
              }}
              placeholder="Contoh: Keamanan Siber"
              className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#181D31]">
              Slug URL
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(slugifyCategory(e.target.value))}
              placeholder="keamanan-siber"
              className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>
          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#D8D0BB] px-4 py-2 text-xs font-semibold text-[#181D31]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white"
            >
              Simpan Kategori
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteCategory(deleteTarget.id);
        }}
        title="Hapus Kategori?"
        message={`Kategori "${deleteTarget?.name}" tidak memiliki lowongan terkait dan akan dihapus. Lanjutkan?`}
        confirmLabel="Ya, Hapus"
        variant="danger"
      />
    </div>
  );
};
