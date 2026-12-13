import { SITE_DATA } from '../../data/siteData';

interface BitmapGlyphTextProps {
  text: string;
  pixelSize?: number;
  gap?: number;
  className?: string;
  label?: string;
}

export function BitmapGlyphText({
  text,
  pixelSize = 6,
  gap = 1,
  className = '',
  label,
}: BitmapGlyphTextProps) {
  const chars = text.toUpperCase().split('');
  const glyphWidth = 5;
  const glyphHeight = 7;
  const charAdvance = glyphWidth + gap;
  const totalCols = Math.max(1, chars.length * charAdvance - gap);
  const width = totalCols * pixelSize;
  const height = glyphHeight * pixelSize;

  return (
    <svg
      viewBox={`0 0 ${totalCols} ${glyphHeight}`}
      width={width}
      height={height}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`block shrink-0 ${className}`}
    >
      {chars.map((char, charIdx) => {
        const matrix = SITE_DATA.glyphs[char] || SITE_DATA.glyphs[' '];
        const xOffset = charIdx * charAdvance;
        return matrix.map((row, rowIdx) =>
          row.split('').map((cell, colIdx) =>
            cell === '1' ? (
              <rect
                key={`${charIdx}-${rowIdx}-${colIdx}`}
                x={xOffset + colIdx}
                y={rowIdx}
                width={1}
                height={1}
                fill="currentColor"
              />
            ) : null
          )
        );
      })}
    </svg>
  );
}
