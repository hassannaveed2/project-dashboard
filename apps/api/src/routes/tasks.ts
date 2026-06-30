import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const USER_SELECT = { id: true, name: true, email: true, avatar: true, role: true, createdAt: true };

const taskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(['NOT_STARTED', 'STARTED', 'ONGOING', 'IN_PROGRESS', 'COMPLETE']).optional(),
  priority: z.enum(['P1', 'P2', 'P3']).optional(),
  assigneeId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  startDate: z.string().optional().nullable(),
  coverImage: z.string().optional().nullable(),
});

const moveSchema = z.object({
  columnId: z.string(),
  order: z.number(),
});

// Mounted at /api/columns/:columnId/tasks (for POST / only)
export const columnTasksRouter = Router({ mergeParams: true });
columnTasksRouter.use(requireAuth);

columnTasksRouter.post('/', validateBody(taskSchema), async (req: Request, res: Response) => {
  const columnId = String(req.params.columnId);
  const count = await prisma.task.count({ where: { columnId } });
  const task = await prisma.task.create({
    data: { ...req.body, columnId, order: count },
    include: { assignee: { select: USER_SELECT } },
  });
  res.status(201).json({ task });
});

// Mounted at /api/tasks (for PATCH /:taskId, PATCH /:taskId/move, DELETE /:taskId)
export const tasksRouter = Router();
tasksRouter.use(requireAuth);

tasksRouter.patch('/:taskId/move', validateBody(moveSchema), async (req: Request, res: Response) => {
  const taskId = String(req.params.taskId);
  const { columnId, order } = req.body as { columnId: string; order: number };
  await prisma.task.updateMany({
    where: { columnId, order: { gte: order }, id: { not: taskId } },
    data: { order: { increment: 1 } },
  });
  const task = await prisma.task.update({
    where: { id: taskId },
    data: { columnId, order },
  });
  res.json({ task });
});

tasksRouter.patch('/:taskId', validateBody(taskSchema.partial()), async (req: Request, res: Response) => {
  const task = await prisma.task.update({
    where: { id: String(req.params.taskId) },
    data: req.body,
    include: { assignee: { select: USER_SELECT } },
  });
  res.json({ task });
});

tasksRouter.delete('/:taskId', async (req: Request, res: Response) => {
  await prisma.task.delete({ where: { id: String(req.params.taskId) } });
  res.json({ ok: true });
});

// Default export for backward compat (not used directly)
export default tasksRouter;
