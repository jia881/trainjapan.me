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
        <a
          href="https://github.com/jia881/trainjapan.me"
          target="_blank"
          rel="noopener noreferrer"
          title="查看 GitHub 开源仓库"
          aria-label="GitHub 开源仓库"
          className="tactile-btn hidden sm:flex sm:order-3 items-center justify-center w-11 h-11 rounded-2xl surface text-ink-2 hover:text-ink"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="currentColor"
          >
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
        </a>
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
