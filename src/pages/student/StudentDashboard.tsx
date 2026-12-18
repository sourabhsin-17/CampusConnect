import { ArrowRight, Award, Bell, CalendarDays, Clock, Compass, QrCode, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EventCard } from '../../components/events/EventCard';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatusText } from '../../components/ui/StatusText';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { EventItem, NotificationItem, RegistrationItem } from '../../types';

interface StudentDashboardData {
  stats: {
    totalRegistrations: number;
    upcomingRegistered: number;
    waitlistedCount: number;
    clashesCount: number;
    attendedEvents: number;
    certificatesEarned: number;
    availableEventsCount: number;
  };
  upcomingRegistrations: RegistrationItem[];
  recommendedEvents: EventItem[];
  recentNotifications: NotificationItem[];
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<StudentDashboardData>('/api/student/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.fullName.split(' ')[0] || 'Student'}`}
      breadcrumb="Student Workspace / Overview"
      actions={
        <Link
          to="/events"
          className="raster-btn-primary px-4 py-2 text-sm"
        >
          <Compass className="w-4 h-4" />
          <span>Explore Events</span>
        </Link>
      }
    >
      {error ? (
        <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-700/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-red-800 dark:text-red-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      ) : loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 surface-card animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Registrations
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.totalRegistrations}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {data.stats.upcomingRegistered} upcoming
                {data.stats.waitlistedCount > 0 ? ` · ${data.stats.waitlistedCount} waitlisted` : ''}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Available Events
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.availableEventsCount}
              </p>
              <p
                className={`mt-1 text-xs font-medium tabular-nums ${
                  data.stats.clashesCount > 0
                    ? 'text-[#ff3d00]'
                    : 'text-[#0047ff] dark:text-[#dff044]'
                }`}
              >
                {data.stats.clashesCount > 0
                  ? `${data.stats.clashesCount} timetable clash(es)`
                  : 'Zero timetable clashes'}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Attended Events
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.attendedEvents}
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                Verified check-ins
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Certificates Earned
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.certificatesEarned}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Ready for PDF download
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Quick Actions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Jump directly to your timetable, QR passes, AI assistant, or certificates.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/student/timetable"
                className="raster-btn-secondary px-3.5 py-2 text-xs"
              >
                <Clock className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <span>Smart Timetable</span>
              </Link>
              <Link
                to="/assistant"
                className="raster-btn-secondary px-3.5 py-2 text-xs"
              >
                <Sparkles className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <span>AI Assistant</span>
              </Link>
              <Link
                to="/student/tickets"
                className="raster-btn-secondary px-3.5 py-2 text-xs"
              >
                <QrCode className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <span>View QR Tickets</span>
              </Link>
              <Link
                to="/student/certificates"
                className="raster-btn-secondary px-3.5 py-2 text-xs"
              >
                <Award className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <span>Download Certificates</span>
              </Link>
              <Link
                to="/student/registrations"
                className="raster-btn-secondary px-3.5 py-2 text-xs"
              >
                <CalendarDays className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <span>Participation History</span>
              </Link>
            </div>
          </div>

          {/* Upcoming Registered Events + Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 surface-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Upcoming Registered Events
                </h2>
                <Link
                  to="/student/registrations"
                  className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
                >
                  View all
                </Link>
              </div>

              {data.upcomingRegistrations.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  You have no upcoming registered events yet.{' '}
                  <Link
                    to="/events"
                    className="text-[#0047ff] dark:text-[#dff044] font-medium underline"
                  >
                    Browse upcoming events
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[var(--surface-rule-soft)]">
                  {data.upcomingRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/events/${reg.eventId}`}
                          className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-[#0047ff] dark:hover:text-[#dff044] truncate block"
                        >
                          {reg.event.title}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {formatDateTime(reg.event.startTime)} · {reg.event.venue}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <StatusText variant="success" label="Confirmed" />
                        <Link
                          to="/student/tickets"
                          className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline whitespace-nowrap"
                        >
                          Ticket {reg.ticket?.ticketCode}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 surface-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Recent Notifications
                </h2>
                <Link
                  to="/notifications"
                  className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
                >
                  Open inbox
                </Link>
              </div>

              {data.recentNotifications.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center">
                  <Bell className="w-5 h-5 text-slate-400 mb-2" />
                  <span>No notifications yet.</span>
                </div>
              ) : (
                <div className="divide-y divide-[var(--surface-rule-soft)]">
                  {data.recentNotifications.map((n) => (
                    <div key={n.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-sm ${
                            n.isRead
                              ? 'font-medium text-slate-700 dark:text-slate-300'
                              : 'font-semibold text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {n.title}
                        </p>
                        {!n.isRead ? (
                          <span className="text-[11px] font-semibold text-[#0047ff] dark:text-[#dff044] shrink-0">
                            New
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {n.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recommended Events */}
          <section>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Recommended Campus Events
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Open approved events you have not registered for yet.
                </p>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
              >
                <span>See all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {data.recommendedEvents.length === 0 ? (
              <div className="surface-card p-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                You are already registered for all currently open upcoming events.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {data.recommendedEvents.map((ev) => (
                  <EventCard key={ev.id} event={ev} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
