# Kanban Dashboard — Phase 1: Foundation + Auth

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Turborepo monorepo, configure Neon PostgreSQL via Prisma, build the Express API with JWT auth, and create the React app with login/register pages and protected routing.

**Architecture:** Turborepo monorepo — `apps/api` (Express + Prisma), `apps/web` (React 19 + Vite), `packages/types` (shared TS interfaces). Auth uses JWT in httpOnly cookies.

**Tech Stack:** Node 20, Turborepo, TypeScript, Express 5, Prisma 6, Neon PostgreSQL, JWT, bcrypt, Zod | React 19, Vite 6, TailwindCSS v4, shadcn/ui, React Router v7, TanStack Query v5, Zustand

---

## File Map

```
project-management/
├── package.json                        # root workspace
├── turbo.json
├── .gitignore
├── packages/
│   └── types/
│       ├── package.json
│       ├── tsconfig.json
│       └── src/index.ts               # User, Project, Column, Task, Comment interfaces
├── apps/
│   ├── api/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── .env                       # DATABASE_URL, JWT_SECRET (gitignored)
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── index.ts               # server entry — listen
│   │       ├── app.ts                 # express app factory
│   │       ├── lib/
│   │       │   ├── prisma.ts          # PrismaClient singleton
│   │       │   └── jwt.ts             # signToken / verifyToken
│   │       ├── middleware/
│   │       │   ├── auth.ts            # requireAuth — verifies JWT cookie
│   │       │   ├── adminOnly.ts       # requireAdmin — checks role
│   │       │   └── validate.ts        # validateBody(schema) zod wrapper
│   │       └── routes/
│   │           └── auth.ts            # POST /register /login /logout GET /me
│   └── web/
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── App.tsx                # router outlet + query provider
│           ├── router.tsx             # all routes defined here
│           ├── lib/
│           │   ├── api.ts             # axios instance (withCredentials)
│           │   └── queryClient.ts     # TanStack QueryClient
│           ├── stores/
│           │   └── authStore.ts       # Zustand: current user
│           ├── hooks/
│           │   └── useAuth.ts         # login / register / logout / me
│           └── pages/
│               ├── auth/
│               │   ├── LoginPage.tsx
│               │   └── RegisterPage.tsx
│               └── DashboardPage.tsx  # placeholder — fleshed out in Phase 2
```

---

## Task 1: Initialise Turborepo monorepo

**Files:**
- Create: `package.json` (root)
- Create: `turbo.json`
- Create: `.gitignore`

- [ ] **Step 1: Scaffold root workspace**

```bash
cd "/home/jack/personal folder/projects/Github/project-management"
npm init -y
npm install turbo --save-dev
mkdir -p apps packages
```

- [ ] **Step 2: Write root `package.json`**

```json
{
  "name": "project-management",
  "private": true,
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "lint": "turbo lint"
  },
  "devDependencies": {
    "turbo": "latest",
    "typescript": "^5.5.0"
  }
}
```

- [ ] **Step 3: Write `turbo.json`**

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "dev": {
      "persistent": true,
      "cache": false
    },
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "lint": {}
  }
}
```

- [ ] **Step 4: Write `.gitignore`**

```
node_modules
dist
.env
*.db
.turbo
apps/api/prisma/migrations
```

- [ ] **Step 5: Commit**

```bash
git init
git add package.json turbo.json .gitignore
git commit -m "chore: initialise turborepo monorepo"
```

---

## Task 2: Create shared types package

**Files:**
- Create: `packages/types/package.json`
- Create: `packages/types/tsconfig.json`
- Create: `packages/types/src/index.ts`

- [ ] **Step 1: Scaffold package**

```bash
mkdir -p packages/types/src
```

- [ ] **Step 2: Write `packages/types/package.json`**

```json
{
  "name": "@repo/types",
  "version": "0.0.1",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {}
}
```

- [ ] **Step 3: Write `packages/types/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "declaration": true
  },
  "include": ["src"]
}
```

- [ ] **Step 4: Write `packages/types/src/index.ts`**

```typescript
export type Role = 'ADMIN' | 'MEMBER';
export type Priority = 'P1' | 'P2' | 'P3';
export type TaskStatus = 'NOT_STARTED' | 'STARTED' | 'ONGOING' | 'IN_PROGRESS' | 'COMPLETE';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar: string | null;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  members: User[];
  createdAt: string;
}

