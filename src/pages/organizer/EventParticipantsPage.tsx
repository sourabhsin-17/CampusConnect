import { CheckCircle2, Download, Megaphone, QrCode, Search, Sparkles } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QrScannerModal } from '../../components/attendance/QrScannerModal';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { FeedbackBanner } from '../../components/ui/FeedbackBanner';
import { StatusText } from '../../components/ui/StatusText';
import { apiDownloadFile, apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { AnnouncementItem, EventItem } from '../../types';

interface ParticipantRow {
  id: string;
  status: 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';
  registeredAt: string;
  student: {
    id: string;
    fullName: string;
    email: string;
    studentProfile?: {
      universityId?: string | null;
      department?: string | null;
      academicYear?: string | null;
    } | null;
  };
  ticket?: {
    id: string;
    ticketCode: string;
    status: string;
    attendance?: { id: string; method: string; checkedInAt: string } | null;
  } | null;
}

export default function EventParticipantsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [participants, setParticipants] = useState<ParticipantRow[]>([]);
  const [summary, setSummary] = useState({
    confirmedCount: 0,
    waitlistedCount: 0,
    attendedCount: 0,
  });
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [sendingAnn, setSendingAnn] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [aiSummary, setAiSummary] = useState('');

  const loadRoster = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (statusFilter !== 'ALL') params.set('status', statusFilter);

      const [rosterData, annData] = await Promise.all([
        apiRequest<{
          event: EventItem;
          participants: ParticipantRow[];
          summary?: { confirmedCount: number; waitlistedCount: number; attendedCount: number };
        }>(`/api/organizer/events/${id}/participants?${params.toString()}`),
        apiRequest<AnnouncementItem[]>(`/api/announcements/event/${id}`),
      ]);
      setEvent(rosterData.event);
      setParticipants(rosterData.participants);
      if (rosterData.summary) {
        setSummary(rosterData.summary);
      } else {
        setSummary({
          confirmedCount: rosterData.participants.filter((p) => p.status === 'CONFIRMED').length,
          waitlistedCount: rosterData.participants.filter((p) => p.status === 'WAITLISTED').length,
          attendedCount: rosterData.participants.filter((p) => Boolean(p.ticket?.attendance)).length,
        });
      }
      setAnnouncements(annData);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load participants.',
      });
    } finally {
      setLoading(false);
    }
  }, [id, q, statusFilter]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const handleManualCheckIn = async (registrationId: string) => {
    if (!id) return;
    setFeedback(null);
    try {
      await apiRequest('/api/attendance/manual', {
        method: 'POST',
        body: JSON.stringify({ eventId: id, registrationId }),
      });
      setFeedback({
        type: 'success',
        message: 'Attendance recorded and participation certificate issued.',
      });
      await loadRoster();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to record attendance.',
      });
    }
  };

  const handleExportCsv = async () => {
    if (!id) return;
    try {
      await apiDownloadFile(
        `/api/organizer/events/${id}/participants/export`,
        `participants-${id}.csv`
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'CSV export failed.',
      });
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSendingAnn(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ notifiedCount: number }>(`/api/announcements/event/${id}`, {
        method: 'POST',
        body: JSON.stringify({ title: annTitle, message: annMessage }),
      });
      setAnnTitle('');
      setAnnMessage('');
      setFeedback({
        type: 'success',
        message: `Announcement published and delivered to ${res.notifiedCount} confirmed participant(s).`,
      });
      await loadRoster();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send announcement.',
      });
    } finally {
      setSendingAnn(false);
    }
  };

  const handleAiAssist = async (task: 'draft_announcement' | 'summarize_roster') => {
    if (!id) return;
    setAiDrafting(true);
    setFeedback(null);
    try {
      const notes =
        task === 'draft_announcement'
          ? annTitle.trim() || annMessage.trim() || `Pre-event reminder and arrival instructions for ${event?.title || 'event'}`
          : `Summarize current registration turnout, waitlist demand, and check-in progress for ${event?.title || 'event'}.`;
      const res = await apiRequest<{ suggestedTitle?: string; generatedText: string }>(
        '/api/ai/organizer-assist',
        {
          method: 'POST',
          body: JSON.stringify({
            task,
            eventId: id,
            title: event?.title,
            venue: event?.venue,
            eventType: event?.eventType,
            notes,
          }),
        }
      );
      if (task === 'draft_announcement') {
        if (res.suggestedTitle) setAnnTitle(res.suggestedTitle);
        if (res.generatedText) setAnnMessage(res.generatedText);
      } else {
        setAiSummary(res.generatedText);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'AI organizer assistant unavailable.',
      });
    } finally {
      setAiDrafting(false);
    }
  };

  const { confirmedCount, waitlistedCount, attendedCount } = summary;

  return (
    <DashboardLayout
      title={event?.title || 'Event Participants & Attendance'}
      breadcrumb="Organizer Workspace / Events / Roster & Check-In"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="raster-btn-secondary px-3.5 py-2 text-sm"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="raster-btn-primary px-4 py-2 text-sm"
          >
            <QrCode className="w-4 h-4" />
            <span>Scan QR Ticket</span>
          </button>
        </div>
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

        {/* Attendance Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="surface-card p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Confirmed Registrants</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {confirmedCount}
              {event ? ` / ${event.capacity}` : ''}
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Waitlisted</p>
            <p className="mt-1 font-display text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {waitlistedCount}
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Checked-In Attendees</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {attendedCount}
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Turnout Rate</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#0047ff] dark:text-[#dff044] tabular-nums">
              {confirmedCount > 0 ? Math.round((attendedCount / confirmedCount) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search student name, email, ID, or ticket code..."
              className="raster-input w-full pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-1 p-1 border border-[var(--surface-rule)] bg-[#dce2ec] dark:bg-[#14171d] overflow-x-auto">
            {[
              { key: 'ALL', label: 'All' },
              { key: 'CONFIRMED', label: 'Confirmed' },
              { key: 'WAITLISTED', label: 'Waitlisted' },
              { key: 'ATTENDED', label: 'Attended' },
              { key: 'NOT_ATTENDED', label: 'Not Checked In' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap step-transition ${
                  statusFilter === tab.key
                    ? 'bg-[#14171d] text-[#dff044] dark:bg-[#dff044] dark:text-[#101318] font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Participant Table */}
        <div className="surface-card overflow-hidden">
          {loading ? (
            <div className="h-48 animate-pulse" />
          ) : participants.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No participants match this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--surface-rule)] bg-[#e1e7f0] dark:bg-[#14171d] text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Ticket Code</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-rule-soft)] text-sm">
                  {participants.map((row) => {
                    const attended = Boolean(row.ticket?.attendance);
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-[#e5eaf3] dark:hover:bg-[#232936] step-transition"
                      >
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {row.student.fullName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {row.student.email}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {row.student.studentProfile?.department || '—'}
                          {row.student.studentProfile?.universityId ? (
                            <span className="block font-mono text-slate-500 dark:text-slate-400">
                              {row.student.studentProfile.universityId}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                          {row.ticket?.ticketCode || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <StatusText
                            variant={
                              attended
                                ? 'success'
                                : row.status === 'CANCELLED'
                                  ? 'danger'
                                  : 'warning'
                            }
                            label={
                              attended
                                ? `Checked In (${row.ticket?.attendance?.method})`
                                : row.status === 'CANCELLED'
                                  ? 'Cancelled'
                                  : row.status === 'WAITLISTED'
                                    ? 'Waitlisted'
                                    : 'Registered'
                            }
                          />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {attended ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span className="tabular-nums">
                                {formatDateTime(row.ticket!.attendance!.checkedInAt)}
                              </span>
                            </span>
                          ) : row.status === 'CONFIRMED' ? (
                            <button
                              type="button"
                              onClick={() => handleManualCheckIn(row.id)}
                              className="raster-btn-secondary px-3 py-1.5 text-xs"
                            >
                              Mark Present
                            </button>
                          ) : row.status === 'WAITLISTED' ? (
                            <span className="text-xs text-amber-700 dark:text-amber-400">
                              In Queue
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Voided</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Event Announcements Broadcast */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handlePostAnnouncement}
            className="lg:col-span-5 surface-card p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#0047ff] dark:text-[#dff044]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Notify Registrants
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={aiDrafting}
                  onClick={() => handleAiAssist('draft_announcement')}
                  className="raster-btn-secondary px-2.5 py-1 text-xs disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{aiDrafting ? '...' : 'AI Draft'}</span>
                </button>
                <button
                  type="button"
                  disabled={aiDrafting}
                  onClick={() => handleAiAssist('summarize_roster')}
                  className="raster-btn-secondary px-2.5 py-1 text-xs disabled:opacity-50"
                >
                  <span>Summary</span>
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Send an announcement directly to every confirmed participant&apos;s notification inbox.
            </p>
            {aiSummary ? (
              <div className="p-3 border border-[var(--surface-rule-soft)] bg-[var(--surface-bg)] text-xs leading-relaxed">
                <p className="font-mono font-semibold uppercase mb-1 surface-muted">
                  AI Roster Summary
                </p>
                <p>{aiSummary}</p>
              </div>
            ) : null}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Subject
              </label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Room update or arrival instructions"
                className="raster-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Message
              </label>
              <textarea
                rows={3}
                required
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="Write announcement details..."
                className="raster-input w-full px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={sendingAnn}
              className="w-full raster-btn-primary py-2 px-4 text-sm disabled:opacity-50"
            >
              {sendingAnn ? 'Sending...' : 'Publish Announcement'}
            </button>
          </form>

          <div className="lg:col-span-7 surface-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Sent Announcements
              </h2>
              <Link
                to={`/events/${id}`}
                className="text-xs font-medium text-[#0047ff] dark:text-[#dff044] hover:underline"
              >
                View Public Event Page →
              </Link>
            </div>
            {announcements.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No announcements sent for this event yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--surface-rule-soft)]">
                {announcements.map((a) => (
                  <div key={a.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {a.title}
                      </p>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatDateTime(a.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{a.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {id ? (
        <QrScannerModal
          eventId={id}
          eventTitle={event?.title || 'Event Check-In'}
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onCheckedIn={loadRoster}
        />
      ) : null}
    </DashboardLayout>
  );
}
