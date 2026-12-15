import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'default' | 'sage' | 'navy' | 'amber' | 'emerald';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'default',
  onClick,
}) => {
  const iconWrap = {
    default: 'bg-[#E6DDC4] text-[#181D31]',
    sage: 'bg-[#678983]/15 text-[#4F6E68]',
    navy: 'bg-[#181D31] text-[#F0E9D2]',
    amber: 'bg-amber-50 text-amber-800',
    emerald: 'bg-emerald-50 text-emerald-800',
  }[accent];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      className={`rounded-xl border border-[#D8D0BB] bg-white p-5 ${
        onClick
          ? 'cursor-pointer transition-colors hover:border-[#678983] hover:bg-[#F0E9D2]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#678983]'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#59616B]">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#181D31] tabular-nums">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-[#59616B]">{hint}</p>}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconWrap}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
