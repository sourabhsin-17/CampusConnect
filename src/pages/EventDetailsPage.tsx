import { ArrowLeft, Calendar, MapPin, QrCode, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { TicketModal } from '../components/tickets/TicketModal';
import { FeedbackBanner } from '../components/ui/FeedbackBanner';
import { PosterImage } from '../components/ui/PosterImage';
import { StatusText } from '../components/ui/StatusText';
import { useAuth } from '../context/AuthContext';
import { getTrackAccent } from '../data/siteData';
import { apiRequest } from '../lib/api';
import { formatDateTime, formatEventTypeLabel } from '../lib/format';
import type { EventItem, TicketItem } from '../types';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { user, refreshNotificationsCount } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [actionLoading, setActionLoading] = useState(false);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [activeTicket, setActiveTicket] = useState<TicketItem | null>(null);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<EventItem>(`/api/events/${id}`);
      setEvent(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load event details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleRegister = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }
    if (!event) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      await apiRequest('/api/registrations', {
        method: 'POST',
        body: JSON.stringify({ eventId: event.id }),
      });
      await loadEvent();
      await refreshNotificationsCount();
      setFeedback({
        type: 'success',
        message: 'Registration confirmed. Your digital QR ticket is ready.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Registration failed.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!event?.myRegistration) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/registrations/${event.myRegistration.id}/cancel`, {
        method: 'PATCH',
      });
      await loadEvent();
      await refreshNotificationsCount();
      setFeedback({
        type: 'success',
        message: 'Your registration has been cancelled.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to cancel registration.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const openTicketModal = async () => {
    if (!event?.myRegistration?.ticket?.id || ticketLoading) return;
    setTicketLoading(true);
    try {
      const ticket = await apiRequest<TicketItem>(
        `/api/tickets/${event.myRegistration.ticket.id}`
      );
      setActiveTicket(ticket);
      setTicketModalOpen(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load digital ticket.',
      });
    } finally {
      setTicketLoading(false);
    }
  };

  const now = new Date();
  const isRegistered = event?.myRegistration?.status === 'CONFIRMED';
  const deadlinePassed = event ? new Date(event.registrationDeadline) < now : false;
  const eventStarted = event ? new Date(event.startTime) <= now : false;
  const isFull = event ? event.spotsRemaining <= 0 : false;
  const isCancelled = event?.eventStatus === 'CANCELLED';

  return (
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 raster-container py-8">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm font-semibold surface-muted hover:text-[var(--surface-fg)] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events</span>
        </Link>

        {loading ? (
          <div className="surface-card h-96 animate-pulse" />
        ) : error || !event ? (
          <div className="surface-card p-8 text-center">
            <p className="text-base font-semibold">{error || 'Event not found'}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {error ? (
                <button
                  type="button"
                  onClick={loadEvent}
                  className="raster-btn-secondary px-4 py-2 text-sm"
                >
                  Try Again
                </button>
              ) : null}
              <Link to="/events" className="raster-btn-primary px-4 py-2 text-sm">
                Browse Events
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {feedback ? (
              <FeedbackBanner
                type={feedback.type}
                message={feedback.message}
                onDismiss={() => setFeedback(null)}
              />
            ) : null}

            <div className="raster-grid items-start">
              {/* Left Column: Poster + Description + Announcements */}
              <div className="col-span-4 sm:col-span-8 lg:col-span-8 space-y-6">
                <div className="surface-card overflow-hidden">
                  <PosterImage
                    src={event.posterUrl}
                    alt={event.title}
                    category={event.category.name}
                    aspectClassName="aspect-[16/9]"
                  />

                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
                      <span
                        className="font-semibold"
                        style={{ color: getTrackAccent(event.category.name) }}
                      >
                        {event.category.name}
                      </span>
                      <span className="surface-muted" aria-hidden="true">
                        /
                      </span>
                      <span className="surface-muted">{formatEventTypeLabel(event.eventType)}</span>
                      <span className="surface-muted" aria-hidden="true">
                        /
                      </span>
                      <StatusText
                        variant={
                          isCancelled
                            ? 'danger'
                            : event.eventStatus === 'COMPLETED'
                              ? 'neutral'
                              : 'success'
                        }
                        label={
                          isCancelled
                            ? 'Cancelled'
                            : event.eventStatus === 'COMPLETED'
                              ? 'Completed'
                              : 'Open'
                        }
                      />
                    </div>

                    <h1 className="mt-3 font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
                      {event.title}
                    </h1>

                    <div className="mt-6 pt-6 border-t border-[var(--surface-rule-soft)] space-y-3">
                      <h2 className="font-mono text-xs font-semibold surface-muted">About</h2>
                      <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
                        {event.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-6 border-t border-[var(--surface-rule)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-mono text-xs surface-muted">Eligibility</p>
                        <p className="mt-1 font-medium">{event.eligibility}</p>
                      </div>
                      <div>
                        <p className="font-mono text-xs surface-muted">Organizer</p>
                        <p className="mt-1 font-semibold">
                          {event.organizer.organizerProfile?.organizationName ||
                            event.organizer.fullName}
                        </p>
                        {event.organizer.organizerProfile?.department ? (
                          <p className="text-xs surface-muted">
                            {event.organizer.organizerProfile.department}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                {event.announcements && event.announcements.length > 0 ? (
                  <div className="surface-card p-6">
                    <h2 className="font-mono text-xs font-semibold surface-muted">Announcements</h2>
                    <div className="mt-4 divide-y divide-[var(--surface-rule-soft)]">
                      {event.announcements.map((ann) => (
                        <div key={ann.id} className="py-4 first:pt-0 last:pb-0">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold">{ann.title}</h3>
                            <span className="font-mono text-xs surface-muted tabular-nums">
                              {formatDateTime(ann.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm surface-muted">{ann.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Right Column: Registration Card */}
              <aside className="col-span-4 sm:col-span-8 lg:col-span-4 surface-card p-6 space-y-5 lg:sticky lg:top-24">
                <div>
                  <h2 className="font-mono text-xs font-semibold surface-muted">Schedule & Venue</h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold font-mono tabular-nums">
                          {formatDateTime(event.startTime)}
                        </p>
                        <p className="font-mono text-xs surface-muted tabular-nums">
                          Ends {formatDateTime(event.endTime)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                      <p>{event.venue}</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <Users className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold font-mono tabular-nums">
                          {event.registrationCount} / {event.capacity} seats
                        </p>
                        <p className="font-mono text-xs surface-muted tabular-nums">
                          Closes {formatDateTime(event.registrationDeadline)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--surface-rule)] space-y-3">
                  {user && user.role !== 'STUDENT' ? (
                    <div className="text-xs surface-muted bg-[#dce2ec] dark:bg-[#14171d] border border-[var(--surface-rule-soft)] p-3">
                      Signed in as <strong>{user.role}</strong>. Registration is enabled for
                      Student accounts.
                    </div>
                  ) : isRegistered ? (
                    <>
                      <div className="bg-[#e9ff32] border border-[#101010] p-3.5 text-sm text-[#101010]">
                        <p className="font-bold">Registered</p>
                        <p className="text-xs mt-0.5 font-mono">
                          Ticket: {event.myRegistration?.ticket?.ticketCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={ticketLoading}
                        onClick={openTicketModal}
                        className="w-full raster-btn-primary px-4 py-2.5 text-sm disabled:opacity-60"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{ticketLoading ? 'Loading Ticket...' : 'View QR Ticket'}</span>
                      </button>
                      {!eventStarted && event.myRegistration?.ticket?.status === 'VALID' ? (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={handleCancelRegistration}
                          className="w-full raster-btn-secondary px-4 py-2 text-sm text-[#ff3d00] disabled:opacity-50"
                        >
                          {actionLoading ? 'Updating...' : 'Cancel Registration'}
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        actionLoading ||
                        isCancelled ||
                        deadlinePassed ||
                        isFull ||
                        event.eventStatus !== 'PUBLISHED'
                      }
                      onClick={handleRegister}
                      className="w-full raster-btn-primary px-4 py-3 text-sm disabled:opacity-45"
                    >
                      {actionLoading
                        ? 'Reserving Seat...'
                        : isCancelled
                          ? 'Event Cancelled'
                          : event.eventStatus !== 'PUBLISHED'
                            ? 'Registration Unavailable'
                            : deadlinePassed
                              ? 'Registration Closed'
                              : isFull
                                ? 'Event Full'
                                : user
                                  ? 'Register Now'
                                  : 'Sign In to Register'}
                    </button>
                  )}
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>

      <TicketModal
        ticket={activeTicket}
        open={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
      />
    </div>
  );
}
