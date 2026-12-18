'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Season } from '@/hooks/useMapState';

interface NetworkInformationLike {
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function getNavigatorConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
}

function subscribeSaveData(onStoreChange: () => void): () => void {
  const conn = getNavigatorConnection();
  if (!conn?.addEventListener || !conn?.removeEventListener) return () => {};
  conn.addEventListener('change', onStoreChange);
  return () => conn.removeEventListener?.('change', onStoreChange);
}

function getSaveDataSnapshot(): boolean {
  return Boolean(getNavigatorConnection()?.saveData);
}

function getSaveDataServerSnapshot(): boolean {
  return false;
}

export interface SeasonAtmosphereConfig {
  src: string;
  blendMode: 'multiply' | 'screen';
  /** Peak opacity during the brief season-switch transition burst */
  burstOpacity: number;
  /** Subtle opacity while resting in immersion mode (UI hidden) */
  ambientOpacity: number;
  /** Soft edge radial glow color shown briefly during season switch */
  edgeGlow: string;
}

/**
 * Curated Flow (Veo) seasonal atmosphere clips (60fps seamless loops).
 * Pure-white background clips use `multiply` to fuse cleanly into light washi basemaps.
 */
export const SEASON_ATMOSPHERE_VIDEOS: Partial<Record<Season, SeasonAtmosphereConfig>> = {
  spring: {
    src: '/videos/seasons/spring.mp4',
    blendMode: 'multiply',
    burstOpacity: 0.92,
    ambientOpacity: 0.72,
    edgeGlow: 'rgba(242, 178, 194, 0.26)',
  },
};

export function hasSeasonAtmosphereVideo(season: Season): boolean {
  return Boolean(SEASON_ATMOSPHERE_VIDEOS[season]);
}

interface SeasonAtmosphereOverlayProps {
  season: Season;
  /** True when user hides UI panels to enter map immersion mode */
  isImmersive: boolean;
  /** User toggle for seasonal atmosphere effect */
  enabled: boolean;
}

const BURST_DURATION_MS = 1350;

export default function SeasonAtmosphereOverlay({
  season,
  isImmersive,
  enabled,
}: SeasonAtmosphereOverlayProps) {
  const reduceMotion = useReducedMotion();
  const saveData = useSyncExternalStore(
    subscribeSaveData,
    getSaveDataSnapshot,
    getSaveDataServerSnapshot
  );
  const prevSeasonRef = useRef<Season>(season);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [burstSeason, setBurstSeason] = useState<Season | null>(null);
  const [videoFailed, setVideoFailed] = useState<string | null>(null);

  // Trigger a brief edge transition burst when the user switches seasons (skip initial mount)
  useEffect(() => {
    if (prevSeasonRef.current === season) return;
    prevSeasonRef.current = season;

    if (reduceMotion || !enabled || saveData || !SEASON_ATMOSPHERE_VIDEOS[season]) {
      return;
    }

    const startTimer = window.setTimeout(() => setBurstSeason(season), 0);
    const endTimer = window.setTimeout(() => {
      setBurstSeason((curr) => (curr === season ? null : curr));
    }, BURST_DURATION_MS);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(endTimer);
    };
  }, [season, enabled, reduceMotion, saveData]);

  const config = SEASON_ATMOSPHERE_VIDEOS[season];
  const isBursting = burstSeason === season;
  const shouldShow =
    !reduceMotion &&
    enabled &&
    !saveData &&
    Boolean(config) &&
    videoFailed !== config?.src &&
    (isBursting || isImmersive);

  const targetOpacity = shouldShow && config
    ? isBursting
      ? config.burstOpacity
      : config.ambientOpacity
    : 0;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !config || !shouldShow) return;
    // Lock playbackRate to native 1.0 (60fps) to avoid fractional-rate frame judder
    el.playbackRate = 1.0;

    if (isBursting && !isImmersive) {
      el.currentTime = 0;
    }
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Ignore autoplay restrictions gracefully
      });
    }
  }, [shouldShow, isBursting, isImmersive, config]);

  if (!config || reduceMotion || !enabled || saveData || videoFailed === config.src) {
    return null;
  }

  return (
    <>
      {/* Subtle seasonal edge glow pulse during season switch */}
      <AnimatePresence>
        {isBursting && (
          <motion.div
            key={`glow-${season}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[19] pointer-events-none select-none no-print"
            style={{
              background: `radial-gradient(ellipse 76% 72% at 50% 50%, transparent 45%, ${config.edgeGlow} 100%)`,
            }}
          />
        )}
      </AnimatePresence>

      {/* 60fps seamless-loop particle overlay (mounted only when visible) */}
      <AnimatePresence>
        {shouldShow && (
          <motion.div
            key={`atmosphere-${season}`}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: targetOpacity, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{
              opacity: { duration: isBursting ? 0.24 : 0.45, ease: [0.22, 1, 0.36, 1] },
              scale: { duration: isBursting ? 0.85 : 0.6, ease: [0.22, 1, 0.36, 1] },
            }}
            className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden no-print will-change-[opacity,transform]"
            style={{
              mixBlendMode: config.blendMode,
              maskImage:
                'radial-gradient(ellipse 68% 64% at 50% 50%, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.75) 56%, rgba(0,0,0,1) 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 68% 64% at 50% 50%, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.75) 56%, rgba(0,0,0,1) 100%)',
            }}
          >
            <video
              key={config.src}
              ref={videoRef}
              src={config.src}
              muted
              loop
              playsInline
              preload="auto"
              onError={() => setVideoFailed(config.src)}
              className="w-full h-full object-cover"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
