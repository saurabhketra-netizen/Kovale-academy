import { useState } from 'react';
import { isSafeHttpOrAssetUrl } from '../lib/format.ts';

interface MediaCoverProps {
  src?: string;
  alt: string;
  title: string;
  category?: string;
  aspectClass?: string;
  className?: string;
}

export function MediaCover({
  src,
  alt,
  title,
  category,
  aspectClass = 'aspect-[4/3]',
  className = '',
}: MediaCoverProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = isSafeHttpOrAssetUrl(src) && !failed ? src : '';

  if (validSrc) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${aspectClass} ${className}`}>
        <img
          src={validSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-slate-900 text-white flex flex-col justify-between p-6 ${aspectClass} ${className}`}
      role="img"
      aria-label={alt}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 400 300"
        fill="none"
      >
        <defs>
          <pattern id="kovale-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="url(#kovale-grid)" />
        <circle cx="340" cy="60" r="90" stroke="#93C5FD" strokeWidth="0.8" />
        <circle cx="340" cy="60" r="56" stroke="#93C5FD" strokeWidth="0.5" />
      </svg>
      <div className="relative z-10 text-xs tracking-wide text-slate-300">
        {category || 'Curriculum'}
      </div>
      <div className="relative z-10 font-display text-lg leading-snug text-white line-clamp-3">
        {title}
      </div>
    </div>
  );
}
