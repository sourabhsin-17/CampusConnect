import { CalendarPlus, Download, Printer } from 'lucide-react';
import { downloadEventIcs } from '../../lib/calendar';
import { formatDateTime } from '../../lib/format';
import type { TicketItem } from '../../types';
import { BadgeCanvas } from '../raster/BadgeCanvas';
import { Modal } from '../ui/Modal';
import { StatusText } from '../ui/StatusText';

export function TicketModal({
  ticket,
  open,
  onClose,
}: {
  ticket: TicketItem | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!ticket) return null;

  const handleDownloadQr = () => {
    if (!ticket.qrDataUrl) return;
    const link = document.createElement('a');
    link.href = ticket.qrDataUrl;
    link.download = `CampusConnect-Ticket-${ticket.ticketCode}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAddToCalendar = () => {
    if (!ticket.event) return;
    downloadEventIcs({
      id: ticket.event.id,
      title: ticket.event.title,
      description: `Ticket Code: ${ticket.ticketCode}`,
      venue: ticket.event.venue,
      startTime: ticket.event.startTime,
      endTime: ticket.event.endTime,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Digital Event Ticket"
      subtitle="Present this QR pass at the event check-in desk"
      maxWidthClass="max-w-lg"
    >
      <div className="border border-[#14171d] dark:border-white/25 bg-[#eef2f8] dark:bg-[#14171d] text-[#101318] dark:text-[#ebeef4]">
        <div className="bg-[#14171d] text-[#ebeef4] px-5 py-4 flex items-center justify-between gap-4 border-b border-white/15">
          <div>
            <p className="font-mono text-xs text-[#dff044]">CampusConnect Pass</p>
            <h3 className="font-display text-lg font-bold mt-0.5">{ticket.event?.title}</h3>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#a4acb9] shrink-0">
            {ticket.ticketCode}
          </span>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-col items-center justify-center py-3 bg-[#dce2ec] dark:bg-[#1b2029] border border-[#14171d] dark:border-white/20">
            {ticket.qrDataUrl ? (
              <img
                src={ticket.qrDataUrl}
                alt={`QR Ticket ${ticket.ticketCode}`}
                className="w-44 h-44 object-contain bg-white p-1"
              />
            ) : (
              <div className="w-44 h-44 flex items-center justify-center text-xs text-[#424a57] dark:text-[#a4acb9]">
                QR unavailable
              </div>
            )}
            <p className="mt-2 font-mono text-sm font-semibold tracking-wider">
              {ticket.ticketCode}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-mono text-[#424a57] dark:text-[#a4acb9]">Attendee</p>
              <p className="font-semibold mt-0.5">{ticket.student?.fullName}</p>
              {ticket.student?.studentProfile?.universityId ? (
                <p className="font-mono text-[#424a57] dark:text-[#a4acb9] mt-0.5">
                  {ticket.student.studentProfile.universityId}
                </p>
              ) : null}
            </div>
            <div>
              <p className="font-mono text-[#424a57] dark:text-[#a4acb9]">Ticket Status</p>
              <div className="mt-1">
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
            </div>
            <div>
              <p className="font-mono text-[#424a57] dark:text-[#a4acb9]">Date & Time</p>
              <p className="font-medium mt-0.5 font-mono tabular-nums">
                {ticket.event?.startTime ? formatDateTime(ticket.event.startTime) : ''}
              </p>
            </div>
            <div>
              <p className="font-mono text-[#424a57] dark:text-[#a4acb9]">Venue</p>
              <p className="font-medium mt-0.5">{ticket.event?.venue}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--surface-rule-soft)]">
            <p className="font-mono text-xs text-[#424a57] dark:text-[#a4acb9] mb-2">
              Interactive Canvas Badge
            </p>
            <BadgeCanvas
              attendeeName={ticket.student?.fullName || 'Campus Attendee'}
              eventTitle={ticket.event?.title || 'CampusConnect Event'}
              ticketCode={ticket.ticketCode}
              venue={ticket.event?.venue || 'Campus Venue'}
            />
          </div>

          <div className="pt-4 border-t border-[var(--surface-rule-soft)] grid grid-cols-1 sm:grid-cols-3 gap-2.5 no-print">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="raster-btn-primary px-3 py-2 text-xs sm:text-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download QR</span>
            </button>
            {ticket.event ? (
              <button
                type="button"
                onClick={handleAddToCalendar}
                className="raster-btn-secondary px-3 py-2 text-xs sm:text-sm"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Calendar</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={handlePrint}
              className="raster-btn-secondary px-3 py-2 text-xs sm:text-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Pass</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
