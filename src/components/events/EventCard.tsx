import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime, formatEventTypeLabel } from '../../lib/format';
import type { EventItem } from '../../types';
import { PosterImage } from '../ui/PosterImage';

export function EventCard({ event }: { event: EventItem }) {
  const fillPercent = Math.min(100, Math.round((event.registrationCount / event.capacity) * 100));
  const isFull = event.spotsRemaining <= 0;

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-indigo-300 transition-colors">
      <Link to={`/events/${event.id}`} className="block">
        <PosterImage src={event.posterUrl} alt={event.title} aspectClassName="aspect-[4/3]" />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        {/* Zero-pill clean unboxed metadata */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-medium text-indigo-700">{event.category.name}</span>
          <span aria-hidden="true">·</span>
          <span>{formatEventTypeLabel(event.eventType)}</span>
        </div>

        <Link to={`/events/${event.id}`} className="mt-2 block">
          <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2">
            {event.title}
          </h3>
        </Link>

        <div className="mt-2.5 space-y-1 text-xs text-slate-600">
          <p className="tabular-nums">{formatDateTime(event.startTime)}</p>
          <p className="truncate">{event.venue}</p>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
            <span>
              {event.registrationCount} / {event.capacity} registered
            </span>
            <span className={isFull ? 'text-red-700 font-medium' : 'text-emerald-700 font-medium'}>
              {isFull ? 'Full' : `${event.spotsRemaining} left`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${isFull ? 'bg-red-500' : 'bg-indigo-600'}`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500 truncate max-w-[160px]">
              {event.organizer.organizerProfile?.organizationName || event.organizer.fullName}
            </span>
            <Link
              to={`/events/${event.id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0"
            >
              <span>{event.isRegistered ? 'Registered' : 'View Event'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
