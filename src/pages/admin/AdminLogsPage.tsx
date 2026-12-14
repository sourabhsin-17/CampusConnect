import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';

interface ActivityLogRow {
  id: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; email: string; role: string };
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{
        logs: ActivityLogRow[];
        pagination: { page: number; totalPages: number };
      }>(`/api/admin/logs?page=${page}&limit=25`);
      setLogs(res.logs);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load activity logs.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <DashboardLayout title="Activity Audit Logs" breadcrumb="Administration / Activity Logs">
      <div className="space-y-4">
        {error ? (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-700/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-red-800 dark:text-red-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadLogs}
              className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="surface-card overflow-hidden">
            {loading ? (
              <div className="h-64 animate-pulse" />
            ) : logs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No administrative or event audit logs recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--surface-rule)] bg-[#e1e7f0] dark:bg-[#14171d] text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Actor</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--surface-rule-soft)] text-sm">
                    {logs.map((log) => (
                      <tr
                        key={log.id}
                        className="hover:bg-[#e5eaf3] dark:hover:bg-[#232936] step-transition"
                      >
                        <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDateTime(log.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {log.actor.fullName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {log.actor.role} · {log.actor.email}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#0047ff] dark:text-[#dff044]">
                          {log.action}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                          {log.details || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="raster-btn-secondary px-3.5 py-1.5 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="raster-btn-secondary px-3.5 py-1.5 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
