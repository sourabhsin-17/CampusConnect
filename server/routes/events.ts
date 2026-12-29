import { DeliveryMode, Prisma, type EventType } from '@prisma/client';
import { Router } from 'express';
import { env } from '../config/env.ts';
import { prisma } from '../config/prisma.ts';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.ts';
import { uploadPoster } from '../middleware/upload.ts';
import { notifyConfirmedRegistrants } from '../services/notificationService.ts';
import {
  computeEventRecommendation,
  findScheduleClashes,
  parseCsvTokens,
  rankSimilarEvents,
  scoreSemanticMatch,
  type StudentPreferenceContext,
} from '../services/recommendationService.ts';
import { savePosterImage } from '../services/storageService.ts';
import { promoteWaitlistedRegistrations } from '../services/waitlistService.ts';
import { slugify } from '../utils/crypto.ts';
import { AppError } from '../utils/errors.ts';
import { eventSchema } from '../validation/schemas.ts';

const router = Router();

function containsFilter(query: string): Prisma.StringFilter {
  const isPostgres = env.DATABASE_URL.startsWith('postgresql');
  return (isPostgres
    ? { contains: query, mode: 'insensitive' }
    : { contains: query }) as Prisma.StringFilter;
}

function parseDateBound(raw: string, endOfDay: boolean): Date | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T23:59:59.999Z`);
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function formatEventWithCounts(event: {
  id: string;
  title: string;
  slug: string;
  description: string;
  posterUrl: string | null;
  venue: string;
  eventType: EventType;
  deliveryMode: DeliveryMode;
  department: string | null;
  tags: string | null;
  isFree: boolean;
  priceInCents: number;
  waitlistEnabled: boolean;
  eligibility: string;
  startTime: Date;
  endTime: Date;
  registrationDeadline: Date;
  capacity: number;
  approvalStatus: string;
  eventStatus: string;
  rejectionReason: string | null;
  categoryId: string;
  organizerId: string;
  createdAt: Date;
  updatedAt: Date;
  category: { id: string; name: string; slug: string };
  organizer: {
    id: string;
    fullName: string;
    organizerProfile?: { organizationName: string; department: string | null } | null;
  };
  registrations?: { id: string; status: string }[];
  _count?: { attendances?: number };
}) {
  const confirmedCount = event.registrations
    ? event.registrations.filter((r) => r.status === 'CONFIRMED').length
    : 0;
  const waitlistCount = event.registrations
    ? event.registrations.filter((r) => r.status === 'WAITLISTED').length
    : 0;
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    description: event.description,
    posterUrl: event.posterUrl,
    venue: event.venue,
    eventType: event.eventType,
    deliveryMode: event.deliveryMode,
    department: event.department,
    tags: event.tags,
    isFree: event.isFree,
    priceInCents: event.priceInCents,
    waitlistEnabled: event.waitlistEnabled,
    eligibility: event.eligibility,
    startTime: event.startTime,
    endTime: event.endTime,
    registrationDeadline: event.registrationDeadline,
    capacity: event.capacity,
    registrationCount: confirmedCount,
    waitlistCount,
    spotsRemaining: Math.max(0, event.capacity - confirmedCount),
    attendanceCount: event._count?.attendances ?? 0,
    approvalStatus: event.approvalStatus,
    eventStatus: event.eventStatus,
    rejectionReason: event.rejectionReason,
    categoryId: event.categoryId,
    organizerId: event.organizerId,
    category: event.category,
    organizer: event.organizer,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

// Public featured events & real platform statistics for landing page
router.get('/featured', async (_req, res, next) => {
  try {
    const now = new Date();
    const [featuredEvents, categories, totalPublishedEvents, totalStudents, totalRegistrations, totalCertificates] =
      await Promise.all([
        prisma.event.findMany({
          where: {
            approvalStatus: 'APPROVED',
            eventStatus: 'PUBLISHED',
            endTime: { gte: now },
          },
          orderBy: { startTime: 'asc' },
          take: 4,
          include: {
            category: { select: { id: true, name: true, slug: true } },
            organizer: {
              select: {
                id: true,
                fullName: true,
                organizerProfile: { select: { organizationName: true, department: true } },
              },
            },
            registrations: { where: { status: 'CONFIRMED' }, select: { id: true, status: true } },
          },
        }),
        prisma.eventCategory.findMany({
          orderBy: { name: 'asc' },
          include: {
            _count: {
              select: {
                events: { where: { approvalStatus: 'APPROVED', eventStatus: 'PUBLISHED' } },
              },
            },
          },
        }),
        prisma.event.count({
          where: { approvalStatus: 'APPROVED', eventStatus: { in: ['PUBLISHED', 'COMPLETED'] } },
        }),
        prisma.user.count({ where: { role: 'STUDENT', isActive: true } }),
        prisma.registration.count({ where: { status: 'CONFIRMED' } }),
        prisma.certificate.count(),
      ]);

    res.json({
      success: true,
      data: {
        events: featuredEvents.map(formatEventWithCounts),
        categories: categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          eventCount: c._count.events,
        })),
        stats: {
          publishedEvents: totalPublishedEvents,
          activeStudents: totalStudents,
          confirmedRegistrations: totalRegistrations,
          certificatesIssued: totalCertificates,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// Public approved & published event discovery with semantic search, advanced filters, personalization, pagination
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const eventType = typeof req.query.eventType === 'string' ? req.query.eventType.trim() : '';
    const department = typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const organizerId = typeof req.query.organizerId === 'string' ? req.query.organizerId.trim() : '';
    const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
    const pricing = typeof req.query.pricing === 'string' ? req.query.pricing : 'all';
    const deliveryMode = typeof req.query.deliveryMode === 'string' ? req.query.deliveryMode.trim() : '';
    const eligibility = typeof req.query.eligibility === 'string' ? req.query.eligibility.trim() : '';
    const availability = typeof req.query.availability === 'string' ? req.query.availability : 'all';
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : '';
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : '';
    const rawSort = typeof req.query.sort === 'string' ? req.query.sort : 'upcoming';
    const sort = ['newest', 'popular', 'recommended'].includes(rawSort) ? rawSort : 'upcoming';
    const includeCompleted = req.query.includeCompleted === 'true';
    const rawPage = Number.parseInt(String(req.query.page ?? '1'), 10);
    const rawLimit = Number.parseInt(String(req.query.limit ?? '12'), 10);
    const page = Number.isFinite(rawPage) ? Math.max(1, rawPage) : 1;
    const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, rawLimit)) : 12;

    const where: Prisma.EventWhereInput = {
      approvalStatus: 'APPROVED',
      eventStatus: includeCompleted ? { in: ['PUBLISHED', 'COMPLETED'] } : 'PUBLISHED',
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }
    if (organizerId) {
      where.organizerId = organizerId;
    }
    if (
      eventType &&
      ['WORKSHOP', 'SEMINAR', 'HACKATHON', 'CULTURAL', 'SPORTS', 'CAREER', 'OTHER'].includes(eventType)
    ) {
      where.eventType = eventType as EventType;
    }
    if (deliveryMode && ['IN_PERSON', 'ONLINE', 'HYBRID'].includes(deliveryMode)) {
      where.deliveryMode = deliveryMode as DeliveryMode;
    }
    if (pricing === 'free') {
      where.isFree = true;
    } else if (pricing === 'paid') {
      where.isFree = false;
    }
    if (location) {
      where.venue = containsFilter(location);
    }
    if (eligibility) {
      where.eligibility = containsFilter(eligibility);
    }
    const startGte = parseDateBound(dateFrom, false);
    const startLte = parseDateBound(dateTo, true);
    if (startGte || startLte) {
      where.startTime = {
        ...(startGte ? { gte: startGte } : {}),
        ...(startLte ? { lte: startLte } : {}),
      };
    }

    const orderBy: Prisma.EventOrderByWithRelationInput =
      sort === 'newest' ? { createdAt: 'desc' } : { startTime: 'asc' };

    const allMatched = await prisma.event.findMany({
      where,
      orderBy,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        organizer: {
          select: {
            id: true,
            fullName: true,
            organizerProfile: { select: { organizationName: true, department: true } },
          },
        },
        registrations: {
          where: { status: { in: ['CONFIRMED', 'WAITLISTED'] } },
          select: { id: true, status: true, studentId: true },
        },
      },
    });

    const now = new Date();
    const deptLower = department.toLowerCase();

    let studentPrefCtx: StudentPreferenceContext | null = null;
    if (req.user && req.user.role === 'STUDENT') {
      const [profile, pastRegs] = await Promise.all([
        prisma.studentProfile.findUnique({
          where: { userId: req.user.id },
          select: { department: true, interests: true },
        }),
        prisma.registration.findMany({
          where: { studentId: req.user.id, status: { in: ['CONFIRMED', 'WAITLISTED'] } },
          include: {
            event: { select: { categoryId: true, eventType: true, tags: true } },
          },
        }),
      ]);
      const pastTags = new Set<string>();
      for (const r of pastRegs) {
        for (const t of parseCsvTokens(r.event.tags)) pastTags.add(t);
      }
      studentPrefCtx = {
        department: profile?.department,
        interests: profile?.interests,
        pastCategoryIds: new Set(pastRegs.map((r) => r.event.categoryId)),
        pastEventTypes: new Set(pastRegs.map((r) => r.event.eventType)),
        pastTags,
      };
    }

    const filteredWithMeta = allMatched
      .filter((ev) => {
        if (deptLower) {
          const evDept = (ev.department || ev.organizer.organizerProfile?.department || '').toLowerCase();
          if (!evDept.includes(deptLower)) return false;
        }
        const confirmed = ev.registrations.filter((r) => r.status === 'CONFIRMED').length;
        if (availability === 'open') {
          if (!(confirmed < ev.capacity && ev.registrationDeadline > now)) return false;
        } else if (availability === 'waitlist') {
          if (!(confirmed >= ev.capacity && ev.waitlistEnabled && ev.registrationDeadline > now)) {
            return false;
          }
        }
        if (q) {
          return scoreSemanticMatch(ev, q) > 0;
        }
        return true;
      })
      .map((ev) => {
        const confirmedRegs = ev.registrations.filter((r) => r.status === 'CONFIRMED');
        const rec = studentPrefCtx
          ? computeEventRecommendation({ ...ev, registrations: confirmedRegs }, studentPrefCtx)
          : {
              score: Math.min(20, confirmedRegs.length * 4),
              reason:
                confirmedRegs.length >= 2
                  ? `Popular in ${ev.category.name}`
                  : `Upcoming in ${ev.category.name}`,
            };
        return {
          ev,
          semanticScore: q ? scoreSemanticMatch(ev, q) : 0,
          confirmedCount: confirmedRegs.length,
          recommendationScore: rec.score,
          recommendationReason: rec.reason,
        };
      });

    if (q) {
      filteredWithMeta.sort((a, b) => b.semanticScore - a.semanticScore);
    } else if (sort === 'popular') {
      filteredWithMeta.sort((a, b) => b.confirmedCount - a.confirmedCount);
    } else if (sort === 'recommended') {
      filteredWithMeta.sort((a, b) => b.recommendationScore - a.recommendationScore);
    }

    const total = filteredWithMeta.length;
    const paged = filteredWithMeta.slice((page - 1) * limit, page * limit);

    res.json({
      success: true,
      data: {
        events: paged.map(({ ev, recommendationReason, recommendationScore }) => {
          const confirmedOnly = ev.registrations.filter((r) => r.status === 'CONFIRMED');
          const waitlistedOnly = ev.registrations.filter((r) => r.status === 'WAITLISTED');
          return {
            ...formatEventWithCounts(ev),
            isRegistered: req.user
              ? confirmedOnly.some((r) => r.studentId === req.user!.id)
              : false,
            isWaitlisted: req.user
              ? waitlistedOnly.some((r) => r.studentId === req.user!.id)
              : false,
            recommendationReason,
            recommendationScore,
          };
        }),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// Upload poster image (Organizer or Admin)
router.post(
  '/upload-poster',
  authenticate,
  requireRole('ORGANIZER', 'ADMIN'),
  uploadPoster.single('poster'),
  async (req, res, next) => {
    try {
      if (!req.file?.buffer) {
        throw new AppError(400, 'NO_FILE', 'Please select an image file to upload.');
      }
      const saved = await savePosterImage(req.file.buffer);
      res.status(201).json({
        success: true,
        data: {
          posterUrl: saved.posterUrl,
          storage: saved.storage,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Event details
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const event = await prisma.event.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        organizer: {
          select: {
            id: true,
            fullName: true,
            organizerProfile: {
              select: {
                id: true,
                organizationName: true,
                department: true,
                designation: true,
                bio: true,
                website: true,
              },
            },
          },
        },
        registrations: {
          where: { status: { in: ['CONFIRMED', 'WAITLISTED'] } },
          select: { id: true, status: true, studentId: true, waitlistedAt: true },
        },
        announcements: {
          orderBy: { createdAt: 'desc' },
          include: {
            author: { select: { id: true, fullName: true } },
          },
        },
        approvals: {
          orderBy: { reviewedAt: 'desc' },
          include: {
            reviewer: { select: { id: true, fullName: true } },
          },
        },
        _count: { select: { attendances: true } },
      },
    });

    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    const isPubliclyVisible =
      event.approvalStatus === 'APPROVED' &&
      (event.eventStatus === 'PUBLISHED' ||
        event.eventStatus === 'COMPLETED' ||
        event.eventStatus === 'CANCELLED');

    const isOwnerOrAdmin =
      req.user && (req.user.role === 'ADMIN' || req.user.id === event.organizerId);

    if (!isPubliclyVisible && !isOwnerOrAdmin) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event is not publicly available.');
    }

    let myRegistration = null;
    let waitlistPosition: number | null = null;
    let clashes: ReturnType<typeof findScheduleClashes> = [];

    if (req.user && req.user.role === 'STUDENT') {
      const [reg, activeRegs] = await Promise.all([
        prisma.registration.findUnique({
          where: {
            eventId_studentId: { eventId: event.id, studentId: req.user.id },
          },
          include: {
            ticket: true,
          },
        }),
        prisma.registration.findMany({
          where: {
            studentId: req.user.id,
            status: { in: ['CONFIRMED', 'WAITLISTED'] },
            event: { eventStatus: { not: 'CANCELLED' } },
          },
          include: {
            event: { select: { id: true, title: true, venue: true, startTime: true, endTime: true } },
          },
        }),
      ]);
      myRegistration = reg;
      if (reg?.status === 'WAITLISTED') {
        const orderedWaitlist = await prisma.registration.findMany({
          where: { eventId: event.id, status: 'WAITLISTED' },
          orderBy: [{ waitlistedAt: 'asc' }, { registeredAt: 'asc' }, { id: 'asc' }],
          select: { id: true },
        });
        const idx = orderedWaitlist.findIndex((item) => item.id === reg.id);
        waitlistPosition = idx >= 0 ? idx + 1 : null;
      }
      clashes = findScheduleClashes(event, activeRegs);
    }

    const candidateSimilar = await prisma.event.findMany({
      where: {
        id: { not: event.id },
        approvalStatus: 'APPROVED',
        eventStatus: 'PUBLISHED',
        endTime: { gte: new Date() },
      },
      take: 15,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        organizer: {
          select: {
            id: true,
            fullName: true,
            organizerProfile: { select: { organizationName: true, department: true } },
          },
        },
        registrations: { where: { status: 'CONFIRMED' }, select: { id: true, status: true } },
      },
    });
    const similarEvents = rankSimilarEvents(event, candidateSimilar)
      .slice(0, 3)
      .map(formatEventWithCounts);

    res.json({
      success: true,
      data: {
        ...formatEventWithCounts(event),
        announcements: event.announcements,
        approvals: isOwnerOrAdmin ? event.approvals : [],
        myRegistration,
        waitlistPosition,
        clashes,
        similarEvents,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Create event (Organizer or Admin)
router.post('/', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const parsed = eventSchema.parse(req.body);

    const category = await prisma.eventCategory.findUnique({
      where: { id: parsed.categoryId },
    });
    if (!category) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Selected category does not exist.');
    }

    const submitForApproval = Boolean(req.body.submitForApproval);

    const event = await prisma.event.create({
      data: {
        title: parsed.title,
        slug: slugify(parsed.title),
        description: parsed.description,
        categoryId: parsed.categoryId,
        venue: parsed.venue,
        eventType: parsed.eventType,
        deliveryMode: parsed.deliveryMode,
        department: parsed.department || null,
        tags: parsed.tags || null,
        isFree: parsed.isFree,
        priceInCents: parsed.isFree ? 0 : parsed.priceInCents,
        waitlistEnabled: parsed.waitlistEnabled,
        eligibility: parsed.eligibility,
        startTime: new Date(parsed.startTime),
        endTime: new Date(parsed.endTime),
        registrationDeadline: new Date(parsed.registrationDeadline),
        capacity: parsed.capacity,
        posterUrl: parsed.posterUrl || null,
        organizerId: req.user!.id,
        approvalStatus: submitForApproval ? 'PENDING_APPROVAL' : 'DRAFT',
        eventStatus: 'DRAFT',
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        organizer: {
          select: {
            id: true,
            fullName: true,
            organizerProfile: { select: { organizationName: true, department: true } },
          },
        },
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: submitForApproval ? 'EVENT_SUBMITTED_FOR_APPROVAL' : 'EVENT_DRAFT_CREATED',
        targetType: 'Event',
        targetId: event.id,
        details: `Created event "${event.title}"`,
      },
    });

    res.status(201).json({
      success: true,
      data: formatEventWithCounts({ ...event, registrations: [] }),
    });
  } catch (err) {
    next(err);
  }
});

// Update event (Organizer owner or Admin)
router.put('/:id', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const parsed = eventSchema.parse(req.body);

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }

    if (req.user!.role !== 'ADMIN' && existing.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only edit events you created.');
    }

    const category = await prisma.eventCategory.findUnique({
      where: { id: parsed.categoryId },
    });
    if (!category) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Selected category does not exist.');
    }

    const materialChange =
      existing.venue !== parsed.venue ||
      existing.startTime.toISOString() !== new Date(parsed.startTime).toISOString() ||
      existing.endTime.toISOString() !== new Date(parsed.endTime).toISOString();

    const updated = await prisma.$transaction(async (tx) => {
      const confirmedCount = await tx.registration.count({
        where: { eventId: existing.id, status: 'CONFIRMED' },
      });
      if (parsed.capacity < confirmedCount) {
        throw new AppError(
          400,
          'CAPACITY_TOO_LOW',
          `Capacity cannot be lower than the ${confirmedCount} existing confirmed registration(s).`
        );
      }

      const ev = await tx.event.update({
        where: { id: existing.id },
        data: {
          title: parsed.title,
          ...(parsed.title !== existing.title ? { slug: slugify(parsed.title) } : {}),
          description: parsed.description,
          categoryId: parsed.categoryId,
          venue: parsed.venue,
          eventType: parsed.eventType,
          deliveryMode: parsed.deliveryMode,
          department: parsed.department || null,
          tags: parsed.tags || null,
          isFree: parsed.isFree,
          priceInCents: parsed.isFree ? 0 : parsed.priceInCents,
          waitlistEnabled: parsed.waitlistEnabled,
          eligibility: parsed.eligibility,
          startTime: new Date(parsed.startTime),
          endTime: new Date(parsed.endTime),
          registrationDeadline: new Date(parsed.registrationDeadline),
          capacity: parsed.capacity,
          ...(parsed.posterUrl !== undefined ? { posterUrl: parsed.posterUrl || null } : {}),
        },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          organizer: {
            select: {
              id: true,
              fullName: true,
              organizerProfile: { select: { organizationName: true, department: true } },
            },
          },
          registrations: {
            where: { status: { in: ['CONFIRMED', 'WAITLISTED'] } },
            select: { id: true, status: true },
          },
        },
      });

      let promotedCount = 0;
      if (parsed.capacity > existing.capacity && existing.eventStatus === 'PUBLISHED') {
        const promoted = await promoteWaitlistedRegistrations(
          tx,
          existing.id,
          parsed.capacity - confirmedCount
        );
        promotedCount = promoted.length;
      }

      if (materialChange && existing.eventStatus === 'PUBLISHED') {
        await notifyConfirmedRegistrants(
          existing.id,
          {
            type: 'EVENT_UPDATE',
            title: `Schedule or Venue Updated: ${ev.title}`,
            message: `Updated details — Venue: ${ev.venue}, Starts: ${ev.startTime.toLocaleString()}.`,
            linkUrl: `/events/${ev.id}`,
          },
          tx
        );
      }

      if (promotedCount > 0) {
        const freshRegistrations = await tx.registration.findMany({
          where: { eventId: existing.id, status: { in: ['CONFIRMED', 'WAITLISTED'] } },
          select: { id: true, status: true },
        });
        return { ...ev, registrations: freshRegistrations };
      }

      return ev;
    });

    res.json({ success: true, data: formatEventWithCounts(updated) });
  } catch (err) {
    next(err);
  }
});

// Submit draft/changes-requested event for admin approval
router.post('/:id/submit', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && existing.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only submit your own events.');
    }
    if (!['DRAFT', 'CHANGES_REQUESTED', 'REJECTED'].includes(existing.approvalStatus)) {
      throw new AppError(400, 'INVALID_STATE', 'Event is already pending approval or approved.');
    }

    const updated = await prisma.event.update({
      where: { id: existing.id },
      data: { approvalStatus: 'PENDING_APPROVAL', rejectionReason: null },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'EVENT_SUBMITTED_FOR_APPROVAL',
        targetType: 'Event',
        targetId: existing.id,
        details: `Submitted "${existing.title}" for administrator review`,
      },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// Publish an approved event or cancel a published event
router.post('/:id/status', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const action = req.body?.action as 'PUBLISH' | 'CANCEL' | 'COMPLETE';
    if (!['PUBLISH', 'CANCEL', 'COMPLETE'].includes(action)) {
      throw new AppError(400, 'INVALID_ACTION', 'Action must be PUBLISH, CANCEL, or COMPLETE.');
    }

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && existing.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only manage your own events.');
    }

    if (action === 'PUBLISH') {
      if (existing.approvalStatus !== 'APPROVED') {
        throw new AppError(
          400,
          'APPROVAL_REQUIRED',
          'Events must be approved by an administrator before publishing.'
        );
      }
      if (existing.eventStatus === 'CANCELLED' || existing.eventStatus === 'COMPLETED') {
        throw new AppError(
          400,
          'INVALID_STATE_TRANSITION',
          `Cannot publish an event that is already ${existing.eventStatus.toLowerCase()}.`
        );
      }
      const updated = await prisma.event.update({
        where: { id: existing.id },
        data: { eventStatus: 'PUBLISHED' },
      });
      return res.json({ success: true, data: updated });
    }

    if (action === 'COMPLETE') {
      if (existing.eventStatus === 'CANCELLED' || existing.eventStatus === 'DRAFT') {
        throw new AppError(
          400,
          'INVALID_STATE_TRANSITION',
          `Cannot mark a ${existing.eventStatus.toLowerCase()} event as completed.`
        );
      }
      const updated = await prisma.event.update({
        where: { id: existing.id },
        data: { eventStatus: 'COMPLETED' },
      });
      return res.json({ success: true, data: updated });
    }

    // CANCEL
    if (existing.eventStatus === 'CANCELLED' || existing.eventStatus === 'COMPLETED') {
      throw new AppError(
        400,
        'INVALID_STATE_TRANSITION',
        `Cannot cancel an event that is already ${existing.eventStatus.toLowerCase()}.`
      );
    }
    const updated = await prisma.$transaction(async (tx) => {
      const ev = await tx.event.update({
        where: { id: existing.id },
        data: { eventStatus: 'CANCELLED' },
      });

      await tx.ticket.updateMany({
        where: { eventId: existing.id, status: 'VALID' },
        data: { status: 'CANCELLED' },
      });

      const cancelMessage =
        req.body?.reason?.trim() ||
        'This event has been cancelled by the organizer. Your registration ticket has been voided.';

      await notifyConfirmedRegistrants(
        existing.id,
        {
          type: 'EVENT_CANCELLED',
          title: `Event Cancelled: ${existing.title}`,
          message: cancelMessage,
          linkUrl: `/events/${existing.id}`,
        },
        tx
      );

      const waitlistedRegs = await tx.registration.findMany({
        where: { eventId: existing.id, status: 'WAITLISTED' },
        select: { studentId: true },
      });
      if (waitlistedRegs.length > 0) {
        await tx.notification.createMany({
          data: waitlistedRegs.map((reg) => ({
            userId: reg.studentId,
            type: 'EVENT_CANCELLED',
            title: `Event Cancelled: ${existing.title}`,
            message: cancelMessage,
            linkUrl: `/events/${existing.id}`,
          })),
        });
      }

      return ev;
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// Delete event when permitted (draft/rejected or zero registrations)
router.delete('/:id', authenticate, requireRole('ORGANIZER', 'ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { registrations: true } } },
    });
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (req.user!.role !== 'ADMIN' && existing.organizerId !== req.user!.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only delete events you own.');
    }
    if (existing._count.registrations > 0 && req.user!.role !== 'ADMIN') {
      throw new AppError(
        400,
        'CANNOT_DELETE_WITH_REGISTRATIONS',
        'Events with existing registrations cannot be deleted. Cancel the event instead.'
      );
    }

    await prisma.event.delete({ where: { id: existing.id } });
    res.json({ success: true, data: { deletedId: existing.id } });
  } catch (err) {
    next(err);
  }
});

export default router;
