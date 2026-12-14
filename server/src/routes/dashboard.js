import express from 'express';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, ok } from '../util/http.js';
import { extensionOf } from '../middleware/upload.js';
import { previewModeFor } from '../lib/fileKinds.js';
import { certificateStatus } from './certifications.js';
import { publicUser } from '../db.js';

export const dashboardRouter = express.Router();
dashboardRouter.use(requireAuth);

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const endOfToday = () => {
  const start = startOfToday();
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
};

const weekAhead = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

function scheduleShape(row) {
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
  };
}

/* -------------------------------------------------------------------------- */
/* GET /api/dashboard — everything the home screen needs in one call          */
/* -------------------------------------------------------------------------- */
dashboardRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const now = new Date();

    const [documentTotals, recentDocuments, today, upcoming, overdue, weekCount, recentUploads, certifications] = await Promise.all([
      prisma.document.aggregate({
        where: { userId },
        _count: { _all: true },
        _sum: { sizeBytes: true },
      }),
      prisma.document.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 6 }),
      prisma.scheduleItem.findMany({
        where: {
          userId,
          startsAt: { gte: startOfToday(), lt: endOfToday() },
          status: { not: 'CANCELLED' },
        },
        orderBy: { startsAt: 'asc' },
      }),
      prisma.scheduleItem.findMany({
        where: { userId, startsAt: { gte: endOfToday() }, status: 'PLANNED' },
        orderBy: { startsAt: 'asc' },
        take: 6,
      }),
      prisma.scheduleItem.findMany({
        where: { userId, startsAt: { lt: now }, status: 'PLANNED' },
        orderBy: { startsAt: 'asc' },
        take: 20,
      }),
      prisma.scheduleItem.count({
        where: { userId, startsAt: { gte: now, lte: weekAhead() }, status: 'PLANNED' },
      }),
      prisma.document.count({
        where: { userId, createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      }),
      prisma.certification.findMany({
        where: { userId },
        orderBy: [{ expiresOn: 'asc' }, { createdAt: 'desc' }],
      }),
    ]);

    const certificationRows = certifications.map((row) => ({
      id: row.id,
      title: row.title,
      issuer: row.issuer,
      expires_on: row.expiresOn,
      status: certificateStatus(row.expiresOn),
    }));

    const kinds = await prisma.document.groupBy({
      by: ['kind'],
      where: { userId },
      _count: { _all: true },
      _sum: { sizeBytes: true },
    });

    return ok(res, {
      user: publicUser(req.user),
      documents: {
        total: documentTotals._count._all ?? 0,
        storage_bytes: documentTotals._sum.sizeBytes ?? 0,
        added_this_week: recentUploads,
        by_kind: kinds.map((entry) => ({ kind: entry.kind, count: entry._count._all, bytes: entry._sum.sizeBytes ?? 0 })),
        recent: recentDocuments.map((row) => ({
          id: row.id,
          title: row.title,
          kind: row.kind,
          extension: extensionOf(row.originalName),
          preview: previewModeFor(row.originalName, row.kind, row.mimeType ?? ''),
          subject: row.subject,
          size_bytes: row.sizeBytes,
          created_at: row.createdAt,
          view_url: `/api/documents/${row.id}/view`,
          download_url: `/api/documents/${row.id}/download`,
        })),
      },
      certifications: {
        total: certificationRows.length,
        expiring: certificationRows.filter((row) => row.status.state === 'EXPIRING').length,
        expired: certificationRows.filter((row) => row.status.state === 'EXPIRED').length,
        next: certificationRows
          .filter((row) => row.expires_on && row.status.days !== null && row.status.days >= 0)
          .slice(0, 3),
      },
      schedule: {
        today: today.map(scheduleShape),
        upcoming: upcoming.map(scheduleShape),
        overdue: overdue.map(scheduleShape),
        next_seven_days: weekCount,
      },
    });
  }),
);
