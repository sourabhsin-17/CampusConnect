import type { Prisma, UserRole } from '@prisma/client';
import { Router } from 'express';
import { env } from '../config/env.ts';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { createNotification } from '../services/notificationService.ts';
import { AppError } from '../utils/errors.ts';
import { approvalReviewSchema } from '../validation/schemas.ts';

const router = Router();

function containsFilter(query: string): Prisma.StringFilter {
  const isPostgres = env.DATABASE_URL.startsWith('postgresql');
  return (isPostgres
    ? { contains: query, mode: 'insensitive' }
    : { contains: query }) as Prisma.StringFilter;
}

router.use(authenticate, requireRole('ADMIN'));

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalOrganizers,
      totalEvents,
      pendingApprovals,
      approvedEvents,
      rejectedEvents,
      totalRegistrations,
      totalAttendances,
      categories,
      recentLogs,
      allEvents,
      allUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'ORGANIZER' } }),
      prisma.event.count(),
      prisma.event.count({ where: { approvalStatus: 'PENDING_APPROVAL' } }),
      prisma.event.count({ where: { approvalStatus: 'APPROVED' } }),
      prisma.event.count({ where: { approvalStatus: 'REJECTED' } }),
      prisma.registration.count({ where: { status: 'CONFIRMED' } }),
      prisma.attendance.count(),
      prisma.eventCategory.findMany({
        include: { _count: { select: { events: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { actor: { select: { id: true, fullName: true, role: true } } },
      }),
      prisma.event.findMany({
        select: { createdAt: true, approvalStatus: true },
      }),
      prisma.user.findMany({
        select: { createdAt: true, role: true },
      }),
    ]);

    const categoryPopularity = categories.map((c) => ({
      name: c.name,
      events: c._count.events,
    }));

    // Monthly growth / trends over last 6 months
    const now = new Date();
    const monthBuckets = new Map<string, { month: string; users: number; events: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
      monthBuckets.set(key, { month: label, users: 0, events: 0 });
    }
    for (const u of allUsers) {
      const key = u.createdAt.toISOString().slice(0, 7);
      const bucket = monthBuckets.get(key);
      if (bucket) bucket.users += 1;
    }
    for (const ev of allEvents) {
      const key = ev.createdAt.toISOString().slice(0, 7);
      const bucket = monthBuckets.get(key);
      if (bucket) bucket.events += 1;
    }

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalStudents,
          totalOrganizers,
          totalEvents,
          pendingApprovals,
          approvedEvents,
          rejectedEvents,
          totalRegistrations,
          totalAttendances,
          attendanceRate:
            totalRegistrations > 0 ? Math.round((totalAttendances / totalRegistrations) * 100) : 0,
        },
        recentActivity: recentLogs,
        charts: {
          categoryPopularity,
          monthlyTrends: Array.from(monthBuckets.values()),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// User management
router.get('/users', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role : 'ALL';
    const rawPage = Number.parseInt(String(req.query.page ?? '1'), 10);
    const rawLimit = Number.parseInt(String(req.query.limit ?? '20'), 10);
    const page = Number.isFinite(rawPage) ? Math.max(1, rawPage) : 1;
    const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, rawLimit)) : 20;

    const where: Prisma.UserWhereInput = {};

    if (['STUDENT', 'ORGANIZER', 'ADMIN'].includes(role)) {
      where.role = role as UserRole;
    }
    if (q) {
      const filter = containsFilter(q);
      where.OR = [{ fullName: filter }, { email: filter }];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          createdAt: true,
          studentProfile: { select: { universityId: true, department: true } },
          organizerProfile: { select: { organizationName: true, department: true } },
          _count: { select: { registrations: true, organizedEvents: true } },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const isActive = Boolean(req.body?.isActive);

    if (id === req.user!.id && !isActive) {
      throw new AppError(400, 'SELF_DEACTIVATION', 'You cannot deactivate your own administrator account.');
    }

    const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    const user = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
        targetType: 'User',
        targetId: user.id,
        details: `${isActive ? 'Activated' : 'Deactivated'} account ${user.email}`,
      },
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const role = req.body?.role as UserRole;
    if (!['STUDENT', 'ORGANIZER', 'ADMIN'].includes(role)) {
      throw new AppError(400, 'INVALID_ROLE', 'Invalid role specified.');
    }
    if (id === req.user!.id && role !== 'ADMIN') {
      throw new AppError(400, 'SELF_DEMOTION', 'You cannot remove your own ADMIN role.');
    }

    const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'USER_ROLE_CHANGED',
        targetType: 'User',
        targetId: user.id,
        details: `Changed role of ${user.email} to ${role}`,
      },
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

