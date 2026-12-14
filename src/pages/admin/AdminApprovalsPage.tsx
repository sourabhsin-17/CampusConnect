import { CheckCircle2, MessageSquareWarning, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { Modal } from '../../components/ui/Modal';
import { StatusText } from '../../components/ui/StatusText';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { EventApprovalItem, EventItem } from '../../types';

export default function AdminApprovalsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [history, setHistory] = useState<EventApprovalItem[]>([]);
  const [filter, setFilter] = useState<'PENDING_APPROVAL' | 'ALL'>('PENDING_APPROVAL');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const [reviewModal, setReviewModal] = useState<{
    event: EventItem;
    decision: 'REJECTED' | 'CHANGES_REQUESTED';
  } | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ events: EventItem[]; history: EventApprovalItem[] }>(
        '/api/admin/approvals'
      );
      setEvents(data.events);
      setHistory(data.history);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load approvals.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  const handleApprove = async (eventId: string) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/events/${eventId}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision: 'APPROVED' }),
      });
      setFeedback({ type: 'success', message: 'Event approved and published to catalog.' });
      await loadApprovals();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Approval failed.',
      });
    }
  };

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModal) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/events/${reviewModal.event.id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision: reviewModal.decision, reason }),
      });
      setFeedback({
        type: 'success',
        message:
          reviewModal.decision === 'REJECTED'
            ? 'Event rejected and organizer notified.'
            : 'Requested changes sent to organizer.',
      });
      setReviewModal(null);
      setReason('');
      await loadApprovals();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Review action failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredEvents =
    filter === 'PENDING_APPROVAL'
      ? events.filter((e) => e.approvalStatus === 'PENDING_APPROVAL')
      : events;

  return (
    <DashboardLayout
      title="Event Approval Queue"
      breadcrumb="Administration / Event Approvals"
    >
      <div className="space-y-8">
        {feedback ? (
          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        ) : null}

        <div className="flex items-center gap-1 p-1 border border-[var(--surface-rule)] bg-[#dce2ec] dark:bg-[#14171d] w-fit">
          <button
            type="button"
            onClick={() => setFilter('PENDING_APPROVAL')}
            className={`px-3 py-1.5 text-xs font-medium step-transition ${
              filter === 'PENDING_APPROVAL'
                ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318] font-semibold'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Pending Review ({events.filter((e) => e.approvalStatus === 'PENDING_APPROVAL').length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium step-transition ${
              filter === 'ALL'
                ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318] font-semibold'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Events ({events.length})
          </button>
        </div>

        <div className="surface-card overflow-hidden">
          {loading ? (
            <div className="h-48 animate-pulse" />
          ) : filteredEvents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No events currently awaiting review.
            </div>
          ) : (
            <div className="divide-y divide-[var(--surface-rule-soft)]">
              {filteredEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#0047ff] dark:text-[#dff044]">
                        {ev.category.name}
                      </span>
                      <span aria-hidden="true">·</span>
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
                        label={ev.approvalStatus.replace(/_/g, ' ')}
                      />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {ev.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {ev.description}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Organizer: {ev.organizer.organizerProfile?.organizationName || ev.organizer.fullName}{' '}
                      · {ev.venue} · {formatDateTime(ev.startTime)} · Capacity {ev.capacity}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {ev.approvalStatus !== 'APPROVED' ? (
                      <button
                        type="button"
                        onClick={() => handleApprove(ev.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve & Publish</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setReviewModal({ event: ev, decision: 'CHANGES_REQUESTED' });
                        setReason('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
                    >
                      <MessageSquareWarning className="w-3.5 h-3.5" />
                      <span>Request Changes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewModal({ event: ev, decision: 'REJECTED' });
                        setReason('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-700/60 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Approval History */}
        <div className="surface-card p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Approval History
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No review decisions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--surface-rule-soft)] text-sm">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {item.event?.title} —{' '}
                      <span className="text-[#0047ff] dark:text-[#dff044]">
                        {item.decision.replace('_', ' ')}
                      </span>
                    </p>
                    {item.reason ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {item.reason}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    Reviewed by {item.reviewer.fullName} · {formatDateTime(item.reviewedAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={
          reviewModal?.decision === 'REJECTED'
            ? 'Reject Event Proposal'
            : 'Request Changes on Event'
        }
        subtitle={reviewModal?.event.title}
      >
        <form onSubmit={handleSubmitDecision} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Feedback / Reason for Organizer
            </label>
            <textarea
              rows={4}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain what needs to be adjusted or why this event cannot be approved..."
              className="raster-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setReviewModal(null)}
              className="raster-btn-secondary px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !reason.trim()}
              className="raster-btn-primary px-4 py-2 text-sm disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Confirm Decision'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
