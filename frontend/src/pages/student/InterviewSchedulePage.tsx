import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  List,
  Mail,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import {
  AppRoute,
  Application,
  Company,
  Interview,
  Job,
  User,
} from '../../types/interntrack';
import {
  formatDateID,
  getEffectiveJobStatus,
  TODAY_ISO,
} from '../../utils/businessRules';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface InterviewSchedulePageProps {
  currentUser: User;
  interviews: Interview[];
  applications: Application[];
  jobs: Job[];
  companies: Company[];
  onNavigate?: (route: AppRoute) => void;
  onViewJob?: (jobId: string) => void;
}

interface StudentCalendarInterviewEvent {
  type: 'interview';
  id: string;
  date: string;
  time: string;
  interview: Interview;
  application: Application;
  job?: Job;
  company?: Company;
}

interface StudentCalendarDeadlineEvent {
  type: 'deadline';
  id: string;
  date: string;
  job: Job;
  company?: Company;
  application: Application;
}

type StudentCalendarEvent =
  | StudentCalendarInterviewEvent
  | StudentCalendarDeadlineEvent;

const WEEKDAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(
    2,
    '0'
  )}`;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return {
    year: y || 2026,
    month: (m || 12) - 1,
    day: d || 1,
  };
}

export const InterviewSchedulePage: React.FC<InterviewSchedulePageProps> = ({
  currentUser,
  interviews,
  applications,
  jobs,
  companies,
  onNavigate,
  onViewJob,
}) => {
  const initialDate = parseIsoParts(TODAY_ISO);
  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);
  const [jobFilter, setJobFilter] = useState<string>('all');
  const [showDeadlines, setShowDeadlines] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [detailEvent, setDetailEvent] =
    useState<StudentCalendarInterviewEvent | null>(null);

  // BR-11: Student can only access their own applications & interviews
  const myApps = useMemo(
    () => applications.filter((a) => a.studentUserId === currentUser.id),
    [applications, currentUser.id]
  );

  const jobMap = useMemo(() => new Map(jobs.map((j) => [j.id, j])), [jobs]);
  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const appliedJobs = useMemo(() => {
    const seen = new Set<string>();
    const list: Job[] = [];
    myApps.forEach((app) => {
      if (seen.has(app.jobId)) return;
      const job = jobMap.get(app.jobId);
      if (job) {
        seen.add(job.id);
        list.push(job);
      }
    });
    return list;
  }, [myApps, jobMap]);

  const interviewEvents: StudentCalendarInterviewEvent[] = useMemo(() => {
    const appMap = new Map(myApps.map((a) => [a.id, a]));
    return interviews
      .map((iv): StudentCalendarInterviewEvent | null => {
        const app = appMap.get(iv.applicationId);
        if (!app) return null;
        const job = jobMap.get(app.jobId);
        if (jobFilter !== 'all' && app.jobId !== jobFilter) return null;
        const company = job ? companyMap.get(job.companyId) : undefined;
        return {
          type: 'interview',
          id: iv.id,
          date: iv.date,
          time: iv.time,
          interview: iv,
          application: app,
          job,
          company,
        };
      })
      .filter((e): e is StudentCalendarInterviewEvent => e !== null)
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  }, [interviews, myApps, jobMap, companyMap, jobFilter]);

  const deadlineEvents: StudentCalendarDeadlineEvent[] = useMemo(() => {
    if (!showDeadlines) return [];
    return myApps
      .filter((app) => app.status !== 'Withdrawn')
      .map((app): StudentCalendarDeadlineEvent | null => {
        const job = jobMap.get(app.jobId);
        if (!job || job.status === 'Draft') return null;
        if (jobFilter !== 'all' && job.id !== jobFilter) return null;
        return {
          type: 'deadline',
          id: `dl-${app.id}`,
          date: job.deadline,
          job,
          company: companyMap.get(job.companyId),
          application: app,
        };
      })
      .filter((e): e is StudentCalendarDeadlineEvent => e !== null);
  }, [myApps, jobMap, companyMap, jobFilter, showDeadlines]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, StudentCalendarEvent[]>();
    const push = (date: string, ev: StudentCalendarEvent) => {
      const list = map.get(date) ?? [];
      list.push(ev);
      map.set(date, list);
    };
    interviewEvents.forEach((ev) => push(ev.date, ev));
    deadlineEvents.forEach((ev) => push(ev.date, ev));
    return map;
  }, [interviewEvents, deadlineEvents]);

  const monthLabel = useMemo(() => {
    const label = new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(viewYear, viewMonth, 1));
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = firstWeekday - 1; i >= 0; i -= 1) {
      const d = prevMonthDays - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({
        iso: toIsoDate(prevYear, prevMonth, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        iso: toIsoDate(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    const totalCells = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < totalCells) {
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({
        iso: toIsoDate(nextYear, nextMonth, nextDay),
        day: nextDay,
        inCurrentMonth: false,
      });
      nextDay += 1;
    }

    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = useMemo(
    () => eventsByDate.get(selectedDate) ?? [],
    [eventsByDate, selectedDate]
  );

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthInterviewCount = useMemo(
    () => interviewEvents.filter((e) => e.date.startsWith(monthPrefix)).length,
    [interviewEvents, monthPrefix]
  );
  const upcomingInterviews = useMemo(
    () => interviewEvents.filter((e) => e.date >= TODAY_ISO),
    [interviewEvents]
  );

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToToday = () => {
    const parts = parseIsoParts(TODAY_ISO);
    setViewYear(parts.year);
    setViewMonth(parts.month);
    setSelectedDate(TODAY_ISO);
  };

  const jumpToDate = (iso: string) => {
    const parts = parseIsoParts(iso);
    setViewYear(parts.year);
    setViewMonth(parts.month);
    setSelectedDate(iso);
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="rounded-xl border border-[#D8D0BB] bg-white p-5 space-y-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-[#181D31]">
              Kalender & Jadwal Wawancara Magang
            </h2>
            <p className="mt-0.5 text-xs text-[#59616B]">
              Pantau jadwal undangan wawancara dari perusahaan dan tenggat lowongan yang Anda lamar. Halaman ini bersifat baca-saja untuk kandidat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#E6DDC4]/60 p-1">
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'calendar'
                    ? 'bg-white text-[#181D31] shadow-sm'
                    : 'text-[#59616B] hover:text-[#181D31]'
                }`}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>Kalender</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'list'
                    ? 'bg-white text-[#181D31] shadow-sm'
                    : 'text-[#59616B] hover:text-[#181D31]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>Daftar ({interviewEvents.length})</span>
              </button>
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('student-applications')}
                className="rounded-lg bg-[#678983] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
              >
                Lihat Lamaran Saya
              </button>
            )}
          </div>
        </div>

        {/* Filter & Legend Row */}
        <div className="flex flex-col gap-3 border-t border-[#D8D0BB] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter berdasarkan lowongan yang dilamar"
              value={jobFilter}
              onChange={(e) => setJobFilter(e.target.value)}
              className="w-full rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 px-3 py-2 text-xs font-medium text-[#181D31] sm:w-64"
            >
              <option value="all">
                Semua Lamaran ({appliedJobs.length})
              </option>
              {appliedJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#181D31]">
              <input
                type="checkbox"
                checked={showDeadlines}
                onChange={(e) => setShowDeadlines(e.target.checked)}
                className="h-4 w-4 rounded border-[#D8D0BB] accent-[#678983]"
              />
              <span>Tampilkan Tenggat Lowongan Dilamar</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#59616B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm border border-[#678983] bg-[#678983]/30" />
              <span>Wawancara ({monthInterviewCount} bulan ini)</span>
            </span>
            {showDeadlines && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm border border-amber-400 bg-amber-100" />
                <span>Tenggat Lowongan</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#181D31]" />
              <span>Hari Ini</span>
            </span>
          </div>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Monthly Calendar Grid */}
          <section className="min-w-0 rounded-xl border border-[#D8D0BB] bg-white p-4 sm:p-5 lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goToPrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="rounded-lg border border-[#D8D0BB] p-2 text-[#181D31] hover:bg-[#E6DDC4]/40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h3 className="min-w-[140px] text-center text-sm font-bold text-[#181D31] sm:text-base">
                  {monthLabel}
                </h3>
                <button
                  type="button"
                  onClick={goToNextMonth}
                  aria-label="Bulan berikutnya"
                  className="rounded-lg border border-[#D8D0BB] p-2 text-[#181D31] hover:bg-[#E6DDC4]/40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={goToToday}
                className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 px-3 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/60"
              >
                Hari Ini ({formatDateID(TODAY_ISO)})
              </button>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#59616B] sm:gap-2 sm:text-xs">
              {WEEKDAYS_ID.map((day) => (
                <div key={day} className="py-1.5">
                  {day}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendarCells.map((cell) => {
                const dayEvents = eventsByDate.get(cell.iso) ?? [];
                const hasInterview = dayEvents.some(
                  (e) => e.type === 'interview'
                );
                const hasDeadline = dayEvents.some(
                  (e) => e.type === 'deadline'
                );
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === TODAY_ISO;

                const cellStyle = hasInterview
                  ? isSelected
                    ? 'border-[#181D31] bg-[#678983]/30 ring-2 ring-[#181D31]'
                    : 'border-[#678983] bg-[#678983]/20 hover:bg-[#678983]/30'
                  : hasDeadline
                  ? isSelected
                    ? 'border-[#181D31] bg-amber-100 ring-2 ring-[#181D31]'
                    : 'border-amber-400 bg-amber-100/80 hover:bg-amber-100'
                  : isSelected
                  ? 'border-[#181D31] bg-[#F0E9D2]/70 ring-2 ring-[#181D31]'
                  : cell.inCurrentMonth
                  ? 'border-[#D8D0BB] bg-white hover:border-[#678983]'
                  : 'border-[#D8D0BB]/50 bg-[#F0E9D2]/20 hover:border-[#D8D0BB]';

                const tooltip =
                  dayEvents.length > 0
                    ? `${formatDateID(cell.iso)} · ${dayEvents.length} agenda`
                    : formatDateID(cell.iso);

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso)}
                    title={tooltip}
                    aria-label={tooltip}
                    className={`flex h-11 items-center justify-center rounded-lg border transition-colors sm:h-14 ${cellStyle}`}
                  >
                    <span
                      className={`font-mono-tabular inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold sm:h-8 sm:w-8 sm:text-sm ${
                        isToday
                          ? 'bg-[#181D31] text-[#F0E9D2]'
                          : hasInterview
                          ? 'text-[#181D31]'
                          : hasDeadline
                          ? 'text-amber-950'
                          : cell.inCurrentMonth
                          ? 'text-[#181D31]'
                          : 'text-[#59616B]/55'
                      }`}
                    >
                      {cell.day}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right Panel: Selected Date Agenda + Upcoming Interviews */}
          <aside className="min-w-0 space-y-5 lg:col-span-4">
            <div className="rounded-xl border border-[#D8D0BB] bg-white p-5 space-y-4">
              <div className="border-b border-[#D8D0BB] pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#4F6E68]">
                  Agenda Tanggal Terpilih
                </p>
                <h3 className="mt-0.5 text-base font-bold text-[#181D31]">
                  {formatDateID(selectedDate)}
                  {selectedDate === TODAY_ISO ? ' (Hari Ini)' : ''}
                </h3>
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#D8D0BB] bg-[#F0E9D2]/25 p-5 text-center">
                  <p className="text-xs font-medium text-[#181D31]">
                    Tidak ada agenda pada tanggal ini
                  </p>
                  <p className="mt-1 text-[11px] text-[#59616B]">
                    Pilih tanggal bertanda di kalender untuk melihat detail undangan wawancara atau tenggat lowongan Anda.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayEvents.map((ev) =>
                    ev.type === 'interview' ? (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/30 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono-tabular inline-flex items-center gap-1 rounded bg-[#678983] px-2 py-0.5 text-[11px] font-semibold text-white">
                              <Clock className="h-3 w-3" />
                              {ev.time} WIB
                            </span>
                            <p className="mt-1.5 truncate text-sm font-bold text-[#181D31]">
                              {ev.job?.title ?? 'Posisi Magang'}
                            </p>
                            <p className="truncate text-xs font-medium text-[#4F6E68]">
                              {ev.company?.name ?? 'Perusahaan'}
                            </p>
                          </div>
                          <StatusBadge status={ev.application.status} compact />
                        </div>

                        <p className="flex items-start gap-1.5 text-xs text-[#59616B]">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4F6E68]" />
                          <span className="break-all">
                            {ev.interview.locationOrLink}
                          </span>
                        </p>

                        <button
                          type="button"
                          onClick={() => setDetailEvent(ev)}
                          className="w-full rounded-lg border border-[#D8D0BB] bg-white py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/40"
                        >
                          Lihat Rincian Wawancara
                        </button>
                      </div>
                    ) : (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-amber-900">
                            Tenggat Lowongan Dilamar
                          </span>
                          <StatusBadge
                            status={getEffectiveJobStatus(ev.job)}
                            compact
                          />
                        </div>
                        <p className="text-xs font-bold text-[#181D31]">
                          {ev.job.title}
                        </p>
                        <p className="text-[11px] text-[#59616B]">
                          {ev.company?.name ?? '-'} · {ev.job.location}
                        </p>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Upcoming Interviews Quick Jump */}
            <div className="rounded-xl border border-[#D8D0BB] bg-white p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#181D31]">
                Wawancara Akan Datang ({upcomingInterviews.length})
              </h3>
              {upcomingInterviews.length === 0 ? (
                <p className="text-xs text-[#59616B]">
                  Belum ada undangan wawancara mendatang.
                </p>
              ) : (
                <div className="divide-y divide-[#D8D0BB]">
                  {upcomingInterviews.slice(0, 5).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => jumpToDate(ev.date)}
                      className="flex w-full items-center justify-between gap-2 py-2.5 text-left hover:bg-[#F0E9D2]/25"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#181D31]">
                          {ev.job?.title ?? 'Posisi Magang'}
                        </p>
                        <p className="truncate text-[11px] text-[#59616B]">
                          {ev.company?.name ?? '-'}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono-tabular text-xs font-semibold text-[#4F6E68]">
                          {formatDateID(ev.date)}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-[#59616B]">
                          {ev.time} WIB
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : /* List View Mode */
      interviewEvents.length === 0 ? (
        <EmptyState
          title="Belum ada jadwal wawancara"
          description="Apabila perusahaan menjadwalkan sesi wawancara untuk lamaran Anda, rincian waktu dan tautan pertemuan akan muncul di sini."
          action={
            onNavigate ? (
              <button
                type="button"
                onClick={() => onNavigate('public-jobs')}
                className="rounded-lg bg-[#678983] px-4 py-2 text-xs font-semibold text-white hover:bg-[#52716C]"
              >
                Cari Lowongan Magang
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {interviewEvents.map((ev) => {
            const isLink = ev.interview.locationOrLink.startsWith('http');
            return (
              <div
                key={ev.id}
                className="rounded-xl border border-[#D8D0BB] bg-white p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-[#181D31]">
                      {ev.job?.title ?? 'Posisi Magang'}
                    </h3>
                    <p className="mt-0.5 truncate text-sm font-medium text-[#4F6E68]">
                      {ev.company?.name}
                    </p>
                  </div>
                  <StatusBadge status={ev.application.status} />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-3.5 text-xs">
                  <div>
                    <span className="flex items-center gap-1.5 text-[#59616B]">
                      <CalendarIcon className="h-3.5 w-3.5" /> Tanggal
                    </span>
                    <p className="font-mono-tabular mt-1 font-semibold text-[#181D31]">
                      {formatDateID(ev.date)}
                    </p>
                  </div>
                  <div>
                    <span className="flex items-center gap-1.5 text-[#59616B]">
                      <Clock className="h-3.5 w-3.5" /> Waktu
                    </span>
                    <p className="font-mono-tabular mt-1 font-semibold text-[#181D31]">
                      {ev.time} WIB
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2 text-[#181D31]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#4F6E68]" />
                    <div className="min-w-0">
                      <span className="font-semibold">
                        Lokasi / Tautan Pertemuan:
                      </span>
                      <p className="mt-0.5 break-all text-[#59616B]">
                        {isLink ? (
                          <a
                            href={ev.interview.locationOrLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#4F6E68] underline"
                          >
                            <span>{ev.interview.locationOrLink}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          ev.interview.locationOrLink
                        )}
                      </p>
                    </div>
                  </div>

                  {ev.interview.notes && (
                    <div className="flex items-start gap-2 text-[#181D31]">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#4F6E68]" />
                      <div>
                        <span className="font-semibold">Catatan Perusahaan:</span>
                        <p className="mt-0.5 leading-relaxed text-[#59616B]">
                          {ev.interview.notes}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      jumpToDate(ev.date);
                      setViewMode('calendar');
                    }}
                    className="rounded-lg border border-[#D8D0BB] px-3 py-1.5 text-xs font-semibold text-[#181D31] hover:bg-[#E6DDC4]/40"
                  >
                    Lihat di Kalender
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailEvent(ev)}
                    className="rounded-lg bg-[#181D31] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#181D31]/90"
                  >
                    Detail
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interview Detail Modal */}
      <Modal
        isOpen={Boolean(detailEvent)}
        onClose={() => setDetailEvent(null)}
        title="Rincian Jadwal Wawancara"
        subtitle={detailEvent?.company?.name}
        size="md"
      >
        {detailEvent && (
          <div className="space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/35 p-4">
              <div className="space-y-1 min-w-0">
                <p className="flex items-center gap-1.5 font-bold text-sm text-[#181D31]">
                  <Briefcase className="h-4 w-4 shrink-0 text-[#4F6E68]" />
                  <span className="truncate">
                    {detailEvent.job?.title ?? 'Posisi Magang'}
                  </span>
                </p>
                <p className="flex items-center gap-1.5 font-medium text-[#4F6E68]">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {detailEvent.company?.name ?? 'Perusahaan'}
                  </span>
                </p>
                {detailEvent.job && (
                  <p className="text-[#59616B]">
                    {detailEvent.job.workMode} · {detailEvent.job.location}
                  </p>
                )}
              </div>
              <StatusBadge status={detailEvent.application.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#D8D0BB] p-3.5">
              <div>
                <span className="text-[#59616B]">Tanggal Wawancara</span>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#181D31]">
                  {formatDateID(detailEvent.date)}
                </p>
              </div>
              <div>
                <span className="text-[#59616B]">Waktu</span>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#181D31]">
                  {detailEvent.time} WIB
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="flex items-start gap-2 text-[#181D31]">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#4F6E68]" />
                <span className="break-all">
                  <strong>Lokasi / Tautan:</strong>{' '}
                  {detailEvent.interview.locationOrLink.startsWith('http') ? (
                    <a
                      href={detailEvent.interview.locationOrLink}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#4F6E68] underline"
                    >
                      {detailEvent.interview.locationOrLink}
                    </a>
                  ) : (
                    detailEvent.interview.locationOrLink
                  )}
                </span>
              </p>

              {detailEvent.interview.notes && (
                <p className="flex items-start gap-2 text-[#181D31]">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#4F6E68]" />
                  <span>
                    <strong>Catatan Perusahaan:</strong>{' '}
                    {detailEvent.interview.notes}
                  </span>
                </p>
              )}

              {(detailEvent.company?.whatsappNumber ||
                detailEvent.company?.contactEmail) && (
                <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/25 p-3 space-y-1.5">
                  <p className="font-semibold text-[#181D31]">
                    Kontak Resmi Perusahaan
                  </p>
                  {detailEvent.company?.whatsappNumber && (
                    <p className="flex items-center gap-1.5 text-[#59616B]">
                      <MessageCircle className="h-3.5 w-3.5 text-[#4F6E68]" />
                      <span>WhatsApp: {detailEvent.company.whatsappNumber}</span>
                    </p>
                  )}
                  {detailEvent.company?.contactEmail && (
                    <p className="flex items-center gap-1.5 text-[#59616B]">
                      <Mail className="h-3.5 w-3.5 text-[#4F6E68]" />
                      <span>Gmail: {detailEvent.company.contactEmail}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#D8D0BB] pt-4">
              <button
                type="button"
                onClick={() => setDetailEvent(null)}
                className="rounded-lg border border-[#D8D0BB] px-4 py-2 font-semibold text-[#181D31]"
              >
                Tutup
              </button>
              {detailEvent.job && onViewJob && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = detailEvent.job!.id;
                    setDetailEvent(null);
                    onViewJob(targetId);
                  }}
                  className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/40 px-4 py-2 font-semibold text-[#181D31] hover:bg-[#E6DDC4]/60"
                >
                  Detail Lowongan
                </button>
              )}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => {
                    setDetailEvent(null);
                    onNavigate('student-applications');
                  }}
                  className="rounded-lg bg-[#678983] px-4 py-2 font-semibold text-white hover:bg-[#52716C]"
                >
                  Buka Lamaran Saya
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
