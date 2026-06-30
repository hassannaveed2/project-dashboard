import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Task, Comment } from '@repo/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import UserAvatar from '@/components/shared/UserAvatar';
import { useUpdateTask, useDeleteTask } from '@/hooks/useTasks';
import { useAuthStore } from '@/stores/authStore';
import { MessageSquare, Trash2 } from 'lucide-react';
import api from '@/lib/api';

interface Props {
  task: Task;
  projectId: string;
  onClose: () => void;
}

const STATUSES = ['NOT_STARTED', 'STARTED', 'ONGOING', 'IN_PROGRESS', 'COMPLETE'] as const;

export default function TaskDetailModal({ task, projectId, onClose }: Props) {
  const [comment, setComment] = useState('');
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const updateTask = useUpdateTask(projectId);
  const deleteTask = useDeleteTask(projectId);

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', task.id],
    queryFn: () =>
      api.get<{ comments: Comment[] }>(`/tasks/${task.id}/comments`).then((r) => r.data.comments),
  });

  const addComment = useMutation({
    mutationFn: (body: string) => api.post(`/tasks/${task.id}/comments`, { body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments', task.id] });
      setComment('');
    },
  });

  function handleDelete() {
    deleteTask.mutate(task.id, { onSuccess: onClose });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="text-lg leading-snug">{task.title}</DialogTitle>
            <button
              onClick={handleDelete}
              className="flex-shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => updateTask.mutate({ taskId: task.id, status: s })}
                className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  task.status === s
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 text-slate-500 hover:border-indigo-300'
                }`}
              >
                {s.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          {task.assignee && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <UserAvatar user={task.assignee} size="md" />
              <span>{task.assignee.name}</span>
            </div>
          )}

          {(task.startDate || task.dueDate) && (
            <p className="text-sm text-slate-500">
              {task.startDate && new Date(task.startDate).toLocaleDateString()}
              {task.startDate && task.dueDate && ' → '}
              {task.dueDate && new Date(task.dueDate).toLocaleDateString()}
            </p>
          )}

          {task.description && <p className="text-sm text-slate-600">{task.description}</p>}

          <div className="border-t pt-4">
            <h4 className="mb-3 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <MessageSquare size={14} /> Comments ({comments.length})
            </h4>
            <div className="mb-3 max-h-48 space-y-3 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2">
                  <UserAvatar user={c.author} />
                  <div className="flex-1 rounded-lg bg-slate-50 px-3 py-2">
                    <p className="text-xs font-medium text-slate-700">{c.author.name}</p>
                    <p className="text-sm text-slate-600">{c.body}</p>
                  </div>
                </div>
              ))}
            </div>
            {user && (
              <div className="flex gap-2">
                <UserAvatar user={user} />
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addComment.mutate(comment);
                  }}
                >
                  <Input
                    placeholder="Add a comment…"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="bg-indigo-600 hover:bg-indigo-700"
                    disabled={!comment || addComment.isPending}
                  >
                    Post
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
