import crypto from 'node:crypto';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { sendVerificationCode } from './mailer.js';

/**
 * Six-digit email verification codes.
 *
 * Only a hash is stored, the plain code only ever exists in memory and in the
 * email. Every new code invalidates the previous one, each code expires after
 * ten minutes, and five wrong guesses burn it.
 */

const CODE_DIGITS = 6;

function hashCode(userId, code) {
  return crypto.createHash('sha256').update(`${userId}:${code}:${config.jwtSecret}`).digest('hex');
}

export function secondsSince(date) {
  return Math.floor((Date.now() - new Date(date).getTime()) / 1000);
}

/** Create a fresh code for a user and deliver it. */
export async function issueCode(user, purpose = 'SIGNUP') {
  const code = String(crypto.randomInt(0, 10 ** CODE_DIGITS)).padStart(CODE_DIGITS, '0');
  const expiresAt = new Date(Date.now() + config.codeTtlMinutes * 60 * 1000);

  await prisma.verificationCode.updateMany({
    where: { userId: user.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  await prisma.verificationCode.create({
    data: { userId: user.id, codeHash: hashCode(user.id, code), purpose, expiresAt },
  });

  const delivery = await sendVerificationCode({ to: user.email, name: user.name, code });

  return {
    delivery: delivery.mode,
    mailError: delivery.error ?? null,
    expiresInSeconds: config.codeTtlMinutes * 60,
    // The code only travels back to the screen when the email could NOT be sent
    // (and never in production) — otherwise the inbox is the only place it exists.
    devCode: config.isProduction || delivery.mode === 'sent' ? undefined : code,
  };
}

/**
 * Check a submitted code.
 * @returns {Promise<{ok: true} | {ok: false, reason: 'missing'|'expired'|'attempts'|'mismatch', attemptsLeft?: number}>}
 */
export async function checkCode(user, code) {
  const record = await prisma.verificationCode.findFirst({
    where: { userId: user.id, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) return { ok: false, reason: 'missing' };
  if (new Date(record.expiresAt).getTime() < Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  if (record.attempts >= config.codeMaxAttempts) return { ok: false, reason: 'attempts' };

  if (record.codeHash !== hashCode(user.id, code)) {
    const updated = await prisma.verificationCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    return { ok: false, reason: 'mismatch', attemptsLeft: Math.max(0, config.codeMaxAttempts - updated.attempts) };
  }

  await prisma.verificationCode.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
  return { ok: true };
}

/** Timestamp of the most recent code, so resends can be rate limited. */
export async function lastCodeAt(userId) {
  const record = await prisma.verificationCode.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  });
  return record?.createdAt ?? null;
}
