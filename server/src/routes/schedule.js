import express from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, fail, ok, zodMessage } from '../util/http.js';

export const scheduleRouter = express.Router();
scheduleRouter.use(requireAuth);

const STATUSES = ['PLANNED', 'DONE', 'CANCELLED'];

const iso = z.string().datetime({ offset: true }).or(z.string().datetime());

const itemSchema = z.object({
  title: z.string().trim().min(1, 'Give it a title so future-you knows what it is.').max(140),
  notes: z.string().trim().max(2000).optional(),
  location: z.string().trim().max(120).optional(),
  starts_at: iso,
  ends_at: iso.nullish(),
  all_day: z.boolean().optional(),
  reminder_minutes: z.number().int().min(0).max(20160).nullish(),
  status: z.enum(STATUSES).optional(),
});

const patchSchema = itemSchema.partial();

function shape(row) {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    location: row.location,
    starts_at: row.startsAt,
    ends_at: row.endsAt,
    all_day: Boolean(row.allDay),
    reminder_minutes: row.reminderMinutes,
    status: row.status,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

/** Reject an end time that lands before its start. */
function badRange(startsAt, endsAt) {
  if (!endsAt) return false;
  return new Date(endsAt).getTime() < new Date(startsAt).getTime();
}

/* -------------------------------------------------------------------------- */
/* GET /api/schedule?scope=upcoming|past|all&from=&to=                         */
/* -------------------------------------------------------------------------- */
scheduleRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const scope = String(req.query.scope ?? 'all');
    const from = req.query.from ? new Date(String(req.query.from)) : null;
    const to = req.query.to ? new Date(String(req.query.to)) : null;
    const now = new Date();

    const where = {
      userId: req.user.id,
      ...(scope === 'upcoming' ? { startsAt: { gte: now } } : {}),
      ...(scope === 'past' ? { startsAt: { lt: now } } : {}),
      ...(from || to
        ? {
            startsAt: {
              ...(scope === 'upcoming' ? { gte: now } : {}),
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    };

    const rows = await prisma.scheduleItem.findMany({
      where,
      orderBy: scope === 'past' ? { startsAt: 'desc' } : { startsAt: 'asc' },
      take: 400,
    });

    return ok(res, { items: rows.map(shape), scope });
  }),
);

/* -------------------------------------------------------------------------- */
/* POST /api/schedule                                                          */
/* -------------------------------------------------------------------------- */
scheduleRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = itemSchema.safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));
    if (badRange(parsed.data.starts_at, parsed.data.ends_at)) {
      return fail(res, 400, 'The end time is before the start time.');
    }

    const row = await prisma.scheduleItem.create({
      data: {
        userId: req.user.id,
        title: parsed.data.title,
        notes: parsed.data.notes || null,
        location: parsed.data.location || null,
        startsAt: new Date(parsed.data.starts_at),
        endsAt: parsed.data.ends_at ? new Date(parsed.data.ends_at) : null,
        allDay: Boolean(parsed.data.all_day),
        reminderMinutes: parsed.data.reminder_minutes ?? null,
        status: parsed.data.status ?? 'PLANNED',
      },
    });

    return ok(res, shape(row), 201);
  }),
);

/* -------------------------------------------------------------------------- */
/* PATCH /api/schedule/:id                                                     */
/* -------------------------------------------------------------------------- */
scheduleRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = patchSchema.safeParse(req.body ?? {});
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const id = Number(req.params.id);
    const existing = await prisma.scheduleItem.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return fail(res, 404, 'That schedule item does not exist.');

    const startsAt = parsed.data.starts_at ? new Date(parsed.data.starts_at) : existing.startsAt;
    const endsAt =
      parsed.data.ends_at === undefined
        ? existing.endsAt
        : parsed.data.ends_at === null
          ? null
          : new Date(parsed.data.ends_at);

    if (badRange(startsAt, endsAt)) return fail(res, 400, 'The end time is before the start time.');

    const row = await prisma.scheduleItem.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
        ...(parsed.data.location !== undefined ? { location: parsed.data.location || null } : {}),
        ...(parsed.data.starts_at !== undefined ? { startsAt } : {}),
        ...(parsed.data.ends_at !== undefined ? { endsAt } : {}),
        ...(parsed.data.all_day !== undefined ? { allDay: Boolean(parsed.data.all_day) } : {}),
        ...(parsed.data.reminder_minutes !== undefined ? { reminderMinutes: parsed.data.reminder_minutes ?? null } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      },
    });

    return ok(res, shape(row));
  }),
);

/* -------------------------------------------------------------------------- */
/* DELETE /api/schedule/:id                                                    */
/* -------------------------------------------------------------------------- */
scheduleRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.scheduleItem.findFirst({ where: { id, userId: req.user.id } });
    if (!existing) return fail(res, 404, 'That schedule item does not exist.');

    await prisma.scheduleItem.delete({ where: { id } });
    return ok(res, { deleted: id });
  }),
);
