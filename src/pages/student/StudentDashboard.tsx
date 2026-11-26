import { ArrowRight, Award, Bell, CalendarDays, Compass, QrCode } from 'lucide-react';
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
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap"
        >
          <Compass className="w-4 h-4" />
          <span>Explore Events</span>
        </Link>
      }
    >
      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-red-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      ) : loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Registrations</p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {data.stats.totalRegistrations}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {data.stats.upcomingRegistered} upcoming
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Available Events</p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {data.stats.availableEventsCount}
              </p>
              <p className="mt-1 text-xs text-indigo-700 font-medium">Open campus catalog</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Attended Events</p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {data.stats.attendedEvents}
              </p>
              <p className="mt-1 text-xs text-emerald-700 font-medium">Verified check-ins</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Certificates Earned</p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {data.stats.certificatesEarned}
              </p>
              <p className="mt-1 text-xs text-slate-500">Ready for PDF download</p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Jump directly to your passes, earned credentials, or event directory.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/student/tickets"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <QrCode className="w-4 h-4 text-indigo-700" />
                <span>View QR Tickets</span>
              </Link>
              <Link
                to="/student/certificates"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Award className="w-4 h-4 text-indigo-700" />
                <span>Download Certificates</span>
              </Link>
              <Link
                to="/student/registrations"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <CalendarDays className="w-4 h-4 text-indigo-700" />
                <span>Participation History</span>
              </Link>
            </div>
          </div>

          {/* Upcoming Registered Events + Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">Upcoming Registered Events</h2>
                <Link
                  to="/student/registrations"
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                >
                  View all
                </Link>
              </div>

              {data.upcomingRegistrations.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  You have no upcoming registered events yet.{' '}
                  <Link to="/events" className="text-indigo-700 font-medium underline">
                    Browse upcoming events
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.upcomingRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/events/${reg.eventId}`}
                          className="text-sm font-semibold text-slate-900 hover:text-indigo-700 truncate block"
                        >
                          {reg.event.title}
                        </Link>
                        <p className="text-xs text-slate-500 mt-1 tabular-nums">
                          {formatDateTime(reg.event.startTime)} · {reg.event.venue}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <StatusText variant="success" label="Confirmed" />
                        <Link
                          to="/student/tickets"
                          className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
                        >
                          Ticket {reg.ticket?.ticketCode}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">Recent Notifications</h2>
                <Link
                  to="/notifications"
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                >
                  Open inbox
                </Link>
              </div>

              {data.recentNotifications.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500 flex flex-col items-center">
                  <Bell className="w-5 h-5 text-slate-400 mb-2" />
                  <span>No notifications yet.</span>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.recentNotifications.map((n) => (
                    <div key={n.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-sm ${
                            n.isRead ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'
                          }`}
                        >
                          {n.title}
                        </p>
                        {!n.isRead ? (
                          <span className="text-[11px] font-semibold text-indigo-700 shrink-0">
                            New
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{n.message}</p>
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
                <h2 className="text-lg font-semibold text-slate-900">Recommended Campus Events</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Open approved events you have not registered for yet.
                </p>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
              >
                <span>See all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {data.recommendedEvents.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500 text-center">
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
