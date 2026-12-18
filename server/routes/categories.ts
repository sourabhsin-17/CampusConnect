import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.ts';
import { slugify } from '../utils/crypto.ts';
import { AppError } from '../utils/errors.ts';
import { categorySchema } from '../validation/schemas.ts';

const router = Router();

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const isAdmin = req.user?.role === 'ADMIN';
    const categories = await prisma.eventCategory.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            events: {
              where: {
                approvalStatus: 'APPROVED',
                eventStatus: { in: ['PUBLISHED', 'COMPLETED'] },
              },
            },
          },
        },
      },
    });

    let totalCountMap = new Map<string, number>();
    if (isAdmin) {
      const allCounts = await prisma.event.groupBy({
        by: ['categoryId'],
        _count: { _all: true },
      });
      totalCountMap = new Map(allCounts.map((c) => [c.categoryId, c._count._all]));
    }

    res.json({
      success: true,
      data: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        publishedEventCount: cat._count.events,
        ...(isAdmin ? { totalEventCount: totalCountMap.get(cat.id) || 0 } : {}),
        createdAt: cat.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const parsed = categorySchema.parse(req.body);
    const existing = await prisma.eventCategory.findUnique({ where: { name: parsed.name } });
    if (existing) {
      throw new AppError(409, 'CATEGORY_EXISTS', 'A category with this name already exists.');
    }

    const category = await prisma.eventCategory.create({
      data: {
        name: parsed.name,
        slug: slugify(parsed.name),
        description: parsed.description || null,
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'CATEGORY_CREATED',
        targetType: 'EventCategory',
        targetId: category.id,
        details: `Created category "${category.name}"`,
      },
    });

    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const parsed = categorySchema.parse(req.body);

    const existing = await prisma.eventCategory.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    const duplicate = await prisma.eventCategory.findFirst({
      where: {
        name: parsed.name,
        NOT: { id },
      },
    });
    if (duplicate) {
      throw new AppError(409, 'CATEGORY_EXISTS', 'A category with this name already exists.');
    }

    const category = await prisma.eventCategory.update({
      where: { id },
      data: {
        name: parsed.name,
        ...(parsed.name !== existing.name ? { slug: slugify(parsed.name) } : {}),
        description: parsed.description || null,
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'CATEGORY_UPDATED',
        targetType: 'EventCategory',
        targetId: category.id,
        details: `Updated category "${category.name}"`,
      },
    });

    res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.eventCategory.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.');
    }

    const linkedEvents = await prisma.event.count({ where: { categoryId: id } });
    if (linkedEvents > 0) {
      throw new AppError(
        400,
        'CATEGORY_IN_USE',
        `Cannot delete this category because ${linkedEvents} event(s) are assigned to it.`
      );
    }

    const deleted = await prisma.eventCategory.delete({ where: { id } });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'CATEGORY_DELETED',
        targetType: 'EventCategory',
        targetId: id,
        details: `Deleted category "${deleted.name}"`,
      },
    });

    res.json({ success: true, data: { deletedId: id } });
  } catch (err) {
    next(err);
  }
});

export default router;
