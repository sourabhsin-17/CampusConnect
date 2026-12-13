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
    let step = 0;
    const totalSteps = 6;
    let rafId = 0;
    let lastTime = 0;

    const render = (time: number) => {
      if (time - lastTime >= 36) {
        lastTime = time;
        ctx.clearRect(0, 0, w, h);

        if (step < totalSteps) {
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const threshold = ((c + r) % 4) + step;
              if (threshold >= 2 && threshold <= 4) {
                ctx.fillStyle = (c + r) % 2 === 0 ? '#101010' : '#e9ff32';
                ctx.fillRect(c * cellW, r * cellH, cellW, cellH);
              }
            }
          }
          step += 1;
        } else {
          ctx.clearRect(0, 0, w, h);
          return;
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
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
