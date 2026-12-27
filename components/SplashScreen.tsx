"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale, useMessages } from "@/hooks/useLocale";
import type { Season } from "@/hooks/useMapState";
import { seasonFromMonth } from "@/lib/plainDate";
import { useIsConstrainedNetwork } from "@/lib/network";
import { shouldSkipSplash, SPLASH_SEEN_KEY } from "@/lib/splashSkip";
import {
  SPLASH_THEMES,
  pickSplashTheme,
  type SplashTheme,
} from "@/data/splashThemes";

interface SplashScreenProps {
  /** True once the underlying Mapbox canvas has fired onLoad (or failed/missing token). */
  isMapReady: boolean;
  /** Active map season (overridden by URL ?season= or real calendar month on initial load). */
  season?: Season;
  /** Optional seasonal kigo label synced with the active season theme. */
  kigo?: string;
}

const MIN_DISPLAY_MS = 450;
const MAX_WAIT_MS = 8500;
const BUFFER_GRACE_MS = 2500;
const VIDEO_DEPART_MAX_MS = 7000;
const MAP_SETTLE_MS = 100;
const EXIT_DURATION_MS = 460;

const VALID_SEASONS: readonly Season[] = ["spring", "summer", "autumn", "winter"];
const MOBILE_MEDIA_QUERY = "(max-width: 639px)";

const getFalseSnapshot = () => false;
const subscribeNoop = () => () => {};

let cachedSkipDecision: boolean | null = null;

