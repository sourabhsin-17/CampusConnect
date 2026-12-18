export interface StudentPreferenceContext {
  department?: string | null;
  interests?: string | null;
  pastCategoryIds: Set<string>;
  pastEventTypes: Set<string>;
  pastTags: Set<string>;
}

export interface RecommendableEvent {
  id: string;
  title: string;
  description: string;
  venue: string;
  eventType: string;
  deliveryMode: string;
  department?: string | null;
  tags?: string | null;
  categoryId: string;
  startTime: Date;
  endTime: Date;
  capacity: number;
  category: { id: string; name: string };
  organizer: {
    fullName: string;
    organizerProfile?: { organizationName: string; department?: string | null } | null;
  };
  registrations: { id: string }[];
}

export interface ClashCandidate {
  id: string;
  status: string;
  eventId: string;
  event: {
    id: string;
    title: string;
    venue: string;
    startTime: Date;
    endTime: Date;
  };
}

export interface ScheduleClash {
  registrationId: string;
  registrationStatus: string;
  eventId: string;
  title: string;
  venue: string;
  startTime: string;
  endTime: string;
}

const QUERY_SYNONYMS: Record<string, string[]> = {
  ai: ['artificial intelligence', 'machine learning', 'ml', 'neural', 'llm', 'robotics'],
  ml: ['machine learning', 'artificial intelligence', 'ai', 'data science'],
  'machine learning': ['ml', 'ai', 'artificial intelligence', 'neural'],
  'artificial intelligence': ['ai', 'ml', 'machine learning', 'neural'],
  robot: ['robotics', 'hardware', 'autonomous', 'rover', 'embedded'],
  robotics: ['robot', 'hardware', 'autonomous', 'rover', 'engineering'],
  code: ['coding', 'hackathon', 'programming', 'software', 'developer', 'tech'],
  coding: ['code', 'hackathon', 'programming', 'software', 'developer'],
  tech: ['technology', 'hackathon', 'coding', 'software', 'ai', 'robotics'],
  design: ['arts', 'ui', 'ux', 'typography', 'exhibition', 'portfolio'],
  job: ['career', 'internship', 'recruiting', 'resume', 'alumni', 'leadership'],
  career: ['leadership', 'recruiting', 'portfolio', 'alumni', 'forum'],
  bio: ['biotech', 'biomedical', 'science', 'research', 'lab'],
};

export function parseCsvTokens(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;/|]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 2);
}

