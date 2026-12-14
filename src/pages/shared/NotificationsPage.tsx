import { Bell, CheckCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { NotificationItem } from '../../types';

export default function NotificationsPage() {
  const { refreshNotificationsCount } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>(
        '/api/notifications'
      );
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    setError('');
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
      await loadNotifications();
      await refreshNotificationsCount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark notification as read.');
    }
  };

  const markAllRead = async () => {
    setError('');
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
      await loadNotifications();
      await refreshNotificationsCount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark all notifications as read.');
    }
  };

  return (
    <DashboardLayout
      title="Notifications"
      breadcrumb="Account / Notifications"
      actions={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={markAllRead}
            className="raster-btn-secondary px-3.5 py-2 text-xs"
          >
            <CheckCheck className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
            <span>Mark All Read</span>
          </button>
        ) : null
      }
    >
      <div className="max-w-3xl space-y-4">
        {error ? (
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-700/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-red-800 dark:text-red-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadNotifications}
              className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="surface-card h-64 animate-pulse" />
        ) : notifications.length === 0 && !error ? (
          <EmptyState
            icon={Bell}
            title="You are all caught up"
            description="Registration confirmations, event announcements, approval decisions, and certificate alerts appear here."
          />
        ) : notifications.length > 0 ? (
          <div className="surface-card divide-y divide-[var(--surface-rule-soft)]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                  n.isRead ? '' : 'bg-[#dfe6f5] dark:bg-[#222938]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[#0047ff] dark:text-[#dff044]">
                      {n.type.replace(/_/g, ' ')}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {n.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {n.linkUrl ? (
                    <Link
                      to={n.linkUrl}
                      className="text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline whitespace-nowrap"
                    >
                      Open →
                    </Link>
                  ) : null}
                  {!n.isRead ? (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                    >
                      Mark read
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
