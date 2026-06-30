import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth';
import projectsRouter from './routes/projects';
import columnsRouter from './routes/columns';
import { columnTasksRouter, tasksRouter } from './routes/tasks';
import commentsRouter from './routes/comments';
import adminRouter from './routes/admin';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/projects/:projectId/columns', columnsRouter);
app.use('/api/columns/:columnId/tasks', columnTasksRouter);
app.use('/api/tasks/:taskId/comments', commentsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/admin', adminRouter);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

export default app;
