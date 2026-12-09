"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMessages } from "@/hooks/useLocale";

interface SplashScreenProps {
  /** True once the underlying Mapbox canvas has fired onLoad (or failed/missing token). */
  isMapReady: boolean;
  /** Optional seasonal kigo label synced with the active season theme. */
  kigo?: string;
}

const MIN_DISPLAY_MS = 520;
const MAX_WAIT_MS = 4000;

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

  const readyToExit = dismissed || timedOut || (isMapReady && minElapsed);

  return (
    <AnimatePresence>
      {!readyToExit && (
        <motion.div
          key="japan-map-splash"
          role="status"
          aria-live="polite"
          aria-label={t.map.loading}
          initial={{ opacity: 1 }}
          exit={
            reduceMotion
              ? { opacity: 0, transition: { duration: 0.2 } }
              : {
                  opacity: 0,
                  scale: 1.015,
                  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                }
          }
          className="fixed inset-0 z-50 overflow-hidden bg-[#f9f8f3] select-none pointer-events-none no-print"
        >
          {/* Full-bleed watercolor illustration with gentle Ken Burns breath */}
          <motion.div
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 1.035 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 pointer-events-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/splash-hero.webp"
              alt=""
              aria-hidden="true"
              decoding="async"
              fetchPriority="high"
              className="w-full h-full object-cover object-[76%_50%] sm:object-[68%_50%] lg:object-right"
            />
          </motion.div>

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

              {/* Hairline railway loading track */}
              <div className="w-56 sm:w-64 mt-3 flex flex-col gap-2">
                <div className="relative h-[2.5px] w-full rounded-full bg-ink/10 overflow-hidden">
                  <motion.div
                    className="absolute inset-y-0 left-0 rounded-full bg-clay"
                    initial={{ width: "12%" }}
                    animate={{ width: isMapReady ? "100%" : "82%" }}
                    transition={
                      isMapReady
                        ? { duration: 0.32, ease: [0.22, 1, 0.36, 1] }
                        : { duration: 3.0, ease: [0.16, 1, 0.3, 1] }
                    }
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted/90 tracking-wider">
                  <span>{t.map.loading}</span>
                  <span className="font-mono text-[10px] text-faint uppercase">
                    Japan Rail · Four Seasons
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
