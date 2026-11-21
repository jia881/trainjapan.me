'use client';

import { useState, type ReactNode } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  fallback: ReactNode;
}

/**
 * Renders a pre-optimized static asset from `/public` and falls back cleanly without
 * showing a broken-image frame if a file fails to load or goes offline.
 */
export default function SafeImage({
  src,
  alt,
  className,
  loading = 'eager',
  decoding = 'async',
  fetchPriority,
  fallback,
}: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return <>{fallback}</>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- local static pre-compressed gallery assets with stateful fallback
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
