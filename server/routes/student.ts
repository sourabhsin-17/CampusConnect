import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';

const router = Router();

router.get('/dashboard', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const studentId = req.user!.id;
    const now = new Date();

    const [
      registrations,
      attendedCount,
      certificatesCount,
      recentNotifications,
      availableEvents,
    ] = await Promise.all([
      prisma.registration.findMany({
        where: { studentId, status: 'CONFIRMED' },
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
        take: 8,
        include: {
          category: { select: { id: true, name: true } },
          organizer: {
            select: {
              fullName: true,
              organizerProfile: { select: { organizationName: true } },
            },
          },
          registrations: { where: { status: 'CONFIRMED' }, select: { id: true, studentId: true } },
        },
      }),
    ]);

    const upcomingRegistrations = registrations.filter((r) => r.event.endTime >= now);
    const registeredEventIds = new Set(registrations.map((r) => r.eventId));

    const recommendedEvents = availableEvents
      .filter((ev) => !registeredEventIds.has(ev.id))
      .slice(0, 4)
      .map((ev) => ({
        id: ev.id,
        title: ev.title,
        slug: ev.slug,
        posterUrl: ev.posterUrl,
        venue: ev.venue,
        eventType: ev.eventType,
        startTime: ev.startTime,
        endTime: ev.endTime,
        registrationDeadline: ev.registrationDeadline,
        capacity: ev.capacity,
        registrationCount: ev.registrations.length,
        spotsRemaining: Math.max(0, ev.capacity - ev.registrations.length),
        category: ev.category,
        organizer: ev.organizer,
      }));

    res.json({
      success: true,
      data: {
        stats: {
          totalRegistrations: registrations.length,
          upcomingRegistered: upcomingRegistrations.length,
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

export default router;
