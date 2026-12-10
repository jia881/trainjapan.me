"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useMessages } from "@/hooks/useLocale";

interface SplashScreenProps {
  /** True once the underlying Mapbox canvas has fired onLoad (or failed/missing token). */
  isMapReady: boolean;
  /** Optional seasonal kigo label synced with the active season theme. */
  kigo?: string;
}

const MIN_DISPLAY_MS = 450;
const MAX_WAIT_MS = 4000;
const VIDEO_DEPART_MS = 1250;
const VIDEO_PLAYBACK_RATE = 1.0;
const EXIT_DURATION_MS = 450;

const PETALS = [
  { id: "p1", right: "14%", top: "62%", size: 11, delay: "0s", duration: "6.4s", opacity: 0.65 },
  { id: "p2", right: "26%", top: "74%", size: 9, delay: "1.4s", duration: "7.2s", opacity: 0.5 },
  { id: "p3", right: "8%", top: "78%", size: 12, delay: "2.6s", duration: "6.8s", opacity: 0.58 },
  { id: "p4", right: "32%", top: "58%", size: 8, delay: "0.7s", duration: "7.8s", opacity: 0.45 },
] as const;

export default function SplashScreen({ isMapReady, kigo }: SplashScreenProps) {
  const t = useMessages();
  const reduceMotion = useReducedMotion();
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [departureFinished, setDepartureFinished] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Prevent jarring sub-frame flash when map tiles are already cached;
  // dismiss immediately if the user interacts with the page early.
  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), MIN_DISPLAY_MS);
    const maxTimer = window.setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    const onEarlyInteract = () => setDismissed(true);
    window.addEventListener("pointerdown", onEarlyInteract, { once: true, passive: true });
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
      window.removeEventListener("pointerdown", onEarlyInteract);
    };
  }, []);

  const isDeparting = !dismissed && (timedOut || (isMapReady && minElapsed));

  // Once loading finishes, play the Veo i2v departure clip so the Shinkansen curves smoothly off the viaduct;
  // if video isn't buffered yet (slow network) or reduced motion is enabled, fade out immediately without extra delay.
  useEffect(() => {
    if (!isDeparting) return;
    const vid = videoRef.current;
    if (reduceMotion || !vid || vid.readyState < 2) {
      const immediate = window.setTimeout(() => setDepartureFinished(true), 0);
      return () => window.clearTimeout(immediate);
    }

    let cancelled = false;
    vid.currentTime = 0;
    vid.playbackRate = VIDEO_PLAYBACK_RATE;

    const finishTimer = window.setTimeout(() => {
      if (!cancelled) setDepartureFinished(true);
    }, VIDEO_DEPART_MS);

    vid
      .play()
      .then(() => {
        if (!cancelled) setVideoPlaying(true);
      })
      .catch(() => {
        if (!cancelled) setDepartureFinished(true);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(finishTimer);
    };
  }, [isDeparting, reduceMotion]);

  const readyToExit = dismissed || departureFinished;

  // Deterministic DOM unmount right after fade-out completes (avoids AnimatePresence child-animation hangs)
  useEffect(() => {
    if (!readyToExit) return;
    const unmountTimer = window.setTimeout(
      () => setUnmounted(true),
      reduceMotion ? 220 : EXIT_DURATION_MS
    );
    return () => window.clearTimeout(unmountTimer);
  }, [readyToExit, reduceMotion]);

  if (unmounted) return null;

  return (
    <motion.div
      key="japan-map-splash"
      role="status"
      aria-live="polite"
      aria-label={t.map.loading}
      initial={{ opacity: 1, scale: 1 }}
      animate={
        readyToExit
          ? reduceMotion
            ? { opacity: 0, transition: { duration: 0.2 } }
            : {
                opacity: 0,
                scale: 1.015,
                transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
              }
          : { opacity: 1, scale: 1 }
      }
      className="fixed inset-0 z-[200] overflow-hidden bg-[#f9f8f3] select-none pointer-events-none no-print"
    >
          {/* Full-bleed 2.7K watercolor static hero + seamless i2v departure video overlay */}
          <div className="absolute inset-0 pointer-events-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/splash-hero.webp"
              alt=""
              aria-hidden="true"
              decoding="async"
              fetchPriority="high"
              className="w-full h-full object-cover object-[76%_50%] sm:object-[68%_50%] lg:object-right"
            />
            {!reduceMotion && (
              <video
                ref={videoRef}
                src="/splash-depart.mp4"
                muted
                playsInline
                preload="auto"
                aria-hidden="true"
                className={`absolute inset-0 w-full h-full object-cover object-[76%_50%] sm:object-[68%_50%] lg:object-right transition-opacity duration-200 ${
                  videoPlaying ? "opacity-100" : "opacity-0"
                }`}
              />
            )}
          </div>

          {/* Soft washi paper gradient feather on left 38% only so right watercolor stays vivid */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none sm:hidden bg-gradient-to-b from-[#f9f8f3]/95 via-[#f9f8f3]/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, #f9f8f3 0%, #f9f8f3 24%, rgba(249, 248, 243, 0.58) 36%, rgba(249, 248, 243, 0.08) 48%, transparent 56%)",
            }}
          />

          {/* Animated terracotta SVG railway line & pulsing station nodes along center-left seam */}
          {!reduceMotion && (
            <svg
              aria-hidden="true"
              viewBox="0 0 420 600"
              fill="none"
              className="hidden md:block absolute left-[24%] lg:left-[28%] top-1/2 -translate-y-1/2 h-[76vh] w-auto pointer-events-none opacity-65"
            >
              {/* Faint secondary contour trace */}
              <motion.path
                d="M175 40 C138 118, 92 152, 118 232 C146 318, 86 382, 134 468 C156 508, 128 548, 108 576"
                stroke="#c4623f"
                strokeOpacity="0.28"
                strokeWidth="1.2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* Active flowing dashed rail line */}
              <path
                d="M208 26 C164 102, 122 146, 146 226 C170 306, 120 374, 152 456 C168 496, 148 540, 128 572"
                stroke="#c4623f"
                strokeOpacity="0.55"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeDasharray="6 10"
                className="splash-rail-flow"
              />
              {/* Pulsing station nodes (pure CSS so AnimatePresence exit is never blocked) */}
              {[
                { cx: 146, cy: 226, delay: "0.2s" },
                { cx: 138, cy: 356, delay: "0.9s" },
                { cx: 152, cy: 456, delay: "1.5s" },
              ].map((node, idx) => (
                <g key={idx}>
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r="4"
                    stroke="#c4623f"
                    strokeWidth="1.25"
                    className="splash-node-pulse"
                    style={{ animationDelay: node.delay }}
                  />
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r="3.2"
                    fill="#f9f8f3"
                    stroke="#c4623f"
                    strokeWidth="1.6"
                  />
                </g>
              ))}
            </svg>
          )}

          {/* Subtle drifting sakura petals in lower-right foreground */}
          {!reduceMotion && (
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
              {PETALS.map((p) => (
                <svg
                  key={p.id}
                  viewBox="0 0 16 12"
                  width={p.size}
                  height={Math.round(p.size * 0.75)}
                  className="absolute splash-petal-drift"
                  style={{
                    right: p.right,
                    top: p.top,
                    opacity: p.opacity,
                    animationDelay: p.delay,
                    animationDuration: p.duration,
                  }}
                >
                  <path
                    d="M1.5 6.5C3.5 1.8 9.2 0.8 14.5 3.6C12.2 8.8 6.8 11.4 1.5 6.5Z"
                    fill="#f2b6c1"
                  />
                </svg>
              ))}
            </div>
          )}

          {/* Left editorial brand lockup & rail progress bar */}
          <div className="relative z-10 h-full w-full flex flex-col justify-start pt-14 px-7 sm:justify-center sm:pt-0 sm:px-12 md:px-16 lg:px-24 max-w-xl">
            <motion.div
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-start gap-4"
            >
              {/* Hanko seal + brand title */}
              <div className="flex items-center gap-3.5">
                <div className="hanko-seal w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center font-serif text-[22px] sm:text-[24px] font-bold leading-none shrink-0 shadow-sm">
                  <span>{t.brand.sealChar}</span>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-baseline gap-2.5">
                    <div className="font-serif text-[26px] sm:text-[34px] font-bold tracking-[0.08em] text-ink leading-tight">
                      {t.brand.title}
                    </div>
                    {kigo && (
                      <span className="font-serif text-xs sm:text-sm font-medium text-clay tracking-widest">
                        {kigo}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-[13px] text-muted tracking-wide mt-0.5">
                    {t.brand.subtitle}
                  </p>
                </div>
              </div>

              {/* Japanese SL Steam Locomotive (D51/C62 inspired) progress track */}
              <div className="w-64 sm:w-72 mt-4 flex flex-col gap-2">
                <div className="relative h-9 w-full">
                  {/* Moving SL Steam Locomotive + trailing steam puffs */}
                  <motion.div
                    aria-hidden="true"
                    className="absolute bottom-[4px] -translate-x-[82%]"
                    initial={{ left: "18%" }}
                    animate={{ left: isMapReady ? "96%" : "82%" }}
                    transition={
                      isMapReady
                        ? { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
                        : { duration: 3.1, ease: [0.16, 1, 0.3, 1] }
                    }
                  >
                    <svg
                      viewBox="0 0 88 36"
                      width="76"
                      height="31"
                      fill="none"
                      className="overflow-visible block"
                    >
                      {/* Animated steam puffs rising from smokestack */}
                      {!reduceMotion && (
                        <g>
                          <circle
                            cx="63"
                            cy="9"
                            r="3.2"
                            fill="#a29e95"
                            className="splash-steam-puff"
                            style={{ animationDelay: "0s" }}
                          />
                          <circle
                            cx="63"
                            cy="9"
                            r="2.6"
                            fill="#c4623f"
                            fillOpacity="0.32"
                            className="splash-steam-puff"
                            style={{ animationDelay: "0.52s" }}
                          />
                          <circle
                            cx="63"
                            cy="9"
                            r="3.0"
                            fill="#a29e95"
                            className="splash-steam-puff"
                            style={{ animationDelay: "1.05s" }}
                          />
                        </g>
                      )}

                      {/* Locomotive chassis & superstructure */}
                      <g className={reduceMotion ? undefined : "splash-sl-chug"}>
                        {/* Coal tender (rear) */}
                        <path
                          d="M6 21 H24 V28 H6 Z"
                          fill="#2b2927"
                          rx="1"
                        />
                        <path
                          d="M8 21 L11 18.2 H21 L23 21 Z"
                          fill="#47433e"
                        />
                        {/* Terracotta livery stripe on tender */}
                        <rect x="6.5" y="24.2" width="17" height="1.5" fill="#c4623f" />

                        {/* Coupler */}
                        <rect x="24" y="25.5" width="3.5" height="1.8" fill="#5a5650" />

                        {/* Engineer cab */}
                        <path
                          d="M27 16.5 H39.5 V28 H27 Z"
                          fill="#1f1e1d"
                        />
                        {/* Cab roof overhang */}
                        <path
                          d="M25.5 16.5 H41 L40 14.8 H26.5 Z"
                          fill="#c4623f"
                        />
                        {/* Warm cab window */}
                        <rect
                          x="30"
                          y="18.6"
                          width="6.5"
                          height="4.4"
                          rx="0.9"
                          fill="#f7ebe4"
                        />

                        {/* Cylindrical boiler */}
                        <path
                          d="M39.5 18 H68.5 C70.4 18 71.5 19.3 71.5 21.5 V26.5 H39.5 Z"
                          fill="#1f1e1d"
                        />
                        {/* Boiler brass/terracotta bands */}
                        <rect x="46" y="18" width="1.2" height="8.5" fill="#c4623f" fillOpacity="0.85" />
                        <rect x="55.5" y="18" width="1.2" height="8.5" fill="#c4623f" fillOpacity="0.85" />
                        {/* Steam dome & sand dome */}
                        <path d="M48.5 18 C48.5 15.2 53.5 15.2 53.5 18 Z" fill="#1f1e1d" />
                        <rect x="57.5" y="15.8" width="3.2" height="2.4" rx="0.8" fill="#2b2927" />
                        {/* Iconic JNR smoke deflector (除烟板) */}
                        <path d="M62 15.8 H70.2 L71.2 25.5 H62 Z" fill="#2b2927" fillOpacity="0.92" />
                        {/* Smokestack */}
                        <path d="M62.2 12.2 H66.2 L65.7 18 H62.7 Z" fill="#1f1e1d" />
                        <rect x="61.6" y="11.6" width="5.2" height="1.3" rx="0.5" fill="#c4623f" />
                        {/* Front headlamp */}
                        <circle cx="71.2" cy="18.2" r="1.5" fill="#c4623f" />
                        <circle cx="71.8" cy="18.2" r="0.8" fill="#fff7ed" />
                        {/* Running board & cowcatcher */}
                        <rect x="27" y="26.4" width="46.5" height="2" rx="0.6" fill="#c4623f" />
                        <path d="M72.5 28.2 L77.5 31.8 H71.5 Z" fill="#2b2927" />
                      </g>

                      {/* Tender bogie wheels */}
                      {[11, 19].map((cx) => (
                        <g key={cx} className={reduceMotion ? undefined : "splash-wheel-spin"}>
                          <circle cx={cx} cy="30.6" r="2.6" fill="#f9f8f3" stroke="#1f1e1d" strokeWidth="1.4" />
                          <line x1={cx - 1.8} y1="30.6" x2={cx + 1.8} y2="30.6" stroke="#c4623f" strokeWidth="0.9" />
                        </g>
                      ))}

                      {/* Large SL driving wheels */}
                      {[43, 52, 61].map((cx) => (
                        <g key={cx} className={reduceMotion ? undefined : "splash-wheel-spin"}>
                          <circle cx={cx} cy="30.1" r="3.4" fill="#f9f8f3" stroke="#1f1e1d" strokeWidth="1.5" />
                          <circle cx={cx} cy="30.1" r="1.1" fill="#c4623f" />
                          <line x1={cx - 2.4} y1="30.1" x2={cx + 2.4} y2="30.1" stroke="#c4623f" strokeWidth="0.85" />
                          <line x1={cx} y1="27.7" x2={cx} y2="32.5" stroke="#c4623f" strokeWidth="0.85" />
                        </g>
                      ))}

                      {/* Leading pilot wheel */}
                      <circle cx="69" cy="31" r="2.2" fill="#f9f8f3" stroke="#1f1e1d" strokeWidth="1.3" />

                      {/* Coupling rod connecting driving wheels */}
                      <line
                        x1="43"
                        y1="30.5"
                        x2="61"
                        y2="30.5"
                        stroke="#c4623f"
                        strokeWidth="1.35"
                        strokeLinecap="round"
                      />
                    </svg>
                  </motion.div>

                  {/* Railway track base with sleepers (ties) */}
                  <div className="absolute inset-x-0 bottom-0 h-[5px] flex items-center">
                    <div
                      aria-hidden="true"
                      className="w-full h-[5px] opacity-35"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(90deg, #1f1e1d 0px, #1f1e1d 2px, transparent 2px, transparent 8px)",
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-[2px] h-[2px] rounded-full bg-ink/15 overflow-hidden">
                      <motion.div
                        className="absolute inset-y-0 left-0 rounded-full bg-clay"
                        initial={{ width: "16%" }}
                        animate={{ width: isMapReady ? "100%" : "82%" }}
                        transition={
                          isMapReady
                            ? { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
                            : { duration: 3.1, ease: [0.16, 1, 0.3, 1] }
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted/90 tracking-wider">
                  <span>{t.map.loading}</span>
                  <span className="font-mono text-[10px] text-faint uppercase">
                    SL · Four Seasons
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
  );
}
