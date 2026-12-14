import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getTrackAccent } from '../../data/siteData';
import { formatDateTime, formatEventTypeLabel } from '../../lib/format';
import type { EventItem } from '../../types';
import { PosterImage } from '../ui/PosterImage';

export function EventCard({ event }: { event: EventItem }) {
  const isFull = event.spotsRemaining <= 0;
  const trackColor = getTrackAccent(event.category.name);

  return (
    <article className="group surface-card raster-lift flex flex-col">
      <Link to={`/events/${event.id}`} className="block">
        <PosterImage
          src={event.posterUrl}
          alt={event.title}
          category={event.category.name}
          aspectClassName="aspect-[16/10]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono">
          <span
            className="w-2 h-2 shrink-0"
            style={{ backgroundColor: trackColor }}
            aria-hidden="true"
          />
          <span className="font-semibold text-[var(--surface-fg)]">
            {event.category.name}
          </span>
          <span className="surface-muted" aria-hidden="true">
            /
          </span>
          <span className="surface-muted">{formatEventTypeLabel(event.eventType)}</span>
        </div>

        <Link to={`/events/${event.id}`} className="mt-2.5 block">
          <h3 className="font-display text-base font-bold text-[var(--surface-fg)] group-hover:underline underline-offset-4 line-clamp-2">
            {event.title}
          </h3>
        </Link>

        <div className="mt-3 space-y-1 text-xs surface-muted">
          <p className="font-mono tabular-nums">{formatDateTime(event.startTime)}</p>
          <p className="truncate">{event.venue}</p>
        </div>

        <div className="mt-auto pt-4 mt-4 border-t border-[var(--surface-rule-soft)] flex items-center justify-between gap-2">
          <span
            className={`text-xs font-mono font-medium tabular-nums ${
              isFull ? 'text-[#ff3d00]' : 'text-[var(--surface-fg)]'
            }`}
          >
            {isFull ? '0 seats left' : `${event.spotsRemaining} seats left`}
          </span>
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--surface-fg)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            <span>{event.isRegistered ? 'Registered' : 'Details'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
