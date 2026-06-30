import { Request, Response, NextFunction } from 'express';

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.userRole || req.userRole !== 'ADMIN') {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  next();
}
