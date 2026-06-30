import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Task, TaskStatus, Priority } from '@repo/types';

interface TaskPayload {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  assigneeId?: string | null;
  dueDate?: string | null;
  startDate?: string | null;
  coverImage?: string | null;
}

export function useCreateTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ columnId, ...body }: TaskPayload & { columnId: string }) =>
      api.post<{ task: Task }>(`/columns/${columnId}/tasks`, body).then((r) => r.data.task),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', projectId] }),
  });
}

export function useUpdateTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, ...body }: Partial<TaskPayload> & { taskId: string }) =>
      api.patch<{ task: Task }>(`/tasks/${taskId}`, body).then((r) => r.data.task),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', projectId] }),
  });
}

export function useMoveTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, columnId, order }: { taskId: string; columnId: string; order: number }) =>
      api.patch(`/tasks/${taskId}/move`, { columnId, order }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', projectId] }),
  });
}

export function useDeleteTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => api.delete(`/tasks/${taskId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', projectId] }),
  });
}
