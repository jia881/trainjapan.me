'use client';

import { useState, type ReactNode } from 'react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  loading?: 'eager' | 'lazy';
  decoding?: 'async' | 'sync' | 'auto';
  fetchPriority?: 'high' | 'low' | 'auto';
  fallback: ReactNode;
}

const WEBP_ELIGIBLE_RE = /^(\/photo|\/images\/attractions)\/([^/?#]+)\.jpe?g$/i;

function getResponsiveWebpSrcSet(src: string): string | null {
  const m = WEBP_ELIGIBLE_RE.exec(src);
  if (!m) return null;
  const [, dir, stem] = m;
  return `${dir}/_webp/${stem}_640.webp 640w, ${dir}/_webp/${stem}_1280.webp 1280w`;
}

/**
 * Renders a pre-optimized static asset from `/public`, transparently serving
 * responsive WebP variants (`640w` / `1280w`) for route & attraction galleries
 * with automatic fallback to the original JPEG or custom placeholder on error.
 */
export default function SafeImage({
  src,
  alt,
  className,
  sizes = '(max-width: 640px) 100vw, 480px',
  loading = 'eager',
  decoding = 'async',
  fetchPriority,
  fallback,
}: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return <>{fallback}</>;
  }

  const webpSrcSet = getResponsiveWebpSrcSet(src);
  const imgEl = (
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

  if (!webpSrcSet) return imgEl;

  return (
    <picture className="contents">
      <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
      {imgEl}
    </picture>
  );
}
