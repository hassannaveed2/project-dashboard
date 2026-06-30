import { useState } from 'react';
import { useAdminUsers, useUpdateUserRole, useDeleteUser } from '@/hooks/useAdmin';
import { useAuthStore } from '@/stores/authStore';
import { Trash2, ShieldCheck, User as UserIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function AdminUsersPage() {
  const { data: users = [], isLoading } = useAdminUsers();
  const updateRole = useUpdateUserRole();
  const deleteUser = useDeleteUser();
  const currentUser = useAuthStore(s => s.user);
  const [search, setSearch] = useState('');

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Users</h2>
          <p className="text-sm text-slate-500">{users.length} total</p>
        </div>
        <input
          type="search"
          placeholder="Search users…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 w-56"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="py-3 pl-5 text-left font-medium text-slate-500">User</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Role</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Projects</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Tasks</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Joined</th>
              <th className="px-4 py-3 pr-5 text-right font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(user => (
              <tr key={user.id} className="hover:bg-slate-50/40">
                <td className="py-3 pl-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-600 flex-shrink-0">
                      {user.name[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{user.name}</p>
                      <p className="text-xs text-slate-400">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    className={user.role === 'ADMIN'
                      ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-100'}
                  >
                    {user.role === 'ADMIN'
                      ? <ShieldCheck size={11} className="mr-1" />
                      : <UserIcon size={11} className="mr-1" />}
                    {user.role}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-slate-500">{user._count.ownedProjects}</td>
                <td className="px-4 py-3 text-slate-500">{user._count.assignedTasks}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
                <td className="px-4 py-3 pr-5">
                  <div className="flex items-center justify-end gap-2">
                    {user.id !== currentUser?.id ? (
                      <>
                        <button
                          onClick={() => updateRole.mutate({ id: user.id, role: user.role === 'ADMIN' ? 'MEMBER' : 'ADMIN' })}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
                          disabled={updateRole.isPending}
                        >
                          {user.role === 'ADMIN' ? 'Make Member' : 'Make Admin'}
                        </button>
                        <button
                          onClick={() => { if (confirm(`Delete ${user.name}?`)) deleteUser.mutate(user.id); }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : (
                      <span className="text-xs text-slate-300 italic">You</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