function safeReadSessionSeen(): boolean {
  try {
    return window.sessionStorage.getItem(SPLASH_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function isPageReloadNavigation(): boolean {
  if (typeof performance === "undefined" || typeof performance.getEntriesByType !== "function") {
    return false;
  }
  const entries = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entries[0]?.type === "reload";
}

function getInitialSkipSplash(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedSkipDecision === null) {
    cachedSkipDecision = shouldSkipSplash(
      window.location.search,
      window.location.hash,
      safeReadSessionSeen(),
      isPageReloadNavigation()
    );
  }
  return cachedSkipDecision;
}

function subscribeMobileViewport(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
  mql.addEventListener("change", onStoreChange);
  return () => mql.removeEventListener("change", onStoreChange);
}

function getMobileViewportSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

const PARTICLES = [
  { id: "p1", right: "14%", top: "62%", size: 11, delay: "0s", duration: "6.4s", opacity: 0.65 },
  { id: "p2", right: "26%", top: "74%", size: 9, delay: "1.4s", duration: "7.2s", opacity: 0.5 },
  { id: "p3", right: "8%", top: "78%", size: 12, delay: "2.6s", duration: "6.8s", opacity: 0.58 },
  { id: "p4", right: "32%", top: "58%", size: 8, delay: "0.7s", duration: "7.8s", opacity: 0.45 },
] as const;

function resolveInitialTheme(): SplashTheme {
  if (typeof window === "undefined") {
    return SPLASH_THEMES[0];
  }
  const params = new URLSearchParams(window.location.search);
  const explicitSplash = params.get("splash");
  const urlSeason = params.get("season") as Season | null;
  const resolvedSeason: Season =
    urlSeason && VALID_SEASONS.includes(urlSeason)
      ? urlSeason
      : seasonFromMonth(new Date().getMonth() + 1);
  return pickSplashTheme(resolvedSeason, explicitSplash);
}

function getParticleColor(kind: SplashTheme["particleKind"]): string {
  switch (kind) {
    case "sakura":
      return "#f2b6c1";
    case "breeze":
      return "#9dc9a3";
    case "maple":
      return "#d46a3c";
    case "snow":
      return "#ffffff";
  }
}

function preloadInitialSplashPoster(theme: SplashTheme) {
  if (typeof document === "undefined") return;
  const isMobile =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(MOBILE_MEDIA_QUERY).matches;
  const href = isMobile ? theme.posterMobile : theme.poster;
  if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return;
  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "image";
  link.type = "image/webp";
  link.href = href;
  link.setAttribute("fetchpriority", "high");
  document.head.appendChild(link);
}

// Kick off poster preload as soon as this module evaluates on the client (unless skipping splash)
if (typeof window !== "undefined" && !getInitialSkipSplash()) {
  try {
    preloadInitialSplashPoster(resolveInitialTheme());
  } catch {
    // Ignore preload failures
  }
}

export default function SplashScreen({ isMapReady, kigo }: SplashScreenProps) {
  const t = useMessages();
  const locale = useLocale();
  const reduceMotion = useReducedMotion();
  const isConstrainedNetwork = useIsConstrainedNetwork();
  const skipSplash = useSyncExternalStore(
    subscribeNoop,
    getInitialSkipSplash,
    getFalseSnapshot
  );
  const isMobileViewport = useSyncExternalStore(
    subscribeMobileViewport,
    getMobileViewportSnapshot,
    getFalseSnapshot
  );
  const skipVideo = Boolean(reduceMotion) || isConstrainedNetwork;

  const [theme, setTheme] = useState<SplashTheme | null>(null);
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // True once the static poster (or frame-0 video) has decoded so artwork & left UI reveal together
  const [artworkReady, setArtworkReady] = useState(false);
  // True as soon as <video> has decoded frame 0 (while still paused), so play() starts in-place with zero swap jump
  const [videoFrameReady, setVideoFrameReady] = useState(false);
  const [departureFinished, setDepartureFinished] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mapReadyAtRef = useRef<number | null>(null);
  const shouldAttachVideoSrc = !skipSplash && isMapReady && !skipVideo;

  useEffect(() => {
    if (skipSplash) return;
    if (isMapReady && mapReadyAtRef.current === null) {
      mapReadyAtRef.current = performance.now();
    }
  }, [skipSplash, isMapReady]);

  useEffect(() => {
    if (skipSplash) return;
    try {
      window.sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
    } catch {
      // Ignore storage write errors (e.g. private browsing restrictions)
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(resolveInitialTheme());
    // Safety fallback so left UI still appears even on very slow image decode
    const safety = window.setTimeout(() => setArtworkReady(true), 600);
    return () => window.clearTimeout(safety);
  }, [skipSplash]);

  // Prevent jarring sub-frame flash when map tiles are already cached;
  // dismiss immediately if the user interacts with the page early.
  useEffect(() => {
    if (skipSplash) return;
    const minTimer = window.setTimeout(() => setMinElapsed(true), MIN_DISPLAY_MS);
    const maxTimer = window.setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    const onEarlyInteract = () => setDismissed(true);
    window.addEventListener("pointerdown", onEarlyInteract, { once: true, passive: true });
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
      window.removeEventListener("pointerdown", onEarlyInteract);
    };
  }, [skipSplash]);

  const isDeparting = !skipSplash && !dismissed && (timedOut || (isMapReady && minElapsed));

  // Once loading finishes, start playback in-place on the already-visible frame-0 <video>
  useEffect(() => {
    if (skipSplash || !isDeparting || !theme) return;
    const vid = videoRef.current;
    // If timed out before map became ready, src was never attached — exit cleanly without video
    if (skipVideo || !vid || !shouldAttachVideoSrc) {
      const immediate = window.setTimeout(() => setDepartureFinished(true), 0);
      return () => window.clearTimeout(immediate);
    }

    let cancelled = false;
    let finishTimer: number | null = null;
    let graceTimer: number | null = null;
    let playTimer: number | null = null;
    let rafId: number | null = null;
    let started = false;
    let activeFadeAt: number | null = null;

    const cleanupListeners = () => {
      vid.removeEventListener("canplay", tryStart);
      vid.removeEventListener("playing", onPlaying);
      vid.removeEventListener("play", onResume);
      vid.removeEventListener("waiting", onWaiting);
      vid.removeEventListener("ended", onEnded);
      vid.removeEventListener("error", onEnded);
      document.removeEventListener("visibilitychange", onVisibility);
      if (graceTimer !== null) window.clearTimeout(graceTimer);
      if (playTimer !== null) window.clearTimeout(playTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };

    const onEnded = () => {
      if (!cancelled) setDepartureFinished(true);
    };

    const armExitCheck = (fadeAt: number) => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      const checkExit = () => {
        if (cancelled || vid.paused || vid.ended) return;
        if (vid.currentTime >= fadeAt) {
          setDepartureFinished(true);
          return;
        }
        rafId = window.requestAnimationFrame(checkExit);
      };
      rafId = window.requestAnimationFrame(checkExit);
    };

    const onResume = () => {
      if (!cancelled && activeFadeAt !== null) {
        armExitCheck(activeFadeAt);
      }
    };

    const onWaiting = () => {
      if (!cancelled && vid.currentTime > 1.5) {
        setDepartureFinished(true);
      }
    };

    const onVisibility = () => {
      if (!cancelled && !document.hidden && activeFadeAt !== null && !vid.paused) {
        armExitCheck(activeFadeAt);
      }
    };

    const onPlaying = () => {
      if (cancelled) return;
      setArtworkReady(true);
      setVideoFrameReady(true);
      const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 3.0;
      const isMobile = window.matchMedia(MOBILE_MEDIA_QUERY).matches;
      const configuredExit = isMobile
        ? (theme.exitAtMobile ?? theme.exitAt)
        : theme.exitAt;
      // Start fade slightly before clip ends (clamped against dur) so the train dissolves while gliding
      const fadeAt = Math.min(
        configuredExit ?? Math.max(0, dur - 0.55),
        Math.max(0, dur - 0.5)
      );
      activeFadeAt = fadeAt;
      armExitCheck(fadeAt);

      if (finishTimer !== null) {
        window.clearTimeout(finishTimer);
      }
      const cap = Math.min(fadeAt * 1000 + 600, VIDEO_DEPART_MAX_MS);
      finishTimer = window.setTimeout(() => {
        if (!cancelled) setDepartureFinished(true);
      }, cap);
    };

    const beginPlay = () => {
      if (cancelled) return;
      if (vid.currentTime > 0.05) {
        vid.currentTime = 0;
      }
      vid.playbackRate = 1.0;
      vid.play().catch(() => {
        if (!cancelled) setDepartureFinished(true);
      });
    };

    const tryStart = () => {
      if (cancelled || started) return;
      if (vid.readyState < 3) return;
      started = true;
      if (graceTimer !== null) {
        window.clearTimeout(graceTimer);
        graceTimer = null;
      }
      vid.removeEventListener("canplay", tryStart);

      // Unconditional watchdog in case decode stalls before the `playing` event fires
      finishTimer = window.setTimeout(() => {
        if (!cancelled) setDepartureFinished(true);
      }, VIDEO_DEPART_MAX_MS);

      // Give the left brand/SL bar ~180ms to finish fading out + let Mapbox settle before train moves
      const elapsedSinceReady =
        mapReadyAtRef.current !== null ? performance.now() - mapReadyAtRef.current : Infinity;
      const mapSettle =
        elapsedSinceReady < MAP_SETTLE_MS ? Math.ceil(MAP_SETTLE_MS - elapsedSinceReady) : 0;
      const settleDelay = Math.max(180, mapSettle);
      playTimer = window.setTimeout(beginPlay, settleDelay);
    };

    vid.addEventListener("playing", onPlaying, { once: true });
    vid.addEventListener("play", onResume);
    vid.addEventListener("waiting", onWaiting);
    vid.addEventListener("ended", onEnded, { once: true });
    vid.addEventListener("error", onEnded, { once: true });
    document.addEventListener("visibilitychange", onVisibility);

    if (vid.readyState >= 3) {
      tryStart();
    } else {
      vid.addEventListener("canplay", tryStart);
      graceTimer = window.setTimeout(() => {
        if (cancelled || started) return;
        cleanupListeners();
        setDepartureFinished(true);
      }, BUFFER_GRACE_MS);
    }

    return () => {
      cancelled = true;
      cleanupListeners();
      if (finishTimer !== null) window.clearTimeout(finishTimer);
    };
  }, [skipSplash, isDeparting, skipVideo, shouldAttachVideoSrc, theme]);

  const readyToExit = dismissed || departureFinished;

  // Deterministic DOM unmount right after fade-out completes
  useEffect(() => {
    if (skipSplash || !readyToExit) return;
    const unmountTimer = window.setTimeout(
      () => setUnmounted(true),
      reduceMotion ? 220 : EXIT_DURATION_MS
    );
    return () => window.clearTimeout(unmountTimer);
  }, [skipSplash, readyToExit, reduceMotion]);

  if (skipSplash || unmounted) return null;

  // Before client theme resolution, render clean neutral washi paper only (prevents wrong-season petal flash)
  if (!theme) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={t.map.loading}
        className="fixed inset-0 z-[200] bg-[#f9f8f3] select-none pointer-events-none no-print"
      />
    );
  }

  const accent = theme.accentColor;
  const particleFill = getParticleColor(theme.particleKind);
  const langKey: "zh" | "ja" | "en" =
    locale === "ja" ? "ja" : locale === "en" || locale === "ko" ? "en" : "zh";
  const captionText = `${theme.trainLabel[langKey]} · ${theme.locationLabel[langKey]}`;
  const activeVideoSrc = isMobileViewport ? theme.videoMobile : theme.video;
  const activePosterSrc = isMobileViewport ? theme.posterMobile : theme.poster;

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
                transition: { duration: EXIT_DURATION_MS / 1000, ease: [0.22, 1, 0.36, 1] },
              }
          : { opacity: 1, scale: 1 }
      }
      className="fixed inset-0 z-[200] overflow-hidden bg-[#f9f8f3] select-none pointer-events-none no-print"
    >
      {/* Full-bleed responsive 1080p/720p frame-0 poster + paused-at-frame-0 <video> promoted as soon as decoded */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-200 ${
          artworkReady ? "opacity-100" : "opacity-0"
        }`}
      >
        <picture className="block w-full h-full">
          <source media={MOBILE_MEDIA_QUERY} srcSet={theme.posterMobile} type="image/webp" />
          <img
            src={theme.poster}
            width={1920}
            height={1080}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onLoad={() => setArtworkReady(true)}
            className={`w-full h-full object-cover ${theme.mobileFocusClass ?? "object-[76%_50%]"} sm:object-[68%_50%] lg:object-right`}
          />
        </picture>
        {!skipVideo && (
          <video
            ref={videoRef}
            src={shouldAttachVideoSrc ? activeVideoSrc : undefined}
            poster={activePosterSrc}
            width={isMobileViewport ? 1280 : 1920}
            height={isMobileViewport ? 720 : 1080}
            muted
            playsInline
            preload={shouldAttachVideoSrc ? "auto" : "none"}
            aria-hidden="true"
            onLoadedData={() => {
              setArtworkReady(true);
              setVideoFrameReady(true);
            }}
            className={`absolute inset-0 w-full h-full object-cover ${theme.mobileFocusClass ?? "object-[76%_50%]"} sm:object-[68%_50%] lg:object-right ${
              videoFrameReady ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
      </div>

      {/* Narrow left/top washi feather; fades out with the left UI so it never slices the departing train */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none sm:hidden bg-gradient-to-b from-[#f9f8f3]/95 via-[#f9f8f3]/45 to-transparent transition-opacity duration-200 ${
          artworkReady && !isDeparting ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        aria-hidden="true"
        className={`hidden sm:block absolute inset-0 pointer-events-none transition-opacity duration-200 ${
          artworkReady && !isDeparting ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "linear-gradient(90deg, #f9f8f3 0%, #f9f8f3 12%, rgba(249, 248, 243, 0.65) 18%, rgba(249, 248, 243, 0.12) 23%, transparent 28%)",
        }}
      />

      {/* Subtle seasonal floating particles during static load; fade out right as departure begins */}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-200 ${
            artworkReady && !isDeparting ? "opacity-100" : "opacity-0"
          }`}
        >
          {PARTICLES.map((p) => (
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
              {theme.particleKind === "snow" ? (
                <circle cx="8" cy="6" r="4.2" fill={particleFill} />
              ) : (
                <path
                  d="M1.5 6.5C3.5 1.8 9.2 0.8 14.5 3.6C12.2 8.8 6.8 11.4 1.5 6.5Z"
                  fill={particleFill}
                />
              )}
            </svg>
          ))}
        </div>
      )}

      {/* Left editorial brand lockup & SL Steam Locomotive; reveals with artwork and fades out before train moves */}
      <div
        className={`relative z-10 h-full w-full flex flex-col justify-start pt-14 px-7 sm:justify-center sm:pt-0 sm:px-10 md:px-14 lg:px-20 max-w-md transition-opacity duration-200 ${
          artworkReady && !isDeparting ? "opacity-100" : "opacity-0"
        }`}
      >
        <motion.div
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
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
                  <span
                    className="font-serif text-xs sm:text-sm font-medium tracking-widest"
                    style={{ color: accent }}
                  >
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
                        fill={accent}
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

                  <g className={reduceMotion ? undefined : "splash-sl-chug"}>
                    <path d="M6 21 H24 V28 H6 Z" fill="#2b2927" />
                    <path d="M8 21 L11 18.2 H21 L23 21 Z" fill="#47433e" />
                    <rect x="6.5" y="24.2" width="17" height="1.5" fill={accent} />
                    <rect x="24" y="25.5" width="3.5" height="1.8" fill="#5a5650" />
                    <path d="M27 16.5 H39.5 V28 H27 Z" fill="#1f1e1d" />
                    <path d="M25.5 16.5 H41 L40 14.8 H26.5 Z" fill={accent} />
                    <rect x="30" y="18.6" width="6.5" height="4.4" rx="0.9" fill="#f7ebe4" />
                    <path
                      d="M39.5 18 H68.5 C70.4 18 71.5 19.3 71.5 21.5 V26.5 H39.5 Z"
                      fill="#1f1e1d"
                    />
                    <rect x="46" y="18" width="1.2" height="8.5" fill={accent} fillOpacity="0.85" />
                    <rect x="55.5" y="18" width="1.2" height="8.5" fill={accent} fillOpacity="0.85" />
                    <path d="M48.5 18 C48.5 15.2 53.5 15.2 53.5 18 Z" fill="#1f1e1d" />
                    <rect x="57.5" y="15.8" width="3.2" height="2.4" rx="0.8" fill="#2b2927" />
                    <path d="M62 15.8 H70.2 L71.2 25.5 H62 Z" fill="#2b2927" fillOpacity="0.92" />
                    <path d="M62.2 12.2 H66.2 L65.7 18 H62.7 Z" fill="#1f1e1d" />
                    <rect x="61.6" y="11.6" width="5.2" height="1.3" rx="0.5" fill={accent} />
                    <circle cx="71.2" cy="18.2" r="1.5" fill={accent} />
                    <circle cx="71.8" cy="18.2" r="0.8" fill="#fff7ed" />
                    <rect x="27" y="26.4" width="46.5" height="2" rx="0.6" fill={accent} />
                    <path d="M72.5 28.2 L77.5 31.8 H71.5 Z" fill="#2b2927" />
                  </g>

                  {[11, 19].map((cx) => (
                    <g key={cx} className={reduceMotion ? undefined : "splash-wheel-spin"}>
                      <circle cx={cx} cy="30.6" r="2.6" fill="#f9f8f3" stroke="#1f1e1d" strokeWidth="1.4" />
                      <line x1={cx - 1.8} y1="30.6" x2={cx + 1.8} y2="30.6" stroke={accent} strokeWidth="0.9" />
                    </g>
                  ))}

                  {[43, 52, 61].map((cx) => (
                    <g key={cx} className={reduceMotion ? undefined : "splash-wheel-spin"}>
                      <circle cx={cx} cy="30.1" r="3.4" fill="#f9f8f3" stroke="#1f1e1d" strokeWidth="1.5" />
                      <circle cx={cx} cy="30.1" r="1.1" fill={accent} />
                      <line x1={cx - 2.4} y1="30.1" x2={cx + 2.4} y2="30.1" stroke={accent} strokeWidth="0.85" />
                      <line x1={cx} y1="27.7" x2={cx} y2="32.5" stroke={accent} strokeWidth="0.85" />
                    </g>
                  ))}

                  <circle cx="69" cy="31" r="2.2" fill="#f9f8f3" stroke="#1f1e1d" strokeWidth="1.3" />
                  <line
                    x1="43"
                    y1="30.5"
                    x2="61"
                    y2="30.5"
                    stroke={accent}
                    strokeWidth="1.35"
                    strokeLinecap="round"
                  />
                </svg>
              </motion.div>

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
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ backgroundColor: accent }}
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
            </div>
            <div className="text-[11px] text-faint tracking-wide truncate max-w-full">
              {captionText}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