export function expandSearchTokens(query: string): string[] {
  const normalizedQuery = query.toLowerCase().trim();
  const baseTokens = normalizedQuery
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 2);

  const expanded = new Set<string>(baseTokens);
  for (const [phrase, syns] of Object.entries(QUERY_SYNONYMS)) {
    if (phrase.includes(' ') && normalizedQuery.includes(phrase)) {
      for (const s of syns) expanded.add(s);
    }
  }
  for (const token of baseTokens) {
    const syns = QUERY_SYNONYMS[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

export function scoreSemanticMatch(
  event: {
    title: string;
    description: string;
    venue: string;
    department?: string | null;
    tags?: string | null;
    eventType: string;
    category: { name: string };
    organizer: { fullName: string; organizerProfile?: { organizationName: string } | null };
  },
  query: string
): number {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return 0;

  const titleLower = event.title.toLowerCase();
  const descLower = event.description.toLowerCase();
  const tagsLower = (event.tags || '').toLowerCase();
  const deptLower = (event.department || '').toLowerCase();
  const catLower = event.category.name.toLowerCase();
  const orgLower = (
    event.organizer.organizerProfile?.organizationName || event.organizer.fullName
  ).toLowerCase();
  const venueLower = event.venue.toLowerCase();
  const typeLower = event.eventType.toLowerCase();

  let score = 0;
  if (titleLower.includes(trimmed)) score += 12;
  if (tagsLower.includes(trimmed)) score += 8;
  if (catLower.includes(trimmed)) score += 6;
  if (orgLower.includes(trimmed)) score += 5;

  const tokens = expandSearchTokens(trimmed);
  for (const token of tokens) {
    if (titleLower.includes(token)) score += 5;
    if (tagsLower.includes(token)) score += 4;
    if (catLower.includes(token)) score += 3;
    if (deptLower.includes(token)) score += 3;
    if (typeLower.includes(token)) score += 2;
    if (orgLower.includes(token) || venueLower.includes(token)) score += 2;
    if (descLower.includes(token)) score += 1.5;
  }

  return score;
}

export function computeEventRecommendation(
  event: RecommendableEvent,
  ctx: StudentPreferenceContext
): { score: number; reason: string } {
  let score = 0;
  let primaryReason = '';

  const interestTokens = parseCsvTokens(ctx.interests);
  const eventTagTokens = parseCsvTokens(event.tags);
  const searchable = `${event.title} ${event.description} ${event.category.name} ${
    event.tags || ''
  } ${event.eventType}`.toLowerCase();

  // 1. Explicit interest matching
  for (const interest of interestTokens) {
    if (searchable.includes(interest) || eventTagTokens.some((t) => t.includes(interest))) {
      score += 30;
      if (!primaryReason) {
        primaryReason = `Recommended because you are interested in ${formatTopicLabel(interest)}`;
      }
    }
  }

  // 2. Department matching (non-sensitive academic context)
  const studentDept = (ctx.department || '').trim().toLowerCase();
  const eventDept = (event.department || event.organizer.organizerProfile?.department || '')
    .trim()
    .toLowerCase();
  if (studentDept && eventDept) {
    const deptWords = studentDept.split(/\s+/).filter((w) => w.length >= 3);
    if (eventDept.includes(studentDept) || deptWords.some((w) => eventDept.includes(w))) {
      score += 20;
      if (!primaryReason) {
        primaryReason = `Recommended for your ${ctx.department} department`;
      }
    }
  }

  // 3. Past participation category / format / tag affinity
  if (ctx.pastCategoryIds.has(event.categoryId)) {
    score += 18;
    if (!primaryReason) {
      primaryReason = `Recommended based on your interest in ${event.category.name}`;
    }
  }
  if (ctx.pastEventTypes.has(event.eventType)) {
    score += 10;
  }
  for (const tag of eventTagTokens) {
    if (ctx.pastTags.has(tag)) {
      score += 8;
      if (!primaryReason) {
        primaryReason = `Recommended because you attended similar ${formatTopicLabel(tag)} events`;
      }
    }
  }

  // 4. Campus popularity & urgency boost
  const fillRatio = event.capacity > 0 ? event.registrations.length / event.capacity : 0;
  score += Math.min(12, Math.round(fillRatio * 12) + Math.min(5, event.registrations.length));

  const hoursUntilStart = (event.startTime.getTime() - Date.now()) / 3600000;
  if (hoursUntilStart >= 0 && hoursUntilStart <= 72) {
    score += 6;
  }

  if (!primaryReason) {
    primaryReason =
      event.registrations.length >= 2
        ? `Trending in ${event.category.name}`
        : `Upcoming in ${event.category.name}`;
  }

  return { score, reason: primaryReason };
}

function formatTopicLabel(raw: string): string {
  const upperMap: Record<string, string> = {
    ai: 'AI',
    ml: 'Machine Learning',
    ui: 'UI',
    ux: 'UX',
    stem: 'STEM',
    cs: 'Computer Science',
  };
  if (upperMap[raw.toLowerCase()]) return upperMap[raw.toLowerCase()];
  return raw
    .split(/\s+/)
    .map((part) => (part.length > 0 ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ');
}

export function findScheduleClashes(
  target: { id: string; startTime: Date; endTime: Date },
  activeRegistrations: ClashCandidate[]
): ScheduleClash[] {
  const targetStart = target.startTime.getTime();
  const targetEnd = target.endTime.getTime();
  const clashes: ScheduleClash[] = [];

  for (const reg of activeRegistrations) {
    if (reg.eventId === target.id) continue;
    if (reg.status !== 'CONFIRMED' && reg.status !== 'WAITLISTED') continue;
    const regStart = reg.event.startTime.getTime();
    const regEnd = reg.event.endTime.getTime();
    if (regStart < targetEnd && regEnd > targetStart) {
      clashes.push({
        registrationId: reg.id,
        registrationStatus: reg.status,
        eventId: reg.event.id,
        title: reg.event.title,
        venue: reg.event.venue,
        startTime: reg.event.startTime.toISOString(),
        endTime: reg.event.endTime.toISOString(),
      });
    }
  }

  return clashes;
}

export function findAllTimetableClashes(
  registrations: ClashCandidate[]
): Array<{
  eventA: { id: string; title: string; startTime: string; endTime: string };
  eventB: { id: string; title: string; startTime: string; endTime: string };
}> {
  const active = registrations.filter(
    (r) => r.status === 'CONFIRMED' || r.status === 'WAITLISTED'
  );
  const pairs: Array<{
    eventA: { id: string; title: string; startTime: string; endTime: string };
    eventB: { id: string; title: string; startTime: string; endTime: string };
  }> = [];

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i].event;
      const b = active[j].event;
      if (a.startTime < b.endTime && a.endTime > b.startTime) {
        pairs.push({
          eventA: {
            id: a.id,
            title: a.title,
            startTime: a.startTime.toISOString(),
            endTime: a.endTime.toISOString(),
          },
          eventB: {
            id: b.id,
            title: b.title,
            startTime: b.startTime.toISOString(),
            endTime: b.endTime.toISOString(),
          },
        });
      }
    }
  }

  return pairs;
}

export function rankSimilarEvents<
  T extends {
    id: string;
    categoryId: string;
    eventType: string;
    department?: string | null;
    tags?: string | null;
    startTime: Date;
  }
>(target: T, candidates: T[]): T[] {
  const targetTags = new Set(parseCsvTokens(target.tags));

  return candidates
    .filter((c) => c.id !== target.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.categoryId === target.categoryId) score += 25;
      if (candidate.eventType === target.eventType) score += 15;
      if (
        target.department &&
        candidate.department &&
        target.department.toLowerCase() === candidate.department.toLowerCase()
      ) {
        score += 12;
      }
      for (const tag of parseCsvTokens(candidate.tags)) {
        if (targetTags.has(tag)) score += 10;
      }
      return { candidate, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.candidate.startTime.getTime() - b.candidate.startTime.getTime();
    })
    .map((item) => item.candidate);
}
