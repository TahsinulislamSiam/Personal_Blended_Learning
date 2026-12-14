import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from './generated/prisma/client.ts';
import { config } from './config.js';

/**
 * Prisma 7 talks to SQLite through a driver adapter, so there are no Rust
 * engines to download and the whole database is one file on disk.
 */
const adapter = new PrismaBetterSqlite3({ url: config.databaseUrl });

export const prisma = new PrismaClient({ adapter });

/** Drop the password hash before a user object ever reaches the client. */
export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    email_verified: Boolean(user.emailVerified),
    verified_at: user.verifiedAt,
    created_at: user.createdAt,
  };
}

export async function shutdown() {
  await prisma.$disconnect();
}
