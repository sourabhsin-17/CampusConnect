import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.ts';
import { notifyConfirmedRegistrants } from '../services/notificationService.ts';
import { AppError } from '../utils/errors.ts';
import { announcementSchema } from '../validation/schemas.ts';

const router = Router();

router.get('/event/:eventId', optionalAuth, async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId);
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, approvalStatus: true, eventStatus: true, organizerId: true },
    });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const isPubliclyVisible =
      event.approvalStatus === 'APPROVED' &&
      ['PUBLISHED', 'COMPLETED', 'CANCELLED'].includes(event.eventStatus);
    const isOwnerOrAdmin =
      req.user && (req.user.role === 'ADMIN' || req.user.id === event.organizerId);

    if (!isPubliclyVisible && !isOwnerOrAdmin) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const announcements = await prisma.announcement.findMany({
      where: { eventId },
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, fullName: true } },
      },
    });
    res.json({ success: true, data: announcements });
  } catch (err) {
    next(err);
  }
});

router.post('/event/:eventId', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId);
    const parsed = announcementSchema.parse(req.body);

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && event.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only post announcements for your own events.');
    }

    const result = await prisma.$transaction(async (tx) => {
      const announcement = await tx.announcement.create({
        data: {
          eventId: event.id,
          authorId: req.user!.id,
          title: parsed.title,
          message: parsed.message,
        },
        include: {
          author: { select: { id: true, fullName: true } },
        },
      });

      const notifiedCount = await notifyConfirmedRegistrants(
        event.id,
        {
          type: 'ANNOUNCEMENT',
          title: `${event.title}: ${parsed.title}`,
          message: parsed.message,
          linkUrl: `/events/${event.id}`,
        },
        tx
      );

      return { announcement, notifiedCount };
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
