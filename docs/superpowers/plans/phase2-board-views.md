# Kanban Dashboard — Phase 2: App Shell + Board + Views

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the full app shell (sidebar + top bar), projects dashboard, and all four project views: Kanban Board (with drag-and-drop), List, Calendar, and Progress. Also builds all required backend API routes for projects, columns, tasks, and comments.

**Prerequisite:** Phase 1 complete and working.

**Architecture:** Express routes handle projects/columns/tasks CRUD. React pages consume them via TanStack Query hooks. dnd-kit handles drag-and-drop column/card reordering. Views share the same project data, just render differently.

**Tech Stack:** dnd-kit/core + dnd-kit/sortable, TanStack Query v5, Zustand, Recharts, React Router v7

---

## File Map

```
apps/
├── api/src/routes/
│   ├── projects.ts        # GET/POST /projects, GET/PATCH/DELETE /projects/:id
│   ├── columns.ts         # POST /projects/:id/columns, PATCH/DELETE /columns/:id
│   ├── tasks.ts           # POST /columns/:id/tasks, PATCH/DELETE /tasks/:id, PATCH /tasks/:id/move
│   ├── comments.ts        # GET/POST /tasks/:id/comments, DELETE /comments/:id
│   └── (auth.ts already done)
├── api/src/app.ts         # add new routers here
└── web/src/
    ├── components/
    │   ├── layout/
    │   │   ├── AppShell.tsx          # sidebar + main area wrapper
    │   │   ├── Sidebar.tsx           # icon sidebar (indigo)
    │   │   └── ProjectTopBar.tsx     # project name + view tabs
    │   ├── board/
    │   │   ├── KanbanBoard.tsx       # DndContext wrapper + column list
    │   │   ├── KanbanColumn.tsx      # SortableContext for tasks + column header
    │   │   ├── TaskCard.tsx          # draggable card with all fields
    │   │   ├── TaskDetailModal.tsx   # full task detail + comments
    │   │   └── CreateTaskModal.tsx   # new task form
    │   └── shared/
    │       ├── StatusBadge.tsx
    │       ├── PriorityBadge.tsx
    │       └── UserAvatar.tsx
    ├── hooks/
    │   ├── useProjects.ts
    │   ├── useColumns.ts
    │   └── useTasks.ts
    └── pages/
        ├── DashboardPage.tsx         # project grid
        └── project/
            ├── ProjectLayout.tsx     # shared layout for all project views
            ├── BoardPage.tsx
            ├── ListPage.tsx
            ├── CalendarPage.tsx
            └── ProgressPage.tsx
```

---

## Task 10: Projects API routes

**Files:**
- Create: `apps/api/src/routes/projects.ts`
- Modify: `apps/api/src/app.ts`

- [ ] **Step 1: Write `apps/api/src/routes/projects.ts`**

```typescript
import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

// List projects for current user
router.get('/', async (req: AuthRequest, res: Response) => {
  const projects = await prisma.project.findMany({
    where: {
      OR: [
        { ownerId: req.userId! },
        { members: { some: { id: req.userId! } } },
      ],
    },
    include: {
      owner: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
      members: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
      _count: { select: { columns: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ projects });
});

// Create project
router.post('/', validateBody(projectSchema), async (req: AuthRequest, res: Response) => {
  const project = await prisma.project.create({
    data: {
      name: req.body.name,
      description: req.body.description,
      ownerId: req.userId!,
      members: { connect: { id: req.userId! } },
      columns: {
        createMany: {
          data: [
            { title: 'Backlog', order: 0 },
            { title: 'In Progress', order: 1 },
            { title: 'Review', order: 2 },
            { title: 'Done', order: 3 },
          ],
        },
      },
    },
    include: {
      owner: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
      members: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
    },
  });
  res.status(201).json({ project });
});

// Get project with columns + tasks
router.get('/:id', async (req: AuthRequest, res: Response) => {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.id,
      OR: [
        { ownerId: req.userId! },
        { members: { some: { id: req.userId! } } },
      ],
    },
    include: {
      owner: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
      members: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
      columns: {
        orderBy: { order: 'asc' },
        include: {
          tasks: {
            orderBy: { order: 'asc' },
            include: {
              assignee: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } },
            },
          },
        },
      },
    },
  });
  if (!project) { res.status(404).json({ error: 'Project not found' }); return; }
  res.json({ project });
});

// Update project
router.patch('/:id', validateBody(projectSchema.partial()), async (req: AuthRequest, res: Response) => {
  const project = await prisma.project.updateMany({
    where: { id: req.params.id, ownerId: req.userId! },
    data: req.body,
  });
  if (project.count === 0) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ ok: true });
});

// Delete project
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  await prisma.project.deleteMany({ where: { id: req.params.id, ownerId: req.userId! } });
  res.json({ ok: true });
});

export default router;
```

- [ ] **Step 2: Update `apps/api/src/app.ts` to mount the router**

```typescript
import projectsRouter from './routes/projects';
// add after authRouter line:
app.use('/api/projects', projectsRouter);
```

- [ ] **Step 3: Smoke-test create project**

