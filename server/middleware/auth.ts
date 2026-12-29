import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@prisma/client';
import { env } from '../config/env.ts';
import { prisma } from '../config/prisma.ts';
import { AppError } from '../utils/errors.ts';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

interface JwtPayload {
  sub: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export function signAuthToken(user: { id: string; role: UserRole }): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function parseCookieToken(req: Request): string | undefined {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === 'cc_session') {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return undefined;
}

function extractToken(req: Request): { token?: string; fromCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, fromCookie: false };
  }
  const cookieToken = parseCookieToken(req);
  if (cookieToken) {
    return { token: cookieToken, fromCookie: true };
  }
  return { token: undefined, fromCookie: false };
}

function verifyCsrfForCookieMutation(req: Request): void {
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
  if (!isMutation) return;

  const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const origin = req.headers.origin;
  const rawForwardedHost = req.headers['x-forwarded-host'];
  const forwardedHost = Array.isArray(rawForwardedHost)
    ? rawForwardedHost[0]
    : rawForwardedHost?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.host;

  if (hasCustomHeader) return;
  if (origin && host) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host === host) return;
    } catch {
      // fall through to error
    }
  }
  throw new AppError(403, 'CSRF_VERIFICATION_FAILED', 'Cross-site mutation rejected');
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const { token, fromCookie } = extractToken(req);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    if (fromCookie) {
      verifyCsrfForCookieMutation(req);
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Session expired or invalid. Please log in again.');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });

    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Account no longer exists');
    }
    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_DEACTIVATED', 'Your account has been deactivated by an administrator');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const { token } = extractToken(req);
    if (!token) {
      return next();
    }
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(403, 'FORBIDDEN', `Access restricted to ${roles.join(' or ')} accounts`)
      );
    }
    next();
  };
}
