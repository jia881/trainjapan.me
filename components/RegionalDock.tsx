"use client";

import React, { useState } from 'react';
import { useMap } from 'react-map-gl/mapbox';
import { motion, useReducedMotion } from 'framer-motion';
import { useMessages } from '@/hooks/useLocale';

const REGIONS = [
  { key: 'all', center: [137.8, 37.5] as [number, number], zoom: 5.2 },
  { key: 'kanto', center: [139.75, 35.68] as [number, number], zoom: 9.0 },
  { key: 'kansai', center: [135.50, 34.80] as [number, number], zoom: 8.8 },
  { key: 'hokuriku', center: [136.8, 36.6] as [number, number], zoom: 7.8 },
  { key: 'tohoku', center: [140.8, 39.5] as [number, number], zoom: 6.8 },
  { key: 'shikoku', center: [133.55, 33.75] as [number, number], zoom: 7.8 },
  { key: 'kyushu', center: [130.6, 32.8] as [number, number], zoom: 7.4 },
  { key: 'hokkaido', center: [142.5, 43.5] as [number, number], zoom: 6.6 },
  { key: 'okinawa', center: [127.69, 26.21] as [number, number], zoom: 12.2 },
] as const;

type RegionKey = (typeof REGIONS)[number]['key'];

export default function RegionalDock() {
  const { 'main-map': map } = useMap();
  const [activeRegion, setActiveRegion] = useState<RegionKey>('all');
  const reduceMotion = useReducedMotion();
  const t = useMessages();

  const handleFlyToRegion = (key: RegionKey, center: [number, number], zoom: number) => {
    setActiveRegion(key);
    map?.flyTo({ center, zoom, duration: reduceMotion ? 0 : 1800, essential: true });
  };

  return (
    <nav
      aria-label={t.regions.navAria}
      className="fixed bottom-11 sm:bottom-5 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-30 glass-clear rounded-full p-1 h-12 flex items-center overflow-x-auto hide-scrollbar"
    >
      <div className="flex items-center gap-0.5 h-full w-max mx-auto">
        {REGIONS.map((r) => {
          const isActive = activeRegion === r.key;
          const label = t.regions[r.key];
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => handleFlyToRegion(r.key, r.center, r.zoom)}
              aria-pressed={isActive}
              className={`tactile-btn relative h-full px-3 sm:px-3.5 rounded-full text-[12.5px] sm:text-[13px] font-medium shrink-0 cursor-pointer transition-colors ${
                isActive ? 'text-white' : 'text-ink-2 hover:text-ink hover:bg-white/45'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="region-pill"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }
                  }
                  className="absolute inset-0 rounded-full glass-lens-ink"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
