export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateOnly(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function formatEventTypeLabel(type: string): string {
  const map: Record<string, string> = {
    WORKSHOP: 'Workshop',
    SEMINAR: 'Seminar',
    HACKATHON: 'Hackathon',
    CULTURAL: 'Cultural',
    SPORTS: 'Sports',
    CAREER: 'Career Forum',
    OTHER: 'Other',
  };
  return map[type] || type;
}

export function getDashboardHomeForRole(role?: string): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'ORGANIZER') return '/organizer';
  return '/student';
}
