import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { createNotification } from '../services/notificationService.ts';
import { promoteWaitlistedRegistrations } from '../services/waitlistService.ts';
import { createQrPayload, generateOpaqueTicketCode } from '../utils/crypto.ts';
import { AppError } from '../utils/errors.ts';
import { registrationCreateSchema } from '../validation/schemas.ts';

const router = Router();

// Student's registrations (upcoming + history + waitlisted)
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

// Register for an event (or join waitlist when full and joinWaitlist=true)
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
        if (!parsed.joinWaitlist) {
          throw new AppError(
            409,
            'EVENT_FULL',
            event.waitlistEnabled
              ? 'This event has reached maximum capacity. You can join the waitlist.'
              : 'This event has reached maximum capacity.',
            { waitlistAvailable: event.waitlistEnabled }
          );
        }

        if (!event.waitlistEnabled) {
          throw new AppError(
            400,
            'WAITLIST_DISABLED',
            'Waitlist is not enabled for this event.'
          );
        }

        if (existing && existing.status === 'WAITLISTED') {
          throw new AppError(409, 'ALREADY_WAITLISTED', 'You are already on the waitlist for this event.');
        }

        let waitlisted;
        if (existing) {
          waitlisted = await tx.registration.update({
            where: { id: existing.id },
            data: {
              status: 'WAITLISTED',
              waitlistedAt: now,
              cancelledAt: null,
              registeredAt: now,
              notes: parsed.notes || existing.notes,
            },
          });
        } else {
          waitlisted = await tx.registration.create({
            data: {
              eventId: event.id,
              studentId,
              status: 'WAITLISTED',
              waitlistedAt: now,
              notes: parsed.notes || null,
            },
          });
        }

        const orderedWaitlist = await tx.registration.findMany({
          where: { eventId: event.id, status: 'WAITLISTED' },
          orderBy: [{ waitlistedAt: 'asc' }, { registeredAt: 'asc' }, { id: 'asc' }],
          select: { id: true },
        });
        const waitlistIdx = orderedWaitlist.findIndex((item) => item.id === waitlisted.id);
        const waitlistPosition = waitlistIdx >= 0 ? waitlistIdx + 1 : orderedWaitlist.length;

        await createNotification(
          {
            userId: studentId,
            type: 'EVENT_UPDATE',
            title: `Joined Waitlist: ${event.title}`,
            message: `You are #${waitlistPosition} on the waitlist for ${event.title}. You will be promoted automatically if a seat opens.`,
            linkUrl: `/events/${event.id}`,
          },
          tx
        );

        const fullWaitlisted = await tx.registration.findUnique({
          where: { id: waitlisted.id },
          include: {
            event: {
              include: { category: { select: { id: true, name: true, slug: true } } },
            },
            ticket: true,
          },
        });

        return { ...fullWaitlisted, waitlistPosition };
      }

      const ticketCode = generateOpaqueTicketCode();
      const qrToken = createQrPayload(ticketCode, event.id);

      let registration;
      if (existing && (existing.status === 'CANCELLED' || existing.status === 'WAITLISTED')) {
        registration = await tx.registration.update({
          where: { id: existing.id },
          data: {
            status: 'CONFIRMED',
            cancelledAt: null,
            waitlistedAt: null,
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

// Cancel confirmed or waitlisted registration and promote earliest waitlisted student when applicable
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
      if (registration.status === 'CONFIRMED' && registration.event.startTime <= new Date()) {
        throw new AppError(
          400,
          'EVENT_ALREADY_STARTED',
          'Registrations cannot be cancelled after the event has started.'
        );
      }

      const wasConfirmed = registration.status === 'CONFIRMED';

      const cancelled = await tx.registration.update({
        where: { id: registration.id },
        data: { status: 'CANCELLED', cancelledAt: new Date(), waitlistedAt: null },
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
          title: wasConfirmed
            ? `Registration Cancelled: ${registration.event.title}`
            : `Removed from Waitlist: ${registration.event.title}`,
          message: wasConfirmed
            ? `Your registration for ${registration.event.title} has been cancelled.`
            : `You have left the waitlist for ${registration.event.title}.`,
          linkUrl: `/events/${registration.eventId}`,
        },
        tx
      );

      let promotedCount = 0;
      if (wasConfirmed) {
        const promoted = await promoteWaitlistedRegistrations(tx, registration.eventId, 1);
        promotedCount = promoted.length;
      }

      return { ...cancelled, promotedFromWaitlist: promotedCount };
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
