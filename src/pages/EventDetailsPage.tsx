import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Calendar,
  CalendarPlus,
  Check,
  MapPin,
  QrCode,
  Share2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EventCard } from '../components/events/EventCard';
import { Navbar } from '../components/layout/Navbar';
import { TicketModal } from '../components/tickets/TicketModal';
import { FeedbackBanner } from '../components/ui/FeedbackBanner';
import { PosterImage } from '../components/ui/PosterImage';
import { StatusText } from '../components/ui/StatusText';
import { useAuth } from '../context/AuthContext';
import { getTrackAccent } from '../data/siteData';
import { apiRequest } from '../lib/api';
import { useSavedEvents } from '../lib/bookmarks';
import { downloadEventIcs } from '../lib/calendar';
import {
  formatCountdown,
  formatDateTime,
  formatDeliveryModeLabel,
  formatEventTypeLabel,
  formatPriceLabel,
} from '../lib/format';
import type { EventItem, TicketItem } from '../types';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { user, refreshNotificationsCount } = useAuth();
  const navigate = useNavigate();
  const { isSaved, toggleSaved } = useSavedEvents();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [catalogEvents, setCatalogEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [actionLoading, setActionLoading] = useState(false);
  const [ticketLoading, setTicketLoading] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [activeTicket, setActiveTicket] = useState<TicketItem | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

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
    setCopiedLink(false);
  }, [loadEvent]);

  useEffect(() => {
    apiRequest<{ events: EventItem[] }>('/api/events?limit=50&sort=upcoming')
      .then((res) => setCatalogEvents(res.events || []))
      .catch(() => setCatalogEvents([]));
  }, []);

  const handleRegister = async (joinWaitlist = false) => {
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
        body: JSON.stringify({ eventId: event.id, joinWaitlist }),
      });
      await loadEvent();
      await refreshNotificationsCount();
      setFeedback({
        type: 'success',
        message: joinWaitlist
          ? 'Added to waitlist. You will be promoted automatically with a QR ticket if a seat opens.'
          : 'Registration confirmed. Your digital QR ticket is ready.',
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
    const wasWaitlisted = event.myRegistration.status === 'WAITLISTED';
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
        message: wasWaitlisted
          ? 'You have left the event waitlist.'
          : 'Your registration has been cancelled.',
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

  const handleCopyLink = async () => {
    if (!event) return;
    const shareUrl = `${window.location.origin}/events/${event.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFeedback({
        type: 'error',
        message: 'Unable to copy event link automatically.',
      });
    }
  };

  const handleAddToCalendar = () => {
    if (!event) return;
    downloadEventIcs({
      id: event.id,
      title: event.title,
      description: event.description,
      venue: event.venue,
      startTime: event.startTime,
      endTime: event.endTime,
      organizerName:
        event.organizer.organizerProfile?.organizationName || event.organizer.fullName,
    });
  };

  const { prevEvent, nextEvent, relatedEvents } = useMemo(() => {
    if (!event) {
      return { prevEvent: null, nextEvent: null, relatedEvents: [] as EventItem[] };
    }
    const idx = catalogEvents.findIndex((item) => item.id === event.id);
    const prev = idx > 0 ? catalogEvents[idx - 1] : null;
    const next = idx >= 0 && idx < catalogEvents.length - 1 ? catalogEvents[idx + 1] : null;

    if (event.similarEvents && event.similarEvents.length > 0) {
      return { prevEvent: prev, nextEvent: next, relatedEvents: event.similarEvents };
    }

    const sameCategory = catalogEvents.filter(
      (item) => item.id !== event.id && item.categoryId === event.categoryId
    );
    const fallbackOthers = catalogEvents.filter(
      (item) => item.id !== event.id && item.categoryId !== event.categoryId
    );
    return {
      prevEvent: prev,
      nextEvent: next,
      relatedEvents: [...sameCategory, ...fallbackOthers].slice(0, 3),
    };
  }, [catalogEvents, event]);

  const now = new Date();
  const isRegistered = event?.myRegistration?.status === 'CONFIRMED';
  const isWaitlisted = event?.myRegistration?.status === 'WAITLISTED';
  const deadlinePassed = event ? new Date(event.registrationDeadline) < now : false;
  const eventStarted = event ? new Date(event.startTime) <= now : false;
  const isFull = event ? event.spotsRemaining <= 0 : false;
  const canJoinWaitlist = Boolean(
    isFull && event?.waitlistEnabled && !isRegistered && !isWaitlisted
  );
  const isCancelled = event?.eventStatus === 'CANCELLED';
  const saved = event ? isSaved(event.id) : false;
  const trackColor = event ? getTrackAccent(event.category.name) : '#0047ff';
  const fillPercent = event
    ? Math.min(100, Math.round((event.registrationCount / Math.max(1, event.capacity)) * 100))
    : 0;
  const countdown = event ? formatCountdown(event.startTime, event.endTime) : null;

  return (
    <div data-surface="paper" className="surface-section min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 raster-container py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <Link
            to="/events"
            className="inline-flex items-center gap-2 text-sm font-semibold surface-muted hover:text-[var(--surface-fg)]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Events</span>
          </Link>

          {prevEvent || nextEvent ? (
            <div className="flex items-center gap-2">
              {prevEvent ? (
                <Link
                  to={`/events/${prevEvent.id}`}
                  className="raster-btn-secondary px-3 py-1.5 text-xs"
                  title={prevEvent.title}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </Link>
              ) : null}
              {nextEvent ? (
                <Link
                  to={`/events/${nextEvent.id}`}
                  className="raster-btn-secondary px-3 py-1.5 text-xs"
                  title={nextEvent.title}
                >
                  <span>Next Event</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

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
          <div className="space-y-8">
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
                      <span className="font-semibold" style={{ color: trackColor }}>
                        {event.category.name}
                      </span>
                      <span className="surface-muted" aria-hidden="true">
                        /
                      </span>
                      <span className="surface-muted">{formatEventTypeLabel(event.eventType)}</span>
                      <span className="surface-muted" aria-hidden="true">
                        /
                      </span>
                      <span className="surface-muted">
                        {formatDeliveryModeLabel(event.deliveryMode)}
                      </span>
                      <span className="surface-muted" aria-hidden="true">
                        /
                      </span>
                      <span className="surface-muted">
                        {formatPriceLabel(event.isFree, event.priceInCents)}
                      </span>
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
                      {event.tags ? (
                        <p className="font-mono text-xs surface-muted pt-1">
                          Topics: {event.tags}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-6 pt-6 border-t border-[var(--surface-rule)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-mono text-xs surface-muted">Eligibility</p>
                        <p className="mt-1 font-medium">{event.eligibility}</p>
                        {event.department ? (
                          <p className="text-xs surface-muted mt-1">
                            Department: {event.department}
                          </p>
                        ) : null}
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
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-mono text-xs font-semibold surface-muted">
                      Schedule & Venue
                    </h2>
                    {countdown?.label ? (
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          countdown.phase === 'live'
                            ? 'text-[#007a4d] dark:text-[#7ee2a8]'
                            : 'surface-muted'
                        }`}
                      >
                        {countdown.label}
                      </span>
                    ) : null}
                  </div>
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
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-semibold font-mono tabular-nums">
                            {event.registrationCount} / {event.capacity} seats
                          </p>
                          <span className="font-mono text-xs surface-muted tabular-nums">
                            {fillPercent}% full
                          </span>
                        </div>
                        <div
                          className="mt-1.5 w-full h-1.5 bg-[var(--surface-rule-soft)] overflow-hidden"
                          role="progressbar"
                          aria-valuenow={fillPercent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label="Event seat capacity"
                        >
                          <div
                            className="h-full"
                            style={{
                              width: `${fillPercent}%`,
                              backgroundColor: isFull || fillPercent >= 90 ? '#ff3d00' : trackColor,
                            }}
                          />
                        </div>
                        <p className="mt-1.5 font-mono text-xs surface-muted tabular-nums">
                          Closes {formatDateTime(event.registrationDeadline)}
                          {event.waitlistCount && event.waitlistCount > 0
                            ? ` · ${event.waitlistCount} waitlisted`
                            : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {event.clashes && event.clashes.length > 0 && !isRegistered && !isWaitlisted ? (
                  <div className="border border-amber-500/70 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Schedule Clash Detected</span>
                    </div>
                    <p>
                      Overlaps with{' '}
                      <strong>{event.clashes.map((c) => c.title).join(', ')}</strong> (
                      {formatDateTime(event.clashes[0].startTime)}).
                    </p>
                  </div>
                ) : null}

                <div className="pt-4 border-t border-[var(--surface-rule)] space-y-3">
                  {user && user.role !== 'STUDENT' ? (
                    <div className="text-xs surface-muted bg-[#dce2ec] dark:bg-[#14171d] border border-[var(--surface-rule-soft)] p-3">
                      Signed in as <strong>{user.role}</strong>. Registration is enabled for
                      Student accounts.
                    </div>
                  ) : isRegistered ? (
                    <>
                      <div className="bg-[#e9ff32] border border-[#101010] p-3.5 text-sm text-[#101318]">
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
                  ) : isWaitlisted ? (
                    <>
                      <div className="border border-amber-500 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-sm">
                        <p className="font-bold">
                          Waitlisted{event.waitlistPosition ? ` (#${event.waitlistPosition})` : ''}
                        </p>
                        <p className="text-xs surface-muted mt-0.5">
                          Automatic promotion & QR pass issuance if a confirmed seat opens.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={handleCancelRegistration}
                        className="w-full raster-btn-secondary px-4 py-2 text-sm text-[#ff3d00] disabled:opacity-50"
                      >
                        {actionLoading ? 'Updating...' : 'Leave Waitlist'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        actionLoading ||
                        isCancelled ||
                        deadlinePassed ||
                        (isFull && !canJoinWaitlist) ||
                        event.eventStatus !== 'PUBLISHED'
                      }
                      onClick={() => handleRegister(canJoinWaitlist)}
                      className="w-full raster-btn-primary px-4 py-3 text-sm disabled:opacity-45"
                    >
                      {actionLoading
                        ? canJoinWaitlist
                          ? 'Joining Waitlist...'
                          : 'Reserving Seat...'
                        : isCancelled
                          ? 'Event Cancelled'
                          : event.eventStatus !== 'PUBLISHED'
                            ? 'Registration Unavailable'
                            : deadlinePassed
                              ? 'Registration Closed'
                              : canJoinWaitlist
                                ? user
                                  ? 'Join Waitlist'
                                  : 'Sign In to Join Waitlist'
                                : isFull
                                  ? 'Event Full'
                                  : user
                                    ? 'Register Now'
                                    : 'Sign In to Register'}
                    </button>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => toggleSaved(event.id)}
                      aria-pressed={saved}
                      className={`px-2.5 py-2 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 step-transition whitespace-nowrap ${
                        saved
                          ? 'border-[var(--surface-rule)] bg-[#dff044] text-[#101318]'
                          : 'border-[var(--surface-rule)] bg-[var(--surface-card)] text-[var(--surface-fg)] hover:bg-[#dce2ec] dark:hover:bg-[#252b36]'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                      <span>{saved ? 'Saved' : 'Save'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAddToCalendar}
                      className="raster-btn-secondary px-2.5 py-2 text-xs"
                      title="Download .ics calendar invite"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Calendar</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="raster-btn-secondary px-2.5 py-2 text-xs"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#007a4d] dark:text-[#7ee2a8]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </aside>
            </div>

            {relatedEvents.length > 0 ? (
              <section className="pt-8 border-t border-[var(--surface-rule)]">
                <div className="flex items-end justify-between gap-4 mb-6">
                  <div>
                    <p className="font-mono text-xs surface-muted">Explore More</p>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
                      More Campus Events
                    </h2>
                  </div>
                  <Link
                    to={`/events?categoryId=${event.categoryId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--surface-fg)] underline underline-offset-4 whitespace-nowrap"
                  >
                    <span>View {event.category.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {relatedEvents.map((rel) => (
                    <EventCard key={rel.id} event={rel} />
                  ))}
                </div>
              </section>
            ) : null}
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
