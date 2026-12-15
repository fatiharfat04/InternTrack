import React, { useMemo, useState } from 'react';
import { Eye, FileText, Undo2 } from 'lucide-react';
import {
  AppRoute,
  Application,
  ApplicationStatus,
  ApplicationStatusHistory,
  Company,
  Job,
  User,
} from '../../types/interntrack';
import { formatDateID, isFinalStatus } from '../../utils/businessRules';
import { ApplicationTimeline } from '../../components/ui/ApplicationTimeline';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmModal, Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface MyApplicationsPageProps {
  currentUser: User;
  applications: Application[];
  histories: ApplicationStatusHistory[];
  jobs: Job[];
  companies: Company[];
  onWithdrawApplication: (applicationId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const MyApplicationsPage: React.FC<MyApplicationsPageProps> = ({
  currentUser,
  applications,
  histories,
  jobs,
  companies,
  onWithdrawApplication,
  onNavigate,
}) => {
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(
    null
  );
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>(
    'all'
  );

  // BR-11: Student can only access their own applications
  const myApps = useMemo(
    () =>
      applications
        .filter((a) => a.studentUserId === currentUser.id)
        .sort(
          (a, b) =>
            new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
        ),
    [applications, currentUser.id]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<ApplicationStatus, number> = {
      Submitted: 0,
      Reviewing: 0,
      Shortlisted: 0,
      Interview: 0,
      Accepted: 0,
      Rejected: 0,
      Withdrawn: 0,
    };
    myApps.forEach((a) => {
      counts[a.status] += 1;
    });
    return counts;
  }, [myApps]);

  const filteredApps = useMemo(() => {
    if (statusFilter === 'all') return myApps;
    return myApps.filter((a) => a.status === statusFilter);
  }, [myApps, statusFilter]);

  if (myApps.length === 0) {
    return (
      <EmptyState
        title="Belum ada lamaran dikirim"
        description="Anda belum mengajukan lamaran ke lowongan magang manapun. Jelajahi lowongan aktif untuk memulai."
        action={
          <button
            type="button"
            onClick={() => onNavigate('public-jobs')}
            className="rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white hover:bg-[#52716C]"
          >
            Jelajahi Lowongan
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-[#D8D0BB] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Riwayat & Pelacakan Lamaran Saya
          </h2>
          <p className="mt-1 text-xs text-[#59616B]">
            Setiap perubahan status lamaran tercatat pada lini masa. Anda dapat membatalkan lamaran selama belum mencapai status final (Accepted, Rejected, atau Withdrawn).
          </p>
        </div>

        <div className="w-full shrink-0 sm:w-56">
          <label
            htmlFor="student-app-status-filter"
            className="mb-1 block text-xs font-semibold text-[#181D31]"
          >
            Filter Status
          </label>
          <select
            id="student-app-status-filter"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | ApplicationStatus)
            }
            className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 px-3 py-2 text-sm text-[#181D31]"
          >
            <option value="all">Semua Status ({myApps.length})</option>
            <option value="Submitted">
              Submitted ({statusCounts.Submitted})
            </option>
            <option value="Reviewing">
              Reviewing ({statusCounts.Reviewing})
            </option>
            <option value="Shortlisted">
              Shortlisted ({statusCounts.Shortlisted})
            </option>
            <option value="Interview">
              Interview ({statusCounts.Interview})
            </option>
            <option value="Accepted">Accepted ({statusCounts.Accepted})</option>
            <option value="Rejected">Rejected ({statusCounts.Rejected})</option>
            <option value="Withdrawn">
              Withdrawn ({statusCounts.Withdrawn})
            </option>
          </select>
        </div>
      </div>

      {filteredApps.length === 0 ? (
        <EmptyState
          title={`Tidak ada lamaran berstatus ${statusFilter}`}
          description="Belum ada lamaran Anda yang berada pada tahap status ini."
          action={
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="rounded-lg bg-[#181D31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#181D31]/90"
            >
              Tampilkan Semua Lamaran
            </button>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-[#D8D0BB] bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                    <th className="px-5 py-3.5">Posisi Magang</th>
                    <th className="px-5 py-3.5">Perusahaan</th>
                    <th className="px-5 py-3.5">Tanggal Lamar</th>
                    <th className="px-5 py-3.5">Status Saat Ini</th>
                    <th className="px-5 py-3.5">Terakhir Diperbarui</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8D0BB]">
                  {filteredApps.map((app) => {
                const job = jobs.find((j) => j.id === app.jobId);
                const comp = companies.find((c) => c.id === job?.companyId);
                const canWithdraw = !isFinalStatus(app.status);

                return (
                  <tr key={app.id} className="hover:bg-[#F0E9D2]/25">
                    <td className="px-5 py-3.5 font-semibold text-[#181D31]">
                      {job?.title ?? '-'}
                    </td>
                    <td className="px-5 py-3.5 text-[#59616B]">
                      {comp?.name ?? '-'}
                    </td>
                    <td className="font-mono-tabular px-5 py-3.5 text-xs text-[#59616B]">
                      {formatDateID(app.appliedAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="font-mono-tabular px-5 py-3.5 text-xs text-[#59616B]">
                      {formatDateID(app.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Detail</span>
                        </button>
                        {canWithdraw && (
                          <button
                            type="button"
                            onClick={() => setWithdrawTarget(app)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                          >
                            <Undo2 className="h-3.5 w-3.5" />
                            <span>Batalkan</span>
                          </button>
                        )}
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
        {filteredApps.map((app) => {
          const job = jobs.find((j) => j.id === app.jobId);
          const comp = companies.find((c) => c.id === job?.companyId);
          const canWithdraw = !isFinalStatus(app.status);

          return (
            <div
              key={app.id}
              className="rounded-xl border border-[#D8D0BB] bg-white p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#181D31]">{job?.title}</p>
                  <p className="text-xs text-[#59616B]">{comp?.name}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>
              <div className="flex items-center justify-between text-xs text-[#59616B]">
                <span>Dilamar: {formatDateID(app.appliedAt)}</span>
                <span>Update: {formatDateID(app.updatedAt)}</span>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedApp(app)}
                  className="flex-1 rounded-lg border border-[#D8D0BB] py-2 text-xs font-semibold text-[#181D31]"
                >
                  Lihat Detail & Lini Masa
                </button>
                {canWithdraw && (
                  <button
                    type="button"
                    onClick={() => setWithdrawTarget(app)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
                  >
                    Batalkan
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}

      {/* Detail & Timeline Modal */}
      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title="Detail Lamaran & Lini Masa Status"
        subtitle={
          selectedApp
            ? `${jobs.find((j) => j.id === selectedApp.jobId)?.title ?? ''} — ${
                companies.find(
                  (c) =>
                    c.id ===
                    jobs.find((j) => j.id === selectedApp.jobId)?.companyId
                )?.name ?? ''
              }`
            : ''
        }
        size="lg"
      >
        {selectedApp && (
          <div className="space-y-6">
            <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#181D31]">
                  Berkas Terlampir
                </span>
                <StatusBadge status={selectedApp.status} />
              </div>
              <p className="flex items-center gap-2 text-xs text-[#181D31]">
                <FileText className="h-4 w-4 text-[#4F6E68]" />
                <span className="font-medium">{selectedApp.cvFilename}</span>
                <span className="text-[#59616B]">({selectedApp.cvSizeLabel})</span>
              </p>
              {selectedApp.portfolioUrl && (
                <p className="text-xs text-[#59616B]">
                  Portofolio:{' '}
                  <span className="font-medium text-[#4F6E68]">
                    {selectedApp.portfolioUrl}
                  </span>
                </p>
              )}
              <p className="text-xs leading-relaxed text-[#59616B] pt-1">
                <strong className="text-[#181D31]">Surat Pengantar:</strong>{' '}
                {selectedApp.coverLetter}
              </p>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-bold text-[#181D31]">
                Riwayat Perubahan Status
              </h3>
              <ApplicationTimeline
                histories={histories.filter(
                  (h) => h.applicationId === selectedApp.id
                )}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Withdraw Confirmation */}
      <ConfirmModal
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={() => {
          if (withdrawTarget) onWithdrawApplication(withdrawTarget.id);
        }}
        title="Batalkan Lamaran Magang?"
        message="Apakah Anda yakin ingin menarik lamaran ini? Status akan berubah menjadi Withdrawn dan keputusan ini bersifat final."
        confirmLabel="Ya, Batalkan Lamaran"
        variant="danger"
      />
    </div>
  );
};
