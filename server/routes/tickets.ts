import QRCode from 'qrcode';
import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { AppError } from '../utils/errors.ts';

const router = Router();

router.get('/my', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const tickets = await prisma.ticket.findMany({
      where: { studentId: req.user!.id },
      orderBy: { issuedAt: 'desc' },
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

    const enriched = await Promise.all(
      tickets.map(async (t) => ({
        ...t,
        qrDataUrl: await QRCode.toDataURL(t.qrToken, {
          width: 280,
          margin: 2,
          color: { dark: '#1E1B4B', light: '#FFFFFF' },
        }),
      }))
    );

    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        event: {
          include: {
            category: { select: { id: true, name: true } },
            organizer: {
              select: {
                id: true,
                fullName: true,
                organizerProfile: { select: { organizationName: true } },
              },
            },
          },
        },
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
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket not found.');
    }

    const isOwner = ticket.studentId === req.user!.id;
    const isEventOrganizer = ticket.event.organizerId === req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';

    if (!isOwner && !isEventOrganizer && !isAdmin) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to view this ticket.');
    }

    const qrDataUrl = await QRCode.toDataURL(ticket.qrToken, {
      width: 280,
      margin: 2,
      color: { dark: '#1E1B4B', light: '#FFFFFF' },
    });

    res.json({ success: true, data: { ...ticket, qrDataUrl } });
  } catch (err) {
    next(err);
  }
});

export default router;
