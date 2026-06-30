import type { TaskStatus } from '@repo/types';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<TaskStatus, { label: string; className: string }> = {
  NOT_STARTED: { label: 'Not Started', className: 'bg-slate-100 text-slate-600' },
  STARTED:     { label: 'Started',     className: 'bg-blue-100 text-blue-700' },
  ONGOING:     { label: 'Ongoing',     className: 'bg-violet-100 text-violet-700' },
  IN_PROGRESS: { label: 'In Progress', className: 'bg-amber-100 text-amber-700' },
  COMPLETE:    { label: 'Complete',    className: 'bg-emerald-100 text-emerald-700' },
};

export default function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', cfg.className)}>
      {cfg.label}
    </span>
  );
}
