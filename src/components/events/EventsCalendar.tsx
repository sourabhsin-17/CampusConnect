import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTrackAccent } from '../../data/siteData';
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
  const eventsSignature = useMemo(() => events.map((e) => e.id).join(','), [events]);
  const prevSignatureRef = useRef(eventsSignature);

  useEffect(() => {
    if (prevSignatureRef.current !== eventsSignature) {
      prevSignatureRef.current = eventsSignature;
      setCurrentMonth(initialDate);
    }
  }, [eventsSignature, initialDate]);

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
    <div className="surface-card">
      {/* Calendar Header */}
      <div className="px-5 py-4 border-b border-[var(--surface-rule)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-lg font-bold text-[var(--surface-fg)]">{monthLabel}</h2>
          <span className="font-mono text-xs surface-muted tabular-nums">
            {monthEvents.length} {monthEvents.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goToday}
            className="raster-btn-secondary px-3 py-1.5 text-xs"
          >
            Today
          </button>
          <div className="flex items-center border border-[var(--surface-rule)]">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="p-1.5 text-[var(--surface-fg)] hover:bg-[#dff044] hover:text-[#101318] step-transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="p-1.5 text-[var(--surface-fg)] hover:bg-[#dff044] hover:text-[#101318] border-l border-[var(--surface-rule)] step-transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Monthly Calendar Grid */}
      <div className="hidden md:block">
        <div className="grid grid-cols-7 border-b border-[var(--surface-rule)] bg-[#dce2ec] dark:bg-[#14171d]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-3 py-2 text-xs font-mono font-semibold text-[#101318] dark:text-[#ebeef4] text-center border-r last:border-r-0 border-[var(--surface-rule-soft)]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {Array.from({ length: totalCells }).map((_, idx) => {
            const dayNumber = idx - firstDayOffset + 1;
            const isValidDay = dayNumber >= 1 && dayNumber <= daysInMonth;
            const isLastCol = idx % 7 === 6;

            if (!isValidDay) {
              return (
                <div
                  key={`empty-${idx}`}
                  className={`min-h-[118px] bg-[#cfd7e3] dark:bg-[#11141a] border-b border-[var(--surface-rule-soft)] ${
                    !isLastCol ? 'border-r' : ''
                  }`}
                />
              );
            }

            const key = getDateKey(year, month, dayNumber);
            const dayEvents = eventsByDate.get(key) || [];
            const isToday = key === todayKey;

            return (
              <div
                key={key}
                className={`min-h-[118px] p-2 flex flex-col gap-1.5 border-b border-[var(--surface-rule-soft)] ${
                  !isLastCol ? 'border-r' : ''
                } ${
                  isToday
                    ? 'bg-[#dff044]/40 dark:bg-[#dff044]/15'
                    : 'bg-[#eef2f8] dark:bg-[#1b2029]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 text-xs font-mono font-bold tabular-nums ${
                      isToday
                        ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318]'
                        : 'text-[#101318] dark:text-[#ebeef4]'
                    }`}
                  >
                    {String(dayNumber).padStart(2, '0')}
                  </span>
                </div>

                <div className="space-y-1">
                  {dayEvents.map((ev) => {
                    const orgName =
                      ev.organizer.organizerProfile?.organizationName || ev.organizer.fullName;
                    const trackColor = getTrackAccent(ev.category.name);
                    return (
                      <Link
                        key={ev.id}
                        to={`/events/${ev.id}`}
                        className="block border border-[#1d222b] dark:border-white/25 bg-[#dde3ec] dark:bg-[#232936] hover:bg-[#dff044] hover:text-[#101318] dark:hover:bg-[#dff044] dark:hover:text-[#101318] px-2 py-1.5 step-transition group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 shrink-0"
                            style={{ backgroundColor: trackColor }}
                            aria-hidden="true"
                          />
                          <p className="text-[11px] font-bold text-[#101318] dark:text-[#ebeef4] group-hover:text-[#101318] truncate">
                            {ev.title}
                          </p>
                        </div>
                        <p className="text-[10px] font-mono text-[#424a57] dark:text-[#a4acb9] group-hover:text-[#101318] truncate tabular-nums mt-0.5">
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
      <div className="md:hidden divide-y divide-[var(--surface-rule-soft)]">
        {monthEvents.length === 0 ? (
          <div className="p-6 text-center text-sm surface-muted">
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
                className="flex items-center justify-between gap-4 p-4 hover:bg-[#dff044]/25 step-transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 border border-[#101318] bg-[#dff044] flex flex-col items-center justify-center shrink-0">
                    <span className="text-[10px] font-mono font-bold text-[#101318]">
                      {d.toLocaleDateString('en-US', { month: 'short' })}
                    </span>
                    <span className="text-sm font-mono font-bold text-[#101318] tabular-nums leading-none">
                      {String(d.getDate()).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--surface-fg)] truncate">{ev.title}</p>
                    <p className="text-xs font-mono surface-muted truncate tabular-nums">
                      {formatShortTime(ev.startTime)} · {orgName}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[var(--surface-fg)] underline underline-offset-4 shrink-0">
                  View
                </span>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
