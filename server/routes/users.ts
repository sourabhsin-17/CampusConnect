import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { prisma } from '../config/prisma.ts';
import { authenticate } from '../middleware/auth.ts';
import { AppError } from '../utils/errors.ts';
import { changePasswordSchema, updateProfileSchema } from '../validation/schemas.ts';

const router = Router();

router.get('/profile', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        avatarUrl: true,
        notifyEmail: true,
        notifyInApp: true,
        createdAt: true,
        studentProfile: true,
        organizerProfile: true,
      },
    });

    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const userId = req.user!.id;
    const role = req.user!.role;

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.universityId && role === 'STUDENT') {
        const conflict = await tx.studentProfile.findFirst({
          where: {
            universityId: parsed.universityId,
            NOT: { userId },
          },
        });
        if (conflict) {
          throw new AppError(409, 'UNIVERSITY_ID_EXISTS', 'University ID is already assigned to another student.');
        }
      }

      const user = await tx.user.update({
        where: { id: userId },
        data: {
          ...(parsed.fullName !== undefined ? { fullName: parsed.fullName } : {}),
          ...(parsed.notifyEmail !== undefined ? { notifyEmail: parsed.notifyEmail } : {}),
          ...(parsed.notifyInApp !== undefined ? { notifyInApp: parsed.notifyInApp } : {}),
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          avatarUrl: true,
          notifyEmail: true,
          notifyInApp: true,
          createdAt: true,
        },
      });

      if (role === 'STUDENT') {
        await tx.studentProfile.upsert({
          where: { userId },
          create: {
            userId,
            universityId: parsed.universityId || null,
            department: parsed.department || null,
            academicYear: parsed.academicYear || null,
            phone: parsed.phone || null,
            bio: parsed.bio || null,
            interests: parsed.interests || null,
          },
          update: {
            ...(parsed.universityId !== undefined ? { universityId: parsed.universityId || null } : {}),
            ...(parsed.department !== undefined ? { department: parsed.department || null } : {}),
            ...(parsed.academicYear !== undefined ? { academicYear: parsed.academicYear || null } : {}),
            ...(parsed.phone !== undefined ? { phone: parsed.phone || null } : {}),
            ...(parsed.bio !== undefined ? { bio: parsed.bio || null } : {}),
            ...(parsed.interests !== undefined ? { interests: parsed.interests || null } : {}),
          },
        });
      }

      if (role === 'ORGANIZER') {
        await tx.organizerProfile.upsert({
          where: { userId },
          create: {
            userId,
            organizationName: parsed.organizationName || `${user.fullName} Organization`,
            department: parsed.department || null,
            designation: parsed.designation || null,
            phone: parsed.phone || null,
            bio: parsed.bio || null,
            website: parsed.website || null,
          },
          update: {
            ...(parsed.organizationName !== undefined ? { organizationName: parsed.organizationName } : {}),
            ...(parsed.department !== undefined ? { department: parsed.department || null } : {}),
            ...(parsed.designation !== undefined ? { designation: parsed.designation || null } : {}),
            ...(parsed.phone !== undefined ? { phone: parsed.phone || null } : {}),
            ...(parsed.bio !== undefined ? { bio: parsed.bio || null } : {}),
            ...(parsed.website !== undefined ? { website: parsed.website || null } : {}),
          },
        });
      }

      return tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          avatarUrl: true,
          notifyEmail: true,
          notifyInApp: true,
          createdAt: true,
          studentProfile: true,
          organizerProfile: true,
        },
      });
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

router.put('/password', authenticate, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }

    const matches = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
    if (!matches) {
      throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect.');
    }

    const passwordHash = await bcrypt.hash(parsed.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ success: true, data: { message: 'Password changed successfully.' } });
  } catch (err) {
    next(err);
  }
});

export default router;
