import cors from 'cors';
import express from 'express';
import path from 'path';
import { env } from './config/env.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { UPLOADS_ROOT } from './middleware/upload.ts';
import adminRoutes from './routes/admin.ts';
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

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        try {
          const parsed = new URL(origin);
          const appHost = new URL(env.APP_URL).host;
          if (
            parsed.host === appHost ||
            parsed.hostname === 'localhost' ||
            parsed.hostname === '127.0.0.1' ||
            parsed.hostname.endsWith('.run.app')
          ) {
            return callback(null, true);
          }
        } catch {
          // Reject malformed origins
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded event posters with safe cache headers
  app.use(
    '/uploads/posters',
    express.static(path.resolve(UPLOADS_ROOT, 'posters'), {
      maxAge: '1d',
      index: false,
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

  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'ENDPOINT_NOT_FOUND', message: 'API endpoint not found.' },
    });
  });

  app.use(errorHandler);
  return app;
}
