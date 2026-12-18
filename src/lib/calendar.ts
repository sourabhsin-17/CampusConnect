export interface CalendarEventInput {
  id: string;
  title: string;
  description?: string;
  venue: string;
  startTime: string;
  endTime: string;
  organizerName?: string;
}

function toIcsUtc(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getUTCFullYear()}` +
    `${pad(d.getUTCMonth() + 1)}` +
    `${pad(d.getUTCDate())}T` +
    `${pad(d.getUTCHours())}` +
    `${pad(d.getUTCMinutes())}` +
    `${pad(d.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48) || 'campus-event'
  );
}

export function buildEventIcs(input: CalendarEventInput): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const eventUrl = origin ? `${origin}/events/${input.id}` : '';
  const summary = escapeIcsText(input.title);
  const location = escapeIcsText(input.venue);
  const descParts = [
    input.description?.trim() || '',
    input.organizerName ? `Organizer: ${input.organizerName}` : '',
    eventUrl ? `Event Page: ${eventUrl}` : '',
  ].filter(Boolean);
  const description = escapeIcsText(descParts.join('\n\n'));

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusConnect//Campus Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.id}@campusconnect.local`,
    `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
    `DTSTART:${toIcsUtc(input.startTime)}`,
    `DTEND:${toIcsUtc(input.endTime)}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    description ? `DESCRIPTION:${description}` : '',
    eventUrl ? `URL:${eventUrl}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  return lines.join('\r\n');
}

export function downloadEventIcs(input: CalendarEventInput): void {
  const icsContent = buildEventIcs(input);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFilename(input.title)}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildScheduleIcs(inputs: CalendarEventInput[]): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const dtStamp = toIcsUtc(new Date().toISOString());

  const blocks = inputs.flatMap((input) => {
    const eventUrl = origin ? `${origin}/events/${input.id}` : '';
    const descParts = [
      input.description?.trim() || '',
      input.organizerName ? `Organizer: ${input.organizerName}` : '',
      eventUrl ? `Event Page: ${eventUrl}` : '',
    ].filter(Boolean);
    const description = escapeIcsText(descParts.join('\n\n'));

    return [
      'BEGIN:VEVENT',
      `UID:${input.id}@campusconnect.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${toIcsUtc(input.startTime)}`,
      `DTEND:${toIcsUtc(input.endTime)}`,
      `SUMMARY:${escapeIcsText(input.title)}`,
      `LOCATION:${escapeIcsText(input.venue)}`,
      description ? `DESCRIPTION:${description}` : '',
      eventUrl ? `URL:${eventUrl}` : '',
      'END:VEVENT',
    ].filter(Boolean);
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusConnect//Smart Timetable//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...blocks,
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadScheduleIcs(inputs: CalendarEventInput[], filename = 'campusconnect-timetable'): void {
  if (inputs.length === 0) return;
  const icsContent = buildScheduleIcs(inputs);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFilename(filename)}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
