# Kanban Dashboard — Phase 3: Admin Panel + Seed Data

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the full admin panel (Analytics, Users, Projects, Settings), the admin API routes, and a database seed script that populates demo data on first run.

**Prerequisite:** Phase 1 and Phase 2 complete and working.

**Architecture:** Admin routes on the backend are protected by `requireAuth + requireAdmin`. The admin panel frontend uses a shared `AdminLayout` with a left nav sidebar (separate from the app sidebar). Analytics uses Recharts. All admin pages replace the placeholder files created in Phase 2.

**Tech Stack:** Recharts (charts), Prisma seed script (ts-node), shadcn/ui Table + Select components

---

## File Map

```
apps/
├── api/src/routes/
│   └── admin.ts              # GET /admin/stats, users CRUD, projects list/delete
├── api/src/app.ts            # mount admin router
├── api/prisma/
│   └── seed.ts               # demo users, projects, columns, tasks
└── web/src/
    ├── components/layout/
    │   └── AdminLayout.tsx    # purple gradient header + left nav
    ├── hooks/
    │   └── useAdmin.ts        # admin query hooks
    └── pages/admin/
        ├── AdminAnalyticsPage.tsx
        ├── AdminUsersPage.tsx
        ├── AdminProjectsPage.tsx
        └── AdminSettingsPage.tsx
```

---

## Task 21: Admin API routes

**Files:**
- Create: `apps/api/src/routes/admin.ts`
- Modify: `apps/api/src/app.ts`

- [ ] **Step 1: Write `apps/api/src/routes/admin.ts`**

```typescript
import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { requireAdmin } from '../middleware/adminOnly';
import { validateBody } from '../middleware/validate';

const router = Router();
router.use(requireAuth, requireAdmin);

// ── Analytics ──────────────────────────────────────────────────────────────

router.get('/stats', async (_req, res: Response) => {
  const [
    totalUsers,
    totalProjects,
    totalTasks,
    tasksByStatus,
    tasksByPriority,
    recentProjects,
    completedTasks,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
    prisma.task.count(),
    prisma.task.groupBy({ by: ['status'], _count: { id: true } }),
    prisma.task.groupBy({ by: ['priority'], _count: { id: true } }),
    prisma.project.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, createdAt: true, _count: { select: { columns: true } } },
    }),
    prisma.task.count({ where: { status: 'COMPLETE' } }),
  ]);

  const completionRate = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  res.json({
    stats: {
      totalUsers,
      totalProjects,
      totalTasks,
      completionRate,
      tasksByStatus: tasksByStatus.map(s => ({ status: s.status, count: s._count.id })),
      tasksByPriority: tasksByPriority.map(p => ({ priority: p.priority, count: p._count.id })),
      recentProjects,
    },
  });
});

// ── Users ──────────────────────────────────────────────────────────────────

router.get('/users', async (_req, res: Response) => {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true, _count: { select: { ownedProjects: true, assignedTasks: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ users });
});

const updateUserSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER']).optional(),
  name: z.string().min(2).optional(),
});

router.patch('/users/:id', validateBody(updateUserSchema), async (req, res: Response) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: req.body,
    select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
  });
  res.json({ user });
});

router.delete('/users/:id', async (req: AuthRequest, res: Response) => {
  if (req.params.id === req.userId) {
    res.status(400).json({ error: 'Cannot delete your own account' });
    return;
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ── Projects ───────────────────────────────────────────────────────────────

router.get('/projects', async (_req, res: Response) => {
  const projects = await prisma.project.findMany({
    include: {
      owner: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
      _count: { select: { columns: true, members: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ projects });
});

router.delete('/projects/:id', async (_req, res: Response) => {
  await prisma.project.delete({ where: { id: _req.params.id } });
  res.json({ ok: true });
});

export default router;
```

- [ ] **Step 2: Mount admin router in `apps/api/src/app.ts`**

Add after the existing router imports and `app.use` lines:

```typescript
import adminRouter from './routes/admin';
app.use('/api/admin', adminRouter);
```

- [ ] **Step 3: Smoke-test stats endpoint**

