import type { Priority } from '@repo/types';
import { cn } from '@/lib/utils';

const PRIORITY_CONFIG: Record<Priority, { className: string }> = {
  P1: { className: 'bg-red-100 text-red-700' },
  P2: { className: 'bg-orange-100 text-orange-700' },
  P3: { className: 'bg-blue-100 text-blue-700' },
};

export default function PriorityBadge({ priority }: { priority: Priority }) {
  const cfg = PRIORITY_CONFIG[priority];
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold', cfg.className)}>
      {priority}
    </span>
  );
}
