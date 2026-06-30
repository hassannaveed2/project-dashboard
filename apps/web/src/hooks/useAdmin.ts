import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { User } from '@repo/types';

// ── Stats ──────────────────────────────────────────────────────────────────

export interface AdminStats {
  totalUsers: number;
  totalProjects: number;
  totalTasks: number;
  completionRate: number;
  tasksByStatus: { status: string; count: number }[];
  tasksByPriority: { priority: string; count: number }[];
  recentProjects: { id: string; name: string; createdAt: string }[];
}

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<{ stats: AdminStats }>('/admin/stats').then(r => r.data.stats),
  });
}

// ── Users ──────────────────────────────────────────────────────────────────

export interface AdminUser extends User {
  _count: { ownedProjects: number; assignedTasks: number };
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get<{ users: AdminUser[] }>('/admin/users').then(r => r.data.users),
  });
}

export function useUpdateUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: 'ADMIN' | 'MEMBER' }) =>
      api.patch(`/admin/users/${id}`, { role }).then(r => r.data.user),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
}

// ── Projects ───────────────────────────────────────────────────────────────

export interface AdminProject {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  owner: User;
  _count: { columns: number; members: number };
}

export function useAdminProjects() {
  return useQuery({
    queryKey: ['admin', 'projects'],
    queryFn: () => api.get<{ projects: AdminProject[] }>('/admin/projects').then(r => r.data.projects),
  });
}

export function useAdminDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/admin/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  });
}