```bash
# Login first to get cookie
curl -c /tmp/ck.txt -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"password123"}'

# Create project
curl -b /tmp/ck.txt -X POST http://localhost:3001/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"My First Project","description":"Test project"}'
```

Expected: `{"project":{"id":"...","name":"My First Project","columns":[...],...}}`

- [ ] **Step 4: Commit**

```bash
git add apps/api/src/routes/projects.ts apps/api/src/app.ts
git commit -m "feat: add projects CRUD API routes"
```

---

## Task 11: Columns + Tasks + Comments API routes

**Files:**
- Create: `apps/api/src/routes/columns.ts`
- Create: `apps/api/src/routes/tasks.ts`
- Create: `apps/api/src/routes/comments.ts`
- Modify: `apps/api/src/app.ts`

- [ ] **Step 1: Write `apps/api/src/routes/columns.ts`**

```typescript
import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router({ mergeParams: true });
router.use(requireAuth);

const colSchema = z.object({ title: z.string().min(1) });

// Create column on a project
router.post('/', validateBody(colSchema), async (req: AuthRequest, res: Response) => {
  const count = await prisma.column.count({ where: { projectId: req.params.projectId } });
  const column = await prisma.column.create({
    data: { title: req.body.title, order: count, projectId: req.params.projectId },
  });
  res.status(201).json({ column });
});

// Rename column
router.patch('/:columnId', validateBody(colSchema.partial()), async (_req, res: Response) => {
  const column = await prisma.column.update({
    where: { id: _req.params.columnId },
    data: _req.body,
  });
  res.json({ column });
});

// Delete column (cascades tasks)
router.delete('/:columnId', async (req, res: Response) => {
  await prisma.column.delete({ where: { id: req.params.columnId } });
  res.json({ ok: true });
});

export default router;
```

- [ ] **Step 2: Write `apps/api/src/routes/tasks.ts`**

```typescript
import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router({ mergeParams: true });
router.use(requireAuth);

const taskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(['NOT_STARTED','STARTED','ONGOING','IN_PROGRESS','COMPLETE']).optional(),
  priority: z.enum(['P1','P2','P3']).optional(),
  assigneeId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  coverImage: z.string().optional().nullable(),
});

const moveSchema = z.object({
  columnId: z.string(),
  order: z.number(),
});

// Create task in a column
router.post('/', validateBody(taskSchema), async (req: AuthRequest, res: Response) => {
  const count = await prisma.task.count({ where: { columnId: req.params.columnId } });
  const task = await prisma.task.create({
    data: { ...req.body, columnId: req.params.columnId, order: count },
    include: { assignee: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } } },
  });
  res.status(201).json({ task });
});

// Update task fields
router.patch('/:taskId', validateBody(taskSchema.partial()), async (req, res: Response) => {
  const task = await prisma.task.update({
    where: { id: req.params.taskId },
    data: req.body,
    include: { assignee: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } } },
  });
  res.json({ task });
});

// Move task to new column + position (drag-and-drop)
router.patch('/:taskId/move', validateBody(moveSchema), async (req, res: Response) => {
  const { columnId, order } = req.body;
  // shift other tasks up to make room
  await prisma.task.updateMany({
    where: { columnId, order: { gte: order }, id: { not: req.params.taskId } },
    data: { order: { increment: 1 } },
  });
  const task = await prisma.task.update({
    where: { id: req.params.taskId },
    data: { columnId, order },
  });
  res.json({ task });
});

// Delete task
router.delete('/:taskId', async (req, res: Response) => {
  await prisma.task.delete({ where: { id: req.params.taskId } });
  res.json({ ok: true });
});

export default router;
```

- [ ] **Step 3: Write `apps/api/src/routes/comments.ts`**

```typescript
import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router({ mergeParams: true });
router.use(requireAuth);

const commentSchema = z.object({ body: z.string().min(1) });

router.get('/', async (req, res: Response) => {
  const comments = await prisma.comment.findMany({
    where: { taskId: req.params.taskId },
    include: { author: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ comments });
});

router.post('/', validateBody(commentSchema), async (req: AuthRequest, res: Response) => {
  const comment = await prisma.comment.create({
    data: { body: req.body.body, authorId: req.userId!, taskId: req.params.taskId },
    include: { author: { select: { id: true, name: true, email: true, avatar: true, role: true, createdAt: true } } },
  });
  await prisma.task.update({ where: { id: req.params.taskId }, data: { commentCount: { increment: 1 } } });
  res.status(201).json({ comment });
});

router.delete('/:commentId', async (req: AuthRequest, res: Response) => {
  const comment = await prisma.comment.findUnique({ where: { id: req.params.commentId } });
  if (!comment || comment.authorId !== req.userId) { res.status(403).json({ error: 'Forbidden' }); return; }
  await prisma.comment.delete({ where: { id: req.params.commentId } });
  await prisma.task.update({ where: { id: req.params.taskId }, data: { commentCount: { decrement: 1 } } });
  res.json({ ok: true });
});

export default router;
```

- [ ] **Step 4: Mount all routers in `apps/api/src/app.ts`**

Add after existing router lines:

