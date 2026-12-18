"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Check, Eye, EyeOff, Globe, Route, Sparkles } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTrip } from '@/hooks/useTrip';
import { setLocale, useLocale, useMessages } from '@/hooks/useLocale';
import { LOCALE_OPTIONS } from '@/lib/i18n/types';
import { GlassButton } from '@/components/ui/GlassButton';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from '@/components/ui/GlassButtonGroup';

interface NavbarProps {
  isUiVisible: boolean;
  setIsUiVisible: (visible: boolean | ((prev: boolean) => boolean)) => void;
  onOpenTrip: () => void;
  kigo?: string;
  atmosphereEnabled?: boolean;
  onToggleAtmosphere?: () => void;
  hasSeasonAtmosphere?: boolean;
}

export default function Navbar({
  isUiVisible,
  setIsUiVisible,
  onOpenTrip,
  kigo,
  atmosphereEnabled = true,
  onToggleAtmosphere,
  hasSeasonAtmosphere = false,
}: NavbarProps) {
  const trip = useTrip();
  const locale = useLocale();
  const t = useMessages();
  const reduceMotion = useReducedMotion();
  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  const count = trip.legs.length + trip.savedRoutes.length + trip.savedAttractions.length;
  const currentOption = LOCALE_OPTIONS.find((opt) => opt.code === locale) ?? LOCALE_OPTIONS[0];

  useEffect(() => {
    if (!langOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!langMenuRef.current?.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLangOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [langOpen]);

  return (
    <header className="fixed top-3 left-3 right-3 sm:top-5 sm:left-5 sm:right-5 z-30 pointer-events-none flex items-start justify-between">
      {/* Brand capsule: 48px height, clear liquid glass over live map */}
      <div className="pointer-events-auto flex items-center gap-3 h-12 pl-2 pr-2 sm:pr-4.5 rounded-full glass-clear select-none">
        <div aria-hidden="true" className="hanko-seal w-8 h-8 flex items-center justify-center font-serif text-[17px] font-bold leading-none transition-colors duration-300 shrink-0">
          <span>{t.brand.sealChar}</span>
        </div>
        <div className="sr-only sm:not-sr-only sm:flex sm:flex-col leading-tight">
          <div className="flex items-baseline gap-2">
            <h1 className="font-serif text-[15px] font-bold tracking-wide text-ink">
              {t.brand.title}
            </h1>
            {kigo && (
              <span className="font-serif text-[11px] font-medium text-clay tracking-wider transition-colors duration-300">
                {kigo}
              </span>
            )}
          </div>
          <span className="text-[11px] text-muted">{t.brand.subtitle}</span>
        </div>
      </div>

      {/* Right toolbar: 48px row height, >= 8px gap between distinct glass surfaces */}
      <div className="pointer-events-auto flex flex-col sm:flex-row items-end sm:items-center gap-2">
        {/* Primary screen action: tinted liquid glass synced to active season */}
        <GlassButton
          material="tinted"
          size="lg"
          onClick={onOpenTrip}
          title={t.nav.tripTitle}
          aria-label={`${t.nav.tripAria}${count ? `（${count}）` : ''}`}
          className="relative w-12 px-0 sm:w-auto sm:px-4"
        >
          <Route size={16} strokeWidth={1.9} className="shrink-0" />
          <span className="hidden sm:inline">
            {t.nav.tripShort}
            <span className="hidden lg:inline">{t.nav.tripCalcSuffix}</span>
          </span>
          {count > 0 && (
            <span className="absolute -top-1 -right-1 sm:static min-w-[20px] h-[20px] px-1.5 rounded-full bg-white/95 text-clay-deep text-[11px] font-semibold leading-[20px] text-center tabular-nums shadow-xs">
              {count}
            </span>
          )}
        </GlassButton>

        {/* Secondary icon actions grouped into one clear liquid glass capsule */}
        <div ref={langMenuRef} className="relative">
          <GlassButtonGroup material="clear" size="lg" aria-label={t.nav.toolbarAria}>
            <GlassButtonGroupItem
              size="lg"
              active={langOpen}
              onClick={() => setLangOpen((v) => !v)}
              title={t.nav.languageTitle}
              aria-label={t.nav.languageAria}
              aria-haspopup="menu"
              aria-expanded={langOpen}
              className="!px-3 gap-1.5"
            >
              <Globe size={16} strokeWidth={1.8} className={langOpen ? 'text-clay' : ''} />
              <span className="text-[12px] font-semibold tracking-wide">{currentOption.short}</span>
            </GlassButtonGroupItem>

            <GlassButtonGroupSeparator />

            <GlassButtonGroupItem
              size="lg"
              iconOnly
              onClick={() => setIsUiVisible((v) => !v)}
              title={isUiVisible ? t.nav.hideUiTitle : t.nav.showUiTitle}
              aria-label={isUiVisible ? t.nav.hideUi : t.nav.showUi}
              aria-pressed={!isUiVisible}
            >
              {isUiVisible ? (
                <EyeOff size={17} strokeWidth={1.8} />
              ) : (
                <Eye size={17} strokeWidth={1.8} className="text-clay" />
              )}
            </GlassButtonGroupItem>

            {!isUiVisible && hasSeasonAtmosphere && onToggleAtmosphere && (
              <>
                <GlassButtonGroupSeparator />
                <GlassButtonGroupItem
                  size="lg"
                  iconOnly
                  active={atmosphereEnabled}
                  onClick={onToggleAtmosphere}
                  title={
                    locale === 'ja'
                      ? atmosphereEnabled ? '季節エフェクトをオフ' : '季節エフェクトをオン'
                      : locale === 'en'
                        ? atmosphereEnabled ? 'Hide seasonal atmosphere' : 'Show seasonal atmosphere'
                        : atmosphereEnabled ? '关闭季节氛围动效' : '开启季节氛围动效'
                  }
                  aria-label={
                    locale === 'ja'
                      ? '季節エフェクト切替'
                      : locale === 'en'
                        ? 'Toggle seasonal atmosphere'
                        : '切换季节氛围动效'
                  }
                  aria-pressed={atmosphereEnabled}
                >
                  <Sparkles
                    size={16}
                    strokeWidth={1.8}
                    className={atmosphereEnabled ? 'text-clay' : ''}
                  />
                </GlassButtonGroupItem>
              </>
            )}

            <GlassButtonGroupSeparator className="hidden sm:block" />

            <a
              href="https://github.com/jia881/trainjapan.me"
              target="_blank"
              rel="noopener noreferrer"
              title={t.nav.githubTitle}
              aria-label={t.nav.githubAria}
              className="tactile-btn hidden sm:inline-flex items-center justify-center h-full w-12 text-ink-2 hover:text-ink hover:bg-white/45 transition-colors"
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
          </GlassButtonGroup>

          <AnimatePresence>
            {langOpen && (
              <motion.div
                role="menu"
                aria-label={t.nav.languageAria}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
                className="absolute right-0 mt-2 w-40 rounded-2xl glass-panel p-1.5 z-50 flex flex-col gap-0.5"
              >
                {LOCALE_OPTIONS.map((opt) => {
                  const selected = opt.code === locale;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        setLocale(opt.code);
                        setLangOpen(false);
                      }}
                      className={`tactile-btn w-full h-9 px-3 rounded-xl flex items-center justify-between gap-2 text-[13px] cursor-pointer transition-colors ${
                        selected
                          ? 'glass-frosted text-clay font-semibold'
                          : 'text-ink-2 hover:text-ink hover:bg-white/60'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && <Check size={14} strokeWidth={2.4} className="text-clay shrink-0" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
