import { Calendar } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../../lib/api';

interface PosterImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  aspectClassName?: string;
}

export function PosterImage({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-[4/3]',
}: PosterImageProps) {
  const resolvedSrc = resolveAssetUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`${aspectClassName} ${className} flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-indigo-50/70 to-slate-200 text-slate-500 p-4 text-center`}
      >
        <Calendar className="w-7 h-7 text-indigo-600/70 mb-2" />
        <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[200px]">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${aspectClassName} overflow-hidden bg-slate-100 ${className}`}>
      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
    </div>
  );
}

