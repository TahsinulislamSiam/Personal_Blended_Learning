import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { cleanOriginalName, upload } from '../middleware/upload.js';
import { mimeTypeFor, previewModeFor } from '../lib/fileKinds.js';
import { asyncHandler, fail, ok, zodMessage } from '../util/http.js';

export const certificationsRouter = express.Router();
certificationsRouter.use(requireAuth);

/** A certificate can expire: warn from 60 days out. */
const EXPIRING_SOON_DAYS = 60;
/** Proof files the browser can show without downloading them. */
const INLINE_SAFE = /^(application\/pdf|image\/|audio\/|video\/|text\/)|^application\/(json|xml)/i;

const dateField = z
  .string()
  .trim()
  .refine((value) => value === '' || !Number.isNaN(new Date(value).getTime()), 'Use a real date.');

const schema = z.object({
  title: z.string().trim().min(1, 'Name the certificate.').max(160),
  issuer: z.string().trim().min(1, 'Who issued it?').max(160),
  issued_on: dateField.optional(),
  expires_on: dateField.optional(),
  credential_id: z.string().trim().max(120).optional(),
  credential_url: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), 'Link must start with http:// or https://')
    .optional(),
  notes: z.string().trim().max(2000).optional(),
});

const patchSchema = schema.partial();

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Where a certificate sits in its life, for the badge on the card. */
export function certificateStatus(expiresOn) {
  if (!expiresOn) return { state: 'NO_EXPIRY', label: 'No expiry', days: null };
  const days = Math.ceil((new Date(expiresOn).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { state: 'EXPIRED', label: 'Expired', days };
  if (days <= EXPIRING_SOON_DAYS) return { state: 'EXPIRING', label: `Expires in ${days} d`, days };
  return { state: 'VALID', label: 'Valid', days };
}

function shape(row) {
  const status = certificateStatus(row.expiresOn);
  return {
    id: row.id,
    title: row.title,
    issuer: row.issuer,
    issued_on: row.issuedOn,
    expires_on: row.expiresOn,
    credential_id: row.credentialId,
    credential_url: row.credentialUrl,
    notes: row.notes,
    file: row.storedName
      ? {
          original_name: row.originalName,
          extension: String(row.originalName ?? '').split('.').pop()?.toLowerCase() ?? '',
          mime_type: row.mimeType,
          preview: previewModeFor(row.originalName, undefined, row.mimeType ?? ''),
          size_bytes: row.sizeBytes ?? 0,
          view_url: `/api/certifications/${row.id}/view`,
          download_url: `/api/certifications/${row.id}/download`,
        }
      : null,
    status: status.state,
    status_label: status.label,
    days_left: status.days,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

function removeStored(storedName) {
  if (!storedName) return;
  fs.unlink(path.join(config.uploadDir, storedName), () => {});
}

async function sendFile(req, res, disposition) {
  const row = await prisma.certification.findFirst({
    where: { id: Number(req.params.id), userId: req.user.id },
  });
  if (!row) return fail(res, 404, 'That certificate is not in your file.');
  if (!row.storedName) return fail(res, 404, 'No proof file was attached to this certificate.');

  const filePath = path.join(config.uploadDir, row.storedName);
  if (!fs.existsSync(filePath)) return fail(res, 410, 'The stored file is missing from disk.');

  const safeName = String(row.originalName ?? 'certificate').replace(/["\\\r\n]/g, '');
  res.setHeader('Content-Type', row.mimeType || 'application/octet-stream');
  if (row.sizeBytes) res.setHeader('Content-Length', String(row.sizeBytes));
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
  );
  res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
  return fs.createReadStream(filePath).pipe(res);
}

/* -------------------------------------------------------------------------- */
/* GET /api/certifications                                                    */
/* -------------------------------------------------------------------------- */
certificationsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? '').trim();
    const state = String(req.query.state ?? 'ALL').toUpperCase();

    const rows = await prisma.certification.findMany({
      where: {
        userId: req.user.id,
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { issuer: { contains: q } },
                { credentialId: { contains: q } },
                { notes: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: [{ expiresOn: 'asc' }, { createdAt: 'desc' }],
    });

    const shaped = rows.map(shape);
    const filtered = state === 'ALL' ? shaped : shaped.filter((row) => row.status === state);

    return ok(res, {
      items: filtered,
      total: shaped.length,
      stats: {
        all: shaped.length,
        valid: shaped.filter((row) => row.status === 'VALID').length,
        expiring: shaped.filter((row) => row.status === 'EXPIRING').length,
        expired: shaped.filter((row) => row.status === 'EXPIRED').length,
        with_file: shaped.filter((row) => row.file).length,
      },
    });
  }),
);

/* -------------------------------------------------------------------------- */
/* POST /api/certifications — submit a certificate (file optional)            */
/* -------------------------------------------------------------------------- */
certificationsRouter.post(
  '/',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return fail(res, 400, zodMessage(parsed.error));
    }

    const issuedOn = toDate(parsed.data.issued_on);
    const expiresOn = toDate(parsed.data.expires_on);
    if (issuedOn && expiresOn && expiresOn < issuedOn) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return fail(res, 400, 'The expiry date is before the issue date.');
    }

    const proofName = req.file ? cleanOriginalName(req.file.originalname) : null;

    const row = await prisma.certification.create({
      data: {
        userId: req.user.id,
        title: parsed.data.title,
        issuer: parsed.data.issuer,
        issuedOn,
        expiresOn,
        credentialId: parsed.data.credential_id || null,
        credentialUrl: parsed.data.credential_url || null,
        notes: parsed.data.notes || null,
        originalName: proofName,
        storedName: req.file ? req.file.filename : null,
        mimeType: req.file ? mimeTypeFor(proofName, req.file.mimetype) : null,
        sizeBytes: req.file ? req.file.size : null,
      },
    });

    return ok(res, shape(row), 201);
  }),
);

