import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { createNotification } from '../services/notificationService.ts';
import { generateCertificateCode, verifyQrPayloadFormat } from '../utils/crypto.ts';
import { AppError } from '../utils/errors.ts';
import { manualAttendanceSchema, scanAttendanceSchema } from '../validation/schemas.ts';

const router = Router();

// Verify QR ticket and record attendance + issue certificate inside transaction
router.post('/scan', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const parsed = scanAttendanceSchema.parse(req.body);

    const event = await prisma.event.findUnique({ where: { id: parsed.eventId } });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && event.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only check in attendees for your own events.');
    }

    const rawInput = parsed.qrToken.trim();
    const isSignedPayload = rawInput.startsWith('CC1:');
    if (isSignedPayload) {
      const check = verifyQrPayloadFormat(rawInput);
      if (!check.validFormat) {
        throw new AppError(400, 'INVALID_QR_SIGNATURE', 'QR ticket signature could not be verified.');
      }
      if (check.eventId !== event.id) {
        throw new AppError(400, 'WRONG_EVENT_TICKET', 'This ticket belongs to a different event.');
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: isSignedPayload
          ? { qrToken: rawInput }
          : { ticketCode: rawInput.toUpperCase() },
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              studentProfile: { select: { universityId: true, department: true } },
            },
          },
          attendance: true,
        },
      });

      if (!ticket) {
        throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket code not found in system records.');
      }
      if (ticket.eventId !== event.id) {
        throw new AppError(400, 'WRONG_EVENT_TICKET', 'This ticket belongs to a different event.');
      }
      if (ticket.status === 'CANCELLED') {
        throw new AppError(400, 'TICKET_CANCELLED', 'This registration ticket was cancelled.');
      }
      if (ticket.status === 'USED' || ticket.attendance) {
        throw new AppError(
          409,
          'ALREADY_CHECKED_IN',
          `Ticket ${ticket.ticketCode} for ${ticket.student.fullName} was already checked in.`
        );
      }

      const now = new Date();
      const ticketClaim = await tx.ticket.updateMany({
        where: { id: ticket.id, status: 'VALID' },
        data: { status: 'USED', usedAt: now },
      });
      if (ticketClaim.count === 0) {
        throw new AppError(
          409,
          'ALREADY_CHECKED_IN',
          `Ticket ${ticket.ticketCode} for ${ticket.student.fullName} was already checked in.`
        );
      }

      const attendance = await tx.attendance.create({
        data: {
          eventId: event.id,
          studentId: ticket.studentId,
          ticketId: ticket.id,
          markedById: req.user!.id,
          method: 'QR_SCAN',
          checkedInAt: now,
        },
      });

      const existingCert = await tx.certificate.findUnique({
        where: { eventId_studentId: { eventId: event.id, studentId: ticket.studentId } },
      });

      let certificate = existingCert;
      if (!certificate) {
        certificate = await tx.certificate.create({
          data: {
            certificateCode: generateCertificateCode(),
            eventId: event.id,
            studentId: ticket.studentId,
            attendanceId: attendance.id,
          },
        });

        await createNotification(
          {
            userId: ticket.studentId,
            type: 'CERTIFICATE_AVAILABLE',
            title: `Certificate Ready: ${event.title}`,
            message: `Your attendance for ${event.title} has been verified. Your participation certificate is ready to download.`,
            linkUrl: '/student/certificates',
          },
          tx
        );
      }

      return { attendance, certificate, student: ticket.student, ticketCode: ticket.ticketCode };
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// Manual attendance marking by Organizer/Admin
router.post('/manual', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const parsed = manualAttendanceSchema.parse(req.body);

    const event = await prisma.event.findUnique({ where: { id: parsed.eventId } });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && event.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only mark attendance for your own events.');
    }

    if (event.eventStatus === 'CANCELLED') {
      throw new AppError(400, 'EVENT_CANCELLED', 'Cannot mark attendance for a cancelled event.');
    }

    const result = await prisma.$transaction(async (tx) => {
      const registration = await tx.registration.findUnique({
        where: { id: parsed.registrationId },
        include: {
          ticket: { include: { attendance: true } },
          student: { select: { id: true, fullName: true, email: true } },
        },
      });

      if (!registration || registration.eventId !== event.id) {
        throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'Registration not found for this event.');
      }
      if (registration.status !== 'CONFIRMED' || !registration.ticket) {
        throw new AppError(400, 'INVALID_REGISTRATION', 'Cannot mark attendance for a cancelled registration.');
      }
      if (registration.ticket.status === 'CANCELLED') {
        throw new AppError(400, 'TICKET_CANCELLED', 'Cannot mark attendance for a cancelled ticket.');
      }
      if (registration.ticket.attendance || registration.ticket.status === 'USED') {
        throw new AppError(
          409,
          'ALREADY_CHECKED_IN',
          `${registration.student.fullName} is already marked present.`
        );
      }

      const now = new Date();
      const ticketClaim = await tx.ticket.updateMany({
        where: { id: registration.ticket.id, status: 'VALID' },
        data: { status: 'USED', usedAt: now },
      });
      if (ticketClaim.count === 0) {
        throw new AppError(
          409,
          'ALREADY_CHECKED_IN',
          `${registration.student.fullName} is already marked present.`
        );
      }

      const attendance = await tx.attendance.create({
        data: {
          eventId: event.id,
          studentId: registration.studentId,
          ticketId: registration.ticket.id,
          markedById: req.user!.id,
          method: 'MANUAL',
          checkedInAt: now,
        },
      });

      const existingCert = await tx.certificate.findUnique({
        where: { eventId_studentId: { eventId: event.id, studentId: registration.studentId } },
      });

      let certificate = existingCert;
      if (!certificate) {
        certificate = await tx.certificate.create({
          data: {
            certificateCode: generateCertificateCode(),
            eventId: event.id,
            studentId: registration.studentId,
            attendanceId: attendance.id,
          },
        });

        await createNotification(
          {
            userId: registration.studentId,
            type: 'CERTIFICATE_AVAILABLE',
            title: `Certificate Ready: ${event.title}`,
            message: `Your attendance for ${event.title} was recorded. You can now download your PDF certificate.`,
            linkUrl: '/student/certificates',
          },
          tx
        );
      }

      return { attendance, certificate, student: registration.student };
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// Attendance summary & list for an event
router.get('/event/:eventId', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId);
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && event.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'Access denied.');
    }

    const [confirmedRegistrations, attendances] = await Promise.all([
      prisma.registration.count({ where: { eventId, status: 'CONFIRMED' } }),
      prisma.attendance.findMany({
        where: { eventId },
        orderBy: { checkedInAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              fullName: true,
              email: true,
              studentProfile: { select: { universityId: true, department: true } },
            },
          },
          ticket: { select: { ticketCode: true } },
          markedBy: { select: { id: true, fullName: true } },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        totalRegistered: confirmedRegistrations,
        totalAttended: attendances.length,
        attendanceRate:
          confirmedRegistrations > 0
            ? Math.round((attendances.length / confirmedRegistrations) * 100)
            : 0,
        records: attendances,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
