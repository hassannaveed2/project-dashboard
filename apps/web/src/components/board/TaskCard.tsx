import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task } from '@repo/types';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import UserAvatar from '@/components/shared/UserAvatar';
import { MessageSquare, ThumbsUp } from 'lucide-react';

const STATUS_BAR_COLOR: Record<string, string> = {
  NOT_STARTED: 'bg-slate-300',
  STARTED: 'bg-blue-400',
  ONGOING: 'bg-violet-500',
  IN_PROGRESS: 'bg-amber-400',
  COMPLETE: 'bg-emerald-500',
};

interface Props {
  task: Task;
  onClick: () => void;
}

export default function TaskCard({ task, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:shadow-md"
    >
      <div className="mb-3 h-1 w-full rounded-full bg-slate-100">
        <div className={`h-full w-1/2 rounded-full ${STATUS_BAR_COLOR[task.status]}`} />
      </div>

      {task.coverImage && (
        <img src={task.coverImage} alt="" className="mb-3 h-28 w-full rounded-lg object-cover" />
      )}

      <p className="text-sm font-medium leading-snug text-slate-800">{task.title}</p>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {task.assignee && <UserAvatar user={task.assignee} />}
          {(task.startDate || task.dueDate) && (
            <span className="text-xs text-slate-400">
              {task.startDate
                ? new Date(task.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : ''}
              {task.startDate && task.dueDate ? ' – ' : ''}
              {task.dueDate
                ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <span className="flex items-center gap-0.5 text-xs">
            <MessageSquare size={12} />
            {task.commentCount}
          </span>
          <span className="flex items-center gap-0.5 text-xs">
            <ThumbsUp size={12} />
            {task.likeCount}
          </span>
        </div>
      </div>
    </div>
  );
}
