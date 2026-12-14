import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { config, mailEnabled, ROOT_DIR } from './config.js';
import { authRouter } from './routes/auth.js';
import { documentsRouter } from './routes/documents.js';
import { scheduleRouter } from './routes/schedule.js';
import { dashboardRouter } from './routes/dashboard.js';
import { certificationsRouter } from './routes/certifications.js';
import { checkMailer, getMailStatus } from './services/mailer.js';
import { shutdown } from './db.js';
import { fail } from './util/http.js';

const app = express();

app.disable('x-powered-by');
/** Any localhost / 127.0.0.1 page, whatever port the dev server picked. */
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(
  cors({
    origin(origin, callback) {
      // Same-origin requests and tools like curl send no Origin header.
      if (!origin) return callback(null, true);
      if (config.corsOrigins.includes(origin)) return callback(null, true);
      // Vite moves to the next free port when 5180 is taken; allow that in dev.
      if (!config.isProduction && LOCAL_ORIGIN.test(origin)) return callback(null, true);
      return callback(new Error(`Origin ${origin} is not allowed by CORS.`));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

/* ------------------------------- API routes ------------------------------- */
app.get('/api/health', (req, res) => {
  res.json({
    data: {
      status: 'ok',
      service: 'personal-learning-center-api',
      database: 'sqlite',
      mail: mailEnabled ? 'gmail' : 'console',
      time: new Date().toISOString(),
    },
  });
});

app.get('/api/mail/status', (req, res) => {
  res.json({ data: getMailStatus() });
});

app.use('/api/auth', authRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/schedule', scheduleRouter);
app.use('/api/certifications', certificationsRouter);
app.use('/api/dashboard', dashboardRouter);

app.use('/api', (req, res) => fail(res, 404, `No route matches ${req.method} ${req.originalUrl}`));

/* --------------------------- Frontend (production) ------------------------- */
const distDir = path.join(ROOT_DIR, 'web', 'dist');
const hasBuild = fs.existsSync(path.join(distDir, 'index.html'));

if (hasBuild) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(distDir, 'index.html')));
} else {
  app.get('/', (req, res) => {
    res
      .status(200)
      .type('text/plain')
      .send('Personal Learning Center API is running. Start the web client with `npm run dev:web` (http://localhost:5180).');
  });
}

/* ------------------------------ Error handling ---------------------------- */
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof multer.MulterError) {
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? `That file is larger than ${Math.round(config.maxUploadBytes / (1024 * 1024))} MB.`
        : 'That upload could not be accepted.';
    return fail(res, 400, message, { code: error.code });
  }

  if (error?.code === 'UNSUPPORTED_TYPE') {
    return fail(res, 415, error.message, { code: 'UNSUPPORTED_TYPE' });
  }

  if (error?.message?.startsWith('Origin ')) {
    return fail(res, 403, error.message);
  }

  console.error('[api] unhandled error:', error);
  return fail(res, 500, 'Something went wrong on our side.');
});

const server = app.listen(config.port, () => {
  console.log(`\n[api] Personal Learning Center API on http://localhost:${config.port}`);
  console.log(`[api] uploads → ${config.uploadDir}`);
  console.log(`[api] database → ${config.databaseUrl}`);
  if (hasBuild) console.log('[api] serving the built web client from web/dist');
  checkMailer();
});

function stop(signal) {
  console.log(`\n[api] ${signal} received, shutting down…`);
  server.close(async () => {
    await shutdown();
    process.exit(0);
  });
}

process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
