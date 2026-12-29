import { GoogleGenAI } from '@google/genai';
import { prisma } from '../config/prisma.ts';
import { AppError } from '../utils/errors.ts';
import { scoreSemanticMatch } from './recommendationService.ts';

const DEFAULT_AI_MODEL = 'gemini-3.5-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      503,
      'AI_SERVICE_UNAVAILABLE',
      'AI Campus Assistant is not configured with a GEMINI_API_KEY yet.'
    );
  }
  const isTest = process.env.NODE_ENV === 'test';
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: isTest ? 7000 : 16000,
      retryOptions: { attempts: 1 },
    },
  });
}

async function withAiTimeout<T>(promise: Promise<T>): Promise<T> {
  const timeoutMs = process.env.NODE_ENV === 'test' ? 8000 : 18000;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`AI request timed out after ${timeoutMs}ms.`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseAiJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText || '{}')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}') as T;
}

export interface SafeCatalogEvent {
  id: string;
  title: string;
  categoryName: string;
  eventType: string;
  deliveryMode: string;
  department: string | null;
  tags: string | null;
  venue: string;
  startTime: string;
  endTime: string;
  registrationDeadline: string;
  capacity: number;
  spotsRemaining: number;
  isFree: boolean;
  priceInCents: number;
  eligibility: string;
  organizerName: string;
}

export async function findFallbackCatalogMatches(query: string, limit = 4) {
  const now = new Date();
  const events = await prisma.event.findMany({
    where: {
      approvalStatus: 'APPROVED',
      eventStatus: 'PUBLISHED',
      endTime: { gte: now },
    },
    orderBy: { startTime: 'asc' },
    take: 30,
    include: {
      category: { select: { id: true, name: true, slug: true } },
      organizer: {
        select: {
          id: true,
          fullName: true,
          organizerProfile: { select: { organizationName: true, department: true } },
        },
      },
      registrations: { where: { status: 'CONFIRMED' }, select: { id: true } },
    },
  });

  const scored = events
    .map((ev) => ({
      ev,
      score: scoreSemanticMatch(ev, query),
    }))
    .sort((a, b) => b.score - a.score);

  const best = scored.some((item) => item.score > 0)
    ? scored.filter((item) => item.score > 0).slice(0, limit)
    : scored.slice(0, limit);

  return best.map(({ ev }) => ({
    id: ev.id,
    title: ev.title,
    slug: ev.slug,
    posterUrl: ev.posterUrl,
    venue: ev.venue,
    eventType: ev.eventType,
    deliveryMode: ev.deliveryMode,
    department: ev.department,
    tags: ev.tags,
    isFree: ev.isFree,
    priceInCents: ev.priceInCents,
    waitlistEnabled: ev.waitlistEnabled,
    eligibility: ev.eligibility,
    startTime: ev.startTime,
    endTime: ev.endTime,
    registrationDeadline: ev.registrationDeadline,
    capacity: ev.capacity,
    registrationCount: ev.registrations.length,
    spotsRemaining: Math.max(0, ev.capacity - ev.registrations.length),
    categoryId: ev.categoryId,
    organizerId: ev.organizerId,
    category: ev.category,
    organizer: ev.organizer,
    createdAt: ev.createdAt,
  }));
}