export interface Column {
  id: string;
  title: string;
  order: number;
  projectId: string;
  tasks: Task[];
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  columnId: string;
  assigneeId: string | null;
  assignee: User | null;
  dueDate: string | null;
  startDate: string | null;
  commentCount: number;
  likeCount: number;
  coverImage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  body: string;
  authorId: string;
  author: User;
  taskId: string;
  createdAt: string;
}

// API response shapes
export interface AuthResponse {
  user: User;
}

export interface ProjectWithColumns extends Project {
  columns: Column[];
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/
git commit -m "feat: add shared @repo/types package"
```

---

## Task 3: Bootstrap Express API

**Files:**
- Create: `apps/api/package.json`
- Create: `apps/api/tsconfig.json`
- Create: `apps/api/src/index.ts`
- Create: `apps/api/src/app.ts`
- Create: `apps/api/src/lib/prisma.ts`
- Create: `apps/api/src/lib/jwt.ts`

- [ ] **Step 1: Scaffold and install**

```bash
mkdir -p apps/api/src/lib apps/api/src/middleware apps/api/src/routes
cd apps/api
npm init -y
npm install express cors cookie-parser @prisma/client jsonwebtoken bcrypt zod
npm install -D typescript ts-node-dev @types/express @types/node @types/jsonwebtoken @types/bcrypt @types/cookie-parser prisma
```

- [ ] **Step 2: Write `apps/api/package.json`**

```json
{
  "name": "@repo/api",
  "version": "0.0.1",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@prisma/client": "^6.0.0",
    "@repo/types": "*",
    "bcrypt": "^5.1.1",
    "cookie-parser": "^1.4.6",
    "cors": "^2.8.5",
    "express": "^5.0.0",
    "jsonwebtoken": "^9.0.2",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@types/bcrypt": "^5.0.2",
    "@types/cookie-parser": "^1.4.7",
    "@types/express": "^5.0.0",
    "@types/jsonwebtoken": "^9.0.6",
    "@types/node": "^20.0.0",
    "prisma": "^6.0.0",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.5.0"
  }
}
```

- [ ] **Step 3: Write `apps/api/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "moduleResolution": "node",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Write `apps/api/src/lib/prisma.ts`**

```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ log: ['error'] });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

- [ ] **Step 5: Write `apps/api/src/lib/jwt.ts`**

```typescript
import jwt from 'jsonwebtoken';

const secret = process.env.JWT_SECRET!;
const EXPIRES_IN = '7d';

export function signToken(payload: { userId: string; role: string }) {
  return jwt.sign(payload, secret, { expiresIn: EXPIRES_IN });
}

export function verifyToken(token: string): { userId: string; role: string } {
  return jwt.verify(token, secret) as { userId: string; role: string };
}
```

- [ ] **Step 6: Write `apps/api/src/app.ts`**

```typescript
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRouter);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

export default app;
```

- [ ] **Step 7: Write `apps/api/src/index.ts`**

```typescript
import 'dotenv/config';
import app from './app';

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
```

- [ ] **Step 8: Commit**

```bash
cd ../..
git add apps/api/
git commit -m "feat: bootstrap express api skeleton"
```

---

## Task 4: Prisma schema + Neon migration

**Files:**
- Create: `apps/api/.env`
- Create: `apps/api/prisma/schema.prisma`

- [ ] **Step 1: Create `.env` (never commit this file)**

Create `apps/api/.env` with your editor — do NOT use git add on this file:

```
DATABASE_URL="postgresql://neondb_owner:npg_wxrDs0Z4jeEU@ep-autumn-pond-aohubp6l-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
JWT_SECRET="change-this-to-a-long-random-string-in-production"
PORT=3001
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

