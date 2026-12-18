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

export function formatCountdown(startIso: string, endIso?: string): {
  label: string;
  phase: 'upcoming' | 'live' | 'ended';
} {
  const now = Date.now();
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : start;

  if (Number.isNaN(start)) {
    return { label: '', phase: 'upcoming' };
  }

  if (now >= start && now <= end) {
    return { label: 'Live Now', phase: 'live' };
  }

  if (now > end) {
    return { label: 'Ended', phase: 'ended' };
  }

  const diffMs = start - now;
  const totalMinutes = Math.max(1, Math.floor(diffMs / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return { label: `Starts in ${days}d ${hours}h`, phase: 'upcoming' };
  }
  if (hours > 0) {
    return { label: `Starts in ${hours}h ${minutes}m`, phase: 'upcoming' };
  }
  return { label: `Starts in ${minutes}m`, phase: 'upcoming' };
}

export function formatDeliveryModeLabel(mode?: string): string {
  if (mode === 'ONLINE') return 'Online';
  if (mode === 'HYBRID') return 'Hybrid';
  return 'In-Person';
}

export function formatPriceLabel(isFree?: boolean, priceInCents?: number): string {
  if (isFree !== false || !priceInCents || priceInCents <= 0) return 'Free';
  return `$${(priceInCents / 100).toFixed(priceInCents % 100 === 0 ? 0 : 2)}`;
}
