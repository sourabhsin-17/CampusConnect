import { AlertTriangle, CalendarCheck, CalendarPlus, Clock, Compass, Download } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusText } from '../../components/ui/StatusText';
import { apiRequest } from '../../lib/api';
import { downloadEventIcs, downloadScheduleIcs } from '../../lib/calendar';
import { formatCountdown, formatDateTime, formatDeliveryModeLabel } from '../../lib/format';
import type { TimetableResponse } from '../../types';

export default function TimetablePage() {
  const [data, setData] = useState<TimetableResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTimetable = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<TimetableResponse>('/api/student/timetable');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load timetable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const handleExportAll = () => {
    if (!data || data.schedule.length === 0) return;
    downloadScheduleIcs(
      data.schedule.map((item) => ({
        id: item.event.id,
        title: item.event.title,
        venue: item.event.venue,
        startTime: item.event.startTime,
        endTime: item.event.endTime,
        organizerName:
          item.event.organizer.organizerProfile?.organizationName || item.event.organizer.fullName,
      })),
      'campusconnect-my-timetable'
    );
  };

  const confirmedCount = data?.schedule.filter((s) => s.status === 'CONFIRMED').length || 0;
  const waitlistedCount = data?.schedule.filter((s) => s.status === 'WAITLISTED').length || 0;
  const clashCount = data?.clashPairs.length || 0;

  return (
    <DashboardLayout
      title="Smart Timetable & Clash Detection"
      breadcrumb="Student Workspace / Smart Timetable"
      actions={
        <button
          type="button"
          disabled={!data || data.schedule.length === 0}
          onClick={handleExportAll}
          className="raster-btn-primary px-4 py-2 text-sm disabled:opacity-45"
        >
          <Download className="w-4 h-4" />
          <span>Export Timetable (.ics)</span>
        </button>
      }
    >
      {error ? (
        <div className="surface-card p-5 flex items-center justify-between gap-4 text-sm text-[#ff3d00]">
          <span>{error}</span>
          <button type="button" onClick={loadTimetable} className="raster-btn-secondary px-4 py-2 text-xs">
            Retry
          </button>
        </div>
      ) : loading || !data ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="surface-card h-28 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card p-4">
              <p className="text-xs surface-muted">Confirmed Sessions</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{confirmedCount}</p>
            </div>
            <div className="surface-card p-4">
              <p className="text-xs surface-muted">Waitlisted Sessions</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">{waitlistedCount}</p>
            </div>
            <div className="surface-card p-4">
              <p className="text-xs surface-muted">Detected Time Clashes</p>
              <p
                className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                  clashCount > 0 ? 'text-[#ff3d00]' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {clashCount}
              </p>
            </div>
            <div className="surface-card p-4">
              <p className="text-xs surface-muted">Upcoming Deadlines</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums">
                {data.upcomingDeadlines.length}
              </p>
            </div>
          </div>

          {/* Conflict Alert Banner */}
          {data.clashPairs.length > 0 ? (
            <div className="surface-card p-5 border-l-4 border-l-[#ff3d00]">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#ff3d00] shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <h2 className="text-sm font-bold text-[#ff3d00]">
                    Schedule Overlap Detected ({data.clashPairs.length}{' '}
                    {data.clashPairs.length === 1 ? 'conflict' : 'conflicts'})
                  </h2>
                  <p className="text-xs surface-muted">
                    Two or more of your confirmed or waitlisted sessions overlap in time. Cancel or
                    adjust one if you cannot attend both.
                  </p>
                  <div className="divide-y divide-[var(--surface-rule-soft)] pt-2">
                    {data.clashPairs.map((pair, idx) => (
                      <div
                        key={`${pair.eventA.id}-${pair.eventB.id}-${idx}`}
                        className="py-2 first:pt-0 last:pb-0 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <Link
                            to={`/events/${pair.eventA.id}`}
                            className="font-semibold hover:underline"
                          >
                            {pair.eventA.title}
                          </Link>
                          <span className="surface-muted mx-2">overlaps with</span>
                          <Link
                            to={`/events/${pair.eventB.id}`}
                            className="font-semibold hover:underline"
                          >
                            {pair.eventB.title}
                          </Link>
                        </div>
                        <span className="font-mono surface-muted tabular-nums">
                          {formatDateTime(pair.eventA.startTime)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Chronological Timetable */}
            <section className="lg:col-span-8 surface-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">Chronological Schedule</h2>
                <Link
                  to="/student/registrations"
                  className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
                >
                  Manage registrations
                </Link>
              </div>

              {data.schedule.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck}
                  title="Your timetable is empty"
                  description="Register for campus events or join a waitlist to build your schedule and monitor conflicts."
                  action={
                    <Link to="/events" className="raster-btn-primary px-4 py-2 text-sm">
                      <Compass className="w-4 h-4" />
                      <span>Explore Events</span>
                    </Link>
                  }
                />
              ) : (
                <div className="divide-y divide-[var(--surface-rule-soft)]">
                  {data.schedule.map((item) => {
                    const countdown = formatCountdown(item.event.startTime, item.event.endTime);
                    const hasClash = item.clashes.length > 0;
                    return (
                      <div key={item.registrationId} className="py-4 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 font-mono text-xs surface-muted">
                              <span>{item.event.category.name}</span>
                              <span aria-hidden="true">/</span>
                              <span>{formatDeliveryModeLabel(item.event.deliveryMode)}</span>
                              {countdown.label ? (
                                <>
                                  <span aria-hidden="true">/</span>
                                  <span>{countdown.label}</span>
                                </>
                              ) : null}
                            </div>
                            <Link
                              to={`/events/${item.event.id}`}
                              className="mt-1 block text-base font-bold hover:underline"
                            >
                              {item.event.title}
                            </Link>
                            <p className="text-xs surface-muted mt-1 font-mono tabular-nums">
                              {formatDateTime(item.event.startTime)} →{' '}
                              {formatDateTime(item.event.endTime)} · {item.event.venue}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <StatusText
                              variant={item.status === 'CONFIRMED' ? 'success' : 'warning'}
                              label={item.status === 'CONFIRMED' ? 'Confirmed' : 'Waitlisted'}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                downloadEventIcs({
                                  id: item.event.id,
                                  title: item.event.title,
                                  venue: item.event.venue,
                                  startTime: item.event.startTime,
                                  endTime: item.event.endTime,
                                  organizerName:
                                    item.event.organizer.organizerProfile?.organizationName ||
                                    item.event.organizer.fullName,
                                })
                              }
                              className="raster-btn-secondary px-2.5 py-1.5 text-xs"
                              title="Download .ics invite"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                              <span>.ics</span>
                            </button>
                          </div>
                        </div>

                        {hasClash ? (
                          <div className="text-xs text-[#ff3d00] flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Conflicts with{' '}
                              {item.clashes.map((c) => c.title).join(', ')}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Approaching Registration Deadlines */}
            <aside className="lg:col-span-4 surface-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <h2 className="text-base font-semibold">Deadlines Next 14 Days</h2>
              </div>

              {data.upcomingDeadlines.length === 0 ? (
                <p className="text-xs surface-muted">
                  No open un-registered event deadlines within the next 14 days.
                </p>
              ) : (
                <div className="divide-y divide-[var(--surface-rule-soft)]">
                  {data.upcomingDeadlines.map((ev) => (
                    <div key={ev.id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        to={`/events/${ev.id}`}
                        className="text-sm font-semibold hover:underline block"
                      >
                        {ev.title}
                      </Link>
                      <p className="font-mono text-xs surface-muted mt-1 tabular-nums">
                        Closes {formatDateTime(ev.registrationDeadline)}
                      </p>
                      <p className="font-mono text-xs surface-muted mt-0.5 tabular-nums">
                        {ev.category.name} · {ev.spotsRemaining} seats left
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
