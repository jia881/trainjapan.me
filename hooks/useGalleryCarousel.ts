'use client';

import { useEffect, useRef, useState } from 'react';

interface UseGalleryCarouselOptions {
  imageCount: number;
  reduceMotion: boolean;
  intervalMs?: number;
  resetKey?: string | null;
}

export function useGalleryCarousel({
  imageCount,
  reduceMotion,
  intervalMs = 5000,
  resetKey,
}: UseGalleryCarouselOptions) {
  const [currentImage, setCurrentImage] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  }, [resetKey, imageCount]);

  useEffect(() => {
    if (imageCount <= 1 || reduceMotion || galleryPaused) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
      setCurrentImage((prev) => {
        const next = (prev + 1) % imageCount;
        if (scrollRef.current && scrollRef.current.clientWidth > 0) {
          scrollRef.current.scrollTo({
            left: next * scrollRef.current.clientWidth,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, intervalMs);
    return () => clearInterval(interval);
  }, [imageCount, reduceMotion, galleryPaused, intervalMs]);

  const handleScroll = () => {
    if (!scrollRef.current || scrollRef.current.clientWidth === 0) return;
    const index = Math.round(scrollRef.current.scrollLeft / scrollRef.current.clientWidth);
    if (index !== currentImage) setCurrentImage(index);
  };

  const scrollToImage = (index: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      left: index * scrollRef.current.clientWidth,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
    setCurrentImage(index);
  };

  const pauseHandlers = {
    onMouseEnter: () => setGalleryPaused(true),
    onMouseLeave: () => setGalleryPaused(false),
    onFocusCapture: () => setGalleryPaused(true),
    onBlurCapture: () => setGalleryPaused(false),
  };

  return {
    currentImage,
    setCurrentImage,
    scrollRef,
    handleScroll,
    scrollToImage,
    pauseHandlers,
  };
}