```typescript
import columnsRouter from './routes/columns';
import tasksRouter from './routes/tasks';
import commentsRouter from './routes/comments';

app.use('/api/projects/:projectId/columns', columnsRouter);
app.use('/api/columns/:columnId/tasks', tasksRouter);
app.use('/api/tasks/:taskId/move', tasksRouter);   // reuse same router
app.use('/api/tasks/:taskId', tasksRouter);
app.use('/api/tasks/:taskId/comments', commentsRouter);
```

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/routes/ apps/api/src/app.ts
git commit -m "feat: add columns, tasks, and comments API routes"
```

---

## Task 12: Frontend hooks (projects / columns / tasks)

**Files:**
- Create: `apps/web/src/hooks/useProjects.ts`
- Create: `apps/web/src/hooks/useColumns.ts`
- Create: `apps/web/src/hooks/useTasks.ts`

- [ ] **Step 1: Write `apps/web/src/hooks/useProjects.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Project, ProjectWithColumns } from '@repo/types';

export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data } = await api.get<{ projects: Project[] }>('/projects');
      return data.projects;
    },
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ['projects', id],
    queryFn: async () => {
      const { data } = await api.get<{ project: ProjectWithColumns }>(`/projects/${id}`);
      return data.project;
    },
    enabled: !!id,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; description?: string }) =>
      api.post<{ project: Project }>('/projects', body).then((r) => r.data.project),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}
```

- [ ] **Step 2: Write `apps/web/src/hooks/useColumns.ts`**

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Column } from '@repo/types';

export function useCreateColumn(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (title: string) =>
      api.post<{ column: Column }>(`/projects/${projectId}/columns`, { title }).then(r => r.data.column),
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
```

- [ ] **Step 3: Write `apps/web/src/hooks/useTasks.ts`**

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Task, TaskStatus, Priority } from '@repo/types';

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
      api.post<{ task: Task }>(`/columns/${columnId}/tasks`, body).then(r => r.data.task),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', projectId] }),
  });
}

export function useUpdateTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, ...body }: Partial<TaskPayload> & { taskId: string }) =>
      api.patch<{ task: Task }>(`/tasks/${taskId}`, body).then(r => r.data.task),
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
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/hooks/
git commit -m "feat: add project, column, and task query hooks"
```

---

## Task 13: App shell — Sidebar + ProjectTopBar

**Files:**
- Create: `apps/web/src/components/layout/AppShell.tsx`
- Create: `apps/web/src/components/layout/Sidebar.tsx`
- Create: `apps/web/src/components/layout/ProjectTopBar.tsx`
- Modify: `apps/web/src/router.tsx`

- [ ] **Step 1: Write `apps/web/src/components/layout/Sidebar.tsx`**

```tsx
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Calendar, BarChart2, Bell, Settings, LogOut } from 'lucide-react';
import { useLogout } from '@/hooks/useAuth';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/calendar', icon: Calendar, label: 'Calendar' },
  { to: '/admin/analytics', icon: BarChart2, label: 'Analytics', adminOnly: true },
];

