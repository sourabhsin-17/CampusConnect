import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { buildCsv } from '../utils/csv.ts';
import { AppError } from '../utils/errors.ts';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/summary', async (_req, res, next) => {
  try {
    const [usersByRole, eventsByStatus, totalRegistrations, totalAttendances, totalCertificates] =
      await Promise.all([
        prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
        prisma.event.groupBy({ by: ['approvalStatus'], _count: { _all: true } }),
        prisma.registration.count({ where: { status: 'CONFIRMED' } }),
        prisma.attendance.count(),
        prisma.certificate.count(),
      ]);

    res.json({
      success: true,
      data: {
        usersByRole,
        eventsByStatus,
        totalRegistrations,
        totalAttendances,
        totalCertificates,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export/:type', async (req, res, next) => {
  try {
    const type = String(req.params.type);

    if (type === 'users') {
      const users = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        include: { studentProfile: true, organizerProfile: true },
      });
      const csv = buildCsv(
        ['ID', 'Full Name', 'Email', 'Role', 'Active', 'Department / Org', 'Created At'],
        users.map((u) => [
          u.id,
          u.fullName,
          u.email,
          u.role,
          u.isActive ? 'Yes' : 'No',
          u.studentProfile?.department || u.organizerProfile?.organizationName || '',
          u.createdAt.toISOString(),
        ])
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="campusconnect-users-report.csv"');
      return res.send(csv);
    }

    if (type === 'events') {
      const events = await prisma.event.findMany({
        orderBy: { startTime: 'desc' },
        include: {
          category: true,
          organizer: { select: { fullName: true, email: true } },
          _count: {
            select: {
              registrations: { where: { status: 'CONFIRMED' } },
              attendances: true,
            },
          },
        },
      });
      const csv = buildCsv(
        [
          'Event ID',
          'Title',
          'Category',
          'Type',
          'Organizer',
          'Venue',
          'Start Time',
          'Capacity',
          'Registrations',
          'Attendance',
          'Approval Status',
          'Event Status',
        ],
        events.map((e) => [
          e.id,
          e.title,
          e.category.name,
          e.eventType,
          e.organizer.fullName,
          e.venue,
          e.startTime.toISOString(),
          e.capacity,
          e._count.registrations,
          e._count.attendances,
          e.approvalStatus,
          e.eventStatus,
        ])
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="campusconnect-events-report.csv"');
      return res.send(csv);
    }

    if (type === 'registrations') {
      const regs = await prisma.registration.findMany({
        orderBy: { registeredAt: 'desc' },
        include: {
          event: { select: { title: true, startTime: true } },
          student: { select: { fullName: true, email: true } },
          ticket: { select: { ticketCode: true, status: true } },
        },
      });
      const csv = buildCsv(
        ['Registration ID', 'Event', 'Student Name', 'Student Email', 'Status', 'Ticket Code', 'Ticket Status', 'Registered At'],
        regs.map((r) => [
          r.id,
          r.event.title,
          r.student.fullName,
          r.student.email,
          r.status,
          r.ticket?.ticketCode || '',
          r.ticket?.status || '',
          r.registeredAt.toISOString(),
        ])
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="campusconnect-registrations-report.csv"');
      return res.send(csv);
    }

    if (type === 'attendance') {
      const records = await prisma.attendance.findMany({
        orderBy: { checkedInAt: 'desc' },
        include: {
          event: { select: { title: true } },
          student: { select: { fullName: true, email: true } },
          ticket: { select: { ticketCode: true } },
          markedBy: { select: { fullName: true } },
          certificate: { select: { certificateCode: true } },
        },
      });
      const csv = buildCsv(
        ['Attendance ID', 'Event', 'Student Name', 'Email', 'Ticket Code', 'Method', 'Marked By', 'Certificate ID', 'Checked In At'],
        records.map((a) => [
          a.id,
          a.event.title,
          a.student.fullName,
          a.student.email,
          a.ticket.ticketCode,
          a.method,
          a.markedBy.fullName,
          a.certificate?.certificateCode || '',
          a.checkedInAt.toISOString(),
        ])
      );
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="campusconnect-attendance-report.csv"');
      return res.send(csv);
    }

    throw new AppError(400, 'INVALID_REPORT_TYPE', 'Report type must be users, events, registrations, or attendance.');
  } catch (err) {
    next(err);
  }
});

export default router;