// Event approvals queue & history
router.get('/approvals', async (_req, res, next) => {
  try {
    const [events, history] = await Promise.all([
      prisma.event.findMany({
        orderBy: [{ approvalStatus: 'asc' }, { createdAt: 'desc' }],
        include: {
          category: { select: { id: true, name: true } },
          organizer: {
            select: {
              id: true,
              fullName: true,
              email: true,
              organizerProfile: { select: { organizationName: true, department: true } },
            },
          },
          _count: { select: { registrations: { where: { status: 'CONFIRMED' } } } },
        },
      }),
      prisma.eventApproval.findMany({
        orderBy: { reviewedAt: 'desc' },
        take: 30,
        include: {
          event: { select: { id: true, title: true } },
          reviewer: { select: { id: true, fullName: true } },
        },
      }),
    ]);

    res.json({ success: true, data: { events, history } });
  } catch (err) {
    next(err);
  }
});

// Approve, Reject, or Request Changes on an event
router.post('/events/:id/review', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const parsed = approvalReviewSchema.parse(req.body);

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (event.organizerId === req.user!.id) {
      throw new AppError(
        403,
        'SELF_APPROVAL_FORBIDDEN',
        'Organizers cannot approve or review their own events.'
      );
    }
    if ((parsed.decision === 'REJECTED' || parsed.decision === 'CHANGES_REQUESTED') && !parsed.reason?.trim()) {
      throw new AppError(
        400,
        'REASON_REQUIRED',
        'Please provide a reason when rejecting or requesting changes.'
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextEventStatus =
        parsed.decision === 'APPROVED'
          ? event.eventStatus === 'CANCELLED' || event.eventStatus === 'COMPLETED'
            ? event.eventStatus
            : 'PUBLISHED'
          : 'DRAFT';
      const ev = await tx.event.update({
        where: { id: event.id },
        data: {
          approvalStatus: parsed.decision,
          eventStatus: nextEventStatus,
          rejectionReason: parsed.decision === 'APPROVED' ? null : parsed.reason || null,
        },
      });

      await tx.eventApproval.create({
        data: {
          eventId: event.id,
          reviewerId: req.user!.id,
          decision: parsed.decision,
          reason: parsed.reason || null,
        },
      });

      await tx.activityLog.create({
        data: {
          actorId: req.user!.id,
          action: `EVENT_${parsed.decision}`,
          targetType: 'Event',
          targetId: event.id,
          details: `${parsed.decision} event "${event.title}"${parsed.reason ? `: ${parsed.reason}` : ''}`,
        },
      });

      await createNotification(
        {
          userId: event.organizerId,
          type: 'EVENT_APPROVAL',
          title:
            parsed.decision === 'APPROVED'
              ? `Event Approved & Published: ${event.title}`
              : parsed.decision === 'REJECTED'
                ? `Event Rejected: ${event.title}`
                : `Changes Requested: ${event.title}`,
          message:
            parsed.decision === 'APPROVED'
              ? `${event.title} has been approved by campus administration and is now live for student registration.`
              : parsed.reason || 'Please review administrator feedback on your event.',
          linkUrl: `/organizer/events`,
        },
        tx
      );

      return ev;
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// Activity logs
router.get('/logs', async (req, res, next) => {
  try {
    const rawPage = Number.parseInt(String(req.query.page ?? '1'), 10);
    const rawLimit = Number.parseInt(String(req.query.limit ?? '25'), 10);
    const page = Number.isFinite(rawPage) ? Math.max(1, rawPage) : 1;
    const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 25;
    const [total, logs] = await Promise.all([
      prisma.activityLog.count(),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          actor: { select: { id: true, fullName: true, email: true, role: true } },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      },
    });
  } catch (err) {
    next(err);
  }
});

// Platform settings
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const entries = req.body?.settings as { key: string; value: string; description?: string }[];
    if (!Array.isArray(entries)) {
      throw new AppError(400, 'INVALID_PAYLOAD', 'Settings array is required.');
    }

    await prisma.$transaction(async (tx) => {
      for (const item of entries) {
        if (!item.key || typeof item.value !== 'string') continue;
        await tx.platformSetting.upsert({
          where: { key: item.key },
          create: { key: item.key, value: item.value, description: item.description },
          update: { value: item.value },
        });
      }

      await tx.activityLog.create({
        data: {
          actorId: req.user!.id,
          action: 'SETTINGS_UPDATED',
          targetType: 'PlatformSetting',
          details: `Updated ${entries.length} platform setting(s)`,
        },
      });
    });

    const updated = await prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