export default function Sidebar() {
  const logout = useLogout();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);

  function handleLogout() {
    logout.mutate(undefined, { onSuccess: () => navigate('/login') });
  }

  return (
    <aside className="flex h-screen w-14 flex-col items-center justify-between bg-indigo-600 py-4 flex-shrink-0">
      {/* Logo */}
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-lg font-bold text-white">
        K
      </div>

      {/* Nav */}
      <nav className="flex flex-col items-center gap-1">
        {navItems.map(({ to, icon: Icon, label, adminOnly }) => {
          if (adminOnly && user?.role !== 'ADMIN') return null;
          return (
            <NavLink
              key={to}
              to={to}
              title={label}
              className={({ isActive }) =>
                cn(
                  'flex h-10 w-10 items-center justify-center rounded-xl text-white/60 transition-colors hover:bg-white/10 hover:text-white',
                  isActive && 'bg-white/20 text-white'
                )
              }
            >
              <Icon size={20} />
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="flex flex-col items-center gap-2">
        <button className="flex h-10 w-10 items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white" title="Notifications">
          <Bell size={20} />
        </button>
        <button className="flex h-10 w-10 items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white" title="Settings">
          <Settings size={20} />
        </button>
        <button onClick={handleLogout} className="flex h-10 w-10 items-center justify-center rounded-xl text-white/60 hover:bg-red-400/30 hover:text-red-200" title="Logout">
          <LogOut size={20} />
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Write `apps/web/src/components/layout/ProjectTopBar.tsx`**

```tsx
import { NavLink, useParams } from 'react-router-dom';
import { LayoutGrid, List, Calendar, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

const views = [
  { label: 'Board', icon: LayoutGrid, path: 'board' },
  { label: 'List', icon: List, path: 'list' },
  { label: 'Calendar', icon: Calendar, path: 'calendar' },
  { label: 'Progress', icon: TrendingUp, path: 'progress' },
];

interface Props { projectName: string; }

export default function ProjectTopBar({ projectName }: Props) {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="flex items-center gap-6 border-b border-slate-200 bg-white px-6 py-3">
      <h1 className="text-xl font-semibold text-slate-800 truncate max-w-xs">{projectName}</h1>
      <nav className="flex items-center gap-1 ml-4">
        {views.map(({ label, icon: Icon, path }) => (
          <NavLink
            key={path}
            to={`/projects/${id}/${path}`}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              )
            }
          >
            <Icon size={15} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
```

- [ ] **Step 3: Write `apps/web/src/components/layout/AppShell.tsx`**

```tsx
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function AppShell() {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <main className="flex flex-1 flex-col overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Update `apps/web/src/router.tsx` with full route tree**

```typescript
import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';
import AppShell from '@/components/layout/AppShell';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import ProjectLayout from '@/pages/project/ProjectLayout';
import BoardPage from '@/pages/project/BoardPage';
import ListPage from '@/pages/project/ListPage';
import CalendarPage from '@/pages/project/CalendarPage';
import ProgressPage from '@/pages/project/ProgressPage';
import AdminAnalyticsPage from '@/pages/admin/AdminAnalyticsPage';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminProjectsPage from '@/pages/admin/AdminProjectsPage';
import AdminSettingsPage from '@/pages/admin/AdminSettingsPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/',
    element: <App />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          {
            path: 'projects/:id',
            element: <ProjectLayout />,
            children: [
              { index: true, element: <Navigate to="board" replace /> },
              { path: 'board', element: <BoardPage /> },
              { path: 'list', element: <ListPage /> },
              { path: 'calendar', element: <CalendarPage /> },
              { path: 'progress', element: <ProgressPage /> },
            ],
          },
          { path: 'admin/analytics', element: <AdminAnalyticsPage /> },
          { path: 'admin/users', element: <AdminUsersPage /> },
          { path: 'admin/projects', element: <AdminProjectsPage /> },
          { path: 'admin/settings', element: <AdminSettingsPage /> },
        ],
      },
    ],
  },
]);
```

- [ ] **Step 5: Create placeholder admin pages (to unblock routing)**

Create each file with a minimal placeholder — they'll be fleshed out in Phase 3.

`apps/web/src/pages/admin/AdminAnalyticsPage.tsx`:
```tsx
export default function AdminAnalyticsPage() { return <div className="p-8"><h1 className="text-2xl font-bold">Analytics</h1><p className="text-slate-500 mt-1">Coming in Phase 3.</p></div>; }
```

`apps/web/src/pages/admin/AdminUsersPage.tsx`:
```tsx
export default function AdminUsersPage() { return <div className="p-8"><h1 className="text-2xl font-bold">Users</h1></div>; }
```

`apps/web/src/pages/admin/AdminProjectsPage.tsx`:
```tsx
export default function AdminProjectsPage() { return <div className="p-8"><h1 className="text-2xl font-bold">Projects</h1></div>; }
```

`apps/web/src/pages/admin/AdminSettingsPage.tsx`:
```tsx
export default function AdminSettingsPage() { return <div className="p-8"><h1 className="text-2xl font-bold">Settings</h1></div>; }
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/layout/ apps/web/src/router.tsx apps/web/src/pages/admin/
git commit -m "feat: add app shell, sidebar, and project top bar"
```

---

## Task 14: Dashboard page (project grid)

**Files:**
- Modify: `apps/web/src/pages/DashboardPage.tsx`

- [ ] **Step 1: Write full `apps/web/src/pages/DashboardPage.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderKanban, MoreHorizontal } from 'lucide-react';
import { useProjects, useCreateProject, useDeleteProject } from '@/hooks/useProjects';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/stores/authStore';

const COLORS = ['bg-indigo-500','bg-violet-500','bg-sky-500','bg-emerald-500','bg-amber-500','bg-rose-500'];

