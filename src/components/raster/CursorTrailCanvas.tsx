import { useEffect, useRef } from 'react';

export function CursorTrailCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cells: Array<{ x: number; y: number; life: number; color: string }> = [];
    const grid = 14;
    const palette = ['#e9ff32', '#0047ff', '#ff3d00', '#101010'];
    let lastCellKey = '';
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = cells.length - 1; i >= 0; i--) {
        const cell = cells[i];
        cell.life -= 0.06;
        if (cell.life <= 0) {
          cells.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = cell.life * 0.48;
        ctx.fillStyle = cell.color;
        ctx.fillRect(cell.x, cell.y, grid - 2, grid - 2);
      }
      ctx.globalAlpha = 1;

      if (cells.length > 0) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      const gx = Math.floor(e.clientX / grid) * grid;
      const gy = Math.floor(e.clientY / grid) * grid;
      const key = `${gx},${gy}`;
      if (key === lastCellKey) return;
      lastCellKey = key;

      cells.push({
        x: gx,
        y: gy,
        life: 1,
        color: palette[cells.length % palette.length],
      });
      if (cells.length > 26) cells.shift();
      if (!rafId) rafId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      id="trail-canvas"
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 w-full h-full no-print"
    />
  );
}
