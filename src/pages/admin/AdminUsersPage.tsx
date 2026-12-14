import { Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { StatusText } from '../../components/ui/StatusText';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';
import { formatDateOnly } from '../../lib/format';
import type { UserRole } from '../../types';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  studentProfile?: { universityId?: string | null; department?: string | null } | null;
  organizerProfile?: { organizationName: string; department?: string | null } | null;
  _count: { registrations: number; organizedEvents: number };
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (roleFilter !== 'ALL') params.set('role', roleFilter);
      const data = await apiRequest<{ users: AdminUserRow[] }>(
        `/api/admin/users?${params.toString()}`
      );
      setUsers(data.users);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load users.',
      });
    } finally {
      setLoading(false);
    }
  }, [q, roleFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleActive = async (target: AdminUserRow) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/users/${target.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      setFeedback({
        type: 'success',
        message: `${target.fullName} has been ${target.isActive ? 'deactivated' : 'activated'}.`,
      });
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update user status.',
      });
    }
  };

  const handleRoleChange = async (target: AdminUserRow, newRole: UserRole) => {
    if (newRole === target.role) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/users/${target.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });
      setFeedback({
        type: 'success',
        message: `Updated role for ${target.fullName} to ${newRole}.`,
      });
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update user role.',
      });
    }
  };

  return (
    <DashboardLayout title="User Management" breadcrumb="Administration / Users">
      <div className="space-y-6">
        {feedback ? (
          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name or email..."
              className="raster-input w-full pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-1 p-1 border border-[var(--surface-rule)] bg-[#dce2ec] dark:bg-[#14171d]">
            {(['ALL', 'STUDENT', 'ORGANIZER', 'ADMIN'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 text-xs font-medium step-transition ${
                  roleFilter === r
                    ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318] font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {r === 'ALL' ? 'All Roles' : r}
              </button>
            ))}
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          {loading ? (
            <div className="h-48 animate-pulse" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--surface-rule)] bg-[#e1e7f0] dark:bg-[#14171d] text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Affiliation</th>
                    <th className="py-3 px-4">Role & Permissions</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-rule-soft)] text-sm">
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-[#e5eaf3] dark:hover:bg-[#232936] step-transition"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {u.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {u.organizerProfile?.organizationName ||
                          u.studentProfile?.department ||
                          'Campus Administration'}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Role for ${u.fullName}`}
                          value={u.role}
                          disabled={u.id === currentUser?.id}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                          className="raster-input px-2.5 py-1 text-xs disabled:opacity-50"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="ORGANIZER">ORGANIZER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText
                          variant={u.isActive ? 'success' : 'danger'}
                          label={u.isActive ? 'Active' : 'Deactivated'}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatDateOnly(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          disabled={u.id === currentUser?.id}
                          onClick={() => handleToggleActive(u)}
                          className={`px-3 py-1.5 text-xs font-medium border transition-colors disabled:opacity-40 ${
                            u.isActive
                              ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-700/60 hover:bg-red-100 dark:hover:bg-red-900/50'
                              : 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                          }`}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