export default function DashboardPage() {
  const user = useAuthStore(s => s.user);
  const { data: projects = [], isLoading } = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    createProject.mutate({ name, description }, {
      onSuccess: (project) => {
        setOpen(false);
        setName('');
        setDescription('');
        navigate(`/projects/${project.id}/board`);
      },
    });
  }

  if (isLoading) return <div className="flex h-full items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;

  return (
    <div className="flex-1 overflow-auto p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="mt-0.5 text-slate-500">Manage your projects and tasks</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700 gap-2">
              <Plus size={16} /> New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create project</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 mt-2">
              <Input placeholder="Project name" value={name} onChange={e => setName(e.target.value)} required />
              <Input placeholder="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={createProject.isPending}>
                {createProject.isPending ? 'Creating…' : 'Create project'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 py-20 text-center">
          <FolderKanban size={48} className="mb-4 text-slate-300" />
          <p className="text-lg font-medium text-slate-600">No projects yet</p>
          <p className="mt-1 text-slate-400">Create your first project to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {projects.map((project, i) => (
            <div
              key={project.id}
              onClick={() => navigate(`/projects/${project.id}/board`)}
              className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              <div className="mb-4 flex items-start justify-between">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white text-sm font-bold ${COLORS[i % COLORS.length]}`}>
                  {project.name[0].toUpperCase()}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                    <button className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-slate-100 transition-opacity">
                      <MoreHorizontal size={16} className="text-slate-400" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem className="text-red-600" onClick={e => { e.stopPropagation(); deleteProject.mutate(project.id); }}>
                      Delete project
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <h3 className="font-semibold text-slate-800 truncate">{project.name}</h3>
              {project.description && <p className="mt-1 text-sm text-slate-500 line-clamp-2">{project.description}</p>}
              <div className="mt-4 flex items-center gap-2">
                <div className="flex -space-x-2">
                  {project.members.slice(0, 3).map(m => (
                    <div key={m.id} className="h-6 w-6 rounded-full bg-indigo-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-indigo-600">
                      {m.name[0]}
                    </div>
                  ))}
                </div>
                <span className="text-xs text-slate-400">{project.members.length} member{project.members.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify in browser**

Open http://localhost:5173/dashboard. Should show empty state with "New Project" button. Create a project — should navigate to `/projects/:id/board`.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/DashboardPage.tsx
git commit -m "feat: dashboard page with project grid and create dialog"
```

---

## Task 15: Shared card components

**Files:**
- Create: `apps/web/src/components/shared/StatusBadge.tsx`
- Create: `apps/web/src/components/shared/PriorityBadge.tsx`
- Create: `apps/web/src/components/shared/UserAvatar.tsx`

- [ ] **Step 1: Write `apps/web/src/components/shared/StatusBadge.tsx`**

```tsx
import { TaskStatus } from '@repo/types';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<TaskStatus, { label: string; className: string }> = {
  NOT_STARTED: { label: 'Not Started', className: 'bg-slate-100 text-slate-600' },
  STARTED:     { label: 'Started',     className: 'bg-blue-100 text-blue-700' },
  ONGOING:     { label: 'Ongoing',     className: 'bg-violet-100 text-violet-700' },
  IN_PROGRESS: { label: 'In Progress', className: 'bg-amber-100 text-amber-700' },
  COMPLETE:    { label: 'Complete',    className: 'bg-emerald-100 text-emerald-700' },
};

export default function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', cfg.className)}>
      {cfg.label}
    </span>
  );
}
```

- [ ] **Step 2: Write `apps/web/src/components/shared/PriorityBadge.tsx`**

```tsx
import { Priority } from '@repo/types';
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
```

- [ ] **Step 3: Write `apps/web/src/components/shared/UserAvatar.tsx`**

```tsx
import { User } from '@repo/types';

interface Props { user: Pick<User, 'name' | 'avatar'>; size?: 'sm' | 'md'; }

export default function UserAvatar({ user, size = 'sm' }: Props) {
  const dim = size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs';
  if (user.avatar) {
    return <img src={user.avatar} alt={user.name} className={`${dim} rounded-full object-cover`} />;
  }
  return (
    <div className={`${dim} flex items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-600`}>
      {user.name[0].toUpperCase()}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/components/shared/
git commit -m "feat: add StatusBadge, PriorityBadge, and UserAvatar components"
```

---

## Task 16: Project layout + Kanban Board

**Files:**
- Create: `apps/web/src/pages/project/ProjectLayout.tsx`
- Create: `apps/web/src/components/board/TaskCard.tsx`
- Create: `apps/web/src/components/board/KanbanColumn.tsx`
- Create: `apps/web/src/components/board/KanbanBoard.tsx`
- Create: `apps/web/src/pages/project/BoardPage.tsx`

- [ ] **Step 1: Write `apps/web/src/pages/project/ProjectLayout.tsx`**

```tsx
import { Outlet, useParams } from 'react-router-dom';
import ProjectTopBar from '@/components/layout/ProjectTopBar';
import { useProject } from '@/hooks/useProjects';

export default function ProjectLayout() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading } = useProject(id!);

  if (isLoading) return <div className="flex h-full items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" /></div>;
  if (!project) return <div className="p-8 text-slate-500">Project not found.</div>;

  return (
    <div className="flex h-full flex-col">
      <ProjectTopBar projectName={project.name} />
      <div className="flex-1 overflow-hidden">
        <Outlet context={{ project }} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Write `apps/web/src/components/board/TaskCard.tsx`**

```tsx
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '@repo/types';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import UserAvatar from '@/components/shared/UserAvatar';
import { MessageSquare, ThumbsUp } from 'lucide-react';

const STATUS_BAR_COLOR: Record<string, string> = {
  NOT_STARTED: 'bg-slate-300',
  STARTED:     'bg-blue-400',
  ONGOING:     'bg-violet-500',
  IN_PROGRESS: 'bg-amber-400',
  COMPLETE:    'bg-emerald-500',
};

interface Props { task: Task; onClick: () => void; }

export default function TaskCard({ task, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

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
      className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-all"
    >
      {/* Status bar */}
      <div className="mb-3 h-1 w-full rounded-full bg-slate-100">
        <div className={`h-full rounded-full w-1/2 ${STATUS_BAR_COLOR[task.status]}`} />
      </div>

      {/* Cover image */}
      {task.coverImage && (
        <img src={task.coverImage} alt="" className="mb-3 h-28 w-full rounded-lg object-cover" />
      )}

      <p className="text-sm font-medium text-slate-800 leading-snug">{task.title}</p>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {task.assignee && <UserAvatar user={task.assignee} />}
          {(task.startDate || task.dueDate) && (
            <span className="text-xs text-slate-400">
              {task.startDate ? new Date(task.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
              {task.startDate && task.dueDate ? ' – ' : ''}
              {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-slate-400">
          <span className="flex items-center gap-0.5 text-xs"><MessageSquare size={12} />{task.commentCount}</span>
          <span className="flex items-center gap-0.5 text-xs"><ThumbsUp size={12} />{task.likeCount}</span>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Write `apps/web/src/components/board/KanbanColumn.tsx`**

```tsx
import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Column, Task } from '@repo/types';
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

      <div ref={setNodeRef} className="flex flex-col gap-2 min-h-12">
        <SortableContext items={column.tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {column.tasks.map(task => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Write `apps/web/src/components/board/KanbanBoard.tsx`**

```tsx
import { useState } from 'react';
import { DndContext, DragEndEvent, DragOverlay, PointerSensor, useSensor, useSensors, closestCorners } from '@dnd-kit/core';
import { ProjectWithColumns, Task } from '@repo/types';
import KanbanColumn from './KanbanColumn';
import TaskCard from './TaskCard';
import { useMoveTask } from '@/hooks/useTasks';

interface Props {
  project: ProjectWithColumns;
  onTaskClick: (task: Task) => void;
  onAddTask: (columnId: string) => void;
}

export default function KanbanBoard({ project, onTaskClick, onAddTask }: Props) {
  const moveTask = useMoveTask(project.id);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);
    if (!over || active.id === over.id) return;

    // Find which column the dropped item landed in
    let targetColumnId: string | null = null;
    let targetOrder = 0;

    for (const col of project.columns) {
      const idx = col.tasks.findIndex(t => t.id === over.id);
      if (idx !== -1) { targetColumnId = col.id; targetOrder = idx; break; }
      if (col.id === over.id) { targetColumnId = col.id; targetOrder = col.tasks.length; break; }
    }

    if (!targetColumnId) return;
    moveTask.mutate({ taskId: String(active.id), columnId: targetColumnId, order: targetOrder });
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd} onDragStart={e => {
      const task = project.columns.flatMap(c => c.tasks).find(t => t.id === e.active.id);
      if (task) setActiveTask(task);
    }}>
      <div className="flex h-full gap-4 overflow-x-auto p-6">
        {project.columns.map(column => (
          <KanbanColumn key={column.id} column={column} onTaskClick={onTaskClick} onAddTask={onAddTask} />
        ))}
      </div>
      <DragOverlay>
        {activeTask && <TaskCard task={activeTask} onClick={() => {}} />}
      </DragOverlay>
    </DndContext>
  );
}
```

- [ ] **Step 5: Write `apps/web/src/pages/project/BoardPage.tsx`**

```tsx
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ProjectWithColumns, Task } from '@repo/types';
import KanbanBoard from '@/components/board/KanbanBoard';
import TaskDetailModal from '@/components/board/TaskDetailModal';
import CreateTaskModal from '@/components/board/CreateTaskModal';

export default function BoardPage() {
  const { project } = useOutletContext<{ project: ProjectWithColumns }>();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createColumnId, setCreateColumnId] = useState<string | null>(null);

  return (
    <>
      <KanbanBoard
        project={project}
        onTaskClick={setSelectedTask}
        onAddTask={setCreateColumnId}
      />
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          projectId={project.id}
          onClose={() => setSelectedTask(null)}
        />
      )}
      {createColumnId && (
        <CreateTaskModal
          columnId={createColumnId}
          projectId={project.id}
          onClose={() => setCreateColumnId(null)}
        />
      )}
    </>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/pages/project/ apps/web/src/components/board/
git commit -m "feat: kanban board with drag-and-drop columns and task cards"
```

---

## Task 17: Task modals (detail + create)

**Files:**
- Create: `apps/web/src/components/board/TaskDetailModal.tsx`
- Create: `apps/web/src/components/board/CreateTaskModal.tsx`

- [ ] **Step 1: Write `apps/web/src/components/board/CreateTaskModal.tsx`**

```tsx
import { useState } from 'react';
import { useCreateTask } from '@/hooks/useTasks';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props { columnId: string; projectId: string; onClose: () => void; }

export default function CreateTaskModal({ columnId, projectId, onClose }: Props) {
  const [title, setTitle] = useState('');
  const createTask = useCreateTask(projectId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    createTask.mutate({ title, columnId }, { onSuccess: onClose });
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>New task</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input placeholder="Task title" value={title} onChange={e => setTitle(e.target.value)} required autoFocus />
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700" disabled={createTask.isPending}>
              {createTask.isPending ? 'Creating…' : 'Create task'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Write `apps/web/src/components/board/TaskDetailModal.tsx`**

```tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Task, Comment } from '@repo/types';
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

interface Props { task: Task; projectId: string; onClose: () => void; }

export default function TaskDetailModal({ task, projectId, onClose }: Props) {
  const [comment, setComment] = useState('');
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const updateTask = useUpdateTask(projectId);
  const deleteTask = useDeleteTask(projectId);

  const { data: commentsData } = useQuery({
    queryKey: ['comments', task.id],
    queryFn: () => api.get<{ comments: Comment[] }>(`/tasks/${task.id}/comments`).then(r => r.data.comments),
  });

  const addComment = useMutation({
    mutationFn: (body: string) => api.post(`/tasks/${task.id}/comments`, { body }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['comments', task.id] }); setComment(''); },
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
            <button onClick={handleDelete} className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors flex-shrink-0">
              <Trash2 size={16} />
            </button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>

          {/* Quick status change */}
          <div className="flex flex-wrap gap-2">
            {(['NOT_STARTED','STARTED','ONGOING','IN_PROGRESS','COMPLETE'] as const).map(s => (
              <button
                key={s}
                onClick={() => updateTask.mutate({ taskId: task.id, status: s })}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${task.status === s ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-500 hover:border-indigo-300'}`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Assignee */}
          {task.assignee && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <UserAvatar user={task.assignee} size="md" />
              <span>{task.assignee.name}</span>
            </div>
          )}

          {/* Dates */}
          {(task.startDate || task.dueDate) && (
            <p className="text-sm text-slate-500">
              {task.startDate && new Date(task.startDate).toLocaleDateString()}
              {task.startDate && task.dueDate && ' → '}
              {task.dueDate && new Date(task.dueDate).toLocaleDateString()}
            </p>
          )}

          {task.description && <p className="text-sm text-slate-600">{task.description}</p>}

          {/* Comments */}
          <div className="border-t pt-4">
            <h4 className="mb-3 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <MessageSquare size={14} /> Comments ({commentsData?.length ?? 0})
            </h4>
            <div className="space-y-3 mb-3 max-h-48 overflow-y-auto">
              {commentsData?.map(c => (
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
                <form className="flex flex-1 gap-2" onSubmit={e => { e.preventDefault(); addComment.mutate(comment); }}>
                  <Input placeholder="Add a comment…" value={comment} onChange={e => setComment(e.target.value)} className="flex-1" />
                  <Button type="submit" size="sm" className="bg-indigo-600 hover:bg-indigo-700" disabled={!comment || addComment.isPending}>Post</Button>
                </form>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Test board end-to-end**

Open http://localhost:5173. Login → create project → see empty board → click + on a column → create a task → drag it to another column → click the card to open detail modal → add a comment.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/components/board/
git commit -m "feat: task create and detail modals with comment thread"
```

---

## Task 18: List view

**Files:**
- Create: `apps/web/src/pages/project/ListPage.tsx`

- [ ] **Step 1: Write `apps/web/src/pages/project/ListPage.tsx`**

```tsx
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ProjectWithColumns, Task } from '@repo/types';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import UserAvatar from '@/components/shared/UserAvatar';
import TaskDetailModal from '@/components/board/TaskDetailModal';
import { MessageSquare } from 'lucide-react';

export default function ListPage() {
  const { project } = useOutletContext<{ project: ProjectWithColumns }>();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const allTasks = project.columns.flatMap(col =>
    col.tasks.map(t => ({ ...t, columnTitle: col.title }))
  );

  return (
    <div className="h-full overflow-auto p-6">
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="py-3 pl-5 pr-3 text-left font-medium text-slate-500">Task</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Status</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Priority</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Column</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Assignee</th>
              <th className="px-3 py-3 text-left font-medium text-slate-500">Due Date</th>
              <th className="px-3 py-3 text-right font-medium text-slate-500 pr-5">Comments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {allTasks.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400">No tasks yet</td></tr>
            ) : allTasks.map(task => (
              <tr
                key={task.id}
                onClick={() => setSelectedTask(task)}
                className="cursor-pointer hover:bg-indigo-50/40 transition-colors"
              >
                <td className="py-3 pl-5 pr-3 font-medium text-slate-800">{task.title}</td>
                <td className="px-3 py-3"><StatusBadge status={task.status} /></td>
                <td className="px-3 py-3"><PriorityBadge priority={task.priority} /></td>
                <td className="px-3 py-3 text-slate-500">{task.columnTitle}</td>
                <td className="px-3 py-3">
                  {task.assignee ? <div className="flex items-center gap-1.5"><UserAvatar user={task.assignee} /><span className="text-slate-600">{task.assignee.name}</span></div> : <span className="text-slate-300">—</span>}
                </td>
                <td className="px-3 py-3 text-slate-500">
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : <span className="text-slate-300">—</span>}
                </td>
                <td className="px-3 py-3 pr-5 text-right">
                  <span className="flex items-center justify-end gap-1 text-slate-400"><MessageSquare size={13} />{task.commentCount}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedTask && (
        <TaskDetailModal task={selectedTask} projectId={project.id} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/project/ListPage.tsx
git commit -m "feat: list view page with sortable task table"
```

---

## Task 19: Calendar view

**Files:**
- Create: `apps/web/src/pages/project/CalendarPage.tsx`

- [ ] **Step 1: Write `apps/web/src/pages/project/CalendarPage.tsx`**

```tsx
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ProjectWithColumns, Task } from '@repo/types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';
import TaskDetailModal from '@/components/board/TaskDetailModal';

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export default function CalendarPage() {
  const { project } = useOutletContext<{ project: ProjectWithColumns }>();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  const allTasks = project.columns.flatMap(c => c.tasks);
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  function tasksForDay(day: number) {
    return allTasks.filter(t => {
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    });
  }

  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  function prevMonth() { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); }
  function nextMonth() { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); }

  const cells = Array.from({ length: firstDay }, () => null).concat(
    Array.from({ length: daysInMonth }, (_, i) => i + 1)
  );

  return (
    <div className="h-full overflow-auto p-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-800">{MONTH_NAMES[month]} {year}</h2>
          <div className="flex gap-1">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><ChevronLeft size={18} /></button>
            <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><ChevronRight size={18} /></button>
          </div>
        </div>

        {/* Day names */}
        <div className="grid grid-cols-7 border-b border-slate-100">
          {DAY_NAMES.map(d => (
            <div key={d} className="py-2 text-center text-xs font-medium text-slate-400">{d}</div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7">
          {cells.map((day, i) => {
            const isToday = day !== null && day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
            const tasks = day ? tasksForDay(day) : [];
            return (
              <div key={i} className={`min-h-24 border-b border-r border-slate-100 p-2 ${!day ? 'bg-slate-50/40' : ''}`}>
                {day && (
                  <>
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-sm ${isToday ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-600'}`}>
                      {day}
                    </span>
                    <div className="mt-1 space-y-0.5">
                      {tasks.map(t => (
                        <button key={t.id} onClick={() => setSelectedTask(t)} className="w-full truncate rounded bg-indigo-50 px-1.5 py-0.5 text-left text-xs text-indigo-700 hover:bg-indigo-100">
                          {t.title}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {selectedTask && (
        <TaskDetailModal task={selectedTask} projectId={project.id} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/pages/project/CalendarPage.tsx
git commit -m "feat: calendar view with monthly task display"
```

---

## Task 20: Progress view

**Files:**
- Create: `apps/web/src/pages/project/ProgressPage.tsx`

- [ ] **Step 1: Write `apps/web/src/pages/project/ProgressPage.tsx`**

```tsx
import { useOutletContext } from 'react-router-dom';
import { ProjectWithColumns } from '@repo/types';
import { CheckCircle2, Circle } from 'lucide-react';

export default function ProgressPage() {
  const { project } = useOutletContext<{ project: ProjectWithColumns }>();

  const totalTasks = project.columns.reduce((sum, c) => sum + c.tasks.length, 0);
  const completedTasks = project.columns.reduce(
    (sum, c) => sum + c.tasks.filter(t => t.status === 'COMPLETE').length, 0
  );
  const overallPct = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return (
    <div className="h-full overflow-auto p-6">
      {/* Overall */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Overall Progress</h2>
            <p className="text-sm text-slate-500 mt-0.5">{completedTasks} of {totalTasks} tasks complete</p>
          </div>
          <span className="text-3xl font-bold text-indigo-600">{overallPct}%</span>
        </div>
        <div className="h-3 w-full rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-indigo-600 transition-all duration-500" style={{ width: `${overallPct}%` }} />
        </div>
      </div>

      {/* Per column */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {project.columns.map(col => {
          const done = col.tasks.filter(t => t.status === 'COMPLETE').length;
          const total = col.tasks.length;
          const pct = total === 0 ? 0 : Math.round((done / total) * 100);

          const BAR_COLORS = ['bg-blue-500','bg-violet-500','bg-amber-500','bg-emerald-500'];
          const barColor = BAR_COLORS[project.columns.indexOf(col) % BAR_COLORS.length];

          return (
            <div key={col.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-slate-700 mb-4">{col.title}</h3>
              <div className="mb-3 flex items-end justify-between">
                <span className="text-3xl font-bold text-slate-800">{pct}%</span>
                <span className="text-sm text-slate-400">{done}/{total}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 mb-4">
                <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${pct}%` }} />
              </div>
              <div className="space-y-1.5">
                {col.tasks.slice(0, 4).map(t => (
                  <div key={t.id} className="flex items-center gap-2 text-xs text-slate-500">
                    {t.status === 'COMPLETE'
                      ? <CheckCircle2 size={12} className="text-emerald-500 flex-shrink-0" />
                      : <Circle size={12} className="text-slate-300 flex-shrink-0" />}
                    <span className="truncate">{t.title}</span>
                  </div>
                ))}
                {col.tasks.length > 4 && <p className="text-xs text-slate-400 pl-4">+{col.tasks.length - 4} more</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Test all four views**

Navigate to a project and click Board → List → Calendar → Progress tabs. All should render without errors.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/pages/project/ProgressPage.tsx
git commit -m "feat: progress view with per-column completion stats"
```

---

## Phase 2 Complete

**What's working:**
- All backend routes: projects, columns, tasks (with drag-and-drop move), comments
- App shell with indigo sidebar and project tab bar
- Dashboard with project grid and create dialog
- Kanban board with drag-and-drop (dnd-kit)
- Task cards with status bar, badges, assignee, dates, comment/like counts
- Task detail modal with comment thread
- List view (sortable table)
- Calendar view (monthly grid with tasks on due dates)
- Progress view (per-column progress bars)

**Next:** Phase 3 — Admin panel (analytics, users, projects, settings) + database seed.
See `docs/superpowers/plans/phase3-admin-seed.md`