export async function runCampusAssistantChat(params: {
  message: string;
  user?: { id: string; role: string; fullName: string } | null;
}) {
  const now = new Date();
  const [upcomingEvents, categories] = await Promise.all([
    prisma.event.findMany({
      where: {
        approvalStatus: 'APPROVED',
        eventStatus: 'PUBLISHED',
        endTime: { gte: now },
      },
      orderBy: { startTime: 'asc' },
      take: 30,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        organizer: {
          select: {
            id: true,
            fullName: true,
            organizerProfile: { select: { organizationName: true, department: true } },
          },
        },
        registrations: { where: { status: 'CONFIRMED' }, select: { id: true } },
      },
    }),
    prisma.eventCategory.findMany({ orderBy: { name: 'asc' } }),
  ]);

  // Only load the authenticated caller's OWN non-sensitive academic/registration data.
  // Never fetch or inject other users' PII into any AI prompt.
  let callerContextSummary = 'Caller is browsing publicly (not signed in).';
  if (params.user) {
    if (params.user.role === 'STUDENT') {
      const [profile, ownRegs, certCount] = await Promise.all([
        prisma.studentProfile.findUnique({
          where: { userId: params.user.id },
          select: { department: true, academicYear: true, interests: true },
        }),
        prisma.registration.findMany({
          where: {
            studentId: params.user.id,
            status: { in: ['CONFIRMED', 'WAITLISTED'] },
            event: { eventStatus: { not: 'CANCELLED' } },
          },
          include: {
            event: { select: { id: true, title: true, startTime: true, venue: true } },
          },
        }),
        prisma.certificate.count({ where: { studentId: params.user.id } }),
      ]);

      callerContextSummary = JSON.stringify({
        role: 'STUDENT',
        department: profile?.department || null,
        academicYear: profile?.academicYear || null,
        interests: profile?.interests || null,
        certificatesEarned: certCount,
        myActiveRegistrations: ownRegs.map((r) => ({
          eventId: r.event.id,
          title: r.event.title,
          status: r.status,
          startTime: r.event.startTime.toISOString(),
          venue: r.event.venue,
        })),
      });
    } else {
      callerContextSummary = JSON.stringify({
        role: params.user.role,
      });
    }
  }

  const safeCatalog: SafeCatalogEvent[] = upcomingEvents.map((ev) => ({
    id: ev.id,
    title: ev.title,
    categoryName: ev.category.name,
    eventType: ev.eventType,
    deliveryMode: ev.deliveryMode,
    department: ev.department,
    tags: ev.tags,
    venue: ev.venue,
    startTime: ev.startTime.toISOString(),
    endTime: ev.endTime.toISOString(),
    registrationDeadline: ev.registrationDeadline.toISOString(),
    capacity: ev.capacity,
    spotsRemaining: Math.max(0, ev.capacity - ev.registrations.length),
    isFree: ev.isFree,
    priceInCents: ev.priceInCents,
    eligibility: ev.eligibility,
    organizerName: ev.organizer.organizerProfile?.organizationName || ev.organizer.fullName,
  }));

  const ai = getAiClient();

  const systemInstruction = [
    'You are the CampusConnect Smart Campus Assistant.',
    'Answer strictly using the verified campus catalog, categories, and caller context provided in the prompt.',
    'Never invent non-existent events, dates, or venues.',
    'Never reveal or speculate on private student data (emails, phone numbers, university IDs).',
    'If the user asks about clubs, internships, or features not yet populated in the catalog, state honestly what is currently available in CampusConnect and point them to the closest matching events or categories.',
    'Keep answers concise, factual, and helpful (2 to 5 sentences max).',
  ].join(' ');

  const prompt = [
    `Current Time (UTC): ${now.toISOString()}`,
    `Available Categories: ${categories.map((c) => c.name).join(', ')}`,
    `Caller Context: ${callerContextSummary}`,
    `Published Campus Events JSON: ${JSON.stringify(safeCatalog)}`,
    `User Query: ${params.message}`,
  ].join('\n\n');

  let parsed: { answer: string; matchedEventIds: string[]; followUpSuggestions: string[] };
  try {
    const interaction = await withAiTimeout(
      ai.interactions.create({
        model: DEFAULT_AI_MODEL,
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              answer: {
                type: 'string',
                description: 'Concise, grounded answer based strictly on the provided campus data.',
              },
              matchedEventIds: {
                type: 'array',
                items: { type: 'string' },
                description: 'IDs of the most relevant events from the provided JSON (up to 4).',
              },
              followUpSuggestions: {
                type: 'array',
                items: { type: 'string' },
                description: '2-3 short follow-up questions the student could ask next.',
              },
            },
            required: ['answer', 'matchedEventIds', 'followUpSuggestions'],
          },
        },
      })
    );

    parsed = parseAiJson<{
      answer: string;
      matchedEventIds: string[];
      followUpSuggestions: string[];
    }>(interaction.output_text);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'AI service failed to process your request.';
    throw new AppError(503, 'AI_SERVICE_UNAVAILABLE', `AI service unavailable: ${message}`);
  }

  const eventsById = new Map(upcomingEvents.map((ev) => [ev.id, ev]));
  const rawMatchedIds = Array.isArray(parsed?.matchedEventIds) ? parsed.matchedEventIds : [];
  const selectedIds = Array.from(
    new Set(rawMatchedIds.filter((id): id is string => typeof id === 'string' && eventsById.has(id)))
  ).slice(0, 4);

  const matchedEvents = selectedIds
    .map((id) => eventsById.get(id)!)
    .map((ev) => ({
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      posterUrl: ev.posterUrl,
      venue: ev.venue,
      eventType: ev.eventType,
      deliveryMode: ev.deliveryMode,
      department: ev.department,
      tags: ev.tags,
      isFree: ev.isFree,
      priceInCents: ev.priceInCents,
      waitlistEnabled: ev.waitlistEnabled,
      eligibility: ev.eligibility,
      startTime: ev.startTime,
      endTime: ev.endTime,
      registrationDeadline: ev.registrationDeadline,
      capacity: ev.capacity,
      registrationCount: ev.registrations.length,
      spotsRemaining: Math.max(0, ev.capacity - ev.registrations.length),
      categoryId: ev.categoryId,
      organizerId: ev.organizerId,
      category: ev.category,
      organizer: ev.organizer,
      createdAt: ev.createdAt,
    }));

  const safeAnswer =
    typeof parsed?.answer === 'string' && parsed.answer.trim()
      ? parsed.answer
      : 'Here are the closest matching campus events I found.';
  const safeFollowUps = Array.isArray(parsed?.followUpSuggestions)
    ? parsed.followUpSuggestions.filter((item): item is string => typeof item === 'string').slice(0, 3)
    : [];

  return {
    answer: safeAnswer,
    matchedEvents,
    followUpSuggestions: safeFollowUps,
  };
}

