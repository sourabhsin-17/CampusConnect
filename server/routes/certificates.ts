import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, requireRole } from '../middleware/auth.ts';
import { generateCertificatePdfBuffer } from '../services/certificateService.ts';
import { AppError } from '../utils/errors.ts';

const router = Router();

router.get('/my', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const certificates = await prisma.certificate.findMany({
      where: { studentId: req.user!.id },
      orderBy: { issuedAt: 'desc' },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            venue: true,
            startTime: true,
            endTime: true,
            category: { select: { name: true } },
            organizer: {
              select: {
                fullName: true,
                organizerProfile: { select: { organizationName: true } },
              },
            },
          },
        },
        attendance: { select: { checkedInAt: true, method: true } },
      },
    });

    res.json({ success: true, data: certificates });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/download', authenticate, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const cert = await prisma.certificate.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            studentProfile: { select: { universityId: true } },
          },
        },
        event: {
          include: {
            organizer: {
              select: {
                id: true,
                fullName: true,
                organizerProfile: { select: { organizationName: true } },
              },
            },
          },
        },
      },
    });

    if (!cert) {
      throw new AppError(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found.');
    }

    const isOwner = cert.studentId === req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';
    const isOrganizer = cert.event.organizerId === req.user!.id;

    if (!isOwner && !isAdmin && !isOrganizer) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to download this certificate.');
    }

    const organizerDisplay =
      cert.event.organizer.organizerProfile?.organizationName || cert.event.organizer.fullName;

    const pdfBuffer = await generateCertificatePdfBuffer({
      certificateCode: cert.certificateCode,
      studentName: cert.student.fullName,
      studentEmail: cert.student.email,
      universityId: cert.student.studentProfile?.universityId,
      eventTitle: cert.event.title,
      eventDate: cert.event.startTime,
      venue: cert.event.venue,
      organizerName: organizerDisplay,
      issuedAt: cert.issuedAt,
    });

    await prisma.certificate.update({
      where: { id: cert.id },
      data: { downloadedCount: { increment: 1 } },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CampusConnect-${cert.certificateCode}.pdf"`
    );
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

// Public verification endpoint by unique Certificate ID
router.get('/verify/:certificateCode', async (req, res, next) => {
  try {
    const certificateCode = String(req.params.certificateCode).trim().toUpperCase();
    const cert = await prisma.certificate.findUnique({
      where: { certificateCode },
      include: {
        student: {
          select: {
            fullName: true,
            studentProfile: { select: { universityId: true, department: true } },
          },
        },
        event: {
          select: {
            id: true,
            title: true,
            startTime: true,
            venue: true,
            organizer: {
              select: {
                fullName: true,
                organizerProfile: { select: { organizationName: true } },
              },
            },
          },
        },
        attendance: { select: { checkedInAt: true } },
      },
    });

    if (!cert) {
      throw new AppError(404, 'CERTIFICATE_NOT_FOUND', 'No valid certificate matches this ID.');
    }

    res.json({ success: true, data: cert });
  } catch (err) {
    next(err);
  }
});

export default router;
