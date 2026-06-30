# Kanban Dashboard — Design Spec
**Date:** 2026-06-30

## Overview

A professional full-stack Kanban project management app with a main dashboard board and an admin panel. Modelled on the provided reference screenshots: white card surfaces, indigo accents, icon sidebar, multi-view project board.

---

## Architecture

**Monorepo** managed with Turborepo.

```
project-management/
├── apps/
│   ├── web/          # React 19 + Vite + TypeScript (frontend)
│   └── api/          # Node.js + Express + TypeScript (backend)
├── packages/
│   └── types/        # Shared TypeScript interfaces
├── turbo.json
└── package.json
```

Single `turbo dev` command starts both apps simultaneously.

---

## Tech Stack

### Frontend — `apps/web`
- React 19 + Vite + TypeScript
- TailwindCSS v4 + shadcn/ui (component library)
- React Router v7 (client-side routing)
- TanStack Query v5 (server state / API caching)
- Zustand (local UI state — modals, sidebar, drag state)
- dnd-kit (drag-and-drop for kanban columns and cards)
- Recharts (admin analytics charts)
- Lucide React (icons)

### Backend — `apps/api`
- Node.js + Express + TypeScript
- Prisma ORM (`provider = "postgresql"`)
- Neon cloud PostgreSQL (connection string in `.env`, gitignored)
- JWT authentication stored in httpOnly cookies
- Zod (request body validation)
- bcrypt (password hashing)
- cors + cookie-parser middleware

### Shared — `packages/types`
- TypeScript interfaces: `User`, `Project`, `Column`, `Task`, `Comment`
- Imported by both `apps/web` and `apps/api` — single source of truth

---

## Database Schema

```
User
  id, email, name, passwordHash, role (ADMIN | MEMBER), avatar, createdAt

Project
  id, name, description, ownerId (→ User), members (→ User[]), createdAt

Column
  id, title, order, projectId (→ Project)

Task
  id, title, description, status, priority (P1 | P2 | P3)
  columnId (→ Column), assigneeId (→ User)
  dueDate, startDate, commentCount, likeCount, coverImage
  createdAt, updatedAt

Comment
  id, body, authorId (→ User), taskId (→ Task), createdAt
```

---

## Authentication

- **Register:** `POST /api/auth/register` — email, name, password → hashed, JWT issued
- **Login:** `POST /api/auth/login` → JWT set as httpOnly cookie (7-day expiry)
- **Logout:** `POST /api/auth/logout` → cookie cleared
- **Me:** `GET /api/auth/me` → returns current user from token
- Protected routes check cookie on every request via `authMiddleware`
- Roles: `ADMIN` (full access including `/admin/*`) and `MEMBER` (own projects only)

---

## Pages & Routes

### Public (unauthenticated)
| Route | Page |
|---|---|
| `/login` | Login form — email + password, link to register |
| `/register` | Register form — name, email, password |

### App (authenticated, any role)
| Route | Page |
|---|---|
| `/dashboard` | Project list — cards grid of all projects the user is a member of |
| `/projects/:id/board` | Kanban board — drag-and-drop columns and cards |
| `/projects/:id/list` | List view — compact sortable table of all tasks |
| `/projects/:id/calendar` | Calendar view — monthly grid with tasks on due dates |
| `/projects/:id/progress` | Progress view — per-column progress bars and completion % |

### Admin (authenticated, ADMIN role only)
| Route | Page |
|---|---|
| `/admin` | Admin overview — redirects to `/admin/analytics` |
| `/admin/analytics` | KPI cards + charts: tasks by status, completion rate, active users |
| `/admin/users` | User table — list, invite, change role, deactivate |
| `/admin/projects` | Project table — create, archive, delete, assign members |
| `/admin/settings` | App settings — site name, allowed domains, feature flags |

---

## UI Layout

