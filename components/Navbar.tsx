"use client";

import React from 'react';
import { Eye, EyeOff, Route } from 'lucide-react';
import { useTrip } from '@/hooks/useTrip';

interface NavbarProps {
  isUiVisible: boolean;
  setIsUiVisible: (visible: boolean | ((prev: boolean) => boolean)) => void;
  onOpenTrip: () => void;
  kigo?: string;
}

export default function Navbar({ isUiVisible, setIsUiVisible, onOpenTrip, kigo }: NavbarProps) {
  const trip = useTrip();
  const count = trip.legs.length + trip.savedRoutes.length + trip.savedAttractions.length;

  return (
    <header className="fixed top-3 left-3 right-3 sm:top-5 sm:left-5 sm:right-5 z-30 pointer-events-none flex items-start justify-between">
      {/* Brand: a carved hanko seal plus the wordmark (wordmark hidden on phones) */}
      <div className="pointer-events-auto flex items-center gap-3 h-11 pl-1.5 pr-1.5 sm:pr-4 rounded-2xl surface select-none">
        <div className="hanko-seal w-8 h-8 flex items-center justify-center font-serif text-[17px] font-bold leading-none transition-colors duration-300">
          <span>旅</span>
        </div>
        <div className="hidden sm:flex flex-col leading-tight">
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-[15px] font-bold tracking-wide text-ink">四季の旅</span>
            {kigo && (
              <span className="font-serif text-[11px] font-medium text-clay tracking-wider transition-colors duration-300">
                {kigo}
              </span>
            )}
          </div>
          <span className="text-[11px] text-muted">日本铁道与四季风物</span>
        </div>
      </div>

      {/* Phones: stacked under each other, since the search box takes the middle of the bar */}
      <div className="pointer-events-auto flex flex-col sm:flex-row items-end gap-2">
        <button
          onClick={() => setIsUiVisible((v) => !v)}
          title={isUiVisible ? '隐藏面板，只看地图' : '显示面板'}
          aria-label={isUiVisible ? '隐藏面板' : '显示面板'}
          className="tactile-btn sm:order-2 flex items-center gap-1.5 h-11 px-3.5 rounded-2xl surface text-ink-2 hover:text-ink text-[13px] font-medium"
        >
          {isUiVisible ? <EyeOff size={16} strokeWidth={1.8} /> : <Eye size={16} strokeWidth={1.8} className="text-clay" />}
          <span className="hidden lg:inline">{isUiVisible ? '只看地图' : '显示面板'}</span>
        </button>
        <button
          onClick={onOpenTrip}
          title="我的行程与 JR Pass 计算"
          aria-label={`我的行程${count ? `（${count}）` : ''}`}
          className="tactile-btn sm:order-1 relative flex items-center gap-1.5 h-11 px-3.5 rounded-2xl surface text-ink-2 hover:text-ink text-[13px] font-medium"
        >
          <Route size={16} strokeWidth={1.8} className="text-clay" />
          <span className="hidden sm:inline">行程<span className="hidden lg:inline"> · Pass 计算</span></span>
          {count > 0 && (
            <span className="absolute -top-1 -right-1 sm:static min-w-[18px] h-[18px] px-1 rounded-full bg-clay text-white text-[11px] leading-[18px] text-center tabular-nums">
              {count}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
