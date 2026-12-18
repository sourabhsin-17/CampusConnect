import cors from 'cors';
import express from 'express';
import path from 'path';
import { env } from './config/env.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { UPLOADS_ROOT } from './middleware/upload.ts';
import adminRoutes from './routes/admin.ts';
import aiRoutes from './routes/ai.ts';
import announcementRoutes from './routes/announcements.ts';
import attendanceRoutes from './routes/attendance.ts';
import authRoutes from './routes/auth.ts';
import categoryRoutes from './routes/categories.ts';
import certificateRoutes from './routes/certificates.ts';
import eventRoutes from './routes/events.ts';
import notificationRoutes from './routes/notifications.ts';
import organizerRoutes from './routes/organizer.ts';
import registrationRoutes from './routes/registrations.ts';
import reportRoutes from './routes/reports.ts';
import studentRoutes from './routes/student.ts';
import ticketRoutes from './routes/tickets.ts';
import userRoutes from './routes/users.ts';

function isAllowedOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return true;
    }
    if (parsed.hostname.endsWith('.run.app')) {
      return true;
    }

    const configuredOrigins = [env.APP_URL, ...env.CORS_ORIGINS].filter(Boolean);
    for (const candidate of configuredOrigins) {
      try {
        const candidateUrl = new URL(candidate);
        if (parsed.origin === candidateUrl.origin || parsed.host === candidateUrl.host) {
          return true;
        }
      } catch {
        // Ignore malformed configured origin entries instead of crashing CORS
      }
    }
  } catch {
    return false;
  }
  return false;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (isAllowedOrigin(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded event posters with safe cache & nosniff headers
  app.use(
    '/uploads/posters',
    express.static(path.resolve(UPLOADS_ROOT, 'posters'), {
      maxAge: '1d',
      index: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', service: 'CampusConnect API' } });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/registrations', registrationRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/certificates', certificateRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/organizer', organizerRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/ai', aiRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'ENDPOINT_NOT_FOUND', message: 'API endpoint not found.' },
    });
  });

  app.use(errorHandler);
  return app;
}