- [ ] **Step 2: Write `apps/api/prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
  MEMBER
}

enum Priority {
  P1
  P2
  P3
}

enum TaskStatus {
  NOT_STARTED
  STARTED
  ONGOING
  IN_PROGRESS
  COMPLETE
}

model User {
  id           String    @id @default(cuid())
  email        String    @unique
  name         String
  passwordHash String
  role         Role      @default(MEMBER)
  avatar       String?
  createdAt    DateTime  @default(now())

  ownedProjects Project[] @relation("ProjectOwner")
  projects      Project[] @relation("ProjectMembers")
  assignedTasks Task[]
  comments      Comment[]
}

model Project {
  id          String   @id @default(cuid())
  name        String
  description String?
  createdAt   DateTime @default(now())

  owner     User     @relation("ProjectOwner", fields: [ownerId], references: [id])
  ownerId   String
  members   User[]   @relation("ProjectMembers")
  columns   Column[]
}

model Column {
  id        String @id @default(cuid())
  title     String
  order     Int
  project   Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  projectId String
  tasks     Task[]
}

model Task {
  id          String     @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(NOT_STARTED)
  priority    Priority   @default(P2)
  order       Int        @default(0)
  dueDate     DateTime?
  startDate   DateTime?
  commentCount Int       @default(0)
  likeCount   Int        @default(0)
  coverImage  String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  column     Column  @relation(fields: [columnId], references: [id], onDelete: Cascade)
  columnId   String
  assignee   User?   @relation(fields: [assigneeId], references: [id])
  assigneeId String?
  comments   Comment[]
}

model Comment {
  id        String   @id @default(cuid())
  body      String
  createdAt DateTime @default(now())

  author   User   @relation(fields: [authorId], references: [id])
  authorId String
  task     Task   @relation(fields: [taskId], references: [id], onDelete: Cascade)
  taskId   String
}
```

- [ ] **Step 3: Run migration**

```bash
cd apps/api
npx prisma migrate dev --name init
```

Expected: Migration created and applied to Neon. Prisma Client generated.

- [ ] **Step 4: Verify connection**

```bash
npx prisma studio
```

Expected: Prisma Studio opens in browser showing empty tables. Close it when confirmed.

- [ ] **Step 5: Commit schema (not .env)**

```bash
cd ../..
git add apps/api/prisma/schema.prisma apps/api/prisma/migrations/
git commit -m "feat: add prisma schema and initial migration"
```

---

## Task 5: Auth middleware

**Files:**
- Create: `apps/api/src/middleware/auth.ts`
- Create: `apps/api/src/middleware/adminOnly.ts`
- Create: `apps/api/src/middleware/validate.ts`

- [ ] **Step 1: Write `apps/api/src/middleware/auth.ts`**

```typescript
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../lib/jwt';

export interface AuthRequest extends Request {
  userId?: string;
  userRole?: string;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.token;
  if (!token) {
    res.status(401).json({ error: 'Unauthorised' });
    return;
  }
  try {
    const payload = verifyToken(token);
    req.userId = payload.userId;
    req.userRole = payload.role;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}
```

- [ ] **Step 2: Write `apps/api/src/middleware/adminOnly.ts`**

```typescript
import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== 'ADMIN') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  next();
}
```

- [ ] **Step 3: Write `apps/api/src/middleware/validate.ts`**

```typescript
import { ZodSchema } from 'zod';
import { Request, Response, NextFunction } from 'express';

export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ error: result.error.flatten() });
      return;
    }
    req.body = result.data;
    next();
  };
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/api/src/middleware/
git commit -m "feat: add auth, adminOnly, and validate middleware"
```

---

## Task 6: Auth routes (register / login / logout / me)

**Files:**
- Create: `apps/api/src/routes/auth.ts`

- [ ] **Step 1: Write `apps/api/src/routes/auth.ts`**

