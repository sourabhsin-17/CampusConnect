import { ArrowLeft, Calendar, MapPin, QrCode, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { TicketModal } from '../components/tickets/TicketModal';
import { FeedbackBanner } from '../components/ui/FeedbackBanner';
import { PosterImage } from '../components/ui/PosterImage';
import { StatusText } from '../components/ui/StatusText';
import { useAuth } from '../context/AuthContext';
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
        message: 'Registration confirmed! Your digital QR ticket is now ready.',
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
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/90 to-sky-100/80 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events</span>
        </Link>

        {loading ? (
          <div className="bg-white/80 border border-slate-200/70 rounded-2xl h-96 animate-pulse" />
        ) : error || !event ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-8 text-center shadow-xs">
            <p className="text-base font-semibold text-slate-900">{error || 'Event not found'}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {error ? (
                <button
                  type="button"
                  onClick={loadEvent}
                  className="px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100"
                >
                  Try Again
                </button>
              ) : null}
              <Link
                to="/events"
                className="inline-block px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
              >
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

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Poster + Description + Announcements */}
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
                  <PosterImage
                    src={event.posterUrl}
                    alt={event.title}
                    aspectClassName="aspect-[16/9]"
                  />

                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className="font-semibold text-indigo-600">{event.category.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatEventTypeLabel(event.eventType)}</span>
                      <span aria-hidden="true">·</span>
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

                    <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-slate-900">
                      {event.title}
                    </h1>

                    <div className="mt-6 pt-6 border-t border-slate-100 space-y-3">
                      <h2 className="text-sm font-semibold text-slate-900">About</h2>
                      <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                        {event.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Eligibility</p>
                        <p className="text-slate-900 mt-1">{event.eligibility}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500">Organizer</p>
                        <p className="text-slate-900 mt-1 font-medium">
                          {event.organizer.organizerProfile?.organizationName ||
                            event.organizer.fullName}
                        </p>
                        {event.organizer.organizerProfile?.department ? (
                          <p className="text-xs text-slate-500">
                            {event.organizer.organizerProfile.department}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                {event.announcements && event.announcements.length > 0 ? (
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
                    <h2 className="text-sm font-semibold text-slate-900">Announcements</h2>
                    <div className="mt-4 divide-y divide-slate-100">
                      {event.announcements.map((ann) => (
                        <div key={ann.id} className="py-4 first:pt-0 last:pb-0">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-slate-900">{ann.title}</h3>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {formatDateTime(ann.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-slate-600">{ann.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Right Column: Registration Card */}
              <aside className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24 shadow-xs">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Details</h2>
                  <div className="mt-4 space-y-3 text-sm text-slate-700">
                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium text-slate-900 tabular-nums">
                          {formatDateTime(event.startTime)}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Ends {formatDateTime(event.endTime)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                      <p>{event.venue}</p>
                    </div>
                    <div className="flex items-start gap-3">
                      <Users className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium tabular-nums">
                          {event.registrationCount} / {event.capacity} seats
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Closes {formatDateTime(event.registrationDeadline)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-3">
                  {user && user.role !== 'STUDENT' ? (
                    <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                      Signed in as <strong>{user.role}</strong>. Event registration is available for
                      Student accounts.
                    </div>
                  ) : isRegistered ? (
                    <>
                      <div className="bg-teal-50/80 border border-teal-200/70 rounded-xl p-3.5 text-sm text-teal-900">
                        <p className="font-semibold">Registered</p>
                        <p className="text-xs text-teal-800 mt-0.5 font-mono">
                          Ticket: {event.myRegistration?.ticket?.ticketCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={ticketLoading}
                        onClick={openTicketModal}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{ticketLoading ? 'Loading Ticket...' : 'View QR Ticket'}</span>
                      </button>
                      {!eventStarted && event.myRegistration?.ticket?.status === 'VALID' ? (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={handleCancelRegistration}
                          className="w-full px-4 py-2 text-sm font-medium text-rose-600 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-50"
                        >
                          {actionLoading ? 'Updating...' : 'Cancel Registration'}
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={
                        actionLoading || isCancelled || deadlinePassed || isFull || event.eventStatus !== 'PUBLISHED'
                      }
                      onClick={handleRegister}
                      className="w-full px-4 py-3 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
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