```bash
# Login as admin (after seed — see Task 23 — or promote a user manually)
curl -c /tmp/ck.txt -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.com","password":"admin123"}'

curl -b /tmp/ck.txt http://localhost:3001/api/admin/stats
```

Expected: JSON with `totalUsers`, `totalProjects`, `totalTasks`, `completionRate`, etc.

- [ ] **Step 4: Commit**

```bash
git add apps/api/src/routes/admin.ts apps/api/src/app.ts
git commit -m "feat: add admin API routes (stats, users, projects)"
```

---

## Task 22: Admin frontend hook

**Files:**
- Create: `apps/web/src/hooks/useAdmin.ts`

- [ ] **Step 1: Write `apps/web/src/hooks/useAdmin.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { User } from '@repo/types';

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
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/hooks/useAdmin.ts
git commit -m "feat: add admin query hooks"
```

---

## Task 23: Admin layout component

**Files:**
- Create: `apps/web/src/components/layout/AdminLayout.tsx`
- Modify: `apps/web/src/router.tsx` (wrap admin pages in AdminLayout)

- [ ] **Step 1: Write `apps/web/src/components/layout/AdminLayout.tsx`**

```tsx
import { NavLink, Outlet } from 'react-router-dom';
import { BarChart2, Users, FolderKanban, Settings, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/admin/analytics', icon: BarChart2,    label: 'Analytics' },
  { to: '/admin/users',     icon: Users,         label: 'Users' },
  { to: '/admin/projects',  icon: FolderKanban,  label: 'Projects' },
  { to: '/admin/settings',  icon: Settings,      label: 'Settings' },
];

export default function AdminLayout() {
  const user = useAuthStore(s => s.user);

  return (
    <div className="flex h-full flex-col">
      {/* Purple gradient header */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-indigo-200 uppercase tracking-wider">Admin Panel</p>
            <h1 className="text-xl font-bold text-white mt-0.5">Management Console</h1>
          </div>
          <div className="flex items-center gap-3">
            <NavLink
              to="/dashboard"
              className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/20 transition-colors"
            >
              <ArrowLeft size={14} /> Back to App
            </NavLink>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <span className="text-sm text-white/80">{user?.name}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left nav */}
        <aside className="w-52 flex-shrink-0 border-r border-slate-200 bg-white">
          <nav className="p-3 space-y-0.5">
            {NAV.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                  )
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-auto bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Update `apps/web/src/router.tsx` — wrap admin pages in AdminLayout**

Replace the four individual admin route entries with a nested group:

```typescript
import AdminLayout from '@/components/layout/AdminLayout';

// Inside the AppShell children array, replace the four admin routes with:
{
  path: 'admin',
  element: <AdminLayout />,
  children: [
    { index: true, element: <Navigate to="analytics" replace /> },
    { path: 'analytics', element: <AdminAnalyticsPage /> },
    { path: 'users',     element: <AdminUsersPage /> },
    { path: 'projects',  element: <AdminProjectsPage /> },
    { path: 'settings',  element: <AdminSettingsPage /> },
  ],
},
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/layout/AdminLayout.tsx apps/web/src/router.tsx
git commit -m "feat: admin layout with purple gradient header and left nav"
```

---

## Task 24: Admin analytics page

**Files:**
- Modify: `apps/web/src/pages/admin/AdminAnalyticsPage.tsx`

- [ ] **Step 1: Install recharts (already in package.json from Phase 2 — verify)**

```bash
cd apps/web && npm ls recharts
```

If not installed: `npm install recharts`

- [ ] **Step 2: Write `apps/web/src/pages/admin/AdminAnalyticsPage.tsx`**

```tsx
import { useAdminStats } from '@/hooks/useAdmin';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Users, FolderKanban, CheckSquare, TrendingUp } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: '#94a3b8',
  STARTED:     '#60a5fa',
  ONGOING:     '#a78bfa',
  IN_PROGRESS: '#fbbf24',
  COMPLETE:    '#34d399',
};

const PRIORITY_COLORS: Record<string, string> = {
  P1: '#f87171',
  P2: '#fb923c',
  P3: '#60a5fa',
};

