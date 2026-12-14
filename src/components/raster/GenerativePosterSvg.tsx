import { getTrackAccent, SITE_DATA } from '../../data/siteData';
import { BitmapGlyphText } from './BitmapGlyphText';

interface GenerativePosterSvgProps {
  title: string;
  category?: string;
  code?: string;
  aspectClassName?: string;
  className?: string;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function GenerativePosterSvg({
  title,
  category,
  code,
  aspectClassName = 'aspect-[16/10]',
  className = '',
}: GenerativePosterSvgProps) {
  const seed = hashSeed(`${title}-${category || ''}`);
  const accent = getTrackAccent(category || title);
  const patternMode = seed % 3;
  const cols = 12;
  const rows = 7;

  const monogram =
    code ||
    title
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() ||
    'CC';

  const bgPalette =
    patternMode === 0
      ? { bg: '#14171d', fg: '#ebeef4', sub: 'rgba(235,238,244,0.16)', block: '#dff044' }
      : patternMode === 1
        ? { bg: '#dce2ec', fg: '#101318', sub: 'rgba(16,19,24,0.14)', block: accent }
        : { bg: '#dff044', fg: '#101318', sub: 'rgba(16,19,24,0.16)', block: '#14171d' };

  const activeCells: Array<{ c: number; r: number; fill: string }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = (seed + c * 37 + r * 73 + c * r * 19) % 17;
      if (patternMode === 0 && (n < 4 || (c === r && c < 6))) {
        activeCells.push({ c, r, fill: n % 2 === 0 ? accent : bgPalette.block });
      } else if (patternMode === 1 && (n < 3 || (c + r) % 4 === 0)) {
        activeCells.push({ c, r, fill: n === 0 ? '#101010' : accent });
      } else if (patternMode === 2 && (n < 4 || r === (seed + c) % rows)) {
        activeCells.push({ c, r, fill: n % 2 === 0 ? accent : '#101010' });
      }
    }
  }

  return (
    <div
      className={`${aspectClassName} ${className} relative overflow-hidden border-b border-[var(--surface-rule)] select-none`}
      style={{ backgroundColor: bgPalette.bg, color: bgPalette.fg }}
    >
      <svg
        viewBox={`0 0 ${cols * 20} ${rows * 20}`}
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Grid lines */}
        {Array.from({ length: cols - 1 }).map((_, idx) => (
          <line
            key={`vc-${idx}`}
            x1={(idx + 1) * 20}
            y1={0}
            x2={(idx + 1) * 20}
            y2={rows * 20}
            stroke={bgPalette.sub}
            strokeWidth={1}
          />
        ))}
        {Array.from({ length: rows - 1 }).map((_, idx) => (
          <line
            key={`hr-${idx}`}
            x1={0}
            y1={(idx + 1) * 20}
            x2={cols * 20}
            y2={(idx + 1) * 20}
            stroke={bgPalette.sub}
            strokeWidth={1}
          />
        ))}

        {/* Procedural raster blocks */}
        {activeCells.map((cell) => (
          <rect
            key={`${cell.c}-${cell.r}`}
            x={cell.c * 20 + 2}
            y={cell.r * 20 + 2}
            width={16}
            height={16}
            fill={cell.fill}
          />
        ))}
      </svg>

      {/* Crisp corner bitmap monogram + track bar */}
      <div className="absolute inset-0 p-3 flex flex-col justify-between pointer-events-none">
        <div className="flex items-start justify-between gap-2">
          <div
            className="px-2 py-1 border border-current font-mono text-[10px] font-semibold tracking-wider"
            style={{ backgroundColor: bgPalette.bg, color: bgPalette.fg }}
          >
            {SITE_DATA.tracks[seed % SITE_DATA.tracks.length].code}
          </div>
          <div
            className="w-3 h-3 border border-current"
            style={{ backgroundColor: accent }}
          />
        </div>

        <div className="flex items-end justify-between gap-2">
          <div
            className="p-1.5 border border-current"
            style={{ backgroundColor: bgPalette.bg, color: bgPalette.fg }}
          >
            <BitmapGlyphText text={monogram.slice(0, 3)} pixelSize={3} gap={1} />
          </div>
          <span
            className="px-1.5 py-0.5 font-mono text-[10px] tabular-nums border border-current"
            style={{ backgroundColor: bgPalette.bg, color: bgPalette.fg }}
          >
            #{String((seed % 89) + 10)}
          </span>
        </div>
      </div>
    </div>
  );
}
