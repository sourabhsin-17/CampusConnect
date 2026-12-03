import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../../types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatShortTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function EventsCalendar({ events }: { events: EventItem[] }) {
  const initialDate = useMemo(() => {
    const now = new Date();
    const firstUpcoming = events.find((e) => new Date(e.startTime) >= now) || events[0];
    if (firstUpcoming) {
      const d = new Date(firstUpcoming.startTime);
      return new Date(d.getFullYear(), d.getMonth(), 1);
    }
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [events]);

  const [currentMonth, setCurrentMonth] = useState<Date>(initialDate);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const ev of events) {
      const d = new Date(ev.startTime);
      const key = getDateKey(d.getFullYear(), d.getMonth(), d.getDate());
      const existing = map.get(key) || [];
      existing.push(ev);
      map.set(key, existing);
    }
    return map;
  }, [events]);

  const monthEvents = useMemo(() => {
    return events.filter((ev) => {
      const d = new Date(ev.startTime);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  }, [events, year, month]);

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;

  const today = new Date();
  const todayKey = getDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const goPrevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const goNextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));
  const goToday = () => setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
        {/* Calendar Header */}
        <div className="px-5 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">{monthLabel}</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {monthEvents.length} {monthEvents.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToday}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200/80 transition-colors"
            >
              Today
            </button>
            <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="p-1.5 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="p-1.5 text-slate-600 hover:bg-slate-50 border-l border-slate-200 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Monthly Calendar Grid */}
        <div className="hidden md:block">
          <div className="grid grid-cols-7 border-b border-slate-200/80 bg-slate-50/70">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-3 py-2 text-xs font-semibold text-slate-500 text-center"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/70">
            {Array.from({ length: totalCells }).map((_, idx) => {
              const dayNumber = idx - firstDayOffset + 1;
              const isValidDay = dayNumber >= 1 && dayNumber <= daysInMonth;
              if (!isValidDay) {
                return <div key={`empty-${idx}`} className="min-h-[112px] bg-slate-50/40" />;
              }

              const key = getDateKey(year, month, dayNumber);
              const dayEvents = eventsByDate.get(key) || [];
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  className={`min-h-[112px] p-2 flex flex-col gap-1.5 ${
                    isToday ? 'bg-indigo-50/45' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 text-xs font-semibold rounded-full tabular-nums ${
                        isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'
                      }`}
                    >
                      {dayNumber}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {dayEvents.map((ev) => {
                      const orgName =
                        ev.organizer.organizerProfile?.organizationName || ev.organizer.fullName;
                      return (
                        <Link
                          key={ev.id}
                          to={`/events/${ev.id}`}
                          className="block rounded-lg bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200/70 px-2 py-1.5 transition-colors"
                        >
                          <p className="text-[11px] font-semibold text-indigo-900 truncate">
                            {ev.title}
                          </p>
                          <p className="text-[10px] text-indigo-700/90 truncate tabular-nums">
                            {formatShortTime(ev.startTime)} · {orgName}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Chronological Month Schedule */}
        <div className="md:hidden divide-y divide-slate-100">
          {monthEvents.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No events scheduled in {monthLabel}.
            </div>
          ) : (
            monthEvents.map((ev) => {
              const d = new Date(ev.startTime);
              const orgName =
                ev.organizer.organizerProfile?.organizationName || ev.organizer.fullName;
              return (
                <Link
                  key={ev.id}
                  to={`/events/${ev.id}`}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] font-semibold text-indigo-600 uppercase">
                        {d.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums leading-none">
                        {d.getDate()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{ev.title}</p>
                      <p className="text-xs text-slate-500 truncate tabular-nums">
                        {formatShortTime(ev.startTime)} · {orgName}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-indigo-600 shrink-0">View</span>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
