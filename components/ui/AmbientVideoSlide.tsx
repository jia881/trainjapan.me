'use client';

import { useEffect, useRef, useState } from 'react';
import SafeImage from '@/components/SafeImage';

interface AmbientVideoSlideProps {
  src: string;
  poster: string;
  alt: string;
  /** True when this slide is currently visible in the carousel */
  active: boolean;
  /** User toggle for live motion (false falls back to static photo) */
  enabled: boolean;
  /** Honors OS prefers-reduced-motion */
  reduceMotion: boolean;
  fallback: React.ReactNode;
}

/**
 * Seamless ambient live-photo slide for route & attraction cover galleries.
 * Renders the static poster immediately (zero flash), fades in the muted
 * looping video once decoded, and auto-pauses when scrolled off-slide.
 */
export default function AmbientVideoSlide({
  src,
  poster,
  alt,
  active,
  enabled,
  reduceMotion,
  fallback,
}: AmbientVideoSlideProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const shouldRenderVideo = enabled && !reduceMotion && !failed;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !shouldRenderVideo) return;
    if (active) {
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Ignore autoplay restriction errors; poster remains visible
        });
      }
    } else {
      el.pause();
    }
  }, [active, shouldRenderVideo, src]);

  return (
    <div className="relative w-full h-full shrink-0 snap-center overflow-hidden">
      <SafeImage
        src={poster}
        alt={alt}
        loading="eager"
        fetchPriority="high"
        className="w-full h-full object-cover"
        fallback={fallback}
      />
      {shouldRenderVideo && (
        <video
          key={src}
          ref={videoRef}
          src={src}
          poster={poster}
          muted
          loop
          playsInline
          autoPlay={active}
          preload="metadata"
          aria-hidden="true"
          onCanPlay={() => setReady(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-500 ${
            ready ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
