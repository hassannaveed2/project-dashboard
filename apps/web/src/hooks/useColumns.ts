import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Column } from '@repo/types';

export function useCreateColumn(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (title: string) =>
      api.post<{ column: Column }>(`/projects/${projectId}/columns`, { title }).then((r) => r.data.column),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', projectId] }),
  });
}

export function useDeleteColumn(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (columnId: string) => api.delete(`/projects/${projectId}/columns/${columnId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', projectId] }),
  });
}
