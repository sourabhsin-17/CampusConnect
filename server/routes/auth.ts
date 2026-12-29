import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import { prisma } from '../config/prisma.ts';
import { env } from '../config/env.ts';
import { authenticate, optionalAuth, signAuthToken } from '../middleware/auth.ts';
import { authRateLimiter, passwordResetRateLimiter } from '../middleware/rateLimiter.ts';
import { AppError } from '../utils/errors.ts';
import { hashResetToken } from '../utils/crypto.ts';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validation/schemas.ts';

const router = Router();

function isHttpsRequest(req: Request): boolean {
  const rawProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(rawProto) ? rawProto[0] : rawProto?.split(',')[0]?.trim();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = isHttpsRequest(req);
  const maxAgeMs = 7 * 24 * 60 * 60 * 1000;
  if (isHttps) {
    res.cookie('cc_session', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge: maxAgeMs,
      path: '/',
    });
  } else {
    res.cookie('cc_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: maxAgeMs,
      path: '/',
    });
  }
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = isHttpsRequest(req);
  res.clearCookie('cc_session', {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    ...(isHttps ? { partitioned: true } : {}),
    path: '/',
  });
}

router.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email address already exists.');
    }

    if (parsed.universityId) {
      const existingUniId = await prisma.studentProfile.findUnique({
        where: { universityId: parsed.universityId },
      });
      if (existingUniId) {
        throw new AppError(409, 'UNIVERSITY_ID_EXISTS', 'This University ID is already registered.');
      }
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: parsed.email,
          passwordHash,
          fullName: parsed.fullName,
          role: parsed.role,
          studentProfile:
            parsed.role === 'STUDENT'
              ? {
                  create: {
                    universityId: parsed.universityId || null,
                    department: parsed.department || null,
                    academicYear: parsed.academicYear || null,
                  },
                }
              : undefined,
          organizerProfile:
            parsed.role === 'ORGANIZER'
              ? {
                  create: {
                    organizationName: parsed.organizationName || `${parsed.fullName} Club`,
                    department: parsed.department || null,
                    designation: parsed.designation || 'Event Coordinator',
                  },
                }
              : undefined,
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
          studentProfile: true,
          organizerProfile: true,
        },
      });

      await tx.activityLog.create({
        data: {
          actorId: created.id,
          action: 'USER_REGISTERED',
          targetType: 'User',
          targetId: created.id,
          details: `Registered as ${created.role}`,
        },
      });

      return created;
    });

    const token = signAuthToken({ id: user.id, role: user.role });
    setSessionCookie(req, res, token);

    res.status(201).json({
      success: true,
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);

    const userRecord = await prisma.user.findUnique({
      where: { email: parsed.email },
      include: {
        studentProfile: true,
        organizerProfile: true,
      },
    });

    if (!userRecord) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const passwordValid = await bcrypt.compare(parsed.password, userRecord.passwordHash);
    if (!passwordValid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (!userRecord.isActive) {
      throw new AppError(
        403,
        'ACCOUNT_DEACTIVATED',
        'Your account has been deactivated. Contact a campus administrator.'
      );
    }

    const token = signAuthToken({ id: userRecord.id, role: userRecord.role });
    setSessionCookie(req, res, token);

    const { passwordHash: _ph, resetTokenHash: _rt, resetTokenExpiresAt: _rte, ...user } =
      userRecord;

    res.json({
      success: true,
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ success: true, data: { message: 'Signed out successfully' } });
});

router.get('/session', optionalAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      res.json({ success: true, data: { user: null, token: null } });
      return;
    }

    const userRecord = await prisma.user.findUnique({
      where: { id: req.user.id },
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

    if (!userRecord || !userRecord.isActive) {
      res.json({ success: true, data: { user: null, token: null } });
      return;
    }

    const token = signAuthToken({ id: userRecord.id, role: userRecord.role });
    res.json({
      success: true,
      data: { user: userRecord, token },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const userRecord = await prisma.user.findUnique({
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

    if (!userRecord) {
      throw new AppError(404, 'NOT_FOUND', 'User account not found');
    }

    const token = signAuthToken({ id: userRecord.id, role: userRecord.role });
    res.json({
      success: true,
      data: { user: userRecord, token },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', passwordResetRateLimiter, async (req, res, next) => {
  try {
    const parsed = forgotPasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: parsed.email } });

    let devResetToken: string | undefined;

    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = hashResetToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetTokenHash: tokenHash,
          resetTokenExpiresAt: expiresAt,
        },
      });

      if (env.NODE_ENV !== 'production') {
        devResetToken = rawToken;
      }
    }

    res.json({
      success: true,
      data: {
        message:
          'If an account exists for that email, a password reset link has been generated. Note: SMTP email delivery is not configured in local development mode.',
        ...(devResetToken
          ? {
              devModeNotice:
                'Development-only reset token provided directly because external email delivery is not configured.',
              devResetToken,
              devResetPath: `/reset-password?token=${devResetToken}`,
            }
          : {}),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', passwordResetRateLimiter, async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.parse(req.body);
    const tokenHash = hashResetToken(parsed.token);

    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      throw new AppError(
        400,
        'INVALID_OR_EXPIRED_TOKEN',
        'This password reset link is invalid or has expired.'
      );
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    });

    res.json({
      success: true,
      data: { message: 'Password updated successfully. You can now sign in with your new password.' },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
