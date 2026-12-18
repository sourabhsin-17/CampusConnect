import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../config/prisma.ts';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.ts';
import {
  findFallbackCatalogMatches,
  runCampusAssistantChat,
  runOrganizerAssist,
} from '../services/aiService.ts';
import { AppError } from '../utils/errors.ts';
import { aiChatSchema, aiOrganizerAssistSchema } from '../validation/schemas.ts';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many AI assistant requests. Please wait a moment and try again.',
    },
  },
});

router.post('/chat', aiLimiter, optionalAuth, async (req, res, next) => {
  let queryMessage = '';
  try {
    const parsed = aiChatSchema.parse(req.body);
    queryMessage = parsed.message;

    const result = await runCampusAssistantChat({
      message: parsed.message,
      user: req.user
        ? { id: req.user.id, role: req.user.role, fullName: req.user.fullName }
        : null,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    if (err instanceof AppError && err.code === 'AI_SERVICE_UNAVAILABLE' && queryMessage) {
      try {
        const fallbackEvents = await findFallbackCatalogMatches(queryMessage, 4);
        next(new AppError(err.statusCode, err.code, err.message, { fallbackEvents }));
        return;
      } catch {
        // Fall through to original error
      }
    }
    next(err);
  }
});

router.post(
  '/organizer-assist',
  aiLimiter,
  authenticate,
  requireRole('ORGANIZER', 'ADMIN'),
  async (req, res, next) => {
    try {
      const parsed = aiOrganizerAssistSchema.parse(req.body);

      if (parsed.eventId) {
        const event = await prisma.event.findUnique({
          where: { id: parsed.eventId },
          select: { id: true, organizerId: true },
        });
        if (!event) {
          throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
        }
        if (req.user!.role !== 'ADMIN' && event.organizerId !== req.user!.id) {
          throw new AppError(403, 'FORBIDDEN', 'You can only use AI assistance on your own events.');
        }
      }

      const result = await runOrganizerAssist(parsed);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
