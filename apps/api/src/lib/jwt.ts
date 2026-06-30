import * as jwt from 'jsonwebtoken';

const secret = process.env.JWT_SECRET as string;
if (!secret) throw new Error('JWT_SECRET environment variable is required');
const EXPIRES_IN = '7d';

export function signToken(payload: { userId: string; role: string }) {
  return jwt.sign(payload, secret, { expiresIn: EXPIRES_IN });
}

export function verifyToken(token: string): { userId: string; role: string } {
  const payload = jwt.verify(token, secret) as { userId: string; role: string };
  return payload;
}
