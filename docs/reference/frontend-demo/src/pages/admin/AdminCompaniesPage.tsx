import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Globe,
  Mail,
  MapPin,
  Phone,
  XCircle,
} from 'lucide-react';
import { Company } from '../../types/interntrack';
import { formatDateTimeID } from '../../utils/businessRules';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface AdminCompaniesPageProps {
  companies: Company[];
  onApproveCompany: (companyId: string) => void;
  onRejectCompany: (companyId: string, reason: string) => void;
}

export const AdminCompaniesPage: React.FC<AdminCompaniesPageProps> = ({
  companies,
  onApproveCompany,
  onRejectCompany,
}) => {
  const [tab, setTab] = useState<'pending_queue' | 'all'>('pending_queue');
  const [reviewTarget, setReviewTarget] = useState<Company | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  // SRS UI-15: Only companies that have submitted their profiles for review should be presented in the pending review queue
  const pendingQueue = companies.filter(
    (c) => c.verificationStatus === 'Pending' && c.submittedForReview
  );
  const displayed = tab === 'pending_queue' ? pendingQueue : companies;

  const handleReject = () => {
    if (!reviewTarget) return;
    if (rejectReason.trim().length < 10) {
      setRejectError('Alasan penolakan wajib diisi minimal 10 karakter.');
      return;
    }
    onRejectCompany(reviewTarget.id, rejectReason.trim());
    setReviewTarget(null);
    setRejectReason('');
    setRejectError('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#D8D0BB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Verifikasi Perusahaan Mitra
          </h2>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Antrean tinjauan hanya menampilkan perusahaan yang telah melengkapi dan mengajukan profilnya. Penolakan wajib disertai alasan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E6DDC4]/60 p-1 sm:shrink-0">
          <button
            type="button"
            onClick={() => setTab('pending_queue')}
            className={`flex-1 rounded-md px-3 py-1.5 text-center text-xs font-semibold transition-colors sm:flex-none ${
              tab === 'pending_queue'
                ? 'bg-white text-[#181D31] shadow-sm'
                : 'text-[#59616B] hover:text-[#181D31]'
            }`}
          >
            Antrean Tinjauan ({pendingQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`flex-1 rounded-md px-3 py-1.5 text-center text-xs font-semibold transition-colors sm:flex-none ${
              tab === 'all'
                ? 'bg-white text-[#181D31] shadow-sm'
                : 'text-[#59616B] hover:text-[#181D31]'
            }`}
          >
            Semua Perusahaan ({companies.length})
          </button>
        </div>
      </div>

      {displayed.length === 0 ? (
        <EmptyState
          title="Antrean verifikasi kosong"
          description="Tidak ada perusahaan yang sedang menunggu peninjauan verifikasi saat ini."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {displayed.map((comp) => (
            <div
              key={comp.id}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-[#D8D0BB] bg-white p-4 space-y-4 sm:p-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#181D31] text-sm font-bold text-[#F0E9D2]">
                      {comp.logoInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-base font-bold text-[#181D31]">
                        {comp.name}
                      </h3>
                      <p className="font-mono-tabular mt-0.5 text-xs text-[#59616B]">
                        Diajukan:{' '}
                        {comp.submittedAt
                          ? formatDateTimeID(comp.submittedAt)
                          : 'Belum diajukan'}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={comp.verificationStatus} />
                </div>

                <p className="mt-3 break-words text-xs leading-relaxed text-[#59616B]">
                  {comp.description}
                </p>

                <div className="mt-3 space-y-1.5 border-t border-[#D8D0BB] pt-3 text-xs text-[#59616B]">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span className="break-words">{comp.address}</span>
                  </p>
                  <p className="flex items-center gap-2 min-w-0">
                    <Globe className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate font-medium text-[#4F6E68]">
                      {comp.website}
                    </span>
                  </p>
                  <p className="flex items-center gap-2 min-w-0">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono-tabular truncate text-[#181D31]">
                      {comp.whatsappNumber || 'Belum diisi'}
                    </span>
                  </p>
                  <p className="flex items-center gap-2 min-w-0">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate text-[#181D31]">
                      {comp.contactEmail || 'Belum diisi'}
                    </span>
                  </p>
                </div>

                {comp.verificationStatus === 'Rejected' && comp.rejectionReason && (
                  <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                    <strong>Alasan Penolakan:</strong> {comp.rejectionReason}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#D8D0BB] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setReviewTarget(comp);
                    setRejectReason(comp.rejectionReason ?? '');
                    setRejectError('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#181D31]/90"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Tinjau Perusahaan</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review & Decision Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Tinjauan Verifikasi: ${reviewTarget?.name ?? ''}`}
        size="md"
      >
        {reviewTarget && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#181D31]">
                  Status Saat Ini
                </span>
                <StatusBadge status={reviewTarget.verificationStatus} />
              </div>
              <p className="text-[#59616B]">{reviewTarget.description}</p>
              <p className="text-[#181D31]">
                <strong>Alamat:</strong> {reviewTarget.address}
              </p>
              <p className="text-[#181D31]">
                <strong>Website:</strong> {reviewTarget.website}
              </p>
              <p className="text-[#181D31]">
                <strong>WhatsApp Bisnis:</strong>{' '}
                {reviewTarget.whatsappNumber || '-'}
              </p>
              <p className="text-[#181D31]">
                <strong>Gmail Resmi:</strong> {reviewTarget.contactEmail || '-'}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Alasan Penolakan (Wajib diisi jika memilih Tolak)
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  setRejectError('');
                }}
                placeholder="Jelaskan kekurangan dokumen atau alamat yang perlu diperbaiki perusahaan..."
                className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>

            {rejectError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{rejectError}</span>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#D8D0BB] pt-4">
              <button
                type="button"
                onClick={handleReject}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onApproveCompany(reviewTarget.id);
                  setReviewTarget(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve Perusahaan</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
