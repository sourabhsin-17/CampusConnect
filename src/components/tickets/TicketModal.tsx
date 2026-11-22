import { Download, Printer } from 'lucide-react';
import { formatDateTime } from '../../lib/format';
import type { TicketItem } from '../../types';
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
      maxWidthClass="max-w-md"
    >
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="bg-indigo-700 text-white px-5 py-4">
          <p className="text-xs text-indigo-100 font-medium">CampusConnect Pass</p>
          <h3 className="text-lg font-semibold mt-0.5">{ticket.event?.title}</h3>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-col items-center justify-center py-3 bg-slate-50 rounded-lg border border-slate-200">
            {ticket.qrDataUrl ? (
              <img
                src={ticket.qrDataUrl}
                alt={`QR Ticket ${ticket.ticketCode}`}
                className="w-48 h-48 object-contain"
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-500">
                QR unavailable
              </div>
            )}
            <p className="mt-2 font-mono text-sm font-semibold tracking-wider text-slate-900">
              {ticket.ticketCode}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-500">Attendee</p>
              <p className="font-medium text-slate-900 mt-0.5">{ticket.student?.fullName}</p>
              {ticket.student?.studentProfile?.universityId ? (
                <p className="font-mono text-slate-500 mt-0.5">
                  {ticket.student.studentProfile.universityId}
                </p>
              ) : null}
            </div>
            <div>
              <p className="text-slate-500">Ticket Status</p>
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
              <p className="text-slate-500">Date & Time</p>
              <p className="font-medium text-slate-900 mt-0.5 tabular-nums">
                {ticket.event?.startTime ? formatDateTime(ticket.event.startTime) : ''}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Venue</p>
              <p className="font-medium text-slate-900 mt-0.5">{ticket.event?.venue}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center gap-3 no-print">
            <button
              type="button"
              onClick={handleDownloadQr}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download QR</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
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
