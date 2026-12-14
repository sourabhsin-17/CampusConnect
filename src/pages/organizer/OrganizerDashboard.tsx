import { PlusCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatusText } from '../../components/ui/StatusText';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { EventItem } from '../../types';

interface OrganizerDashboardData {
  stats: {
    totalEvents: number;
    upcomingEvents: number;
    totalRegistrations: number;
    totalAttendances: number;
    attendanceRate: number;
  };
  events: EventItem[];
  recentActivity: {
    id: string;
    registeredAt: string;
    student: { fullName: string; email: string };
    event: { id: string; title: string };
  }[];
  charts: {
    eventPerformance: { id: string; name: string; registrations: number; attended: number; capacity: number }[];
    registrationTrend: { date: string; registrations: number }[];
  };
}

export default function OrganizerDashboard() {
  const [data, setData] = useState<OrganizerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<OrganizerDashboardData>('/api/organizer/dashboard');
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
      title="Organizer Overview"
      breadcrumb="Organizer Workspace / Overview"
      actions={
        <Link to="/organizer/events/new" className="raster-btn-primary px-4 py-2 text-sm">
          <PlusCircle className="w-4 h-4" />
          <span>Create Event</span>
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
                Total Events Created
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.totalEvents}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {data.stats.upcomingEvents} upcoming live
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Registrations
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.totalRegistrations}
              </p>
              <p className="mt-1 text-xs text-[#0047ff] dark:text-[#dff044] font-medium">
                Confirmed seats
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Verified Check-Ins
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.totalAttendances}
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                QR & manual attendance
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Attendance Rate
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.attendanceRate}%
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Across all hosted events
              </p>
            </div>
          </div>

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="surface-card p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Registration Trend (Last 14 Days)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
                Daily confirmed student sign-ups across your events
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.charts.registrationTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#14171d',
                        border: '1px solid rgba(255,255,255,0.2)',
                        color: '#ebeef4',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="registrations"
                      stroke="#4338CA"
                      fill="rgba(67, 56, 202, 0.25)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Event Popularity & Attendance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
                Confirmed registrations compared against verified check-ins
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.eventPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#14171d',
                        border: '1px solid rgba(255,255,255,0.2)',
                        color: '#ebeef4',
                      }}
                    />
                    <Bar dataKey="registrations" name="Registered" fill="#4338CA" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="attended" name="Attended" fill="#16A34A" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Events Table + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 surface-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Your Events
                </h2>
                <Link
                  to="/organizer/events"
                  className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
                >
                  Manage all →
                </Link>
              </div>

              {data.events.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  You haven&apos;t created any events yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--surface-rule)] text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 pr-4">Event</th>
                        <th className="py-2.5 px-3">Approval</th>
                        <th className="py-2.5 px-3 text-right">Registered</th>
                        <th className="py-2.5 pl-3 text-right">Manage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--surface-rule-soft)] text-sm">
                      {data.events.slice(0, 6).map((ev) => (
                        <tr key={ev.id}>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {ev.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {formatDateTime(ev.startTime)}
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <StatusText
                              variant={
                                ev.approvalStatus === 'APPROVED'
                                  ? 'success'
                                  : ev.approvalStatus === 'PENDING_APPROVAL'
                                    ? 'warning'
                                    : ev.approvalStatus === 'REJECTED'
                                      ? 'danger'
                                      : 'neutral'
                              }
                              label={ev.approvalStatus.replace('_', ' ')}
                            />
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                            {ev.registrationCount} / {ev.capacity}
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                            <Link
                              to={`/organizer/events/${ev.id}/participants`}
                              className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
                            >
                              Roster & Check-In
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 surface-card p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Recent Registrations
              </h2>
              {data.recentActivity.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  No participant activity yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--surface-rule-soft)]">
                  {data.recentActivity.map((act) => (
                    <div key={act.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {act.student.fullName}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        Registered for {act.event.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {formatDateTime(act.registeredAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
