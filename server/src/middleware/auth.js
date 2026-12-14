import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { fail } from '../util/http.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user.id), email: user.email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

/** Require a valid `Authorization: Bearer <token>` and load the account. */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return fail(res, 401, 'Please sign in to continue.');
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    return fail(res, 401, 'Your session has expired. Please sign in again.');
  }

  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!user) return fail(res, 401, 'This account no longer exists.');
  if (!user.emailVerified) return fail(res, 403, 'Please verify your email address first.', { code: 'EMAIL_NOT_VERIFIED' });

  req.user = user;
  return next();
}
