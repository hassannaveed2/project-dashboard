import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { ProjectWithColumns, Task } from '@repo/types';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import UserAvatar from '@/components/shared/UserAvatar';
import TaskDetailModal from '@/components/board/TaskDetailModal';
import { MessageSquare } from 'lucide-react';

export default function ListPage() {
  const { project } = useOutletContext<{ project: ProjectWithColumns }>();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const allTasks = project.columns.flatMap((col) =>
    col.tasks.map((t) => ({ ...t, columnTitle: col.title }))
  );

  return (
    <div className="h-full overflow-auto p-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="py-3 pl-5 pr-3 text-left font-medium text-slate-500">Task</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Status</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Priority</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Column</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Assignee</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Due Date</th>
              <th className="py-3 pl-3 pr-5 text-right font-medium text-slate-500">Comments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {allTasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  No tasks yet
                </td>
              </tr>
            ) : (
              allTasks.map((task) => (
                <tr
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="cursor-pointer transition-colors hover:bg-indigo-50/40"
                >
                  <td className="py-3 pl-5 pr-3 font-medium text-slate-800">{task.title}</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="px-3 py-3">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-3 py-3 text-slate-500">{task.columnTitle}</td>
                  <td className="px-3 py-3">
                    {task.assignee ? (
                      <div className="flex items-center gap-1.5">
                        <UserAvatar user={task.assignee} />
                        <span className="text-slate-600">{task.assignee.name}</span>
                      </div>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-slate-500">
                    {task.dueDate ? (
                      new Date(task.dueDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right">
                    <span className="flex items-center justify-end gap-1 text-slate-400">
                      <MessageSquare size={13} />
                      {task.commentCount}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          projectId={project.id}
          onClose={() => setSelectedTask(null)}
        />
      )}
    </div>
  );
}
