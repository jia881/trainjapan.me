"use client";

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, ExternalLink, Heart, Plus, Check, TrainFront, Calendar, Eye, Luggage, Ticket, Link2, Mountain, Sparkles, Compass } from 'lucide-react';
import { useMap } from 'react-map-gl/mapbox';
import SafeImage from '@/components/SafeImage';
import AmbientVideoSlide from '@/components/ui/AmbientVideoSlide';
import MobileSheetHandle from '@/components/ui/MobileSheetHandle';
import { ROUTE_AMBIENT_VIDEOS } from '@/data/ambientVideos';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useGalleryCarousel } from '@/hooks/useGalleryCarousel';
import { splitLandmarkName } from '@/lib/landmarks';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages } from '@/lib/i18n/ui';
import { getLocalizedRouteName, getLocalizedStationName } from '@/lib/i18n/helpers';
import { FARE_LEGS } from '@/data/fare_legs';
import { ROUTE_OPERATIONS } from '@/data/rail_calendar';
import { SCENIC_CORRIDORS, ROUTE_ELEVATION_PROFILES, type ElevationStop } from '@/data/scenic_corridors';
import { findStationByName, type RailStation } from '@/lib/stationsData';
import type { Season } from '@/hooks/useMapState';
import { useTrip, tripActions } from '@/hooks/useTrip';

interface TrainType {
  name: string;
  desc: string;
}

interface RouteDetails {
  id: string;
  name: string;
  duration: string;
  stops: string[];
  trainTypes: TrainType[];
  description: string;
  images: string[];
  operator?: string;
  fare?: string;
  frequency?: string;
  reservation?: string;
  passCoverage?: string;
  amenities?: string[];
  website?: string;
  /** Date this entry was last fact-checked (YYYY-MM-DD) */
  verifiedAt?: string;
}

interface RouteDrawerProps {
  routeId: string | null;
  activeSeason?: Season;
  onSelectStation?: (stationId: string) => void;
  onClose: () => void;
  onOpenTrip: () => void;
}

const DRAWER_EASE = [0.32, 0.72, 0, 1] as const;

