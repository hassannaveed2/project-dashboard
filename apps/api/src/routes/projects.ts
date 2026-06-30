import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

const USER_SELECT = { id: true, name: true, email: true, avatar: true, role: true, createdAt: true };

router.get('/', async (req: Request, res: Response) => {
  const projects = await prisma.project.findMany({
    where: {
      OR: [
        { ownerId: req.userId },
        { members: { some: { id: req.userId } } },
      ],
    },
    include: {
      owner: { select: USER_SELECT },
      members: { select: USER_SELECT },
      _count: { select: { columns: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ projects });
});

router.post('/', validateBody(projectSchema), async (req: Request, res: Response) => {
  const project = await prisma.project.create({
    data: {
      name: req.body.name,
      description: req.body.description,
      ownerId: req.userId,
      members: { connect: { id: req.userId } },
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
      owner: { select: USER_SELECT },
      members: { select: USER_SELECT },
    },
  });
  res.status(201).json({ project });
});

router.get('/:id', async (req: Request, res: Response) => {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.id as string,
      OR: [
        { ownerId: req.userId },
        { members: { some: { id: req.userId } } },
      ],
    },
    include: {
      owner: { select: USER_SELECT },
      members: { select: USER_SELECT },
      columns: {
        orderBy: { order: 'asc' },
        include: {
          tasks: {
            orderBy: { order: 'asc' },
            include: { assignee: { select: USER_SELECT } },
          },
        },
      },
    },
  });
  if (!project) { res.status(404).json({ error: 'Project not found' }); return; }
  res.json({ project });
});

router.patch('/:id', validateBody(projectSchema.partial()), async (req: Request, res: Response) => {
  const project = await prisma.project.updateMany({
    where: { id: req.params.id as string, ownerId: req.userId },
    data: req.body,
  });
  if (project.count === 0) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ ok: true });
});

router.delete('/:id', async (req: Request, res: Response) => {
  await prisma.project.deleteMany({ where: { id: req.params.id as string, ownerId: req.userId } });
  res.json({ ok: true });
});

export default router;
