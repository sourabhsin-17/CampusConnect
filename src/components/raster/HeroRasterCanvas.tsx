import { useEffect, useRef, useState } from 'react';
import { SITE_DATA } from '../../data/siteData';

interface HeroRasterCanvasProps {
  publishedEvents?: number;
  activeStudents?: number;
}

export function HeroRasterCanvas({
  publishedEvents = 6,
  activeStudents = 42,
}: HeroRasterCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let stepTick = 0;
    let lastStepTime = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(240, Math.floor(rect.width));
      height = Math.max(220, Math.floor(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    };

    const drawFrame = () => {
      if (!width || !height) return;

      // Background ink canvas
      ctx.fillStyle = '#101010';
      ctx.fillRect(0, 0, width, height);

      const cols = 16;
      const rows = 10;
      const cellW = width / cols;
      const cellH = height / rows;
      const pxX = pointerRef.current.x * cols;
      const pxY = pointerRef.current.y * rows;
      const trackColor = SITE_DATA.tracks[activeTrackIdx]?.accent || '#0047ff';

      // Draw crisp grid lines
      ctx.strokeStyle = 'rgba(243, 242, 237, 0.14)';
      ctx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        const x = Math.round(c * cellW) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        const y = Math.round(r * cellH) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Draw stepped raster blocks
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = c + 0.5 - pxX;
          const dy = r + 0.5 - pxY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const wave = Math.sin(c * 0.6 + stepTick * 0.45) + Math.cos(r * 0.75 - stepTick * 0.3);
          const energy = pointerRef.current.active
            ? Math.max(0, 1.35 - dist / 4.2) + wave * 0.25
            : 0.45 + wave * 0.42;

          const x = Math.round(c * cellW);
          const y = Math.round(r * cellH);
          const w = Math.ceil(cellW);
          const h = Math.ceil(cellH);

          if (energy > 1.05) {
            ctx.fillStyle = '#e9ff32';
            ctx.fillRect(x + 3, y + 3, Math.max(2, w - 6), Math.max(2, h - 6));
          } else if (energy > 0.72) {
            ctx.fillStyle = trackColor;
            ctx.fillRect(x + 4, y + 4, Math.max(2, w - 8), Math.max(2, h - 8));
          } else if (energy > 0.35) {
            ctx.fillStyle = 'rgba(243, 242, 237, 0.16)';
            const barH = Math.max(4, Math.round((h - 8) * 0.45));
            ctx.fillRect(x + 4, y + h - barH - 4, Math.max(2, w - 8), barH);
          } else if ((c + r) % 3 === 0) {
            ctx.fillStyle = 'rgba(243, 242, 237, 0.22)';
            ctx.fillRect(x + Math.floor(w / 2) - 1, y + Math.floor(h / 2) - 1, 2, 2);
          }
        }
      }

      // Stepped pointer crosshair
      if (pointerRef.current.active) {
        const snapC = Math.min(cols - 1, Math.max(0, Math.floor(pxX)));
        const snapR = Math.min(rows - 1, Math.max(0, Math.floor(pxY)));
        const sx = Math.round(snapC * cellW);
        const sy = Math.round(snapR * cellH);

        ctx.strokeStyle = '#e9ff32';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, sy + 1, Math.max(4, cellW - 2), Math.max(4, cellH - 2));
      }
    };

    const loop = (time: number) => {
      if (!reducedMotion && time - lastStepTime >= 260) {
        stepTick += 1;
        lastStepTime = time;
        drawFrame();
      }
      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    if (!reducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    const handleMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current = {
        x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
        y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
        active: true,
      };
      drawFrame();
    };

    const handleLeave = () => {
      pointerRef.current.active = false;
      drawFrame();
    };

    container.addEventListener('pointermove', handleMove);
    container.addEventListener('pointerleave', handleLeave);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', handleMove);
      container.removeEventListener('pointerleave', handleLeave);
    };
  }, [activeTrackIdx]);

  return (
    <div className="border border-[var(--surface-rule)] bg-[#101010] text-[#f3f2ed] flex flex-col">
      {/* Top interactive track selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/20 text-xs font-mono">
        <span className="tabular-nums text-[#e9ff32]">
          {String(publishedEvents).padStart(2, '0')} EVENTS / {String(activeStudents).padStart(2, '0')} STUDENTS
        </span>
        <div className="flex items-center gap-1">
          {SITE_DATA.tracks.map((track, idx) => (
            <button
              key={track.code}
              type="button"
              onClick={() => setActiveTrackIdx(idx)}
              className={`px-2 py-0.5 text-[11px] font-mono border step-transition ${
                activeTrackIdx === idx
                  ? 'border-[#e9ff32] bg-[#e9ff32] text-[#101010] font-semibold'
                  : 'border-white/25 text-[#f3f2ed] hover:border-white'
              }`}
              title={track.label}
            >
              {track.code}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive ResizeObserver Canvas */}
      <div ref={containerRef} className="relative w-full aspect-[16/10] cursor-crosshair">
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Bottom track legend */}
      <div className="px-4 py-2.5 border-t border-white/20 flex items-center justify-between gap-4 text-xs">
        <span className="font-medium truncate">
          {SITE_DATA.tracks[activeTrackIdx]?.label}
        </span>
        <span className="font-mono text-[11px] text-[#a8a69e] shrink-0">
          Pointer reactive matrix
        </span>
      </div>
    </div>
  );
}