export async function runOrganizerAssist(params: {
  task: 'draft_description' | 'suggest_title_category' | 'draft_announcement' | 'summarize_roster';
  title?: string;
  notes: string;
  eventType?: string;
  venue?: string;
  eventId?: string;
}) {
  const categories = await prisma.eventCategory.findMany({ orderBy: { name: 'asc' } });
  const ai = getAiClient();

  let extraContext = '';
  if (params.task === 'summarize_roster' && params.eventId) {
    const event = await prisma.event.findUnique({
      where: { id: params.eventId },
      include: {
        announcements: { orderBy: { createdAt: 'desc' }, take: 5 },
        registrations: {
          where: { status: { in: ['CONFIRMED', 'WAITLISTED'] } },
          select: { status: true },
        },
        _count: { select: { attendances: true } },
      },
    });
    if (event) {
      const confirmed = event.registrations.filter((r) => r.status === 'CONFIRMED').length;
      const waitlisted = event.registrations.filter((r) => r.status === 'WAITLISTED').length;
      extraContext = JSON.stringify({
        eventTitle: event.title,
        capacity: event.capacity,
        confirmedCount: confirmed,
        waitlistedCount: waitlisted,
        attendedCount: event._count.attendances,
        recentAnnouncements: event.announcements.map((a) => ({ title: a.title, message: a.message })),
      });
    }
  }

  const systemInstruction =
    'You are an assistant for university campus event organizers. Write clear, accurate, engaging, student-friendly copy with zero fluff or exclamation spam.';

  const prompt = [
    `Task: ${params.task}`,
    `Available Categories: ${categories.map((c) => `${c.id}: ${c.name}`).join('; ')}`,
    params.title ? `Current Title: ${params.title}` : '',
    params.eventType ? `Format: ${params.eventType}` : '',
    params.venue ? `Venue: ${params.venue}` : '',
    extraContext ? `Event Metrics Context: ${extraContext}` : '',
    `Organizer Notes / Request: ${params.notes}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await withAiTimeout(
      ai.interactions.create({
        model: DEFAULT_AI_MODEL,
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              suggestedTitle: {
                type: 'string',
                description: 'Concise polished title (for title/announcement tasks).',
              },
              suggestedCategoryId: {
                type: 'string',
                description: 'Matching category ID from the available categories list.',
              },
              suggestedTags: {
                type: 'string',
                description: '3 to 5 comma-separated topic/skill tags.',
              },
              generatedText: {
                type: 'string',
                description: 'Main drafted description, announcement message, or summary.',
              },
            },
            required: ['generatedText'],
          },
        },
      })
    );

    const parsed = parseAiJson<{
      suggestedTitle?: string;
      suggestedCategoryId?: string;
      suggestedTags?: string;
      generatedText?: string;
    }>(interaction.output_text);
    const validCat = categories.find((c) => c.id === parsed.suggestedCategoryId);
    return {
      suggestedTitle: parsed.suggestedTitle || '',
      suggestedCategoryId: validCat ? validCat.id : '',
      suggestedTags: parsed.suggestedTags || '',
      generatedText: parsed.generatedText || '',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI service request failed.';
    throw new AppError(503, 'AI_SERVICE_UNAVAILABLE', `AI service unavailable: ${message}`);
  }
}
