"use client";

import React, { useState } from 'react';
import { useMap } from 'react-map-gl/mapbox';
import { motion, useReducedMotion } from 'framer-motion';

const REGIONS = [
  { name: '全国', en: 'All', center: [137.8, 37.5] as [number, number], zoom: 5.2 },
  { name: '关东', en: 'Kanto', center: [139.75, 35.68] as [number, number], zoom: 9.0 },
  { name: '关西', en: 'Kansai', center: [135.50, 34.80] as [number, number], zoom: 8.8 },
  { name: '北陆', en: 'Hokuriku', center: [136.8, 36.6] as [number, number], zoom: 7.8 },
  { name: '东北', en: 'Tohoku', center: [140.8, 39.5] as [number, number], zoom: 6.8 },
  { name: '四国', en: 'Shikoku', center: [133.55, 33.75] as [number, number], zoom: 7.8 },
  { name: '九州', en: 'Kyushu', center: [130.6, 32.8] as [number, number], zoom: 7.4 },
  { name: '北海道', en: 'Hokkaido', center: [142.5, 43.5] as [number, number], zoom: 6.6 },
  { name: '冲绳', en: 'Okinawa', center: [127.69, 26.21] as [number, number], zoom: 12.2 },
];

export default function RegionalDock() {
  const { 'main-map': map } = useMap();
  const [activeRegion, setActiveRegion] = useState('全国');
  const reduceMotion = useReducedMotion();

  const handleFlyToRegion = (name: string, center: [number, number], zoom: number) => {
    setActiveRegion(name);
    map?.flyTo({ center, zoom, duration: reduceMotion ? 0 : 1800, essential: true });
  };

  return (
    <nav
      aria-label="区域漫游"
      className="fixed bottom-11 sm:bottom-4 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-30 surface rounded-2xl p-1 overflow-x-auto hide-scrollbar"
    >
      <div className="flex items-center sm:gap-0.5 w-max mx-auto">
        {REGIONS.map((r) => {
          const isActive = activeRegion === r.name;
          return (
            <button
              key={r.name}
              onClick={() => handleFlyToRegion(r.name, r.center, r.zoom)}
              aria-pressed={isActive}
              className={`tactile-btn relative h-9 px-2 sm:px-3 rounded-xl text-[12px] sm:text-[13px] shrink-0 ${
                isActive ? 'text-white' : 'text-ink-2 hover:text-ink hover:bg-wash'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="region-pill"
                  transition={reduceMotion ? { duration: 0 } : { type: 'spring', duration: 0.35, bounce: 0.15 }}
                  className="absolute inset-0 rounded-xl bg-ink"
                />
              )}
              <span className="relative">{r.name}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
