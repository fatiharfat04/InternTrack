import React from 'react';
import { Inbox } from 'lucide-react';

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#D8D0BB] bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6DDC4] text-[#181D31]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#181D31]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#59616B]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => {
  return (
    <div className="overflow-hidden rounded-xl border border-[#D8D0BB] bg-white">
      <div className="border-b border-[#D8D0BB] bg-[#E6DDC4]/40 px-5 py-3">
        <div className="h-4 w-48 animate-pulse rounded bg-[#D8D0BB]" />
      </div>
      <div className="divide-y divide-[#D8D0BB]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="h-4 w-1/3 animate-pulse rounded bg-[#E6DDC4]" />
            <div className="h-4 w-1/5 animate-pulse rounded bg-[#E6DDC4]" />
            <div className="h-6 w-20 animate-pulse rounded bg-[#E6DDC4]" />
          </div>
        ))}
      </div>
    </div>
  );
};
