import React from 'react';
import {
  AlertCircle,
  Banknote,
  Building2,
  CalendarClock,
  CheckCircle2,
  CircleOff,
  Clock,
  Eye,
  FileEdit,
  Laptop,
  Lock,
  MapPin,
  Send,
  Star,
  Undo2,
  XCircle,
} from 'lucide-react';
import {
  ApplicationStatus,
  CompensationType,
  JobStatus,
  VerificationStatus,
  WorkMode,
} from '../../types/interntrack';

type BadgeVariant =
  | ApplicationStatus
  | JobStatus
  | VerificationStatus
  | WorkMode
  | CompensationType
  | 'Active'
  | 'Inactive';

interface StatusStyle {
  bg: string;
  text: string;
  border: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

const STATUS_MAP: Record<BadgeVariant, StatusStyle> = {
  Submitted: {
    bg: 'bg-[#E6DDC4]/65',
    text: 'text-[#181D31]',
    border: 'border-[#C9BFA5]',
    icon: Send,
    label: 'Submitted',
  },
  Reviewing: {
    bg: 'bg-[#678983]/15',
    text: 'text-[#395550]',
    border: 'border-[#678983]/40',
    icon: Eye,
    label: 'Reviewing',
  },
  Shortlisted: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    icon: Star,
    label: 'Shortlisted',
  },
  Interview: {
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
    icon: CalendarClock,
    label: 'Interview',
  },
  Accepted: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: CheckCircle2,
    label: 'Accepted',
  },
  Rejected: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    icon: XCircle,
    label: 'Rejected',
  },
  Withdrawn: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    icon: Undo2,
    label: 'Withdrawn',
  },
  Draft: {
    bg: 'bg-[#E6DDC4]/70',
    text: 'text-[#59616B]',
    border: 'border-[#D8D0BB]',
    icon: FileEdit,
    label: 'Draft',
  },
  Published: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: CheckCircle2,
    label: 'Published',
  },
  Closed: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    icon: Lock,
    label: 'Closed',
  },
  Pending: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    icon: Clock,
    label: 'Pending',
  },
  Approved: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: CheckCircle2,
    label: 'Approved',
  },
  Remote: {
    bg: 'bg-[#678983]/15',
    text: 'text-[#395550]',
    border: 'border-[#678983]/40',
    icon: Laptop,
    label: 'Remote',
  },
  Hybrid: {
    bg: 'bg-[#E6DDC4]/70',
    text: 'text-[#181D31]',
    border: 'border-[#C9BFA5]',
    icon: Building2,
    label: 'Hybrid',
  },
  Onsite: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    icon: MapPin,
    label: 'Onsite',
  },
  Paid: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: Banknote,
    label: 'Paid',
  },
  Unpaid: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    icon: CircleOff,
    label: 'Unpaid',
  },
  Active: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: CheckCircle2,
    label: 'Aktif',
  },
  Inactive: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    icon: AlertCircle,
    label: 'Nonaktif',
  },
};

export const StatusBadge: React.FC<{
  status: BadgeVariant;
  customLabel?: string;
  compact?: boolean;
}> = ({ status, customLabel, compact = false }) => {
  const style = STATUS_MAP[status];
  const Icon = style.icon;
  return (
    <span
      className={`inline-flex items-center rounded-md border font-medium whitespace-nowrap shrink-0 ${
        compact ? 'gap-1 px-2 py-0.5 text-[11px]' : 'gap-1.5 px-2.5 py-1 text-xs'
      } ${style.bg} ${style.text} ${style.border}`}
    >
      <Icon
        className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'}
        aria-hidden="true"
      />
      <span>{customLabel ?? style.label}</span>
    </span>
  );
};
