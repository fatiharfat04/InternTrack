import React from 'react';
import { ApplicationStatusHistory } from '../../types/interntrack';
import { formatDateTimeID } from '../../utils/businessRules';
import { StatusBadge } from './StatusBadge';

export const ApplicationTimeline: React.FC<{
  histories: ApplicationStatusHistory[];
}> = ({ histories }) => {
  const sorted = [...histories].sort(
    (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
  );

  if (sorted.length === 0) {
    return (
      <p className="text-sm text-[#59616B]">
        Belum ada riwayat perubahan status.
      </p>
    );
  }

  return (
    <ol className="relative space-y-5 pl-6">
      <div
        className="absolute top-2 bottom-2 left-2.5 w-px bg-[#D8D0BB]"
        aria-hidden="true"
      />
      {sorted.map((item, idx) => (
        <li key={item.id} className="relative">
          <span
            className={`absolute top-1.5 -left-[19px] h-2.5 w-2.5 rounded-full border-2 border-white ${
              idx === 0 ? 'bg-[#678983]' : 'bg-[#181D31]/40'
            }`}
            aria-hidden="true"
          />
          <div className="rounded-lg border border-[#D8D0BB] bg-[#F0E9D2]/30 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {item.fromStatus && (
                  <>
                    <span className="text-xs font-medium text-[#59616B]">
                      {item.fromStatus}
                    </span>
                    <span className="text-xs text-[#59616B]" aria-hidden="true">
                      →
                    </span>
                  </>
                )}
                <StatusBadge status={item.toStatus} />
              </div>
              <time className="font-mono-tabular text-xs text-[#59616B]">
                {formatDateTimeID(item.changedAt)}
              </time>
            </div>
            {item.note && (
              <p className="mt-2 text-sm leading-relaxed text-[#181D31]">
                {item.note}
              </p>
            )}
            <p className="mt-1.5 text-xs text-[#59616B]">
              Diperbarui oleh: <span className="font-medium">{item.changedByName}</span>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
};
