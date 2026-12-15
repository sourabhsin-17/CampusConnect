import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export function RouteWipeCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const location = useLocation();
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathRef.current === location.pathname) return;
    prevPathRef.current = location.pathname;

    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = 12;
    const rows = 7;
    const cellW = Math.ceil(w / cols);
    const cellH = Math.ceil(h / rows);
    const isDark = document.documentElement.classList.contains('dark');
    const duration = 280;
    const startTime = performance.now();
    let rafId = 0;

    const buildGradient = () => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      if (isDark) {
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.38, '#1e3a8a');
        grad.addColorStop(0.72, '#4c1d95');
        grad.addColorStop(1, '#065f46');
      } else {
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(0.35, '#0047ff');
        grad.addColorStop(0.7, '#5e24cc');
        grad.addColorStop(1, '#007a4d');
      }
      return grad;
    };

    const gradient = buildGradient();

    const render = (time: number) => {
      const progress = Math.min(1, (time - startTime) / duration);
      ctx.clearRect(0, 0, w, h);

      if (progress < 1) {
        const waveCenter = progress * (cols + rows + 2);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const diag = c + r;
            const dist = Math.abs(diag - waveCenter);
            if (dist < 4.5) {
              const fade = (1 - dist / 4.5) * (1 - progress * 0.45);
              ctx.globalAlpha = Math.max(0, Math.min(0.42, fade * 0.42));
              ctx.fillStyle = gradient;
              ctx.fillRect(c * cellW, r * cellH, cellW + 1, cellH + 1);
            }
          }
        }
        ctx.globalAlpha = 1;
        rafId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);
    };
  }, [location.pathname]);

  return (
    <canvas
      id="wipe-canvas"
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] w-full h-full no-print"
    />
  );
}
