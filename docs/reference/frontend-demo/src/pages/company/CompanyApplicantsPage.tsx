import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Download,
  Eye,
  FileText,
  Lock,
  Search,
} from 'lucide-react';
import {
  Application,
  ApplicationStatus,
  ApplicationStatusHistory,
  Company,
  Interview,
  Job,
  StudentProfile,
  User,
} from '../../types/interntrack';
import {
  canScheduleInterview,
  formatDateID,
  getAllowedNextStatuses,
  isFinalStatus,
} from '../../utils/businessRules';
import { ApplicationTimeline } from '../../components/ui/ApplicationTimeline';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface CompanyApplicantsPageProps {
  company: Company;
  jobs: Job[];
  applications: Application[];
  histories: ApplicationStatusHistory[];
  interviews: Interview[];
  users: User[];
  studentProfiles: StudentProfile[];
  onUpdateApplicationStatus: (
    applicationId: string,
    nextStatus: ApplicationStatus,
    note: string
  ) => void;
  onScheduleInterview: (payload: {
    applicationId: string;
    date: string;
    time: string;
    locationOrLink: string;
    notes: string;
  }) => void;
  onShowToast: (title: string, description?: string) => void;
}

export const CompanyApplicantsPage: React.FC<CompanyApplicantsPageProps> = ({
  company,
  jobs,
  applications,
  histories,
  interviews,
  users,
  studentProfiles,
  onUpdateApplicationStatus,
  onScheduleInterview,
  onShowToast,
}) => {
  // BR-10: Company can only access applications for its own listings
  const companyJobs = jobs.filter((j) => j.companyId === company.id);
  const companyJobIds = new Set(companyJobs.map((j) => j.id));
  const companyApps = useMemo(
    () =>
      applications
        .filter((a) => companyJobIds.has(a.jobId))
        .sort(
          (a, b) =>
            new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
        ),
    [applications, companyJobIds]
  );

  const [jobFilter, setJobFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [cvPreviewApp, setCvPreviewApp] = useState<Application | null>(null);

  // Status transition confirmation state
  const [pendingTransition, setPendingTransition] = useState<{
    applicationId: string;
    nextStatus: ApplicationStatus;
  } | null>(null);
  const [transitionNote, setTransitionNote] = useState('');

  // Interview scheduling form state
  const [interviewModalAppId, setInterviewModalAppId] = useState<string | null>(
    null
  );
  const [interviewForm, setInterviewForm] = useState({
    date: '2026-12-18',
    time: '10:00',
    locationOrLink: '',
    notes: '',
  });
  const [interviewError, setInterviewError] = useState('');

  const filteredApps = useMemo(() => {
    return companyApps.filter((app) => {
      const student = users.find((u) => u.id === app.studentUserId);
      const matchesJob = jobFilter === 'all' || app.jobId === jobFilter;
      const matchesStatus =
        statusFilter === 'all' || app.status === statusFilter;
      const matchesDate =
        !dateFilter || app.appliedAt.slice(0, 10) === dateFilter;
      const matchesSearch = (student?.name ?? '')
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase());
      return matchesJob && matchesStatus && matchesDate && matchesSearch;
    });
  }, [companyApps, users, jobFilter, statusFilter, dateFilter, searchQuery]);

  const selectedApp = selectedAppId
    ? companyApps.find((a) => a.id === selectedAppId) ?? null
    : null;

  const handleConfirmTransition = () => {
    if (!pendingTransition) return;
    onUpdateApplicationStatus(
      pendingTransition.applicationId,
      pendingTransition.nextStatus,
      transitionNote.trim()
    );
    setPendingTransition(null);
    setTransitionNote('');
  };

  const handleInterviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewModalAppId) return;
    if (
      !interviewForm.date ||
      !interviewForm.time ||
      !interviewForm.locationOrLink.trim()
    ) {
      setInterviewError('Tanggal, waktu, dan lokasi atau tautan pertemuan wajib diisi.');
      return;
    }
    onScheduleInterview({
      applicationId: interviewModalAppId,
      date: interviewForm.date,
      time: interviewForm.time,
      locationOrLink: interviewForm.locationOrLink.trim(),
      notes: interviewForm.notes.trim(),
    });
    setInterviewModalAppId(null);
    setInterviewForm({
      date: '2026-12-18',
      time: '10:00',
      locationOrLink: '',
      notes: '',
    });
    setInterviewError('');
  };

  const handleSimulatedDownload = (app: Application) => {
    const content = `InternTrack CV Document\nFile: ${app.cvFilename}\nSummary: ${app.cvSummary}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = app.cvFilename;
    link.click();
    URL.revokeObjectURL(url);
    onShowToast('Mengunduh CV Kandidat', app.cvFilename);
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <section className="rounded-xl border border-[#D8D0BB] bg-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#181D31]">
            Manajemen Pelamar & Proses Rekrutmen
          </h2>
          <p className="mt-0.5 text-xs text-[#59616B]">
            Menampilkan pelamar khusus untuk lowongan milik {company.name}. Akses CV hanya tersedia bagi perusahaan pemilik lowongan.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#181D31]">
              Cari Nama Pelamar
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#59616B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nama kandidat..."
                className="w-full rounded-lg border border-[#D8D0BB] py-2 pr-3 pl-9 text-sm text-[#181D31]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#181D31]">
              Posisi Magang
            </label>
            <select
              value={jobFilter}
              onChange={(e) => setJobFilter(e.target.value)}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="all">Semua Posisi</option>
              {companyJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#181D31]">
              Status Lamaran
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-[#D8D0BB] bg-white px-3 py-2 text-sm text-[#181D31]"
            >
              <option value="all">Semua Status</option>
              {[
                'Submitted',
                'Reviewing',
                'Shortlisted',
                'Interview',
                'Accepted',
                'Rejected',
                'Withdrawn',
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#181D31]">
              Tanggal Lamaran
            </label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>
        </div>
      </section>

      {/* Applicants Table */}
      {filteredApps.length === 0 ? (
        <EmptyState
          title="Tidak ada pelamar yang cocok"
          description="Belum ada pelamar yang sesuai dengan kriteria filter posisi, status, atau tanggal."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-[#D8D0BB] bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D8D0BB] bg-[#E6DDC4]/45 text-xs font-semibold text-[#181D31]">
                    <th className="px-4 py-3.5">Nama Mahasiswa / Siswa</th>
                    <th className="px-4 py-3.5">Jenjang</th>
                    <th className="px-4 py-3.5">Institusi</th>
                    <th className="px-4 py-3.5">Jurusan</th>
                    <th className="px-4 py-3.5">Posisi Magang</th>
                    <th className="px-4 py-3.5">Tanggal Lamar</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8D0BB]">
                  {filteredApps.map((app) => {
                    const student = users.find(
                      (u) => u.id === app.studentUserId
                    );
                    const profile = studentProfiles.find(
                      (sp) => sp.userId === app.studentUserId
                    );
                    const job = companyJobs.find((j) => j.id === app.jobId);

                    return (
                      <tr key={app.id} className="hover:bg-[#F0E9D2]/25">
                        <td className="px-4 py-3.5 font-semibold text-[#181D31]">
                          {student?.name ?? '-'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">
                          {profile?.educationLevel || '-'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">
                          {profile?.institution || '-'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59616B]">
                          {profile?.major || '-'}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-[#181D31]">
                          {job?.title ?? '-'}
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 text-xs text-[#59616B]">
                          {formatDateID(app.appliedAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedAppId(app.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#181D31] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#181D31]/90"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Kelola</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {filteredApps.map((app) => {
              const student = users.find((u) => u.id === app.studentUserId);
              const profile = studentProfiles.find(
                (sp) => sp.userId === app.studentUserId
              );
              const job = companyJobs.find((j) => j.id === app.jobId);

              return (
                <div
                  key={app.id}
                  className="rounded-xl border border-[#D8D0BB] bg-white p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#181D31]">
                        {student?.name}
                      </p>
                      <p className="text-xs text-[#59616B]">
                        {profile?.educationLevel} · {profile?.institution}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                  <p className="text-xs font-medium text-[#4F6E68]">
                    {job?.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedAppId(app.id)}
                    className="w-full rounded-lg bg-[#181D31] py-2 text-xs font-semibold text-white"
                  >
                    Tinjau Kandidat & Proses Rekrutmen
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Applicant Detail + UI-13 Recruitment Workflow Modal */}
      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedAppId(null)}
        title="Detail Pelamar & Manajemen Rekrutmen"
        subtitle={
          selectedApp
            ? `${users.find((u) => u.id === selectedApp.studentUserId)?.name ?? ''} — ${
                companyJobs.find((j) => j.id === selectedApp.jobId)?.title ?? ''
              }`
            : ''
        }
        size="xl"
      >
        {selectedApp &&
          (() => {
            const student = users.find(
              (u) => u.id === selectedApp.studentUserId
            );
            const profile = studentProfiles.find(
              (sp) => sp.userId === selectedApp.studentUserId
            );
            const appHistories = histories.filter(
              (h) => h.applicationId === selectedApp.id
            );
            const appInterviews = interviews.filter(
              (iv) => iv.applicationId === selectedApp.id
            );
            const allowedTransitions = getAllowedNextStatuses(
              selectedApp.status
            );
            const interviewAllowed = canScheduleInterview(selectedApp.status);
            const finalLocked = isFinalStatus(selectedApp.status);

            return (
              <div className="space-y-6">
                {/* Student Identity & Academic Background */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#181D31]">
                        Identitas & Pendidikan
                      </span>
                      <StatusBadge status={selectedApp.status} />
                    </div>
                    <p>
                      <span className="text-[#59616B]">Nama:</span>{' '}
                      <strong className="text-[#181D31]">{student?.name}</strong>
                    </p>
                    <p>
                      <span className="text-[#59616B]">Email:</span>{' '}
                      <span className="text-[#181D31]">{student?.email}</span>
                    </p>
                    <p>
                      <span className="text-[#59616B]">Telepon:</span>{' '}
                      <span className="font-mono-tabular text-[#181D31]">
                        {profile?.phone || '-'}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#59616B]">Jenjang & Status:</span>{' '}
                      <span className="text-[#181D31]">
                        {profile?.educationLevel} ({profile?.educationStatus})
                      </span>
                    </p>
                    <p>
                      <span className="text-[#59616B]">Institusi:</span>{' '}
                      <span className="text-[#181D31]">
                        {profile?.institution}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#59616B]">Jurusan / Prodi:</span>{' '}
                      <span className="text-[#181D31]">{profile?.major}</span>
                    </p>
                    <p>
                      <span className="text-[#59616B]">
                        Periode / Tahun Lulus:
                      </span>{' '}
                      <span className="text-[#181D31]">
                        {profile?.educationStatus === 'Sudah lulus'
                          ? `Lulus ${profile?.graduationYear}`
                          : profile?.currentPeriod || '-'}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#59616B]">Nilai / IPK:</span>{' '}
                      <span className="font-mono-tabular text-[#181D31]">
                        {profile?.gradeOrGpa || '-'}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#D8D0BB] bg-white p-4 space-y-3 text-xs">
                    <p className="text-sm font-bold text-[#181D31]">
                      Berkas CV & Surat Pengantar
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/30 p-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-[#4F6E68]" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#181D31]">
                            {selectedApp.cvFilename}
                          </p>
                          <p className="text-[11px] text-[#59616B]">
                            {selectedApp.cvSizeLabel}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCvPreviewApp(selectedApp)}
                          className="rounded-md border border-[#D8D0BB] bg-white px-2.5 py-1 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/50"
                        >
                          Pratinjau
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSimulatedDownload(selectedApp)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#181D31] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Download className="h-3 w-3" />
                          <span>Unduh</span>
                        </button>
                      </div>
                    </div>

                    {selectedApp.portfolioUrl && (
                      <p>
                        <span className="text-[#59616B]">Portofolio:</span>{' '}
                        <span className="font-medium text-[#4F6E68]">
                          {selectedApp.portfolioUrl}
                        </span>
                      </p>
                    )}

                    <div>
                      <p className="font-semibold text-[#181D31]">
                        Surat Pengantar:
                      </p>
                      <p className="mt-1 leading-relaxed text-[#59616B]">
                        {selectedApp.coverLetter}
                      </p>
                    </div>
                  </div>
                </div>

                {/* UI-13: Recruitment Status Transitions & Interview Scheduling */}
                <div className="rounded-lg border border-[#D8D0BB] bg-[#E6DDC4]/35 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#181D31]">
                        Aksi Status Rekrutmen & Penjadwalan Wawancara
                      </h3>
                      <p className="text-xs text-[#59616B]">
                        Transisi status mengikuti alur SRS. Penjadwalan wawancara hanya tersedia untuk status Shortlisted atau Interview.
                      </p>
                    </div>
                    {finalLocked && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                        <Lock className="h-3.5 w-3.5" />
                        <span>Status Final Terkunci</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {allowedTransitions.map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        onClick={() => {
                          setPendingTransition({
                            applicationId: selectedApp.id,
                            nextStatus,
                          });
                          setTransitionNote('');
                        }}
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                          nextStatus === 'Rejected'
                            ? 'border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                            : nextStatus === 'Accepted'
                            ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                            : 'bg-[#678983] text-white hover:bg-[#52716C]'
                        }`}
                      >
                        Ubah ke {nextStatus}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={!interviewAllowed}
                      onClick={() => {
                        setInterviewModalAppId(selectedApp.id);
                        setInterviewError('');
                      }}
                      title={
                        interviewAllowed
                          ? 'Jadwalkan wawancara untuk kandidat ini'
                          : 'Wawancara hanya dapat dijadwalkan jika status Shortlisted atau Interview.'
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#181D31] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#181D31]/90 disabled:cursor-not-allowed disabled:bg-[#D8D0BB] disabled:text-[#59616B]"
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>Jadwalkan Wawancara</span>
                    </button>
                  </div>

                  {/* Read-only Scheduled Interviews list (no edit/cancel per SRS) */}
                  {appInterviews.length > 0 && (
                    <div className="border-t border-[#D8D0BB] pt-3 space-y-2">
                      <p className="text-xs font-bold text-[#181D31]">
                        Jadwal Wawancara Tercatat (Baca-Saja)
                      </p>
                      {appInterviews.map((iv) => (
                        <div
                          key={iv.id}
                          className="rounded-lg border border-[#D8D0BB] bg-white p-3 text-xs"
                        >
                          <p className="font-mono-tabular font-semibold text-[#181D31]">
                            {formatDateID(iv.date)} · {iv.time} WIB
                          </p>
                          <p className="mt-1 text-[#59616B]">
                            Lokasi / Tautan: {iv.locationOrLink}
                          </p>
                          {iv.notes && (
                            <p className="mt-1 text-[#59616B]">
                              Catatan: {iv.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timeline */}
                <div>
                  <h3 className="mb-3 text-sm font-bold text-[#181D31]">
                    Riwayat Perubahan Status
                  </h3>
                  <ApplicationTimeline histories={appHistories} />
                </div>
              </div>
            );
          })()}
      </Modal>

      {/* CV Preview Modal */}
      <Modal
        isOpen={Boolean(cvPreviewApp)}
        onClose={() => setCvPreviewApp(null)}
        title={`Pratinjau CV: ${cvPreviewApp?.cvFilename ?? ''}`}
        subtitle="Akses terbatas untuk perusahaan pemilik lowongan"
        size="md"
      >
        {cvPreviewApp && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/30 p-5 space-y-3 text-sm">
              <p className="font-bold text-[#181D31]">
                {users.find((u) => u.id === cvPreviewApp.studentUserId)?.name}
              </p>
              <p className="text-xs text-[#59616B]">
                Berkas PDF: {cvPreviewApp.cvFilename} ({cvPreviewApp.cvSizeLabel})
              </p>
              <div className="border-t border-[#D8D0BB] pt-3">
                <p className="text-xs font-semibold text-[#181D31]">
                  Ringkasan Dokumen CV
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#59616B]">
                  {cvPreviewApp.cvSummary}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCvPreviewApp(null)}
                className="rounded-lg border border-[#D8D0BB] px-4 py-2 text-xs font-semibold text-[#181D31]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => handleSimulatedDownload(cvPreviewApp)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh CV</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Status Transition Confirmation with Optional Note */}
      <Modal
        isOpen={Boolean(pendingTransition)}
        onClose={() => setPendingTransition(null)}
        title={`Konfirmasi Perubahan Status ke ${pendingTransition?.nextStatus ?? ''}`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#59616B]">
            Perubahan ini akan dicatat pada riwayat status lamaran dan mengirimkan notifikasi in-app kepada Student.
            {pendingTransition &&
              isFinalStatus(pendingTransition.nextStatus) &&
              ' Status final tidak dapat diubah kembali setelah disimpan.'}
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#181D31]">
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              rows={3}
              value={transitionNote}
              onChange={(e) => setTransitionNote(e.target.value)}
              placeholder="Contoh: Kandidat memenuhi kualifikasi teknis tahap awal..."
              className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setPendingTransition(null)}
              className="rounded-lg border border-[#D8D0BB] px-4 py-2 text-xs font-semibold text-[#181D31]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmTransition}
              className="rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
            >
              Simpan Perubahan Status
            </button>
          </div>
        </div>
      </Modal>

      {/* Interview Scheduling Modal */}
      <Modal
        isOpen={Boolean(interviewModalAppId)}
        onClose={() => setInterviewModalAppId(null)}
        title="Jadwalkan Wawancara Kandidat"
        subtitle="Status Shortlisted akan otomatis berubah menjadi Interview saat jadwal disimpan."
        size="md"
      >
        <form onSubmit={handleInterviewSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Tanggal Wawancara <span className="text-rose-700">*</span>
              </label>
              <input
                type="date"
                value={interviewForm.date}
                onChange={(e) =>
                  setInterviewForm((p) => ({ ...p, date: e.target.value }))
                }
                className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#181D31]">
                Waktu (WIB) <span className="text-rose-700">*</span>
              </label>
              <input
                type="time"
                value={interviewForm.time}
                onChange={(e) =>
                  setInterviewForm((p) => ({ ...p, time: e.target.value }))
                }
                className="font-mono-tabular w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#181D31]">
              Lokasi atau Tautan Meeting <span className="text-rose-700">*</span>
            </label>
            <input
              type="text"
              value={interviewForm.locationOrLink}
              onChange={(e) =>
                setInterviewForm((p) => ({
                  ...p,
                  locationOrLink: e.target.value,
                }))
              }
              placeholder="https://meet.google.com/... atau Alamat Kantor"
              className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#181D31]">
              Catatan untuk Kandidat
            </label>
            <textarea
              rows={3}
              value={interviewForm.notes}
              onChange={(e) =>
                setInterviewForm((p) => ({ ...p, notes: e.target.value }))
              }
              placeholder="Contoh: Harap bergabung 10 menit sebelum jadwal dimulai..."
              className="w-full rounded-lg border border-[#D8D0BB] px-3 py-2 text-sm text-[#181D31]"
            />
          </div>

          {interviewError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {interviewError}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setInterviewModalAppId(null)}
              className="rounded-lg border border-[#D8D0BB] px-4 py-2 text-xs font-semibold text-[#181D31]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
            >
              Simpan Jadwal Wawancara
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
