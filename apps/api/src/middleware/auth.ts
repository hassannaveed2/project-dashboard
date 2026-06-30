import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../lib/jwt';

declare global {
  namespace Express {
    interface Request {
      userId: string;
      userRole: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies.token;

  if (!token) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const payload = verifyToken(token);
    req.userId = payload.userId;
    req.userRole = payload.role;
    next();
  } catch (err) {
    const jwtErrors = ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'];
    if (err instanceof Error && jwtErrors.includes(err.name)) {
      res.status(401).json({ error: 'Unauthorized' });
    } else {
      console.error('Unexpected auth error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
