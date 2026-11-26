import { CalendarDays, Edit2, PlusCircle, Send, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState } from '../../components/ui/EmptyState';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { StatusText } from '../../components/ui/StatusText';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { EventItem } from '../../types';

export default function OrganizerEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ events: EventItem[] }>('/api/organizer/dashboard');
      setEvents(data.events);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load events.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSubmitForApproval = async (eventId: string) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/events/${eventId}/submit`, { method: 'POST' });
      setFeedback({ type: 'success', message: 'Event submitted for administrator review.' });
      await loadEvents();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to submit event.',
      });
    }
  };

  const handleStatusChange = async (eventId: string, action: 'PUBLISH' | 'CANCEL' | 'COMPLETE') => {
    setFeedback(null);
    try {
      await apiRequest(`/api/events/${eventId}/status`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      setFeedback({
        type: 'success',
        message:
          action === 'PUBLISH'
            ? 'Event is now published.'
            : action === 'CANCEL'
              ? 'Event cancelled and participants notified.'
              : 'Event marked as completed.',
      });
      await loadEvents();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update event status.',
      });
    }
  };

  const handleDelete = async (eventId: string) => {
    setFeedback(null);
    setDeletingId(eventId);
    try {
      await apiRequest(`/api/events/${eventId}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', message: 'Event deleted.' });
      await loadEvents();
    } catch (err) {
      setConfirmDeleteId(null);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete event.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout
      title="Manage Events"
      breadcrumb="Organizer Workspace / Events"
      actions={
        <Link
          to="/organizer/events/new"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Event</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {feedback ? (
          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl h-64 animate-pulse" />
        ) : events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No events created yet"
            description="Create your first campus event proposal and submit it for administrator approval."
            action={
              <Link
                to="/organizer/events/new"
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800"
              >
                Create Event
              </Link>
            }
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Event</th>
                    <th className="py-3 px-4">Schedule</th>
                    <th className="py-3 px-4">Approval</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Seats / Attended</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-semibold text-slate-900">{ev.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {ev.category.name} · {ev.venue}
                        </p>
                        {ev.rejectionReason ? (
                          <p className="text-xs text-red-700 mt-1">
                            Review note: {ev.rejectionReason}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateTime(ev.startTime)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText
                          variant={
                            ev.approvalStatus === 'APPROVED'
                              ? 'success'
                              : ev.approvalStatus === 'PENDING_APPROVAL'
                                ? 'warning'
                                : ev.approvalStatus === 'REJECTED' ||
                                    ev.approvalStatus === 'CHANGES_REQUESTED'
                                  ? 'danger'
                                  : 'neutral'
                          }
                          label={ev.approvalStatus.replace(/_/g, ' ')}
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText
                          variant={
                            ev.eventStatus === 'PUBLISHED'
                              ? 'success'
                              : ev.eventStatus === 'CANCELLED'
                                ? 'danger'
                                : 'neutral'
                          }
                          label={ev.eventStatus}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {ev.registrationCount}/{ev.capacity} ({ev.attendanceCount ?? 0} in)
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <Link
                            to={`/organizer/events/${ev.id}/participants`}
                            title="Participants & Attendance"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Participants</span>
                          </Link>

                          <Link
                            to={`/organizer/events/${ev.id}/edit`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </Link>

                          {['DRAFT', 'CHANGES_REQUESTED', 'REJECTED'].includes(
                            ev.approvalStatus
                          ) ? (
                            <button
                              type="button"
                              onClick={() => handleSubmitForApproval(ev.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Submit</span>
                            </button>
                          ) : null}

                          {ev.approvalStatus === 'APPROVED' && ev.eventStatus === 'DRAFT' ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(ev.id, 'PUBLISH')}
                              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                            >
                              Publish
                            </button>
                          ) : null}

                          {ev.eventStatus === 'PUBLISHED' ? (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(ev.id, 'CANCEL')}
                              className="text-xs font-medium text-amber-700 hover:text-amber-900"
                            >
                              Cancel
                            </button>
                          ) : null}

                          {ev.registrationCount === 0 ? (
                            confirmDeleteId === ev.id ? (
                              <span className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={deletingId === ev.id}
                                  onClick={() => handleDelete(ev.id)}
                                  className="text-xs font-semibold text-red-700 hover:text-red-900 disabled:opacity-50"
                                >
                                  {deletingId === ev.id ? 'Deleting...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-xs text-slate-500 hover:text-slate-700"
                                >
                                  Keep
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(ev.id)}
                                title="Delete draft event"
                                className="text-xs text-red-600 hover:text-red-800"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
