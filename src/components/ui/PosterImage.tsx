import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../../lib/api';
import { GenerativePosterSvg } from '../raster/GenerativePosterSvg';

interface PosterImageProps {
  src?: string | null;
  alt: string;
  category?: string;
  className?: string;
  aspectClassName?: string;
}

export function PosterImage({
  src,
  alt,
  category,
  className = '',
  aspectClassName = 'aspect-[16/10]',
}: PosterImageProps) {
  const isBundledPlaceholder = !src || src.startsWith('/src/assets/images/');
  const resolvedSrc = !isBundledPlaceholder ? resolveAssetUrl(src) : '';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (isBundledPlaceholder || !resolvedSrc || failed) {
    return (
      <GenerativePosterSvg
        title={alt}
        category={category}
        aspectClassName={aspectClassName}
        className={className}
      />
    );
  }

  return (
    <div
      className={`${aspectClassName} overflow-hidden border-b border-[var(--surface-rule)] bg-[#101010] ${className}`}
    >
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover step-transition group-hover:scale-[1.03]"
      />
    </div>
  );
}
