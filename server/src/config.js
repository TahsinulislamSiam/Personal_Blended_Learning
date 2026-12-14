import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));

/** server/ folder */
export const SERVER_DIR = path.resolve(here, '..');
/** repository root (holds .env, server/ and web/) */
export const ROOT_DIR = path.resolve(SERVER_DIR, '..');

dotenv.config({ path: path.join(ROOT_DIR, '.env'), quiet: true });
dotenv.config({ path: path.join(SERVER_DIR, '.env'), quiet: true, override: true });

function str(key, fallback = '') {
  const value = process.env[key];
  return value === undefined || value === '' ? fallback : String(value).trim();
}

function int(key, fallback) {
  const value = Number.parseInt(process.env[key] ?? '', 10);
  return Number.isFinite(value) ? value : fallback;
}

const nodeEnv = str('NODE_ENV', 'development');

export const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: int('PORT', 4100),

  jwtSecret: str('JWT_SECRET', 'dev-only-insecure-secret'),
  jwtExpiresIn: str('JWT_EXPIRES_IN', '7d'),

  corsOrigins: str('CORS_ORIGIN', 'http://localhost:5180,http://127.0.0.1:5180')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  databaseUrl: str('DATABASE_URL', 'file:./prisma/data.db'),

  uploadDir: path.isAbsolute(str('UPLOAD_DIR', 'uploads'))
    ? str('UPLOAD_DIR', 'uploads')
    : path.join(SERVER_DIR, str('UPLOAD_DIR', 'uploads')),
  maxUploadBytes: int('MAX_UPLOAD_MB', 30) * 1024 * 1024,

  mail: {
    user: str('GMAIL_USER'),
    appPassword: str('GMAIL_APP_PASSWORD').replace(/\s+/g, ''),
    fromName: str('MAIL_FROM_NAME', 'Personal Learning Center'),
  },

  /** Verification-code policy. */
  codeTtlMinutes: 10,
  codeMaxAttempts: 5,
  resendCooldownSeconds: 60,
};

export const mailEnabled = Boolean(config.mail.user && config.mail.appPassword);

// Uploads folder must exist before multer writes into it.
fs.mkdirSync(config.uploadDir, { recursive: true });
