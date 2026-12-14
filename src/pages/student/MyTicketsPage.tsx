import { QrCode } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { TicketModal } from '../../components/tickets/TicketModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusText } from '../../components/ui/StatusText';
import { apiRequest } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { TicketItem } from '../../types';

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<TicketItem | null>(null);

  useEffect(() => {
    apiRequest<TicketItem[]>('/api/tickets/my')
      .then(setTickets)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load tickets.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Digital Event Tickets" breadcrumb="Student Workspace / Tickets">
      {error ? (
        <div className="bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-700/60 p-5 text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 surface-card animate-pulse" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={QrCode}
          title="No digital tickets yet"
          description="Register for any approved campus event to automatically receive a scannable QR pass."
          action={
            <Link to="/events" className="raster-btn-primary px-4 py-2 text-sm">
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tickets.map((ticket) => (
            <div
              key={ticket.id}
              className="surface-card p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#0047ff] dark:text-[#dff044]">
                    {ticket.ticketCode}
                  </span>
                  <StatusText
                    variant={
                      ticket.status === 'VALID'
                        ? 'success'
                        : ticket.status === 'USED'
                          ? 'info'
                          : 'danger'
                    }
                    label={
                      ticket.status === 'VALID'
                        ? 'Valid Pass'
                        : ticket.status === 'USED'
                          ? 'Checked In'
                          : 'Cancelled'
                    }
                  />
                </div>

                <h3 className="mt-2.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {ticket.event?.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {ticket.event?.startTime ? formatDateTime(ticket.event.startTime) : ''}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {ticket.event?.venue}
                </p>

                {ticket.qrDataUrl ? (
                  <div className="mt-4 py-3 bg-[#f4f6fa] border border-[var(--surface-rule-soft)] flex justify-center">
                    <img
                      src={ticket.qrDataUrl}
                      alt={`QR pass ${ticket.ticketCode}`}
                      className="w-36 h-36 object-contain"
                    />
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setSelectedTicket(ticket)}
                className="mt-4 w-full raster-btn-primary py-2 px-4 text-sm"
              >
                Open Full Pass & Print
              </button>
            </div>
          ))}
        </div>
      )}

      <TicketModal
        ticket={selectedTicket}
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
      />
    </DashboardLayout>
  );
}
