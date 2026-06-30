import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const USER_SELECT = { id: true, name: true, email: true, avatar: true, role: true, createdAt: true };

const router = Router({ mergeParams: true });
router.use(requireAuth);

const commentSchema = z.object({ body: z.string().min(1) });

router.get('/', async (req: Request, res: Response) => {
  const comments = await prisma.comment.findMany({
    where: { taskId: String(req.params.taskId) },
    include: { author: { select: USER_SELECT } },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ comments });
});

router.post('/', validateBody(commentSchema), async (req: Request, res: Response) => {
  const taskId = String(req.params.taskId);
  const comment = await prisma.comment.create({
    data: { body: req.body.body, authorId: req.userId, taskId },
    include: { author: { select: USER_SELECT } },
  });
  await prisma.task.update({ where: { id: taskId }, data: { commentCount: { increment: 1 } } });
  res.status(201).json({ comment });
});

router.delete('/:commentId', async (req: Request, res: Response) => {
  const comment = await prisma.comment.findUnique({ where: { id: String(req.params.commentId) } });
  if (!comment || comment.authorId !== req.userId) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  await prisma.comment.delete({ where: { id: String(req.params.commentId) } });
  await prisma.task.update({ where: { id: String(req.params.taskId) }, data: { commentCount: { decrement: 1 } } });
  res.json({ ok: true });
});

export default router;
