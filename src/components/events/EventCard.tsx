import { ArrowRight, Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getTrackAccent } from '../../data/siteData';
import { useSavedEvents } from '../../lib/bookmarks';
import {
  formatCountdown,
  formatDateTime,
  formatDeliveryModeLabel,
  formatEventTypeLabel,
  formatPriceLabel,
} from '../../lib/format';
import type { EventItem } from '../../types';
import { PosterImage } from '../ui/PosterImage';

export function EventCard({ event }: { event: EventItem }) {
  const { isSaved, toggleSaved } = useSavedEvents();
  const saved = isSaved(event.id);
  const isFull = event.spotsRemaining <= 0;
  const trackColor = getTrackAccent(event.category.name);
  const capacity = Math.max(1, event.capacity);
  const fillPercent = Math.min(100, Math.round((event.registrationCount / capacity) * 100));
  const countdown = formatCountdown(event.startTime, event.endTime);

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
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono min-w-0">
            <span
              className="w-2 h-2 shrink-0"
              style={{ backgroundColor: trackColor }}
              aria-hidden="true"
            />
            <span className="font-semibold text-[var(--surface-fg)] truncate">
              {event.category.name}
            </span>
            <span className="surface-muted" aria-hidden="true">
              /
            </span>
            <span className="surface-muted whitespace-nowrap">
              {formatEventTypeLabel(event.eventType)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleSaved(event.id)}
            aria-label={saved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
            aria-pressed={saved}
            title={saved ? 'Saved' : 'Save event'}
            className={`p-1.5 border step-transition shrink-0 ${
              saved
                ? 'border-[var(--surface-rule)] bg-[#dff044] text-[#101318]'
                : 'border-transparent hover:border-[var(--surface-rule-soft)] surface-muted hover:text-[var(--surface-fg)]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>

        <Link to={`/events/${event.id}`} className="mt-2.5 block">
          <h3 className="font-display text-base font-bold text-[var(--surface-fg)] group-hover:underline underline-offset-4 line-clamp-2">
            {event.title}
          </h3>
        </Link>

        <div className="mt-3 space-y-1 text-xs surface-muted">
          <p className="font-mono tabular-nums">
            {formatDateTime(event.startTime)}
            {countdown.label ? (
              <span
                className={
                  countdown.phase === 'live'
                    ? ' text-[#007a4d] dark:text-[#7ee2a8] font-semibold'
                    : ''
                }
              >
                {' '}
                · {countdown.label}
              </span>
            ) : null}
          </p>
          <p className="truncate">
            {event.venue} · {formatDeliveryModeLabel(event.deliveryMode)} ·{' '}
            {formatPriceLabel(event.isFree, event.priceInCents)}
          </p>
          {event.recommendationReason ? (
            <p className="text-[11px] font-medium text-[#0047ff] dark:text-[#dff044] line-clamp-1 pt-0.5">
              {event.recommendationReason}
            </p>
          ) : null}
        </div>

        <div className="mt-auto pt-4 space-y-3">
          <div className="w-full h-1 bg-[var(--surface-rule-soft)] overflow-hidden" aria-hidden="true">
            <div
              className="h-full transition-transform"
              style={{
                width: `${fillPercent}%`,
                backgroundColor: isFull || fillPercent >= 90 ? '#ff3d00' : trackColor,
              }}
            />
          </div>

          <div className="pt-1 border-t border-[var(--surface-rule-soft)] flex items-center justify-between gap-2">
            <span
              className={`text-xs font-mono font-medium tabular-nums ${
                isFull ? 'text-[#ff3d00]' : 'text-[var(--surface-fg)]'
              }`}
            >
              {isFull
                ? event.waitlistEnabled
                  ? 'Full · Waitlist Open'
                  : '0 seats left'
                : `${event.spotsRemaining} seats left`}
            </span>
            <Link
              to={`/events/${event.id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--surface-fg)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              <span>
                {event.isRegistered
                  ? 'Registered'
                  : event.isWaitlisted
                    ? 'Waitlisted'
                    : 'Details'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
