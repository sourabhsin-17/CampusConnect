import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime, formatEventTypeLabel } from '../../lib/format';
import type { EventItem } from '../../types';
import { PosterImage } from '../ui/PosterImage';

export function EventCard({ event }: { event: EventItem }) {
  const isFull = event.spotsRemaining <= 0;

  return (
    <article className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col shadow-xs hover:shadow-md hover:border-indigo-200 transition-all">
      <Link to={`/events/${event.id}`} className="block">
        <PosterImage src={event.posterUrl} alt={event.title} aspectClassName="aspect-[16/10]" />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-medium text-indigo-600">{event.category.name}</span>
          <span aria-hidden="true">·</span>
          <span>{formatEventTypeLabel(event.eventType)}</span>
        </div>

        <Link to={`/events/${event.id}`} className="mt-2 block">
          <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
            {event.title}
          </h3>
        </Link>

        <div className="mt-2.5 space-y-1 text-xs text-slate-500">
          <p className="tabular-nums">{formatDateTime(event.startTime)}</p>
          <p className="truncate">{event.venue}</p>
        </div>

        <div className="mt-auto pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
          <span
            className={`text-xs font-medium tabular-nums ${
              isFull ? 'text-rose-600' : 'text-slate-600'
            }`}
          >
            {isFull ? 'Full' : `${event.spotsRemaining} seats left`}
          </span>
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap shrink-0"
          >
            <span>{event.isRegistered ? 'Registered' : 'Details'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
