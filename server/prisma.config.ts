// Prisma CLI configuration (Prisma 7).
// The single .env lives at the repository root, so it is loaded from here.

import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'prisma/config';

const here = import.meta.dirname;

loadEnv({ path: path.resolve(here, '../.env'), quiet: true });
loadEnv({ path: path.resolve(here, '.env'), quiet: true, override: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? 'file:./prisma/data.db',
  },
});