function Fact({ label, value, wide }: { label: string; value?: string; wide?: boolean }) {
  if (!value) return null;
  return (
    <div className={wide ? 'col-span-2' : 'col-span-2 sm:col-span-1'}>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="text-[14px] text-ink mt-0.5 leading-relaxed">{value}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="font-serif text-[16px] font-bold text-ink">{children}</h3>;
}

export default function RouteDrawer({ routeId, activeSeason = 'spring', onSelectStation, onClose, onOpenTrip }: RouteDrawerProps) {
  const trip = useTrip();
  const locale = useLocale();
  const msg = useMessages();
  const ex = useExtraMessages();
  const locData = useLocalizedData();
  const { 'main-map': map } = useMap();
  const isSaved = !!routeId && trip.savedRoutes.includes(routeId);
  const ops = routeId ? ROUTE_OPERATIONS[routeId] : undefined;
  const isOperatingInActiveSeason = ops ? ops.seasons.includes(activeSeason) : true;
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);
  const [copiedForRoute, setCopiedForRoute] = useState<string | null>(null);
  const [liveMotionEnabled, setLiveMotionEnabled] = useState(true);
  const reduceMotion = useReducedMotion();
  const ambientVideo = routeId ? ROUTE_AMBIENT_VIDEOS[routeId] : undefined;
  const liveLabel = locale === 'ja' ? 'ライブ' : locale === 'en' ? 'Live' : '实景';

  const {
    currentImage,
    setCurrentImage,
    scrollRef,
    handleScroll,
    scrollToImage,
    pauseHandlers,
  } = useGalleryCarousel({
    imageCount: routeDetails?.images.length ?? 0,
    reduceMotion: !!reduceMotion,
    intervalMs: 5000,
    resetKey: routeId,
  });

  useEscapeKey(!!routeId, onClose);

  useEffect(() => {
    if (!routeId) return;
    let cancelled = false;
    import('@/data/route_details.json')
      .then((module) => {
        if (cancelled) return;
        const data = module.default as unknown as Record<string, RouteDetails>;
        setCurrentImage(0);
        setRouteDetails(data[routeId] || null);
      })
      .catch(err => {
        if (cancelled) return;
        console.error("Failed to load route details", err);
        setRouteDetails(null);
      });
    return () => {
      cancelled = true;
    };
  }, [routeId, setCurrentImage]);

  const handleJumpStation = (st: RailStation) => {
    onSelectStation?.(st.id);
    if (map) {
      const isWide = typeof window !== 'undefined' && window.innerWidth >= 900;
      map.flyTo({
        center: [st.lng, st.lat],
        zoom: st.tier === 'hub' ? 10.5 : 12,
        padding: isWide ? { top: 80, bottom: 80, left: 360, right: 460 } : { top: 80, bottom: 100, left: 24, right: 24 },
        duration: reduceMotion ? 0 : 1200,
        essential: true,
      });
    }
  };

  const t = routeId ? ROUTE_TRANSLATIONS[routeId] : undefined;
  // Names carry an English suffix like "桥立号 (Hashidate)"; the subtitle already shows it
  const title = routeId
    ? splitLandmarkName(getLocalizedRouteName(routeId, locale, routeDetails?.name ?? '')).title
    : '';
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const mobileExpanded = !!routeId && expandedRouteId === routeId;
  const isCopied = !!routeId && copiedForRoute === routeId;
  const scenicCorridors = routeId ? SCENIC_CORRIDORS.filter((c) => c.routeId === routeId) : [];
  const elevationProfile = routeId ? ROUTE_ELEVATION_PROFILES[routeId] : undefined;

  const hidden = reduceMotion
    ? { opacity: 0 }
    : isMobile
      ? { transform: 'translateY(100%)' }
      : { transform: 'translateX(100%)' };
  const shown = reduceMotion ? { opacity: 1 } : { transform: 'translate3d(0, 0, 0)' };

  const handleCopyShareLink = () => {
    if (!routeId) return;
    const url = `${window.location.origin}${window.location.pathname}?route=${encodeURIComponent(routeId)}${window.location.hash}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedForRoute(routeId);
  };

  if (!routeId || !routeDetails) return null;
  const locRoute = locData?.routeDetails?.[routeId];
  const locOp = locData?.railOps?.[routeId];
  const displayStops = locRoute?.stops ?? routeDetails.stops;
  const displayAmenities = locRoute?.amenities ?? routeDetails.amenities;
  const displayTrainTypes = locRoute?.trainTypes ?? routeDetails.trainTypes;
  const activeSeasonFull = ex.drawerExtra.seasonFullLabels[activeSeason];

  return (
        <motion.aside
          aria-label={title}
          initial={hidden}
          animate={{ ...shown, transition: { duration: 0.42, ease: DRAWER_EASE } }}
          className={`fixed inset-x-0 bottom-0 sm:inset-x-auto sm:top-0 sm:right-0 sm:bottom-0 ${
            mobileExpanded ? 'h-[90dvh]' : 'h-[52dvh]'
          } sm:h-full w-full sm:w-[440px] z-[100] overflow-y-auto custom-scrollbar glass-panel rounded-t-3xl sm:rounded-none transition-[height] duration-300 ease-out text-ink select-text`}
        >
          {/* Mobile half-sheet grabber & swipe handle */}
          <MobileSheetHandle
            expanded={mobileExpanded}
            onExpand={() => setExpandedRouteId(routeId)}
            onCollapse={() => setExpandedRouteId(null)}
            onClose={onClose}
            expandAriaLabel={msg.drawer.expandRoute}
            collapseAriaLabel={msg.drawer.collapseRoute}
            expandText={msg.drawer.expandRoute}
            collapseText={msg.drawer.collapseRoute}
          />

          {/* Cover gallery */}
          <div
            className="relative w-full h-[188px] sm:h-[300px] bg-ink group select-none"
            {...pauseHandlers}
          >
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="w-full h-full flex overflow-x-auto snap-x snap-mandatory hide-scrollbar"
            >
              {routeDetails.images.map((img, idx) =>
                idx === 0 && ambientVideo ? (
                  <AmbientVideoSlide
                    key={`${routeId}-video`}
                    src={ambientVideo.src}
                    poster={ambientVideo.poster || img}
                    alt={`${routeDetails.name} 1`}
                    active={currentImage === 0}
                    enabled={liveMotionEnabled}
                    reduceMotion={!!reduceMotion}
                    fallback={
                      <div className="w-full h-full shrink-0 snap-center flex items-center justify-center bg-wash text-muted">
                        <TrainFront size={32} />
                      </div>
                    }
                  />
                ) : (
                  <SafeImage
                    key={`${routeId}-${idx}`}
                    src={img}
                    alt={`${routeDetails.name} ${idx + 1}`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    className="w-full h-full shrink-0 snap-center object-cover"
                    fallback={
                      <div className="w-full h-full shrink-0 snap-center flex items-center justify-center bg-wash text-muted">
                        <TrainFront size={32} />
                      </div>
                    }
                  />
                )
              )}
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />

            <button
              onClick={onClose}
              className="tactile-btn absolute top-4 right-4 w-9 h-9 rounded-full glass-clear-dark text-white flex items-center justify-center cursor-pointer"
              aria-label={msg.drawer.closeRouteAria}
            >
              <X size={18} />
            </button>

            <div className="absolute top-4 left-4 flex items-center gap-2 flex-wrap max-w-[calc(100%-72px)]">
              <button
                onClick={() => routeId && tripActions.toggleSavedRoute(routeId)}
                aria-pressed={isSaved}
                className={`tactile-btn h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-medium cursor-pointer ${
                  isSaved ? 'glass-clear text-clay' : 'glass-clear-dark text-white'
                }`}
              >
                <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} />
                {isSaved ? msg.drawer.saved : msg.drawer.save}
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label={msg.drawer.shareRouteAria}
                className={`tactile-btn h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-medium cursor-pointer ${
                  isCopied ? 'bg-emerald-600 text-white shadow-sm' : 'glass-clear-dark text-white'
                }`}
              >
                {isCopied ? <Check size={14} /> : <Link2 size={14} />}
                {isCopied ? msg.drawer.copied : msg.drawer.share}
              </button>

              {ambientVideo && !reduceMotion && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !liveMotionEnabled;
                    setLiveMotionEnabled(next);
                    if (next && currentImage !== 0) scrollToImage(0);
                  }}
                  aria-pressed={liveMotionEnabled && currentImage === 0}
                  className={`tactile-btn h-9 px-3 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium cursor-pointer ${
                    liveMotionEnabled && currentImage === 0
                      ? 'glass-clear text-ink'
                      : 'glass-clear-dark text-white/85'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      liveMotionEnabled && currentImage === 0
                        ? 'bg-emerald-500 animate-pulse'
                        : 'bg-white/55'
                    }`}
                  />
                  {liveLabel}
                </button>
              )}
            </div>

            {routeDetails.images.length > 1 && (
              <>
                <button
                  onClick={() => scrollToImage((currentImage - 1 + routeDetails.images.length) % routeDetails.images.length)}
                  className="tactile-btn absolute top-1/2 left-3 -translate-y-1/2 w-9 h-9 rounded-full glass-clear-dark text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  aria-label={msg.drawer.prevImage}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => scrollToImage((currentImage + 1) % routeDetails.images.length)}
                  className="tactile-btn absolute top-1/2 right-3 -translate-y-1/2 w-9 h-9 rounded-full glass-clear-dark text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  aria-label={msg.drawer.nextImage}
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}

            <div className="pointer-events-none absolute bottom-0 left-0 right-0 px-6 pb-5 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-serif text-[28px] sm:text-[30px] font-bold leading-tight text-white">
                  {title}
                </h2>
                {t && (
                  <p className="mt-1 text-[13px] text-white/75 truncate">
                    {t.ja} · {t.en}
                  </p>
                )}
              </div>
              {routeDetails.images.length > 1 && (
                <div className="pointer-events-auto flex gap-1.5 pb-1.5 shrink-0">
                  {routeDetails.images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => scrollToImage(idx)}
                      className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                        idx === currentImage ? 'w-4 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'
                      }`}
                      aria-label={`切换到图片 ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="px-6 py-6 flex flex-col gap-7">
            {/* Key facts */}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Fact label={msg.drawer.durationLabel} value={locRoute?.duration ?? routeDetails.duration} wide />
              <Fact label={msg.drawer.fareLabel} value={locRoute?.fare ?? routeDetails.fare} wide />
              <Fact label={msg.drawer.operatorLabel} value={locRoute?.operator ?? routeDetails.operator} />
              <Fact label={msg.drawer.frequencyLabel} value={locRoute?.frequency ?? routeDetails.frequency} />
              <Fact label={msg.drawer.reservationLabel} value={locRoute?.reservation ?? routeDetails.reservation} wide />
            </dl>

            {(locRoute?.passCoverage ?? routeDetails.passCoverage) && (
              <div className="border-l-2 border-clay pl-4 py-0.5">
                <div className="text-[12px] font-medium text-clay">{msg.drawer.passCoverageLabel}</div>
                <p className="text-[14px] text-ink-2 mt-1 leading-relaxed">
                  {locRoute?.passCoverage ?? routeDetails.passCoverage}
                </p>
                {routeDetails.verifiedAt && (
                  <p className="text-[11px] text-faint mt-1.5">{ex.drawerExtra.verifiedInfo(routeDetails.verifiedAt)}</p>
                )}
              </div>
            )}

            {ops && (
              <section className="rounded-2xl border border-line bg-wash/60 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                    <Calendar size={14} className="text-clay shrink-0" />
                    <span>{ex.drawerExtra.opsTitle}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                      isOperatingInActiveSeason
                        ? 'bg-emerald-500/12 text-emerald-800 border-emerald-500/25'
                        : 'bg-amber-500/12 text-amber-900 border-amber-500/30'
                    }`}
                  >
                    {isOperatingInActiveSeason
                      ? ex.drawerExtra.opsRunning(activeSeasonFull)
                      : ex.drawerExtra.opsSuspended(activeSeasonFull)}
                  </span>
                </div>

                <div className="text-[12.5px] text-ink-2 leading-relaxed space-y-1">
                  <div>
                    <span className="font-medium text-ink">{ex.drawerExtra.opsFrequency}</span>
                    {locOp?.scheduleSummary ?? ops.scheduleSummary}
                  </div>
                  <div className="text-muted">{locOp?.seasonalNote ?? ops.seasonalNote}</div>
                </div>

                {(locOp?.scenicSeatTip ?? ops.scenicSeatTip) && (
                  <div className="rounded-xl bg-white/80 border border-line px-3 py-2 text-[12px] text-ink-2 flex items-start gap-2">
                    <Eye size={14} className="text-clay shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium text-ink">{ex.drawerExtra.opsScenicSeat}</span>
                      {locOp?.scenicSeatTip ?? ops.scenicSeatTip}
                    </div>
                  </div>
                )}

                {(locOp?.oversizedBaggageRule ?? ops.oversizedBaggageRule) && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[12px] text-amber-950 flex items-start gap-2">
                    <Luggage size={14} className="text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium">{ex.drawerExtra.opsOversizedBaggage}</span>
                      {locOp?.oversizedBaggageRule ?? ops.oversizedBaggageRule}
                    </div>
                  </div>
                )}

                <div className="rounded-xl bg-white/80 border border-line px-3 py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 text-[12px] leading-relaxed">
                    <div className="flex items-center gap-1.5 font-medium text-ink">
                      <Ticket size={13} className="text-clay shrink-0" />
                      <span className="truncate">{ex.drawerExtra.opsBookingChannel}{locOp?.bookingName ?? ops.booking.name}</span>
                    </div>
                    <p className="text-muted mt-0.5">{locOp?.bookingHint ?? ops.booking.windowHint}</p>
                  </div>
                  <a
                    href={ops.booking.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn shrink-0 px-2.5 py-1 rounded-lg bg-clay/10 hover:bg-clay text-clay hover:text-white border border-clay/30 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{ex.drawerExtra.opsBookingLink}</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </section>
            )}

            {scenicCorridors.length > 0 && (
              <section className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-amber-950">
                  <Sparkles size={14} className="text-amber-600 shrink-0" />
                  <span>{ex.drawerExtra.scenicCorridorTitle}</span>
                </div>
                <div className="space-y-2.5">
                  {scenicCorridors.map((c) => {
                    const locC = locData?.scenicCorridors?.[c.id];
                    return (
                    <div
                      key={c.id}
                      className="rounded-xl bg-paper/90 border border-amber-500/20 p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 text-[10.5px] font-medium mb-1">
                            {locC?.badge ?? c.badge}
                          </span>
                          <div className="text-[13.5px] font-semibold text-ink">{locC?.title ?? c.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (mobileExpanded) setExpandedRouteId(null);
                            map?.flyTo({
                              center: c.camera.center,
                              zoom: c.camera.zoom,
                              pitch: c.camera.pitch ?? 45,
                              bearing: c.camera.bearing ?? 0,
                              duration: reduceMotion ? 0 : 1200,
                              essential: true,
                            });
                          }}
                          className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11.5px] font-medium cursor-pointer shadow-xs"
                        >
                          <Compass size={12} />
                          <span>{msg.drawer.focusMap}</span>
                        </button>
                      </div>
                      <p className="text-[12px] text-ink-2 leading-relaxed">{locC?.description ?? c.description}</p>
                      <p className="text-[11.5px] text-amber-900 bg-amber-500/10 rounded-lg px-2.5 py-1.5">
                        <span className="font-semibold">{ex.drawerExtra.opsScenicSeat}</span>
                        {locC?.seatSide ?? c.seatSide}
                      </p>
                    </div>
                    );
                  })}
                </div>
              </section>
            )}

            {elevationProfile && elevationProfile.length >= 2 && (
              <ElevationProfileCard
                profile={elevationProfile}
                onJumpStation={handleJumpStation}
              />
            )}

            {routeId && <TripLegs key={routeId} routeId={routeId} onOpenTrip={onOpenTrip} />}

            <section className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <SectionTitle>{ex.drawerExtra.stopsTitle}</SectionTitle>
                {onSelectStation && (
                  <span className="text-[11px] text-muted">{ex.drawerExtra.stopsHint}</span>
                )}
              </div>
              <ol className="flex flex-wrap items-center gap-y-2 text-[14px] text-ink-2">
                {routeDetails.stops.map((stop, idx) => {
                  const matchedStation = onSelectStation ? findStationByName(stop) : null;
                  const stopLabel = displayStops[idx] ?? stop;
                  const dotClass =
                    idx === 0 || idx === routeDetails.stops.length - 1 ? 'bg-clay' : 'bg-line-strong';
                  return (
                    <li key={idx} className="flex items-center">
                      {matchedStation ? (
                        <button
                          type="button"
                          onClick={() => handleJumpStation(matchedStation)}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 -mx-1 rounded-md hover:bg-wash hover:text-clay transition-colors cursor-pointer"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          <span>{stopLabel}</span>
                        </button>
                      ) : (
                        <span className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          {stopLabel}
                        </span>
                      )}
                      {idx < routeDetails.stops.length - 1 && <span className="w-4 h-px bg-line-strong mx-2" />}
                    </li>
                  );
                })}
              </ol>
            </section>

            <section className="flex flex-col gap-3">
              <SectionTitle>{msg.drawer.amenitiesLabel}</SectionTitle>
              <p className="text-[15px] leading-[1.85] text-ink-2">
                {locRoute?.description ?? routeDetails.description}
              </p>
            </section>

            {displayTrainTypes?.length > 0 && (
              <section className="flex flex-col gap-1">
                <SectionTitle>{ex.drawerExtra.trainTypesTitle}</SectionTitle>
                <ul className="divide-y divide-line">
                  {displayTrainTypes.map((train, idx) => (
                    <li key={idx} className="py-3">
                      <div className="text-[14px] font-medium text-ink">{train.name}</div>
                      <p className="text-[13px] text-muted mt-0.5 leading-relaxed">{train.desc}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {displayAmenities && displayAmenities.length > 0 && (
              <section className="flex flex-col gap-3">
                <SectionTitle>{ex.drawerExtra.amenitiesTitle}</SectionTitle>
                <div className="flex flex-wrap gap-1.5">
                  {displayAmenities.map((item, idx) => (
                    <span key={idx} className="px-2.5 py-1 text-[12px] text-ink-2 bg-wash rounded-full">
                      {item}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {routeDetails.website && (
              <a
                href={routeDetails.website}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-ink hover:bg-ink-2 text-white text-[14px] font-medium"
              >
                {ex.drawerExtra.officialWebsite} <ExternalLink size={14} />
              </a>
            )}
          </div>
        </motion.aside>
  );
}

/** Common rides on this route, addable to the trip in one click */
function TripLegs({ routeId, onOpenTrip }: { routeId: string; onOpenTrip: () => void }) {
  const trip = useTrip();
  const msg = useMessages();
  const ex = useExtraMessages();
  const locData = useLocalizedData();
  const [added, setAdded] = useState<Record<string, number>>({});
  const legs = FARE_LEGS.filter((l) => l.routeIds.includes(routeId));
  if (legs.length === 0) return null;

  // New rides go on the latest day that already has one, so a trip fills in order
  const day = trip.legs.reduce((d, l) => Math.max(d, l.day), 1);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <SectionTitle>{ex.drawerExtra.addToTripSection}</SectionTitle>
        <button onClick={onOpenTrip} className="text-[12px] text-clay hover:text-clay-deep cursor-pointer">
          {ex.drawerExtra.viewInTrip}
        </button>
      </div>
      <ul className="rounded-xl border border-line divide-y divide-line">
        {legs.map((l) => {
          const locLeg = locData?.fareLegs?.[l.id];
          return (
          <li key={l.id} className="flex items-center gap-3 px-3 py-2">
            <div className="flex-1 min-w-0">
              <div className="text-[14px] text-ink">{locLeg?.from ?? l.from} → {locLeg?.to ?? l.to}</div>
              <div className="text-[12px] text-muted tabular-nums">¥{l.fare.toLocaleString()} · {locLeg?.duration ?? l.duration}</div>
            </div>
            {added[l.id] ? (
              <span className="text-[12px] text-clay flex items-center gap-1 shrink-0">
                <Check size={13} /> {ex.drawerExtra.addedToTrip}
              </span>
            ) : (
              <button
                onClick={() => {
                  tripActions.addLeg({ day, legId: l.id });
                  setAdded((a) => ({ ...a, [l.id]: day }));
                }}
                className="tactile-btn shrink-0 h-8 px-2.5 rounded-lg bg-wash hover:bg-clay-soft text-ink-2 hover:text-clay text-[12px] flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> {msg.pathfinder.dayOption(day)}
              </button>
            )}
          </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Interactive SVG terrain elevation profile along notable mountain/coastal passes */
function ElevationProfileCard({
  profile,
  onJumpStation,
}: {
  profile: ElevationStop[];
  onJumpStation: (st: RailStation) => void;
}) {
  const locale = useLocale();
  const ex = useExtraMessages();
  const width = 360;
  const height = 122;
  const padX = 28;
  const padTop = 22;
  const padBottom = 30;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const minM = Math.min(...profile.map((p) => p.elevationM));
  const maxM = Math.max(...profile.map((p) => p.elevationM));
  const spanM = Math.max(20, maxM - minM);

  const coords = profile.map((pt, i) => {
    const x = profile.length === 1 ? width / 2 : padX + (i / (profile.length - 1)) * chartW;
    const y = padTop + chartH - ((pt.elevationM - minM) / spanM) * chartH;
    const matched = findStationByName(pt.station);
    const label = matched ? getLocalizedStationName(matched, locale) : pt.station;
    return { ...pt, x, y, matched, label };
  });

  const linePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    `M ${coords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} ` +
    coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ') +
    ` L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`;

  return (
    <section className="rounded-2xl border border-line bg-wash/55 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <Mountain size={14} className="text-clay shrink-0" />
          <span>{ex.drawerExtra.elevationTitle}</span>
        </div>
        <span className="text-[11px] text-muted tabular-nums">
          MAX {maxM}m · MIN {minM}m
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible rounded-xl bg-paper/90 border border-hair p-1"
        role="img"
        aria-label={ex.drawerExtra.elevationTitle}
      >
        <defs>
          <linearGradient id="rail-elev-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c4623f" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#c4623f" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          y1={padTop}
          x2={width - padX}
          y2={padTop}
          stroke="#e4ddd3"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={padTop + chartH}
          x2={width - padX}
          y2={padTop + chartH}
          stroke="#d6cfc3"
          strokeWidth="1"
        />

        <path d={areaPath} fill="url(#rail-elev-grad)" />
        <polyline
          fill="none"
          stroke="#c4623f"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={linePoints}
        />

        {coords.map((pt, idx) => {
          const isPeak = pt.elevationM === maxM;
          return (
            <g
              key={`${pt.station}-${idx}`}
              role={pt.matched ? 'button' : undefined}
              tabIndex={pt.matched ? 0 : undefined}
              onClick={() => pt.matched && onJumpStation(pt.matched)}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && pt.matched) {
                  e.preventDefault();
                  onJumpStation(pt.matched);
                }
              }}
              className={pt.matched ? 'cursor-pointer' : undefined}
            >
              <title>
                {pt.label} ({pt.elevationM}m)
              </title>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isPeak ? 5 : 4}
                fill={isPeak ? '#c4623f' : '#ffffff'}
                stroke="#c4623f"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={Math.max(11, pt.y - 8)}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={isPeak ? '700' : '500'}
                fill={isPeak ? '#a14322' : '#6c655c'}
              >
                {pt.elevationM}m
              </text>
              <text
                x={pt.x}
                y={padTop + chartH + 15}
                textAnchor="middle"
                fontSize="9.5"
                fill="#3d3832"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap gap-1.5">
        {coords.map((pt) => {
          const badge = `${pt.label} ${pt.elevationM}m`;
          return pt.matched ? (
            <button
              key={pt.station}
              type="button"
              onClick={() => onJumpStation(pt.matched!)}
              className="px-2 py-0.5 rounded-md bg-paper hover:bg-clay/10 border border-hair hover:border-clay/35 text-[11px] text-ink-2 hover:text-clay cursor-pointer transition-colors"
            >
              {badge}
            </button>
          ) : (
            <span
              key={pt.station}
              className="px-2 py-0.5 rounded-md bg-paper/75 border border-hair text-[11px] text-muted"
            >
              {badge}
            </span>
          );
        })}
      </div>
    </section>
  );
}
