import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { config } from '../config.js';
import { prisma, publicUser } from '../db.js';
import { signToken } from '../middleware/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { checkCode, issueCode, lastCodeAt, secondsSince } from '../services/codes.js';
import { asyncHandler, fail, ok, zodMessage } from '../util/http.js';

export const authRouter = express.Router();

/**
 * "A valid Gmail account" — letters, digits and dots in the local part, no
 * leading, trailing or doubled dot, at most 30 characters, and `+tag` suffixes.
 */
const GMAIL_LOCAL = /^(?!\.)(?!.*\.\.)[a-z0-9][a-z0-9.+]{0,28}[a-z0-9]$/i;

export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function isGmailAddress(email) {
  const [local, domain, ...rest] = normalizeEmail(email).split('@');
  if (rest.length || !local || !domain) return false;
  if (!['gmail.com', 'googlemail.com'].includes(domain)) return false;
  return GMAIL_LOCAL.test(local);
}

/** One sentence that tells the truth about where the code went. */
function deliveryMessage(email, issued) {
  if (issued.delivery === 'sent') return `We sent a six-digit code to ${email} — check that inbox.`;
  if (issued.delivery === 'console') {
    return 'Email is not configured on this server, so your code is shown on this screen instead.';
  }
  return 'Gmail refused the message, so your code is shown on this screen instead.';
}

const emailField = z
  .string()
  .trim()
  .min(1, 'Enter your Gmail address.')
  .refine(isGmailAddress, 'Use a valid Gmail address — for example yourname@gmail.com.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Tell us your name.').max(60, 'That name is too long.'),
  email: emailField,
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    .max(72, 'Keep the password under 72 characters.'),
});

const verifySchema = z.object({
  email: emailField,
  code: z.string().trim().regex(/^\d{6}$/, 'The code is six digits.'),
});

const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

/* -------------------------------------------------------------------------- */
/* POST /api/auth/register                                                    */
/* -------------------------------------------------------------------------- */
authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const email = normalizeEmail(parsed.data.email);
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing?.emailVerified) {
      return fail(res, 409, 'An account with this Gmail address already exists. Sign in instead.');
    }

    // An unverified account may simply try again: refresh the details and resend.
    const user = existing
      ? await prisma.user.update({ where: { id: existing.id }, data: { name: parsed.data.name, passwordHash } })
      : await prisma.user.create({ data: { name: parsed.data.name, email, passwordHash } });

    const issued = await issueCode(user);

    return ok(
      res,
      {
        email,
        message: deliveryMessage(email, issued),
        delivery: issued.delivery,
        mail_error: issued.mailError,
        expires_in_seconds: issued.expiresInSeconds,
        dev_code: issued.devCode,
      },
      201,
    );
  }),
);

/* -------------------------------------------------------------------------- */
/* POST /api/auth/verify                                                      */
/* -------------------------------------------------------------------------- */
authRouter.post(
  '/verify',
  asyncHandler(async (req, res) => {
    const parsed = verifySchema.safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const user = await prisma.user.findUnique({ where: { email: normalizeEmail(parsed.data.email) } });
    if (!user) return fail(res, 404, 'There is no account for this Gmail address.');

    if (user.emailVerified) {
      return ok(res, { token: signToken(user), user: publicUser(user), already_verified: true });
    }

    const result = await checkCode(user, parsed.data.code);
    if (!result.ok) {
      const messages = {
        missing: 'That code has expired. Request a new one.',
        expired: 'That code has expired. Request a new one.',
        attempts: 'Too many wrong attempts. Request a new code.',
        mismatch: 'That code is not right. Check the email and try again.',
      };
      return fail(res, 400, messages[result.reason], {
        code: 'CODE_REJECTED',
        reason: result.reason,
        attempts_left: result.attemptsLeft,
      });
    }

    const verified = await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, verifiedAt: new Date() },
    });

    return ok(res, { token: signToken(verified), user: publicUser(verified) });
  }),
);

/* -------------------------------------------------------------------------- */
/* POST /api/auth/resend                                                      */
/* -------------------------------------------------------------------------- */
authRouter.post(
  '/resend',
  asyncHandler(async (req, res) => {
    const parsed = z.object({ email: emailField }).safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const user = await prisma.user.findUnique({ where: { email: normalizeEmail(parsed.data.email) } });
    if (!user) return fail(res, 404, 'There is no account for this Gmail address.');
    if (user.emailVerified) return fail(res, 409, 'This account is already verified. Just sign in.');

    const previous = await lastCodeAt(user.id);
    if (previous) {
      const waited = secondsSince(previous);
      if (waited < config.resendCooldownSeconds) {
        return fail(res, 429, `Please wait ${config.resendCooldownSeconds - waited}s before asking for another code.`, {
          code: 'COOLDOWN',
          retry_after: config.resendCooldownSeconds - waited,
        });
      }
    }

    const issued = await issueCode(user);
    return ok(res, {
      email: user.email,
      message: deliveryMessage(user.email, issued),
      delivery: issued.delivery,
      mail_error: issued.mailError,
      expires_in_seconds: issued.expiresInSeconds,
      dev_code: issued.devCode,
    });
  }),
);

/* -------------------------------------------------------------------------- */
/* POST /api/auth/login                                                       */
/* -------------------------------------------------------------------------- */
authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const user = await prisma.user.findUnique({ where: { email: normalizeEmail(parsed.data.email) } });
    const matches = user ? await bcrypt.compare(parsed.data.password, user.passwordHash) : false;

    if (!user || !matches) {
      return fail(res, 401, 'That Gmail address and password do not match.');
    }

    if (!user.emailVerified) {
      return fail(res, 403, 'Verify your Gmail address before signing in.', {
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      });
    }

    return ok(res, { token: signToken(user), user: publicUser(user) });
  }),
);

/* -------------------------------------------------------------------------- */
/* GET /api/auth/me                                                           */
/* -------------------------------------------------------------------------- */
authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => ok(res, { user: publicUser(req.user) })),
);
