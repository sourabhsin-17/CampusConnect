import { Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SITE_DATA } from '../../data/siteData';

interface BadgeCanvasProps {
  attendeeName?: string;
  eventTitle?: string;
  ticketCode?: string;
  venue?: string;
}

export function BadgeCanvas({
  attendeeName = 'Alex Rivera',
  eventTitle = 'Tech Fest · Bosscoder',
  ticketCode = 'CC-2026-TECH27',
  venue = 'Main Auditorium',
}: BadgeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nameInput, setNameInput] = useState(attendeeName);
  const [trackIdx, setTrackIdx] = useState(0);

  useEffect(() => {
    setNameInput(attendeeName);
  }, [attendeeName]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawBadge = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.floor(rect.width));
      const height = Math.round(width * 0.58);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const accent = SITE_DATA.tracks[trackIdx]?.accent || '#0047ff';
      const trackCode = SITE_DATA.tracks[trackIdx]?.code || 'TRK-01';

      // Soft slate-paper background
      ctx.fillStyle = '#e4e9f1';
      ctx.fillRect(0, 0, width, height);

      // Ink outer frame
      ctx.strokeStyle = '#14171d';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, width - 2, height - 2);

      // Left sodium vertical strip
      const stripW = Math.round(width * 0.14);
      ctx.fillStyle = '#dff044';
      ctx.fillRect(2, 2, stripW, height - 4);
      ctx.fillStyle = '#14171d';
      ctx.fillRect(stripW + 2, 0, 2, height);

      // Decorative pixel matrix in left strip
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 3; c++) {
          if ((r + c + trackIdx) % 2 === 0) {
            ctx.fillStyle = r % 3 === 0 ? accent : '#101010';
            ctx.fillRect(10 + c * 9, 14 + r * 14, 7, 7);
          }
        }
      }

      const contentX = stripW + 18;
      // Top track accent bar
      ctx.fillStyle = accent;
      ctx.fillRect(contentX, 14, width - contentX - 16, 6);

      // Header text
      ctx.fillStyle = '#101010';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(`CAMPUSCONNECT · ${trackCode}`, contentX, 38);

      // Attendee name
      ctx.font = '800 22px "Inter Tight", sans-serif';
      const displayName = (nameInput || 'CAMPUS ATTENDEE').slice(0, 24);
      ctx.fillText(displayName, contentX, 74);

      // Event title
      ctx.fillStyle = '#3a3934';
      ctx.font = '600 13px "Inter Tight", sans-serif';
      ctx.fillText(eventTitle.slice(0, 38), contentX, 98);

      // Divider rule
      ctx.fillStyle = '#101010';
      ctx.fillRect(contentX, height - 46, width - contentX - 16, 1);

      // Bottom metadata
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(ticketCode, contentX, height - 22);
      ctx.fillText(venue.slice(0, 20), width - 140, height - 22);
    };

    const observer = new ResizeObserver(drawBadge);
    observer.observe(container);
    drawBadge();

    return () => observer.disconnect();
  }, [nameInput, trackIdx, eventTitle, ticketCode, venue]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `CampusPass-${ticketCode}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="space-y-3">
      <div ref={containerRef} className="w-full">
        <canvas ref={canvasRef} className="block w-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center no-print">
        <input
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          aria-label="Badge holder name"
          placeholder="Your name on pass"
          className="sm:col-span-6 raster-input px-3 py-2 text-xs font-medium"
        />
        <div className="sm:col-span-3 flex items-center gap-1">
          {SITE_DATA.tracks.map((track, idx) => (
            <button
              key={track.code}
              type="button"
              onClick={() => setTrackIdx(idx)}
              aria-label={`Select ${track.label} track color`}
              className={`w-7 h-7 border step-transition ${
                trackIdx === idx ? 'border-[#101010] ring-2 ring-[#101010]' : 'border-[#101010]/30'
              }`}
              style={{ backgroundColor: track.accent }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="sm:col-span-3 raster-btn-secondary px-3 py-2 text-xs"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Save Badge</span>
        </button>
      </div>
    </div>
  );
}