### App Shell
```
┌─────────────────────────────────────────────────────┐
│  [Icon Sidebar - indigo]  │  [Main Content Area]    │
│  52px wide, always visible│                         │
│  • Home (dashboard)       │  [Top bar]              │
│  • Projects               │  Project name + tabs    │
│  • Calendar               │                         │
│  • Analytics              │  [Tab content]          │
│  • Notifications          │  Board / List / Cal /   │
│  • Settings               │  Progress               │
│  ─────────────────        │                         │
│  • User avatar            │                         │
└─────────────────────────────────────────────────────┘
```

### Kanban Board Card
Each card displays:
- Color-coded top progress bar (per-subtask completion)
- Task title
- Status badge (Not Started / Started / Ongoing / In Progress / Complete)
- Priority badge (P1 / P2 / P3) — color coded: P1 red, P2 orange, P3 blue
- Assignee avatar
- Date range (start – end)
- Comment count + like count icons
- Optional cover image (thumbnail)

### Admin Panel Layout
```
┌────────────────────────────────────────────────────────┐
│  [Purple-to-indigo gradient header]                    │
│  Admin Panel  >  Section name         [User avatar]    │
├───────────────────┬────────────────────────────────────┤
│  [Left nav]       │  [Main content]    [Detail panel]  │
│  Analytics        │                                    │
│  Users            │  Table or cards    Stats sidebar   │
│  Projects         │                                    │
│  Settings         │                                    │
└───────────────────┴────────────────────────────────────┘
```

---

## API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET  /api/auth/me`

### Projects
- `GET    /api/projects` — list user's projects
- `POST   /api/projects` — create project
- `GET    /api/projects/:id` — get project with columns + tasks
- `PATCH  /api/projects/:id` — update project
- `DELETE /api/projects/:id` — delete project (admin only)

### Columns
- `POST   /api/projects/:id/columns` — create column
- `PATCH  /api/columns/:id` — rename or reorder
- `DELETE /api/columns/:id` — delete column

### Tasks
- `GET    /api/projects/:id/tasks` — list all tasks for project
- `POST   /api/columns/:id/tasks` — create task
- `PATCH  /api/tasks/:id` — update task (title, status, priority, assignee, dates)
- `PATCH  /api/tasks/:id/move` — move task to new column + position (drag-and-drop)
- `DELETE /api/tasks/:id` — delete task

### Comments
- `GET    /api/tasks/:id/comments`
- `POST   /api/tasks/:id/comments`
- `DELETE /api/comments/:id`

### Admin
- `GET    /api/admin/stats` — KPI data for analytics page
- `GET    /api/admin/users` — all users
- `PATCH  /api/admin/users/:id` — change role / deactivate
- `DELETE /api/admin/users/:id`
- `GET    /api/admin/projects` — all projects
- `DELETE /api/admin/projects/:id`

---

## Security

- Passwords hashed with bcrypt (cost factor 12)
- JWT stored in httpOnly, Secure, SameSite=Strict cookie — not accessible from JS
- All API routes except `/api/auth/*` require valid JWT
- Admin routes additionally check `user.role === 'ADMIN'`
- Zod validates all request bodies — no raw user input reaches Prisma
- CORS restricted to `http://localhost:5173` in dev (env-configurable for prod)
- `.env` gitignored — connection string and JWT secret never committed

---

## Development Workflow

```bash
# Install everything
npm install

# Start Neon DB is already cloud-hosted — just set .env
# apps/api/.env:
#   DATABASE_URL=<neon connection string>
#   JWT_SECRET=<random secret>

# Push schema to Neon + seed demo data
cd apps/api && npx prisma migrate dev && npx prisma db seed

# Start everything
turbo dev
# → api on http://localhost:3001
# → web on http://localhost:5173
```

---

## Seeded Demo Data

On first run, `prisma db seed` creates:
- 1 Admin user: `admin@demo.com` / `admin123`
- 2 Member users: `alice@demo.com`, `bob@demo.com` / `password123`
- 2 sample projects with columns (Backlog, In Progress, Review, Done)
- 8–10 sample tasks spread across columns with priorities and assignees
