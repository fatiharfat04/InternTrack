import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarClock,
  ExternalLink,
  FileText,
  MapPin,
  StickyNote,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageLoader } from '../../components/ui/PageLoader';
import { ApiError, api } from '../../lib/api';
import { APPLICATION_STATUS_BADGE_CLASS } from '../../lib/applicationStatus';
import { formatDateTime } from '../../lib/format';
import { APPLICATION_STATUS_LABEL, type Interview } from '../../types/api';

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

/**
 * UI-09: jadwal wawancara milik Student (FR-13; INT-01) beserta lokasi atau
 * tautan, catatan, dan konteks lowongan/status lamaran.
 */
export function StudentInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError('');

    api.studentInterviews
      .list()
      .then((result) => {
        if (!active) return;
        setInterviews(result);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setInterviews([]);
        setLoadError(
          caught instanceof ApiError
            ? caught.message
            : 'Tidak dapat memuat jadwal wawancara. Periksa koneksi lalu coba lagi.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4F6E68]">
            Jadwal Wawancara
          </p>
          <h1 className="mt-1.5 flex items-center gap-2 text-2xl font-bold text-[#181D31]">
            <CalendarClock className="h-6 w-6 text-[#4F6E68]" aria-hidden="true" />
            Jadwal Wawancara
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#59616B]">
            Lihat jadwal wawancara yang ditetapkan perusahaan untuk lamaran Anda, termasuk waktu
            (WIB), lokasi atau tautan, dan catatan dari perusahaan.
          </p>
        </div>

        <Link
          to="/student/applications"
          className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BB] bg-white px-4 py-2.5 text-sm font-semibold text-[#181D31] transition-colors hover:bg-[#E6DDC4]/50"
        >
          Lamaran Saya
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {loading && <PageLoader label="Memuat jadwal wawancara…" />}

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
            className="mt-4 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !loadError && interviews.length === 0 && (
        <div
          role="status"
          className="rounded-xl border border-[#D8D0BB] bg-white p-8 text-center"
        >
          <CalendarClock className="mx-auto h-10 w-10 text-[#678983]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[#181D31]">
            Belum Ada Jadwal Wawancara
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#59616B]">
            Jadwal wawancara akan muncul di sini setelah perusahaan menjadwalkan wawancara untuk
            lamaran Anda. Pantau status lamaran pada halaman Lamaran Saya.
          </p>
          <Link
            to="/student/applications"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#678983] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4F6E68]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Lihat Lamaran Saya
          </Link>
        </div>
      )}

      {!loading && !loadError && interviews.length > 0 && (
        <div className="space-y-4">
          {interviews.map((interview) => {
            const locationIsUrl = isHttpUrl(interview.location);

            return (
              <article
                key={interview.id}
                className="rounded-xl border border-[#D8D0BB] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${APPLICATION_STATUS_BADGE_CLASS[interview.application.status]}`}
                      >
                        {APPLICATION_STATUS_LABEL[interview.application.status]}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#678983]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F6E68]">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Lamaran #{interview.application.id}
                      </span>
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-[#181D31]">
                      {interview.application.job.title}
                    </h2>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[#59616B]">
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                      {interview.application.job.company.name}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <CalendarClock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs text-[#59616B]">Waktu Wawancara (WIB)</dt>
                      <dd className="font-medium text-[#181D31]">
                        {formatDateTime(interview.scheduled_at)}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <dt className="text-xs text-[#59616B]">Lokasi atau Tautan</dt>
                      <dd className="font-medium text-[#181D31]">
                        {locationIsUrl ? (
                          <a
                            href={interview.location}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 break-all text-[#4F6E68] underline hover:text-[#181D31]"
                          >
                            {interview.location}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          interview.location
                        )}
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F0E9D2]/60 px-3.5 py-3 text-sm text-[#59616B]">
                  <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-[#678983]" aria-hidden="true" />
                  <p>
                    {interview.notes !== null && interview.notes !== ''
                      ? `Catatan: ${interview.notes}`
                      : 'Tidak ada catatan tambahan dari perusahaan.'}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#D8D0BB] pt-4">
                  <Link
                    to={`/student/applications/${interview.application.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#678983] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4F6E68]"
                  >
                    Lihat Detail Lamaran
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
