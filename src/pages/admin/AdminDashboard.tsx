import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';

interface AdminDashboardData {
  stats: {
    totalUsers: number;
    totalStudents: number;
    totalOrganizers: number;
    totalEvents: number;
    pendingApprovals: number;
    approvedEvents: number;
    rejectedEvents: number;
    totalRegistrations: number;
    totalAttendances: number;
    attendanceRate: number;
  };
  recentActivity: {
    id: string;
    action: string;
    targetType: string;
    details?: string | null;
    createdAt: string;
    actor: { fullName: string; role: string };
  }[];
  charts: {
    categoryPopularity: { name: string; events: number }[];
    monthlyTrends: { month: string; users: number; events: number }[];
  };
}

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AdminDashboardData>('/api/admin/dashboard');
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
      title="Administrator Overview"
      breadcrumb="Administration / Overview"
      actions={
        <Link to="/admin/approvals" className="raster-btn-primary px-4 py-2 text-sm">
          <span>Review Approvals</span>
          <ArrowRight className="w-4 h-4" />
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
          {/* Primary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Users</p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.totalUsers}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {data.stats.totalStudents} students · {data.stats.totalOrganizers} organizers
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Pending Event Approvals
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                {data.stats.pendingApprovals}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {data.stats.approvedEvents} approved · {data.stats.rejectedEvents} rejected
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Campus Events
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.totalEvents}
              </p>
              <p className="mt-1 text-xs text-[#0047ff] dark:text-[#dff044] font-medium">
                All categories & states
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Registrations & Attendance
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {data.stats.totalRegistrations}
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                {data.stats.totalAttendances} checked in ({data.stats.attendanceRate}%)
              </p>
            </div>
          </div>

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="surface-card p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                User & Event Growth (6 Months)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
                Monthly account sign-ups and newly created campus events
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.28)" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#14171d',
                        border: '1px solid rgba(255,255,255,0.2)',
                        color: '#ebeef4',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="users"
                      name="New Users"
                      stroke="#4338CA"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="events"
                      name="Events Created"
                      stroke="#2563EB"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card p-6">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Events by Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
                Distribution of campus events across active categories
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.categoryPopularity}>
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
                    <Bar dataKey="events" name="Events" fill="#4338CA" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Administrative Activity */}
          <div className="surface-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent Platform Activity
              </h2>
              <Link
                to="/admin/logs"
                className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
              >
                Full audit log →
              </Link>
            </div>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                No logged activity yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--surface-rule-soft)]">
                {data.recentActivity.map((log) => (
                  <div
                    key={log.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {log.details || log.action}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {log.actor.fullName} ({log.actor.role}) · {log.action}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
