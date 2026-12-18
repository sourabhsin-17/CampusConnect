import { CalendarDays, QrCode } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { TicketModal } from '../../components/tickets/TicketModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { StatusText } from '../../components/ui/StatusText';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { RegistrationItem, TicketItem } from '../../types';

export default function MyRegistrationsPage() {
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'UPCOMING' | 'WAITLISTED' | 'PAST' | 'CANCELLED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [selectedTicket, setSelectedTicket] = useState<TicketItem | null>(null);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<RegistrationItem[]>('/api/registrations/my');
      setRegistrations(data);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load registrations.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancel = async (regId: string) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/registrations/${regId}/cancel`, { method: 'PATCH' });
      setFeedback({ type: 'success', message: 'Registration cancelled successfully.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to cancel registration.',
      });
    }
  };

  const handleViewTicket = async (ticketId: string) => {
    try {
      const ticket = await apiRequest<TicketItem>(`/api/tickets/${ticketId}`);
      setSelectedTicket(ticket);
      setTicketModalOpen(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load ticket.',
      });
    }
  };

  const now = new Date();
  const filtered = registrations.filter((r) => {
    const isPast = new Date(r.event.endTime) < now;
    if (filter === 'CANCELLED') return r.status === 'CANCELLED';
    if (filter === 'WAITLISTED') return r.status === 'WAITLISTED';
    if (filter === 'UPCOMING') return r.status === 'CONFIRMED' && !isPast;
    if (filter === 'PAST') return r.status === 'CONFIRMED' && isPast;
    return true;
  });

  return (
    <DashboardLayout
      title="My Registrations & Participation History"
      breadcrumb="Student Workspace / Registrations"
    >
      <div className="space-y-6">
        {feedback ? (
          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 border border-[var(--surface-rule)] bg-[#dce2ec] dark:bg-[#14171d] overflow-x-auto">
            {(['ALL', 'UPCOMING', 'WAITLISTED', 'PAST', 'CANCELLED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap step-transition ${
                  filter === tab
                    ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318] font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'ALL'
                  ? 'All'
                  : tab === 'UPCOMING'
                    ? 'Upcoming'
                    : tab === 'WAITLISTED'
                      ? 'Waitlisted'
                      : tab === 'PAST'
                        ? 'Past History'
                        : 'Cancelled'}
              </button>
            ))}
          </div>

          <Link
            to="/events"
            className="text-sm font-medium text-[#0047ff] dark:text-[#dff044] hover:underline"
          >
            Find more events →
          </Link>
        </div>

        {loading ? (
          <div className="surface-card h-64 animate-pulse" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No registrations found"
            description="Your registered campus events and participation records will appear here."
            action={
              <Link to="/events" className="raster-btn-primary px-4 py-2 text-sm">
                Explore Events
              </Link>
            }
          />
        ) : (
          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--surface-rule)] bg-[#e1e7f0] dark:bg-[#14171d] text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Schedule</th>
                    <th className="py-3 px-4">Registration</th>
                    <th className="py-3 px-4">Attendance</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-rule-soft)] text-sm">
                  {filtered.map((reg) => {
                    const attended = Boolean(reg.ticket?.attendance);
                    const canCancel =
                      (reg.status === 'CONFIRMED' || reg.status === 'WAITLISTED') &&
                      !attended &&
                      new Date(reg.event.startTime) > now;

                    return (
                      <tr
                        key={reg.id}
                        className="hover:bg-[#e5eaf3] dark:hover:bg-[#232936] step-transition"
                      >
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/events/${reg.eventId}`}
                            className="font-semibold text-slate-900 dark:text-slate-100 hover:text-[#0047ff] dark:hover:text-[#dff044]"
                          >
                            {reg.event.title}
                          </Link>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {reg.event.venue}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {formatDateTime(reg.event.startTime)}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusText
                            variant={
                              reg.status === 'CONFIRMED'
                                ? 'success'
                                : reg.status === 'WAITLISTED'
                                  ? 'warning'
                                  : 'danger'
                            }
                            label={
                              reg.status === 'CONFIRMED'
                                ? 'Confirmed'
                                : reg.status === 'WAITLISTED'
                                  ? 'Waitlisted'
                                  : 'Cancelled'
                            }
                          />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusText
                            variant={
                              attended
                                ? 'success'
                                : reg.status === 'CANCELLED'
                                  ? 'neutral'
                                  : 'warning'
                            }
                            label={
                              attended
                                ? 'Attended'
                                : reg.status === 'CANCELLED'
                                  ? 'Voided'
                                  : reg.status === 'WAITLISTED'
                                    ? 'On Waitlist'
                                    : 'Not Checked In'
                            }
                          />
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-3">
                          {reg.ticket && reg.status === 'CONFIRMED' ? (
                            <button
                              type="button"
                              onClick={() => handleViewTicket(reg.ticket!.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0047ff] dark:text-[#dff044] hover:underline"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Ticket</span>
                            </button>
                          ) : null}
                          {canCancel ? (
                            <button
                              type="button"
                              onClick={() => handleCancel(reg.id)}
                              className="text-xs font-medium text-red-700 dark:text-red-400 hover:underline"
                            >
                              {reg.status === 'WAITLISTED' ? 'Leave Waitlist' : 'Cancel'}
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <TicketModal
        ticket={selectedTicket}
        open={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
      />
    </DashboardLayout>
  );
}
