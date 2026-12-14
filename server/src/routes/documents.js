import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { extensionOf, kindOf, cleanOriginalName, upload } from '../middleware/upload.js';
import { asyncHandler, fail, ok, zodMessage } from '../util/http.js';

export const documentsRouter = express.Router();
documentsRouter.use(requireAuth);

const INLINE_SAFE = new Set(['PDF', 'IMAGE', 'TEXT']);

const metaSchema = z.object({
  title: z.string().trim().max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  subject: z.string().trim().max(80).optional(),
  tags: z.string().trim().max(200).optional(),
});

function shape(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    subject: row.subject,
    kind: row.kind,
    extension: extensionOf(row.originalName),
    original_name: row.originalName,
    mime_type: row.mimeType,
    size_bytes: row.sizeBytes,
    tags: row.tags ? row.tags.split(',').map((tag) => tag.trim()).filter(Boolean) : [],
    created_at: row.createdAt,
    view_url: `/api/documents/${row.id}/view`,
    download_url: `/api/documents/${row.id}/download`,
  };
}

/** Stream a stored file back, with an ownership check. */
async function sendFile(req, res, disposition) {
  const id = Number(req.params.id);
  const row = await prisma.document.findFirst({ where: { id, userId: req.user.id } });
  if (!row) return fail(res, 404, 'That document is not in your library.');

  const filePath = path.join(config.uploadDir, row.storedName);
  if (!fs.existsSync(filePath)) {
    return fail(res, 410, 'The stored file is missing from disk. Please upload it again.');
  }

  const safeName = row.originalName.replace(/["\\\r\n]/g, '');
  res.setHeader('Content-Type', row.mimeType || 'application/octet-stream');
  res.setHeader('Content-Length', String(row.sizeBytes));
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(row.originalName)}`,
  );
  res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');

  return fs.createReadStream(filePath).pipe(res);
}

/* -------------------------------------------------------------------------- */
/* GET /api/documents                                                         */
/* -------------------------------------------------------------------------- */
documentsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? '').trim();
    const kind = String(req.query.kind ?? '').trim().toUpperCase();
    const sort = String(req.query.sort ?? 'newest');

    const where = {
      userId: req.user.id,
      ...(kind && kind !== 'ALL' ? { kind } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { description: { contains: q } },
              { subject: { contains: q } },
              { tags: { contains: q } },
              { originalName: { contains: q } },
            ],
          }
        : {}),
    };

    const orderBy =
      sort === 'oldest'
        ? { createdAt: 'asc' }
        : sort === 'name'
          ? { title: 'asc' }
          : sort === 'largest'
            ? { sizeBytes: 'desc' }
            : { createdAt: 'desc' };

    const rows = await prisma.document.findMany({ where, orderBy });
    const totals = await prisma.document.aggregate({
      where: { userId: req.user.id },
      _count: { _all: true },
      _sum: { sizeBytes: true },
    });

    const byKind = await prisma.document.groupBy({
      by: ['kind'],
      where: { userId: req.user.id },
      _count: { _all: true },
    });

    return ok(res, {
      items: rows.map(shape),
      total: rows.length,
      library: {
        documents: totals._count._all ?? 0,
        storage_bytes: totals._sum.sizeBytes ?? 0,
        by_kind: byKind.map((entry) => ({ kind: entry.kind, count: entry._count._all })),
      },
    });
  }),
);

/* -------------------------------------------------------------------------- */
/* POST /api/documents                                                        */
/* -------------------------------------------------------------------------- */
documentsRouter.post(
  '/',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) return fail(res, 400, 'Choose a file to upload.');

    const parsed = metaSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      fs.unlink(req.file.path, () => {});
      return fail(res, 400, zodMessage(parsed.error));
    }

    const originalName = cleanOriginalName(req.file.originalname);
    const fallbackTitle = originalName.replace(/\.[^.]+$/, '').replace(/[._-]+/g, ' ').trim();

    const row = await prisma.document.create({
      data: {
        userId: req.user.id,
        title: (parsed.data.title || fallbackTitle || 'Untitled document').slice(0, 160),
        description: parsed.data.description || null,
        subject: parsed.data.subject || null,
        tags: parsed.data.tags || null,
        kind: kindOf(originalName),
        originalName,
        storedName: req.file.filename,
        mimeType: req.file.mimetype || 'application/octet-stream',
        sizeBytes: req.file.size,
      },
    });

    return ok(res, shape(row), 201);
  }),
);

/* -------------------------------------------------------------------------- */
/* PATCH /api/documents/:id  — rename, retag, add notes                       */
/* -------------------------------------------------------------------------- */
documentsRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = metaSchema.safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const id = Number(req.params.id);
    const existing = await prisma.document.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return fail(res, 404, 'That document is not in your library.');

    const row = await prisma.document.update({
      where: { id },
      data: {
        ...(parsed.data.title ? { title: parsed.data.title.slice(0, 160) } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description || null } : {}),
        ...(parsed.data.subject !== undefined ? { subject: parsed.data.subject || null } : {}),
        ...(parsed.data.tags !== undefined ? { tags: parsed.data.tags || null } : {}),
      },
    });

    return ok(res, shape(row));
  }),
);

/* -------------------------------------------------------------------------- */
/* GET /api/documents/:id/view | /download                                    */
/* -------------------------------------------------------------------------- */
documentsRouter.get(
  '/:id/view',
  asyncHandler(async (req, res) => {
    const row = await prisma.document.findFirst({
      where: { id: Number(req.params.id), userId: req.user.id },
      select: { kind: true },
    });
    if (!row) return fail(res, 404, 'That document is not in your library.');
    return sendFile(req, res, INLINE_SAFE.has(row.kind) ? 'inline' : 'attachment');
  }),
);

documentsRouter.get(
  '/:id/download',
  asyncHandler(async (req, res) => sendFile(req, res, 'attachment')),
);

/* -------------------------------------------------------------------------- */
/* DELETE /api/documents/:id                                                  */
/* -------------------------------------------------------------------------- */
documentsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const row = await prisma.document.findFirst({ where: { id, userId: req.user.id } });
    if (!row) return fail(res, 404, 'That document is not in your library.');

    await prisma.document.delete({ where: { id } });
    fs.unlink(path.join(config.uploadDir, row.storedName), () => {});

    return ok(res, { deleted: id });
  }),
);
