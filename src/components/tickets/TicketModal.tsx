import { Download, Printer } from 'lucide-react';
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

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Digital Event Ticket"
      subtitle="Present this QR pass at the event check-in desk"
      maxWidthClass="max-w-lg"
    >
      <div className="border border-[#101010] bg-white">
        <div className="bg-[#101010] text-[#f3f2ed] px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[#e9ff32]">CampusConnect Pass</p>
            <h3 className="font-display text-lg font-bold mt-0.5">{ticket.event?.title}</h3>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#a8a69e] shrink-0">
            {ticket.ticketCode}
          </span>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-col items-center justify-center py-3 bg-[#f3f2ed] border border-[#101010]">
            {ticket.qrDataUrl ? (
              <img
                src={ticket.qrDataUrl}
                alt={`QR Ticket ${ticket.ticketCode}`}
                className="w-44 h-44 object-contain"
              />
            ) : (
              <div className="w-44 h-44 flex items-center justify-center text-xs text-[#52514b]">
                QR unavailable
              </div>
            )}
            <p className="mt-2 font-mono text-sm font-semibold tracking-wider text-[#101010]">
              {ticket.ticketCode}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-mono text-[#52514b]">Attendee</p>
              <p className="font-semibold text-[#101010] mt-0.5">{ticket.student?.fullName}</p>
              {ticket.student?.studentProfile?.universityId ? (
                <p className="font-mono text-[#52514b] mt-0.5">
                  {ticket.student.studentProfile.universityId}
                </p>
              ) : null}
            </div>
            <div>
              <p className="font-mono text-[#52514b]">Ticket Status</p>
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
              <p className="font-mono text-[#52514b]">Date & Time</p>
              <p className="font-medium text-[#101010] mt-0.5 font-mono tabular-nums">
                {ticket.event?.startTime ? formatDateTime(ticket.event.startTime) : ''}
              </p>
            </div>
            <div>
              <p className="font-mono text-[#52514b]">Venue</p>
              <p className="font-medium text-[#101010] mt-0.5">{ticket.event?.venue}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#101010]/20">
            <p className="font-mono text-xs text-[#52514b] mb-2">Interactive Canvas Badge</p>
            <BadgeCanvas
              attendeeName={ticket.student?.fullName || 'Campus Attendee'}
              eventTitle={ticket.event?.title || 'CampusConnect Event'}
              ticketCode={ticket.ticketCode}
              venue={ticket.event?.venue || 'Campus Venue'}
            />
          </div>

          <div className="pt-4 border-t border-[#101010]/20 flex items-center gap-3 no-print">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="flex-1 raster-btn-primary px-4 py-2 text-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download QR</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 raster-btn-secondary px-4 py-2 text-sm"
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
