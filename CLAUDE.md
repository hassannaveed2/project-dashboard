# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

All commands run from the repo root unless noted.

```bash
# Start both apps in parallel (recommended for development)
npm run dev

# Type-check without emitting
cd apps/api && npx tsc --noEmit
cd apps/web && npx tsc --noEmit

# Database
cd apps/api && npx prisma migrate dev        # run pending migrations
cd apps/api && npx prisma db seed            # seed demo users + projects
cd apps/api && npx prisma studio             # open Prisma Studio GUI

# Build for production
npm run build
```

The API runs on port 3001. The web app runs on port 5173 and proxies all `/api/*` requests to `localhost:3001` via Vite's `server.proxy` config — no CORS issues in dev.

## Environment

`apps/api/.env` is required and gitignored. It must contain:

```
DATABASE_URL="..."          # Neon PostgreSQL connection string
JWT_SECRET="..."            # Any long random string
PORT=3001
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

## Architecture

**Turborepo monorepo** with three workspaces:
- `apps/api` — Express 5 + Prisma 6, Neon PostgreSQL backend
- `apps/web` — React 19 + Vite 6 + TailwindCSS v4 frontend
- `packages/types` — Shared TypeScript interfaces consumed by both apps

### Backend (`apps/api`)

Route mounting in `src/app.ts`:
```
/api/auth/*                      → routes/auth.ts
/api/projects/*                  → routes/projects.ts
/api/projects/:projectId/columns → routes/columns.ts
/api/columns/:columnId/tasks     → routes/tasks.ts (columnTasksRouter — POST only, mergeParams: true)
/api/tasks/*                     → routes/tasks.ts (tasksRouter — PATCH/DELETE)
/api/tasks/:taskId/comments      → routes/comments.ts
/api/admin/*                     → routes/admin.ts (requireAuth + requireAdmin)
```

**Dual-router pattern in `tasks.ts`:** Two named exports exist because `POST /columns/:columnId/tasks` needs `mergeParams: true` to access `:columnId`, while `PATCH/DELETE /tasks/:taskId` does not. `columnTasksRouter` handles creation; `tasksRouter` handles CRUD. The `/:taskId/move` route is declared before `/:taskId` in `tasksRouter` to avoid Express route shadowing.

**Auth middleware** (`src/middleware/auth.ts`) augments the global Express `Request` interface with `userId: string` and `userRole: string`. **Never import or use `AuthRequest`** — it does not exist. All route handlers type parameters as `req: Request` and access `req.userId` / `req.userRole` directly.

**Route params** are typed `string | string[]` in Express — always cast with `String(req.params.x)` before use.

**Middleware chain for admin routes:** `requireAuth` → `requireAdmin` (checks `req.userRole === 'ADMIN'`). Both middlewares are applied via `router.use()` at the top of `routes/admin.ts`.

### Frontend (`apps/web`)

**Data fetching:** All server state lives in TanStack Query v5 hooks under `src/hooks/`. Never fetch in components directly — use the hooks. Query keys follow the pattern `['projects']`, `['projects', id]`, `['admin', 'stats']`, etc.

**Global state:** Only auth state (`user: User | null`) lives in Zustand at `src/stores/authStore.ts`. Everything else is TanStack Query.

**API client:** `src/lib/api.ts` is an Axios instance with `baseURL: '/api'` and `withCredentials: true`. A 401 response interceptor redirects to `/login`. All hooks use this client.

**Routing (`src/router.tsx`):** Static imports for stable top-level pages. Project view pages (`BoardPage`, `ListPage`, `CalendarPage`, `ProgressPage`, `ProjectLayout`) use React Router v7 `lazy` imports to avoid circular dependency issues. Admin pages are statically imported and nested under `AdminLayout` at `path: 'admin'`.

**Layout hierarchy:**
```
App (auth guard + TanStack Query hydration)
└── AppShell (indigo sidebar w-14 + main content area)
    ├── DashboardPage
    ├── projects/:id → ProjectLayout (top bar + view tabs)
    │   └── board | list | calendar | progress
    └── admin → AdminLayout (gradient header + left nav)
        └── analytics | users | projects | settings
```

**TailwindCSS v4:** Uses `@import "tailwindcss"` in `index.css` (not `@tailwind` directives). The `@tailwindcss/vite` plugin replaces `postcss`. No `tailwind.config.js` file.

**shadcn/ui components** are in `src/components/ui/`. Add new components via `npx shadcn add <component>` from `apps/web`.

### Shared Types (`packages/types`)

`packages/types/src/index.ts` exports all shared interfaces (`User`, `Project`, `Column`, `Task`, `Comment`, `ProjectWithColumns`, etc.). Import them in both apps as `@repo/types`. The package uses `moduleResolution: "node"` (not `"bundler"`) for ts-node-dev / CommonJS compatibility.

## TypeScript Constraints

- `apps/web` has `verbatimModuleSyntax: true` — use `import type` for type-only imports
- Both apps have `noUnusedLocals: true` and `noUnusedParameters: true` — prefix intentionally unused params with `_`
- Seed script (`prisma/seed.ts`) runs with `ts-node --transpile-only` because it lives outside the `"rootDir": "src"` boundary

## Database

Prisma schema is at `apps/api/prisma/schema.prisma`. All cascade deletes are set: deleting a Project deletes its Columns → Tasks → Comments. Task `order` is a manual integer maintained by application logic (not a DB sequence).

Demo credentials after seeding:
- `admin@demo.com` / `admin123` (ADMIN role)
- `alice@demo.com` / `password123`
- `bob@demo.com` / `password123`
