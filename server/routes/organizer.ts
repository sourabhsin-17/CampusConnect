import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { buildCsv } from '../utils/csv.ts';
import { AppError } from '../utils/errors.ts';

const router = Router();

router.use(authenticate, requireRole('ORGANIZER', 'ADMIN'));

router.get('/dashboard', async (req, res, next) => {
  try {
    const organizerId = req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';
    const whereClause = isAdmin && req.query.scope === 'all' ? {} : { organizerId };
    const now = new Date();

    const events = await prisma.event.findMany({
      where: whereClause,
      orderBy: { startTime: 'asc' },
      include: {
        category: { select: { id: true, name: true } },
        registrations: {
          where: { status: 'CONFIRMED' },
          select: { id: true, registeredAt: true },
        },
        _count: { select: { attendances: true } },
      },
    });

    const eventIds = events.map((e) => e.id);
    const totalRegistrations = events.reduce((acc, ev) => acc + ev.registrations.length, 0);
    const totalAttendances = events.reduce((acc, ev) => acc + ev._count.attendances, 0);
    const upcomingEvents = events.filter(
      (ev) => ev.eventStatus === 'PUBLISHED' && ev.endTime >= now
    );

    const recentRegistrations =
      eventIds.length > 0
        ? await prisma.registration.findMany({
            where: { eventId: { in: eventIds }, status: 'CONFIRMED' },
            orderBy: { registeredAt: 'desc' },
            take: 8,
            include: {
              student: { select: { id: true, fullName: true, email: true } },
              event: { select: { id: true, title: true } },
            },
          })
        : [];

    const prioritizedForChart = [
      ...upcomingEvents,
      ...events
        .filter((ev) => !upcomingEvents.includes(ev))
        .sort((a, b) => b.startTime.getTime() - a.startTime.getTime()),
    ];
    const eventPerformance = prioritizedForChart.slice(0, 8).map((ev) => ({
      id: ev.id,
      name: ev.title.length > 22 ? `${ev.title.slice(0, 22)}...` : ev.title,
      registrations: ev.registrations.length,
      attended: ev._count.attendances,
      capacity: ev.capacity,
    }));

    // Group registration trend by day over last 14 days
    const trendMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      trendMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const ev of events) {
      for (const reg of ev.registrations) {
        const key = reg.registeredAt.toISOString().slice(0, 10);
        if (trendMap.has(key)) {
          trendMap.set(key, (trendMap.get(key) || 0) + 1);
        }
      }
    }
    const registrationTrend = Array.from(trendMap.entries()).map(([date, count]) => ({
      date: date.slice(5),
      registrations: count,
    }));

    res.json({
      success: true,
      data: {
        stats: {
          totalEvents: events.length,
          upcomingEvents: upcomingEvents.length,
          totalRegistrations,
          totalAttendances,
          attendanceRate:
            totalRegistrations > 0 ? Math.round((totalAttendances / totalRegistrations) * 100) : 0,
        },
        events: events.map((ev) => ({
          id: ev.id,
          title: ev.title,
          slug: ev.slug,
          venue: ev.venue,
          eventType: ev.eventType,
          startTime: ev.startTime,
          endTime: ev.endTime,
          registrationDeadline: ev.registrationDeadline,
          capacity: ev.capacity,
          registrationCount: ev.registrations.length,
          attendanceCount: ev._count.attendances,
          approvalStatus: ev.approvalStatus,
          eventStatus: ev.eventStatus,
          rejectionReason: ev.rejectionReason,
          posterUrl: ev.posterUrl,
          category: ev.category,
        })),
        recentActivity: recentRegistrations,
        charts: {
          eventPerformance,
          registrationTrend,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id/participants', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'ALL';

    const event = await prisma.event.findUnique({
      where: { id },
      include: { category: { select: { name: true } } },
    });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && event.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only manage participants for your own events.');
    }

    const registrations = await prisma.registration.findMany({
      where: { eventId: event.id },
      orderBy: { registeredAt: 'desc' },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            studentProfile: {
              select: { universityId: true, department: true, academicYear: true, phone: true },
            },
          },
        },
        ticket: {
          include: {
            attendance: true,
          },
        },
      },
    });

    const filtered = registrations.filter((reg) => {
      if (statusFilter === 'CONFIRMED' && reg.status !== 'CONFIRMED') return false;
      if (statusFilter === 'WAITLISTED' && reg.status !== 'WAITLISTED') return false;
      if (statusFilter === 'CANCELLED' && reg.status !== 'CANCELLED') return false;
      if (statusFilter === 'ATTENDED' && !reg.ticket?.attendance) return false;
      if (statusFilter === 'NOT_ATTENDED' && (reg.status !== 'CONFIRMED' || reg.ticket?.attendance)) {
        return false;
      }
      if (search) {
        const hay = `${reg.student.fullName} ${reg.student.email} ${
          reg.student.studentProfile?.universityId || ''
        } ${reg.ticket?.ticketCode || ''}`.toLowerCase();
        return hay.includes(search);
      }
      return true;
    });

    const summary = {
      confirmedCount: registrations.filter((reg) => reg.status === 'CONFIRMED').length,
      waitlistedCount: registrations.filter((reg) => reg.status === 'WAITLISTED').length,
      attendedCount: registrations.filter((reg) => Boolean(reg.ticket?.attendance)).length,
    };

    res.json({
      success: true,
      data: {
        event,
        participants: filtered,
        summary,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/events/:id/participants/export', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && event.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only export participants for your own events.');
    }

    const registrations = await prisma.registration.findMany({
      where: { eventId: event.id },
      orderBy: { registeredAt: 'asc' },
      include: {
        student: {
          select: {
            fullName: true,
            email: true,
            studentProfile: { select: { universityId: true, department: true, academicYear: true } },
          },
        },
        ticket: { include: { attendance: true } },
      },
    });

    const csv = buildCsv(
      [
        'Registration ID',
        'Student Name',
        'Email',
        'University ID',
        'Department',
        'Academic Year',
        'Registration Status',
        'Ticket Code',
        'Attendance Status',
        'Checked In At',
        'Registered At',
      ],
      registrations.map((r) => [
        r.id,
        r.student.fullName,
        r.student.email,
        r.student.studentProfile?.universityId || '',
        r.student.studentProfile?.department || '',
        r.student.studentProfile?.academicYear || '',
        r.status,
        r.ticket?.ticketCode || '',
        r.ticket?.attendance ? 'ATTENDED' : 'PENDING',
        r.ticket?.attendance?.checkedInAt?.toISOString() || '',
        r.registeredAt.toISOString(),
      ])
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="participants-${event.slug}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

export default router;