```typescript
import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { signToken } from '../lib/jwt';
import { validateBody } from '../middleware/validate';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post('/register', validateBody(registerSchema), async (req: Request, res: Response) => {
  const { email, name, password } = req.body;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'Email already in use' });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { email, name, passwordHash },
    select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
  });
  const token = signToken({ userId: user.id, role: user.role });
  res.cookie('token', token, COOKIE_OPTS).status(201).json({ user });
});

router.post('/login', validateBody(loginSchema), async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  const token = signToken({ userId: user.id, role: user.role });
  const { passwordHash: _, ...safeUser } = user;
  res.cookie('token', token, COOKIE_OPTS).json({ user: safeUser });
});

router.post('/logout', (_req, res: Response) => {
  res.clearCookie('token').json({ ok: true });
});

router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user });
});

export default router;
```

- [ ] **Step 2: Start API and smoke-test register**

```bash
cd apps/api && npm run dev
```

In a new terminal:

```bash
curl -c /tmp/cookies.txt -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","name":"Test User","password":"password123"}'
```

Expected: `{"user":{"id":"...","email":"test@test.com","name":"Test User","role":"MEMBER",...}}`

- [ ] **Step 3: Smoke-test login**

```bash
curl -c /tmp/cookies.txt -b /tmp/cookies.txt -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"password123"}'
```

Expected: `{"user":{...}}` with `Set-Cookie: token=...` header.

- [ ] **Step 4: Smoke-test /me**

```bash
curl -b /tmp/cookies.txt http://localhost:3001/api/auth/me
```

Expected: `{"user":{"id":"...","email":"test@test.com",...}}`

- [ ] **Step 5: Commit**

```bash
cd ../..
git add apps/api/src/routes/auth.ts
git commit -m "feat: add register, login, logout, and me auth routes"
```

---

## Task 7: Bootstrap Vite React app

**Files:**
- Create: `apps/web/` (full Vite scaffold)

- [ ] **Step 1: Scaffold with Vite**

```bash
cd apps
npm create vite@latest web -- --template react-ts
cd web
npm install
```

- [ ] **Step 2: Install dependencies**

```bash
npm install axios @tanstack/react-query zustand react-router-dom
npm install lucide-react recharts dnd-kit @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install -D tailwindcss @tailwindcss/vite
```

- [ ] **Step 3: Install shadcn/ui**

```bash
npx shadcn@latest init
```

When prompted: TypeScript=yes, style=Default, base color=Slate, CSS variables=yes, React Server Components=no.

Then install the components we'll need:

```bash
npx shadcn@latest add button input label card badge avatar dialog dropdown-menu separator scroll-area tabs toast
```

- [ ] **Step 4: Update `apps/web/vite.config.ts`**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
```

- [ ] **Step 5: Update `apps/web/package.json` scripts and add @repo/types**

```json
{
  "name": "@repo/web",
  "version": "0.0.1",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "lint": "eslint . --ext ts,tsx",
    "preview": "vite preview"
  }
}
```

Add to dependencies: `"@repo/types": "*"`

- [ ] **Step 6: Write `apps/web/src/lib/api.ts`**

```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
```

- [ ] **Step 7: Write `apps/web/src/lib/queryClient.ts`**

```typescript
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});
```

- [ ] **Step 8: Write `apps/web/src/stores/authStore.ts`**

```typescript
import { create } from 'zustand';
import { User } from '@repo/types';

interface AuthState {
  user: User | null;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
```

- [ ] **Step 9: Commit**

```bash
cd ../..
git add apps/web/
git commit -m "feat: bootstrap vite react app with shadcn and dependencies"
```

---

## Task 8: Auth hook + React Router setup

**Files:**
- Create: `apps/web/src/hooks/useAuth.ts`
- Create: `apps/web/src/router.tsx`
- Modify: `apps/web/src/main.tsx`
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: Write `apps/web/src/hooks/useAuth.ts`**

```typescript
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { User } from '@repo/types';

export function useMe() {
  const setUser = useAuthStore((s) => s.setUser);
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await api.get<{ user: User }>('/auth/me');
      setUser(data.user);
      return data.user;
    },
    retry: false,
  });
}

export function useLogin() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: async (body: { email: string; password: string }) => {
      const { data } = await api.post<{ user: User }>('/auth/login', body);
      return data.user;
    },
    onSuccess: (user) => setUser(user),
  });
}

