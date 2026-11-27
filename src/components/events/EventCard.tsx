import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime, formatEventTypeLabel } from '../../lib/format';
import type { EventItem } from '../../types';
import { PosterImage } from '../ui/PosterImage';

export function EventCard({ event }: { event: EventItem }) {
  const fillPercent = Math.min(100, Math.round((event.registrationCount / event.capacity) * 100));
  const isFull = event.spotsRemaining <= 0;

  return (
    <article className="group bg-gradient-to-b from-white/90 to-slate-50/75 backdrop-blur-sm border border-slate-200/70 rounded-xl overflow-hidden flex flex-col hover:border-indigo-200 transition-colors">
      <Link to={`/events/${event.id}`} className="block">
        <PosterImage src={event.posterUrl} alt={event.title} aspectClassName="aspect-[4/3]" />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        {/* Clean unboxed metadata */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-medium text-indigo-600">{event.category.name}</span>
          <span aria-hidden="true">·</span>
          <span>{formatEventTypeLabel(event.eventType)}</span>
        </div>

        <Link to={`/events/${event.id}`} className="mt-2 block">
          <h3 className="text-base font-semibold text-slate-800 group-hover:text-indigo-600 transition-colors line-clamp-2">
            {event.title}
          </h3>
        </Link>

        <div className="mt-2.5 space-y-1 text-xs text-slate-500">
          <p className="tabular-nums">{formatDateTime(event.startTime)}</p>
          <p className="truncate">{event.venue}</p>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 tabular-nums">
            <span>
              {event.registrationCount} / {event.capacity} seats
            </span>
            <span className={isFull ? 'text-rose-600/90 font-medium' : 'text-teal-700/90 font-medium'}>
              {isFull ? 'Full' : `${event.spotsRemaining} left`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                isFull
                  ? 'bg-rose-400/80'
                  : 'bg-gradient-to-r from-indigo-400/85 to-sky-400/85'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100/90 flex items-center justify-between">
            <span className="text-xs text-slate-500 truncate max-w-[160px]">
              {event.organizer.organizerProfile?.organizationName || event.organizer.fullName}
            </span>
            <Link
              to={`/events/${event.id}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap shrink-0"
            >
              <span>{event.isRegistered ? 'Registered' : 'View'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
