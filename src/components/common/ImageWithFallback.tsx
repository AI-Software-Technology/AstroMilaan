import React, { useState, useEffect } from 'react';
import { resolveAssetUrl } from '../../data/mockData';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
  fallbackCategory?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt,
  fallbackTitle,
  fallbackCategory,
  className = '',
  ...props
}) => {
  const normalizedSrc = resolveAssetUrl(src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [normalizedSrc]);

  const isCompact = /\b(w-8|w-9|w-10|w-12|w-14|w-16|w-20|h-8|h-9|h-10|h-12|h-14|h-16|h-20|rounded-full)\b/.test(className);
  const labelText = alt || fallbackTitle || 'Platform image';

  if (hasError || !normalizedSrc) {
    if (isCompact) {
      const initials = (fallbackTitle || alt || 'P')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(w => w.charAt(0).toUpperCase())
        .join('');
      return (
        <div
          className={`bg-gradient-to-br from-neutral-200 to-neutral-300 text-neutral-700 flex items-center justify-center font-semibold text-xs select-none overflow-hidden ${className}`}
          role="img"
          aria-label={labelText}
          title={labelText}
        >
          <span>{initials || '•'}</span>
        </div>
      );
    }

    return (
      <div 
        className={`bg-gradient-to-br from-neutral-100 to-neutral-200 flex flex-col items-center justify-center p-4 text-center select-none overflow-hidden ${className}`}
        role="img"
        aria-label={labelText}
      >
        <div className="w-10 h-10 rounded-full bg-white/80 border border-neutral-300/60 flex items-center justify-center text-neutral-600 mb-2 shadow-xs shrink-0">
          <svg className="w-5 h-5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        {fallbackCategory && (
          <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 mb-0.5">
            {fallbackCategory}
          </span>
        )}
        <span className="text-xs font-semibold text-neutral-800 line-clamp-1 max-w-[85%]">
          {fallbackTitle || alt || 'Image Preview'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={normalizedSrc}
      alt={labelText}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className={className}
      {...props}
    />
  );
};