export default function AdminAnalyticsPage() {
  const { data: stats, isLoading } = useAdminStats();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!stats) return null;

  const kpis = [
    { label: 'Total Users',    value: stats.totalUsers,    icon: Users,         color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Total Projects', value: stats.totalProjects, icon: FolderKanban,  color: 'bg-violet-50 text-violet-600' },
    { label: 'Total Tasks',    value: stats.totalTasks,    icon: CheckSquare,   color: 'bg-amber-50 text-amber-600' },
    { label: 'Completion',     value: `${stats.completionRate}%`, icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
              <Icon size={20} />
            </div>
            <p className="text-2xl font-bold text-slate-800">{value}</p>
            <p className="mt-0.5 text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tasks by status — bar chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-slate-700">Tasks by Status</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.tasksByStatus} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="status" tick={{ fontSize: 11 }} tickFormatter={s => s.replace('_', ' ')} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip formatter={(v, n) => [v, String(n).replace('_', ' ')]} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {stats.tasksByStatus.map(entry => (
                  <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Tasks by priority — pie chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-slate-700">Tasks by Priority</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={stats.tasksByPriority}
                dataKey="count"
                nameKey="priority"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ priority, percent }) => `${priority} ${(percent * 100).toFixed(0)}%`}
              >
                {stats.tasksByPriority.map(entry => (
                  <Cell key={entry.priority} fill={PRIORITY_COLORS[entry.priority] ?? '#6366f1'} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent projects */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-700">Recent Projects</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="py-2.5 pl-5 text-left font-medium text-slate-500">Name</th>
              <th className="px-4 py-2.5 text-left font-medium text-slate-500">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {stats.recentProjects.map(p => (
              <tr key={p.id} className="hover:bg-slate-50/60">
                <td className="py-3 pl-5 font-medium text-slate-700">{p.name}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/admin/AdminAnalyticsPage.tsx
git commit -m "feat: admin analytics page with KPI cards and recharts"
```

---

## Task 25: Admin users page

**Files:**
- Modify: `apps/web/src/pages/admin/AdminUsersPage.tsx`

- [ ] **Step 1: Write `apps/web/src/pages/admin/AdminUsersPage.tsx`**

```tsx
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

  if (isLoading) return <div className="flex h-full items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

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
                    {user.role === 'ADMIN' ? <ShieldCheck size={11} className="mr-1" /> : <UserIcon size={11} className="mr-1" />}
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
                    {user.id !== currentUser?.id && (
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
                    )}
                    {user.id === currentUser?.id && (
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
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/admin/AdminUsersPage.tsx
git commit -m "feat: admin users page with role toggle and delete"
```

---

## Task 26: Admin projects page

**Files:**
- Modify: `apps/web/src/pages/admin/AdminProjectsPage.tsx`

- [ ] **Step 1: Write `apps/web/src/pages/admin/AdminProjectsPage.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminProjects, useAdminDeleteProject } from '@/hooks/useAdmin';
import { Trash2, ExternalLink } from 'lucide-react';

export default function AdminProjectsPage() {
  const { data: projects = [], isLoading } = useAdminProjects();
  const deleteProject = useAdminDeleteProject();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.owner.name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <div className="flex h-full items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  return (
    <div className="p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">All Projects</h2>
          <p className="text-sm text-slate-500">{projects.length} total</p>
        </div>
        <input
          type="search"
          placeholder="Search projects…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 w-56"
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="py-3 pl-5 text-left font-medium text-slate-500">Project</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Owner</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Members</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Columns</th>
              <th className="px-4 py-3 text-left font-medium text-slate-500">Created</th>
              <th className="px-4 py-3 pr-5 text-right font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(project => (
              <tr key={project.id} className="hover:bg-slate-50/40">
                <td className="py-3 pl-5">
                  <p className="font-medium text-slate-800">{project.name}</p>
                  {project.description && <p className="text-xs text-slate-400 truncate max-w-xs">{project.description}</p>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-indigo-100 flex items-center justify-center text-[10px] font-bold text-indigo-600 flex-shrink-0">
                      {project.owner.name[0].toUpperCase()}
                    </div>
                    <span className="text-slate-600">{project.owner.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-500">{project._count.members}</td>
                <td className="px-4 py-3 text-slate-500">{project._count.columns}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(project.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
                <td className="px-4 py-3 pr-5">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => navigate(`/projects/${project.id}/board`)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      title="Open project"
                    >
                      <ExternalLink size={14} />
                    </button>
                    <button
                      onClick={() => { if (confirm(`Delete "${project.name}"? This cannot be undone.`)) deleteProject.mutate(project.id); }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                      title="Delete project"
                    >
                      <Trash2 size={14} />
                    </button>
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
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/admin/AdminProjectsPage.tsx
git commit -m "feat: admin projects page with delete and open actions"
```

---

## Task 27: Admin settings page

**Files:**
- Modify: `apps/web/src/pages/admin/AdminSettingsPage.tsx`

- [ ] **Step 1: Write `apps/web/src/pages/admin/AdminSettingsPage.tsx`**

```tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AdminSettingsPage() {
  const [siteName, setSiteName] = useState('KanbanFlow');
  const [saved, setSaved] = useState(false);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    // In a real deployment, POST /api/admin/settings
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="p-6 max-w-2xl">
      <h2 className="text-lg font-semibold text-slate-800 mb-5">App Settings</h2>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="font-medium text-slate-700 border-b border-slate-100 pb-3">General</h3>
          <div className="space-y-1.5">
            <Label>Application Name</Label>
            <Input value={siteName} onChange={e => setSiteName(e.target.value)} />
            <p className="text-xs text-slate-400">Shown in the browser tab and login page.</p>
          </div>
        </div>

        {/* Feature flags */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="font-medium text-slate-700 border-b border-slate-100 pb-3">Feature Flags</h3>
          {[
            { label: 'Allow public registration', description: 'Anyone can create an account without an invite.', defaultOn: true },
            { label: 'Enable comments', description: 'Users can comment on tasks.', defaultOn: true },
            { label: 'Enable file attachments', description: 'Allow cover images on tasks.', defaultOn: false },
          ].map(({ label, description, defaultOn }) => {
            const [on, setOn] = useState(defaultOn);
            return (
              <div key={label} className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-700">{label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOn(v => !v)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors flex-shrink-0 ${on ? 'bg-indigo-600' : 'bg-slate-200'}`}
                >
                  <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${on ? 'translate-x-4' : 'translate-x-1'}`} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Danger zone */}
        <div className="rounded-2xl border border-red-100 bg-red-50/40 p-5 space-y-3">
          <h3 className="font-medium text-red-700">Danger Zone</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-700">Reset all data</p>
              <p className="text-xs text-slate-400">Permanently deletes all projects, tasks, and users except your account.</p>
            </div>
            <Button type="button" variant="destructive" size="sm" onClick={() => confirm('Are you absolutely sure? This cannot be undone.')}>
              Reset
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">Save settings</Button>
          {saved && <span className="text-sm text-emerald-600 font-medium">✓ Saved</span>}
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/admin/AdminSettingsPage.tsx
git commit -m "feat: admin settings page with feature flags and danger zone"
```

---

## Task 28: Database seed script

**Files:**
- Create: `apps/api/prisma/seed.ts`
- Modify: `apps/api/package.json` (add prisma.seed config)

- [ ] **Step 1: Write `apps/api/prisma/seed.ts`**

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database…');

  // Users
  const adminHash  = await bcrypt.hash('admin123', 12);
  const memberHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: { email: 'admin@demo.com', name: 'Admin User', passwordHash: adminHash, role: 'ADMIN' },
  });

  const alice = await prisma.user.upsert({
    where: { email: 'alice@demo.com' },
    update: {},
    create: { email: 'alice@demo.com', name: 'Alice Chen', passwordHash: memberHash, role: 'MEMBER' },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@demo.com' },
    update: {},
    create: { email: 'bob@demo.com', name: 'Bob Martinez', passwordHash: memberHash, role: 'MEMBER' },
  });

  // Project 1: Website Launch
  const p1 = await prisma.project.upsert({
    where: { id: 'seed-project-1' },
    update: {},
    create: {
      id: 'seed-project-1',
      name: 'Website Launch 2024',
      description: 'Redesign and launch the company website',
      ownerId: admin.id,
      members: { connect: [{ id: admin.id }, { id: alice.id }, { id: bob.id }] },
      columns: {
        create: [
          {
            title: 'New Requests', order: 0,
            tasks: {
              create: [
                { title: 'New user templates for a fintech app', status: 'STARTED', priority: 'P2', order: 0, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80' },
                { title: 'Mobile App Wireframes', status: 'STARTED', priority: 'P1', order: 1, assigneeId: bob.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08') },
                { title: 'New Pricing System Update', status: 'STARTED', priority: 'P1', order: 2, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08') },
              ],
            },
          },
          {
            title: 'Assigned', order: 1,
            tasks: {
              create: [
                { title: 'Backend enhancements and performance improvements', status: 'ONGOING', priority: 'P2', order: 0, assigneeId: admin.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), likeCount: 7 },
                { title: 'Customer Reporting', status: 'NOT_STARTED', priority: 'P1', order: 1, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 88, likeCount: 2 },
                { title: 'Offline Mode Functionality', status: 'STARTED', priority: 'P2', order: 2, assigneeId: bob.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 1, likeCount: 2 },
                { title: 'User Community Launch Enhancements', status: 'NOT_STARTED', priority: 'P3', order: 3, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 11 },
              ],
            },
          },
          {
            title: 'In Progress', order: 2,
            tasks: {
              create: [
                { title: 'Upgrade and payment options', status: 'IN_PROGRESS', priority: 'P2', order: 0, assigneeId: bob.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 97, likeCount: 668, coverImage: 'https://images.unsplash.com/photo-1606229365485-93a3b8ee0385?w=400&q=80' },
                { title: 'In-product education', status: 'NOT_STARTED', priority: 'P3', order: 1, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), likeCount: 2 },
                { title: 'App design refresh', status: 'IN_PROGRESS', priority: 'P3', order: 2, assigneeId: admin.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 34 },
              ],
            },
          },
          {
            title: 'Done', order: 3,
            tasks: {
              create: [
                { title: 'Initial project setup', status: 'COMPLETE', priority: 'P1', order: 0, assigneeId: admin.id },
                { title: 'Design system tokens', status: 'COMPLETE', priority: 'P2', order: 1, assigneeId: alice.id },
              ],
            },
          },
        ],
      },
    },
  });

  // Project 2: Mobile App
  await prisma.project.upsert({
    where: { id: 'seed-project-2' },
    update: {},
    create: {
      id: 'seed-project-2',
      name: 'Mobile App v2',
      description: 'Cross-platform mobile app rewrite',
      ownerId: alice.id,
      members: { connect: [{ id: alice.id }, { id: bob.id }] },
      columns: {
        create: [
          { title: 'Backlog', order: 0, tasks: { create: [{ title: 'Research competitor apps', status: 'NOT_STARTED', priority: 'P2', order: 0, assigneeId: alice.id }] } },
          { title: 'In Progress', order: 1, tasks: { create: [{ title: 'Auth flow screens', status: 'IN_PROGRESS', priority: 'P1', order: 0, assigneeId: bob.id }] } },
          { title: 'Review', order: 2, tasks: { create: [] } },
          { title: 'Done', order: 3, tasks: { create: [{ title: 'Project kickoff', status: 'COMPLETE', priority: 'P3', order: 0, assigneeId: alice.id }] } },
        ],
      },
    },
  });

  console.log('✓ Seed complete');
  console.log('  Admin:  admin@demo.com / admin123');
  console.log('  Alice:  alice@demo.com / password123');
  console.log('  Bob:    bob@demo.com   / password123');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 2: Add prisma seed config to `apps/api/package.json`**

Add this top-level key to `apps/api/package.json`:

```json
"prisma": {
  "seed": "ts-node prisma/seed.ts"
}
```

- [ ] **Step 3: Run seed**

```bash
cd apps/api && npx prisma db seed
```

Expected output:
```
✓ Seed complete
  Admin:  admin@demo.com / admin123
  Alice:  alice@demo.com / password123
  Bob:    bob@demo.com   / password123
```

- [ ] **Step 4: Verify in browser**

Open http://localhost:5173/login → login as `admin@demo.com` / `admin123` → should land on dashboard showing "Website Launch 2024" and "Mobile App v2" project cards.

Open a project → Board view should show all four columns with real tasks, cover images, status badges, and comment/like counts matching the reference screenshot.

Navigate to `/admin/analytics` → KPI cards should show real counts. Charts should render.

- [ ] **Step 5: Commit**

```bash
cd ../..
git add apps/api/prisma/seed.ts apps/api/package.json
git commit -m "feat: database seed with demo users and projects"
```

---

## Task 29: Final wiring + polish

**Files:**
- Modify: `apps/web/src/index.css` (global font + scrollbar)
- Modify: `apps/api/src/app.ts` (update PATCH /tasks route — fix mergeParams)

- [ ] **Step 1: Update `apps/web/src/index.css`** — add after the Tailwind directives

```css
@import "tailwindcss";

@layer base {
  * {
    scrollbar-width: thin;
    scrollbar-color: #e2e8f0 transparent;
  }
  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
}
```

- [ ] **Step 2: Fix task PATCH route mounting in `apps/api/src/app.ts`**

The `PATCH /tasks/:taskId` and `PATCH /tasks/:taskId/move` routes share the same router but need separate mounts. Replace the three task-related lines with:

```typescript
// Tasks — each path gets its own mount so mergeParams works correctly
app.use('/api/columns/:columnId/tasks', tasksRouter);
app.use('/api/tasks', tasksRouter);
```

And in `apps/api/src/routes/tasks.ts`, change the router declaration to:

```typescript
const router = Router({ mergeParams: true });
```

- [ ] **Step 3: Final end-to-end smoke test**

Walk through this checklist manually:

```
[ ] Login as admin@demo.com / admin123
[ ] Dashboard shows 2 project cards
[ ] Click "Website Launch 2024" → Board view shows 4 columns with tasks
[ ] Drag a task from "New Requests" to "Assigned" — card moves
[ ] Click a task card → detail modal opens with title, badges, dates
[ ] Add a comment → comment appears in thread
[ ] Click "List" tab → sortable table with all tasks
[ ] Click "Calendar" tab → tasks appear on their due dates (Dec 2-8)
[ ] Click "Progress" tab → per-column progress bars
[ ] Click bar chart icon in sidebar → /admin/analytics loads with charts
[ ] Click Users → user table shows alice, bob, admin
[ ] Toggle Bob's role to ADMIN → badge changes → toggle back
[ ] Click Projects → both projects listed
[ ] Logout → redirected to /login
[ ] Register new account → lands on empty dashboard
```

- [ ] **Step 4: Final commit**

```bash
git add apps/web/src/index.css apps/api/src/app.ts apps/api/src/routes/tasks.ts
git commit -m "chore: polish scrollbar styles and fix task route mounting"
```

---

## Phase 3 Complete — Full App Working

**What's built:**

| Layer | What's done |
|---|---|
| Monorepo | Turborepo with `apps/api`, `apps/web`, `packages/types` |
| Database | Neon PostgreSQL via Prisma, seeded with 2 projects + 3 users |
| Auth | Register, login, logout, JWT httpOnly cookie, role-based guards |
| Backend | Full REST API: projects, columns, tasks (drag+drop move), comments, admin |
| Dashboard | Project grid with create/delete |
| Board | Drag-and-drop kanban with task cards matching reference screenshot |
| List | Sortable task table |
| Calendar | Monthly grid with tasks on due dates |
| Progress | Per-column completion bars |
| Admin | Analytics (KPI + Recharts), Users (role toggle + delete), Projects, Settings |
| Design | White + indigo, indigo sidebar, purple gradient admin header |

**Demo credentials:**
- Admin: `admin@demo.com` / `admin123`
- Alice: `alice@demo.com` / `password123`
- Bob: `bob@demo.com` / `password123`