/* -------------------------------------------------------------------------- */
/* PATCH /api/certifications/:id                                              */
/* -------------------------------------------------------------------------- */
certificationsRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = patchSchema.safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const id = Number(req.params.id);
    const existing = await prisma.certification.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return fail(res, 404, 'That certificate is not in your file.');

    const issuedOn = parsed.data.issued_on === undefined ? existing.issuedOn : toDate(parsed.data.issued_on);
    const expiresOn = parsed.data.expires_on === undefined ? existing.expiresOn : toDate(parsed.data.expires_on);
    if (issuedOn && expiresOn && new Date(expiresOn) < new Date(issuedOn)) {
      return fail(res, 400, 'The expiry date is before the issue date.');
    }

    const row = await prisma.certification.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.issuer !== undefined ? { issuer: parsed.data.issuer } : {}),
        ...(parsed.data.issued_on !== undefined ? { issuedOn } : {}),
        ...(parsed.data.expires_on !== undefined ? { expiresOn } : {}),
        ...(parsed.data.credential_id !== undefined ? { credentialId: parsed.data.credential_id || null } : {}),
        ...(parsed.data.credential_url !== undefined ? { credentialUrl: parsed.data.credential_url || null } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
      },
    });

    return ok(res, shape(row));
  }),
);

/* -------------------------------------------------------------------------- */
/* GET /api/certifications/:id/view | /download                               */
/* -------------------------------------------------------------------------- */
certificationsRouter.get(
  '/:id/view',
  asyncHandler(async (req, res) => {
    const row = await prisma.certification.findFirst({
      where: { id: Number(req.params.id), userId: req.user.id },
      select: { mimeType: true },
    });
    if (!row) return fail(res, 404, 'That certificate is not in your file.');
    return sendFile(req, res, INLINE_SAFE.test(row.mimeType ?? '') ? 'inline' : 'attachment');
  }),
);

certificationsRouter.get(
  '/:id/download',
  asyncHandler(async (req, res) => sendFile(req, res, 'attachment')),
);

/* -------------------------------------------------------------------------- */
/* DELETE /api/certifications/:id                                             */
/* -------------------------------------------------------------------------- */
certificationsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.certification.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return fail(res, 404, 'That certificate is not in your file.');

    await prisma.certification.delete({ where: { id } });
    removeStored(existing.storedName);

    return ok(res, { deleted: id });
  }),
);
