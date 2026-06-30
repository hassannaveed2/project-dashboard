import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router({ mergeParams: true });
router.use(requireAuth);

const colSchema = z.object({ title: z.string().min(1) });

router.post('/', validateBody(colSchema), async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId);
  const count = await prisma.column.count({ where: { projectId } });
  const column = await prisma.column.create({
    data: { title: req.body.title, order: count, projectId },
  });
  res.status(201).json({ column });
});

router.patch('/:columnId', validateBody(colSchema.partial()), async (req: Request, res: Response) => {
  const column = await prisma.column.update({
    where: { id: String(req.params.columnId) },
    data: req.body,
  });
  res.json({ column });
});

router.delete('/:columnId', async (req: Request, res: Response) => {
  await prisma.column.delete({ where: { id: String(req.params.columnId) } });
  res.json({ ok: true });
});

export default router;
