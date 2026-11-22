import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { createNotification } from '../services/notificationService.ts';
import { createQrPayload, generateOpaqueTicketCode } from '../utils/crypto.ts';
import { AppError } from '../utils/errors.ts';
import { registrationCreateSchema } from '../validation/schemas.ts';

const router = Router();

// Student's registrations (upcoming + history)
router.get('/my', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const registrations = await prisma.registration.findMany({
      where: { studentId: req.user!.id },
      orderBy: { registeredAt: 'desc' },
      include: {
        event: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            organizer: {
              select: {
                id: true,
                fullName: true,
                organizerProfile: { select: { organizationName: true } },
              },
            },
          },
        },
        ticket: {
          include: {
            attendance: {
              include: {
                certificate: true,
              },
            },
          },
        },
      },
    });

    res.json({ success: true, data: registrations });
  } catch (err) {
    next(err);
  }
});

// Register for an event (transaction-safe capacity + duplicate + deadline checks)
router.post('/', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const parsed = registrationCreateSchema.parse(req.body);
    const studentId = req.user!.id;

    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: parsed.eventId } });
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      if (event.approvalStatus !== 'APPROVED' || event.eventStatus !== 'PUBLISHED') {
        throw new AppError(400, 'EVENT_NOT_OPEN', 'This event is not open for registration.');
      }

      const now = new Date();
      if (event.registrationDeadline < now) {
        throw new AppError(400, 'DEADLINE_PASSED', 'The registration deadline for this event has passed.');
      }
      if (event.endTime < now) {
        throw new AppError(400, 'EVENT_ENDED', 'This event has already ended.');
      }

      const existing = await tx.registration.findUnique({
        where: { eventId_studentId: { eventId: event.id, studentId } },
        include: { ticket: true },
      });

      if (existing && existing.status === 'CONFIRMED') {
        throw new AppError(409, 'ALREADY_REGISTERED', 'You are already registered for this event.');
      }

      const confirmedCount = await tx.registration.count({
        where: { eventId: event.id, status: 'CONFIRMED' },
      });
      if (confirmedCount >= event.capacity) {
        throw new AppError(409, 'EVENT_FULL', 'This event has reached maximum capacity.');
      }

      const ticketCode = generateOpaqueTicketCode();
      const qrToken = createQrPayload(ticketCode, event.id);

      let registration;
      if (existing && existing.status === 'CANCELLED') {
        registration = await tx.registration.update({
          where: { id: existing.id },
          data: {
            status: 'CONFIRMED',
            cancelledAt: null,
            registeredAt: now,
            notes: parsed.notes || existing.notes,
          },
        });
        await tx.ticket.upsert({
          where: { registrationId: existing.id },
          create: {
            ticketCode,
            qrToken,
            registrationId: existing.id,
            eventId: event.id,
            studentId,
            status: 'VALID',
          },
          update: {
            ticketCode,
            qrToken,
            status: 'VALID',
            usedAt: null,
            issuedAt: now,
          },
        });
      } else {
        registration = await tx.registration.create({
          data: {
            eventId: event.id,
            studentId,
            status: 'CONFIRMED',
            notes: parsed.notes || null,
            ticket: {
              create: {
                ticketCode,
                qrToken,
                eventId: event.id,
                studentId,
                status: 'VALID',
              },
            },
          },
        });
      }

      await createNotification(
        {
          userId: studentId,
          type: 'REGISTRATION_CONFIRMED',
          title: `Registration Confirmed: ${event.title}`,
          message: `Your seat is reserved for ${event.title} at ${event.venue}. View your QR ticket anytime.`,
          linkUrl: '/student/tickets',
        },
        tx
      );

      return tx.registration.findUnique({
        where: { id: registration.id },
        include: {
          event: {
            include: { category: { select: { id: true, name: true, slug: true } } },
          },
          ticket: true,
        },
      });
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// Cancel registration when permitted
router.patch('/:id/cancel', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const studentId = req.user!.id;

    const updated = await prisma.$transaction(async (tx) => {
      const registration = await tx.registration.findUnique({
        where: { id },
        include: { event: true, ticket: { include: { attendance: true } } },
      });

      if (!registration || registration.studentId !== studentId) {
        throw new AppError(404, 'REGISTRATION_NOT_FOUND', 'Registration not found.');
      }
      if (registration.status === 'CANCELLED') {
        throw new AppError(400, 'ALREADY_CANCELLED', 'Registration is already cancelled.');
      }
      if (registration.ticket?.attendance) {
        throw new AppError(
          400,
          'ATTENDANCE_ALREADY_RECORDED',
          'Cannot cancel a registration after attendance has been checked in.'
        );
      }
      if (registration.event.startTime <= new Date()) {
        throw new AppError(
          400,
          'EVENT_ALREADY_STARTED',
          'Registrations cannot be cancelled after the event has started.'
        );
      }

      const cancelled = await tx.registration.update({
        where: { id: registration.id },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });

      if (registration.ticket) {
        await tx.ticket.update({
          where: { id: registration.ticket.id },
          data: { status: 'CANCELLED' },
        });
      }

      await createNotification(
        {
          userId: studentId,
          type: 'EVENT_UPDATE',
          title: `Registration Cancelled: ${registration.event.title}`,
          message: `Your registration for ${registration.event.title} has been cancelled.`,
          linkUrl: `/events/${registration.eventId}`,
        },
        tx
      );

      return cancelled;
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
