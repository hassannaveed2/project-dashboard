import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Column, Task } from '@repo/types';
import TaskCard from './TaskCard';
import { Plus } from 'lucide-react';

interface Props {
  column: Column;
  onTaskClick: (task: Task) => void;
  onAddTask: (columnId: string) => void;
}

export default function KanbanColumn({ column, onTaskClick, onAddTask }: Props) {
  const { setNodeRef } = useDroppable({ id: column.id });

  return (
    <div className="flex w-72 flex-shrink-0 flex-col rounded-2xl bg-slate-100/60 p-3">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-700">{column.title}</h3>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-200 px-1.5 text-xs font-medium text-slate-500">
            {column.tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(column.id)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-indigo-600 transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>

      <div ref={setNodeRef} className="flex min-h-12 flex-col gap-2">
        <SortableContext items={column.tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {column.tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
