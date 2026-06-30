import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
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
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatar: true,
      createdAt: true,
      _count: { select: { ownedProjects: true, assignedTasks: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ users });
});

const updateUserSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER']).optional(),
  name: z.string().min(2).optional(),
});

router.patch('/users/:id', validateBody(updateUserSchema), async (req: Request, res: Response) => {
  const user = await prisma.user.update({
    where: { id: String(req.params.id) },
    data: req.body,
    select: { id: true, email: true, name: true, role: true, avatar: true, createdAt: true },
  });
  res.json({ user });
});

router.delete('/users/:id', async (req: Request, res: Response) => {
  if (String(req.params.id) === req.userId) {
    res.status(400).json({ error: 'Cannot delete your own account' });
    return;
  }
  await prisma.user.delete({ where: { id: String(req.params.id) } });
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

router.delete('/projects/:id', async (req: Request, res: Response) => {
  await prisma.project.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

export default router;
