import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import {
  computeEventRecommendation,
  findAllTimetableClashes,
  findScheduleClashes,
  parseCsvTokens,
} from '../services/recommendationService.ts';
import { AppError } from '../utils/errors.ts';

const router = Router();

router.get('/dashboard', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const studentId = req.user!.id;
    const now = new Date();

    const [
      studentProfile,
      registrations,
      attendedCount,
      certificatesCount,
      recentNotifications,
      availableEvents,
    ] = await Promise.all([
      prisma.studentProfile.findUnique({
        where: { userId: studentId },
        select: { department: true, interests: true },
      }),
      prisma.registration.findMany({
        where: {
          studentId,
          status: { in: ['CONFIRMED', 'WAITLISTED'] },
          event: { eventStatus: { not: 'CANCELLED' } },
        },
        orderBy: { event: { startTime: 'asc' } },
        include: {
          event: {
            include: {
              category: { select: { id: true, name: true } },
              organizer: {
                select: {
                  fullName: true,
                  organizerProfile: { select: { organizationName: true, department: true } },
                },
              },
            },
          },
          ticket: {
            include: {
              attendance: true,
            },
          },
        },
      }),
      prisma.attendance.count({ where: { studentId } }),
      prisma.certificate.count({ where: { studentId } }),
      prisma.notification.findMany({
        where: { userId: studentId },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      prisma.event.findMany({
        where: {
          approvalStatus: 'APPROVED',
          eventStatus: 'PUBLISHED',
          endTime: { gte: now },
        },
        orderBy: { startTime: 'asc' },
        take: 24,
        include: {
          category: { select: { id: true, name: true } },
          organizer: {
            select: {
              fullName: true,
              organizerProfile: { select: { organizationName: true, department: true } },
            },
          },
          registrations: { where: { status: 'CONFIRMED' }, select: { id: true, studentId: true } },
        },
      }),
    ]);

    const confirmedRegistrations = registrations.filter((r) => r.status === 'CONFIRMED');
    const upcomingRegistrations = confirmedRegistrations.filter((r) => r.event.endTime >= now);
    const activeUpcoming = registrations.filter((r) => r.event.endTime >= now);
    const clashPairs = findAllTimetableClashes(activeUpcoming);

    const registeredEventIds = new Set(registrations.map((r) => r.eventId));
    const pastTags = new Set<string>();
    for (const r of registrations) {
      for (const t of parseCsvTokens(r.event.tags)) pastTags.add(t);
    }

    const prefContext = {
      department: studentProfile?.department,
      interests: studentProfile?.interests,
      pastCategoryIds: new Set(registrations.map((r) => r.event.categoryId)),
      pastEventTypes: new Set(registrations.map((r) => r.event.eventType)),
      pastTags,
    };

    const recommendedEvents = availableEvents
      .filter((ev) => !registeredEventIds.has(ev.id))
      .map((ev) => {
        const rec = computeEventRecommendation(ev, prefContext);
        return { ev, rec };
      })
      .sort((a, b) => b.rec.score - a.rec.score)
      .slice(0, 4)
      .map(({ ev, rec }) => ({
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        posterUrl: ev.posterUrl,
        venue: ev.venue,
        eventType: ev.eventType,
        deliveryMode: ev.deliveryMode,
        department: ev.department,
        tags: ev.tags,
        isFree: ev.isFree,
        priceInCents: ev.priceInCents,
        waitlistEnabled: ev.waitlistEnabled,
        startTime: ev.startTime,
        endTime: ev.endTime,
        registrationDeadline: ev.registrationDeadline,
        capacity: ev.capacity,
        registrationCount: ev.registrations.length,
        spotsRemaining: Math.max(0, ev.capacity - ev.registrations.length),
        category: ev.category,
        organizer: ev.organizer,
        recommendationReason: rec.reason,
        recommendationScore: rec.score,
      }));

    res.json({
      success: true,
      data: {
        stats: {
          totalRegistrations: confirmedRegistrations.length,
          upcomingRegistered: upcomingRegistrations.length,
          waitlistedCount: registrations.filter((r) => r.status === 'WAITLISTED').length,
          clashesCount: clashPairs.length,
          attendedEvents: attendedCount,
          certificatesEarned: certificatesCount,
          availableEventsCount: availableEvents.length,
        },
        upcomingRegistrations,
        recommendedEvents,
        recentNotifications,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/timetable', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const studentId = req.user!.id;
    const now = new Date();
    const twoWeeksOut = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const [registrations, openDeadlines] = await Promise.all([
      prisma.registration.findMany({
        where: {
          studentId,
          status: { in: ['CONFIRMED', 'WAITLISTED'] },
          event: { eventStatus: { not: 'CANCELLED' } },
        },
        orderBy: { event: { startTime: 'asc' } },
        include: {
          event: {
            include: {
              category: { select: { id: true, name: true } },
              organizer: {
                select: {
                  fullName: true,
                  organizerProfile: { select: { organizationName: true } },
                },
              },
            },
          },
          ticket: {
            select: { id: true, ticketCode: true, status: true },
          },
        },
      }),
      prisma.event.findMany({
        where: {
          approvalStatus: 'APPROVED',
          eventStatus: 'PUBLISHED',
          registrationDeadline: { gte: now, lte: twoWeeksOut },
        },
        orderBy: { registrationDeadline: 'asc' },
        take: 10,
        include: {
          category: { select: { id: true, name: true } },
          registrations: { where: { status: 'CONFIRMED' }, select: { id: true } },
        },
      }),
    ]);

    const clashPairs = findAllTimetableClashes(registrations);

    const schedule = registrations.map((reg) => {
      const clashes = findScheduleClashes(reg.event, registrations);
      return {
        registrationId: reg.id,
        status: reg.status,
        event: {
          id: reg.event.id,
          title: reg.event.title,
          venue: reg.event.venue,
          eventType: reg.event.eventType,
          deliveryMode: reg.event.deliveryMode,
          startTime: reg.event.startTime,
          endTime: reg.event.endTime,
          registrationDeadline: reg.event.registrationDeadline,
          category: reg.event.category,
          organizer: reg.event.organizer,
        },
        ticket: reg.ticket,
        clashes,
      };
    });

    const registeredEventIds = new Set(registrations.map((r) => r.eventId));
    const upcomingDeadlines = openDeadlines
      .filter((ev) => !registeredEventIds.has(ev.id))
      .map((ev) => ({
        id: ev.id,
        title: ev.title,
        venue: ev.venue,
        startTime: ev.startTime,
        registrationDeadline: ev.registrationDeadline,
        spotsRemaining: Math.max(0, ev.capacity - ev.registrations.length),
        category: ev.category,
      }));

    res.json({
      success: true,
      data: {
        schedule,
        clashPairs,
        upcomingDeadlines,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/clashes', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const eventId = typeof req.query.eventId === 'string' ? req.query.eventId.trim() : '';
    if (!eventId) {
      throw new AppError(400, 'EVENT_ID_REQUIRED', 'eventId query parameter is required.');
    }

    const [targetEvent, activeRegistrations] = await Promise.all([
      prisma.event.findUnique({
        where: { id: eventId },
        select: { id: true, startTime: true, endTime: true },
      }),
      prisma.registration.findMany({
        where: {
          studentId: req.user!.id,
          status: { in: ['CONFIRMED', 'WAITLISTED'] },
          event: { eventStatus: { not: 'CANCELLED' } },
        },
        include: {
          event: { select: { id: true, title: true, venue: true, startTime: true, endTime: true } },
        },
      }),
    ]);

    if (!targetEvent) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const clashes = findScheduleClashes(targetEvent, activeRegistrations);
    res.json({ success: true, data: { hasClashes: clashes.length > 0, clashes } });
  } catch (err) {
    next(err);
  }
});

export default router;
