import { STATUS_LABELS } from '../types';

const COLOR_MAP: Record<string, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FULFILLED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PASSED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SCREENING_PASSED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  NEGATIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  APPROVED: 'bg-blue-50 text-blue-700 border-blue-200',
  CHECKED_IN: 'bg-blue-50 text-blue-700 border-blue-200',
  ISSUED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  UPCOMING: 'bg-sky-50 text-sky-700 border-sky-200',
  SCHEDULED: 'bg-sky-50 text-sky-700 border-sky-200',
  ROUTINE: 'bg-slate-100 text-slate-700 border-slate-200',
  QUARANTINE: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PARTIALLY_FULFILLED: 'bg-amber-50 text-amber-700 border-amber-200',
  URGENT: 'bg-orange-50 text-orange-700 border-orange-200',
  EMERGENCY: 'bg-rose-100 text-rose-800 border-rose-300 font-semibold',
  POSITIVE: 'bg-rose-50 text-rose-700 border-rose-200',
  DISCARDED: 'bg-rose-50 text-rose-700 border-rose-200',
  EXPIRED: 'bg-rose-50 text-rose-700 border-rose-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  SCREENING_DEFERRED: 'bg-orange-50 text-orange-700 border-orange-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
};

export function StatusBadge({ status }: { status: string }) {
  const cls =
    COLOR_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}