export function useRegister() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: async (body: { email: string; name: string; password: string }) => {
      const { data } = await api.post<{ user: User }>('/auth/register', body);
      return data.user;
    },
    onSuccess: (user) => setUser(user),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      setUser(null);
      qc.clear();
    },
  });
}
```

- [ ] **Step 2: Write `apps/web/src/router.tsx`**

```typescript
import { createBrowserRouter, Navigate } from 'react-router-dom';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import App from './App';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
]);
```

- [ ] **Step 3: Write `apps/web/src/App.tsx`**

```tsx
import { Outlet, Navigate } from 'react-router-dom';
import { useMe } from '@/hooks/useAuth';

export default function App() {
  const { data: user, isLoading } = useMe();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
}
```

- [ ] **Step 4: Write `apps/web/src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { router } from './router';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>
);
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/
git commit -m "feat: add auth hooks and react router setup"
```

---

## Task 9: Login + Register pages

**Files:**
- Create: `apps/web/src/pages/auth/LoginPage.tsx`
- Create: `apps/web/src/pages/auth/RegisterPage.tsx`
- Create: `apps/web/src/pages/DashboardPage.tsx` (placeholder)

- [ ] **Step 1: Write `apps/web/src/pages/auth/LoginPage.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useLogin } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const login = useLogin();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    login.mutate({ email, password }, {
      onSuccess: () => navigate('/dashboard'),
      onError: (err: any) => setError(err.response?.data?.error ?? 'Login failed'),
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600">
            <span className="text-xl font-bold text-white">K</span>
          </div>
          <CardTitle className="text-2xl">Welcome back</CardTitle>
          <CardDescription>Sign in to your workspace</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={login.isPending}>
              {login.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            No account?{' '}
            <Link to="/register" className="font-medium text-indigo-600 hover:underline">
              Sign up
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Write `apps/web/src/pages/auth/RegisterPage.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useRegister } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const register = useRegister();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    register.mutate({ name, email, password }, {
      onSuccess: () => navigate('/dashboard'),
      onError: (err: any) => setError(err.response?.data?.error ?? 'Registration failed'),
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600">
            <span className="text-xl font-bold text-white">K</span>
          </div>
          <CardTitle className="text-2xl">Create account</CardTitle>
          <CardDescription>Start managing your projects</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" placeholder="Jane Smith" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password <span className="text-slate-400 text-xs">(min 8 chars)</span></Label>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            </div>
            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={register.isPending}>
              {register.isPending ? 'Creating account…' : 'Create account'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            Have an account?{' '}
            <Link to="/login" className="font-medium text-indigo-600 hover:underline">Sign in</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Write placeholder `apps/web/src/pages/DashboardPage.tsx`**

```tsx
import { useAuthStore } from '@/stores/authStore';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Welcome, {user?.name} 👋</h1>
      <p className="text-slate-500 mt-1">Dashboard coming in Phase 2.</p>
    </div>
  );
}
```

- [ ] **Step 4: Install dotenv in api**

```bash
cd apps/api && npm install dotenv
```

- [ ] **Step 5: Run both apps and verify end-to-end**

```bash
cd ../.. && npm install && turbo dev
```

Open http://localhost:5173 — should redirect to /login.
Register with a new email → should land on dashboard showing your name.
Refresh — should stay logged in (cookie persists).
Open http://localhost:5173/login → should redirect to /dashboard (already authed).

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/pages/ apps/api/
git commit -m "feat: login and register pages with full auth flow"
```

---

## Phase 1 Complete

**What's working:**
- Turborepo monorepo with `turbo dev` starting both apps
- Neon PostgreSQL connected via Prisma
- Register / Login / Logout / Me API routes with JWT httpOnly cookies
- React app with protected routing — unauthenticated users redirected to /login
- Shared TypeScript types consumed by both apps

**Next:** Phase 2 — App shell, sidebar, dashboard, and the kanban board.
See `docs/superpowers/plans/phase2-board-views.md`
