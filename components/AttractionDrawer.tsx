'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useMap } from 'react-map-gl/mapbox';
import SafeImage from '@/components/SafeImage';
import AmbientVideoSlide from '@/components/ui/AmbientVideoSlide';
import MobileSheetHandle from '@/components/ui/MobileSheetHandle';
import { ATTRACTION_AMBIENT_VIDEOS } from '@/data/ambientVideos';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useGalleryCarousel } from '@/hooks/useGalleryCarousel';
import {
  Calendar,
  Compass,
  Heart,
  MapPin,
  TrainFront,
  Thermometer,
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Navigation,
} from 'lucide-react';
import type { Attraction, RouteFeature, Season } from '@/hooks/useMapState';
import {
  CALENDAR_MONTH_SEASONS,
  getAttractionGallery,
  SEASON_THEME_CONFIG,
  splitLandmarkName,
} from '@/lib/landmarks';
import { useTrip, tripActions } from '@/hooks/useTrip';
import {
  findNearbyRoutes,
  loadLowResRoutes,
  type NearbyRouteHit,
} from '@/lib/routesData';
import { findLegsForAttraction } from '@/lib/stationsData';
import {
  findNearestSeasonCity,
  formatCnMonthDay,
  type LiveKoyoSnapshot,
  type LiveSakuraSnapshot,
} from '@/lib/liveSeasons';
import { findNearestStation, type AmedasSnapshot } from '@/lib/amedas';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages } from '@/lib/i18n/ui';
import {
  getLocalizedAttractionName,
  getLocalizedRouteName,
  getLocalizedStationName,
} from '@/lib/i18n/helpers';

interface AttractionDrawerProps {
  attraction: Attraction | null;
  activeSeason: Season;
  liveSakura?: LiveSakuraSnapshot | null;
  liveKoyo?: LiveKoyoSnapshot | null;
  amedasSnapshot?: AmedasSnapshot | null;
  onSelectRoute?: (routeId: string) => void;
  onSelectStation?: (stationId: string) => void;
  onOpenTrip?: () => void;
  onFocusMap?: (poi: Attraction) => void;
  onClose: () => void;
}

const DRAWER_EASE = [0.22, 1, 0.36, 1] as const;

interface AttractionGalleryProps {
  attraction: Attraction;
  title: string;
  theme: (typeof SEASON_THEME_CONFIG)[Season];
  isSaved: boolean;
  reduceMotion: boolean;
  onToggleSave: () => void;
  onClose: () => void;
}

function AttractionGallery({
  attraction,
  title,
  theme,
  isSaved,
  reduceMotion,
  onToggleSave,
  onClose,
}: AttractionGalleryProps) {
  const locale = useLocale();
  const t = useMessages();
  const [liveMotionEnabled, setLiveMotionEnabled] = useState(true);
  const ambientVideo = ATTRACTION_AMBIENT_VIDEOS[String(attraction.id)];
  const liveLabel = locale === 'ja' ? 'ライブ' : locale === 'en' ? 'Live' : '实景';
  const images = useMemo(() => getAttractionGallery(attraction), [attraction]);
  const {
    currentImage,
    scrollRef,
    handleScroll,
    scrollToImage,
    pauseHandlers,
  } = useGalleryCarousel({
    imageCount: images.length,
    reduceMotion,
    intervalMs: 5500,
  });

  return (
    <div
      className="relative h-48 sm:h-64 w-full bg-wash overflow-hidden group select-none"
      {...pauseHandlers}
    >
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="w-full h-full flex overflow-x-auto snap-x snap-mandatory hide-scrollbar"
      >
        {images.map((img, idx) =>
          idx === 0 && ambientVideo ? (
            <AmbientVideoSlide
              key={`${attraction.id}-video`}
              src={ambientVideo.src}
              poster={ambientVideo.poster || img}
              alt={`${title} 1`}
              active={currentImage === 0}
              enabled={liveMotionEnabled}
              reduceMotion={reduceMotion}
              fallback={
                <div className="w-full h-full shrink-0 snap-center flex items-center justify-center text-muted">
                  <MapPin size={32} />
                </div>
              }
            />
          ) : (
            <SafeImage
              key={`${attraction.id}-${idx}`}
              src={img}
              alt={`${title} ${idx + 1}`}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'low'}
              className="w-full h-full shrink-0 snap-center object-cover"
              fallback={
                <div className="w-full h-full shrink-0 snap-center flex items-center justify-center text-muted">
                  <MapPin size={32} />
                </div>
              }
            />
          )
        )}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-black/25" />

      <div className="absolute top-4 left-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={isSaved}
          className={`tactile-btn h-9 px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-medium cursor-pointer ${
            isSaved ? 'glass-clear text-clay' : 'glass-clear-dark text-white'
          }`}
        >
          <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} />
          {isSaved ? t.drawer.saved : t.drawer.save}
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

      <button
        type="button"
        onClick={onClose}
        aria-label={t.drawer.closeAttractionAria}
        className="tactile-btn absolute top-4 right-4 w-9 h-9 rounded-full glass-clear-dark text-white flex items-center justify-center cursor-pointer"
      >
        <X size={18} />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollToImage((currentImage - 1 + images.length) % images.length)}
            className="tactile-btn absolute top-1/2 left-3 -translate-y-1/2 w-9 h-9 rounded-full glass-clear-dark text-white flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
            aria-label="上一张景点照片"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => scrollToImage((currentImage + 1) % images.length)}
            className="tactile-btn absolute top-1/2 right-3 -translate-y-1/2 w-9 h-9 rounded-full glass-clear-dark text-white flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
            aria-label="下一张景点照片"
          >
            <ChevronRight size={18} />
          </button>
        </>
      )}

      <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {attraction.season_tags.map((tag) => {
            const cfg = SEASON_THEME_CONFIG[tag as Season];
            if (!cfg) return null;
            return (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-paper/92 backdrop-blur-sm text-ink shadow-sm"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cfg.accent }}
                />
                {cfg.sealLabel}
              </span>
            );
          })}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {images.length > 1 && (
            <div className="pointer-events-auto flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/30 backdrop-blur-sm">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToImage(idx)}
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                    idx === currentImage ? 'w-4 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'
                  }`}
                  aria-label={`切换到景点照片 ${idx + 1}`}
                />
              ))}
            </div>
          )}
          <span
            className="w-7 h-7 rounded-md border border-white/60 flex items-center justify-center text-[13px] font-serif font-bold text-white shadow-sm shrink-0"
            style={{ backgroundColor: theme.accent }}
          >
            {theme.sealChar}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function AttractionDrawer({
  attraction,
  activeSeason,
  liveSakura,
  liveKoyo,
  amedasSnapshot,
  onSelectRoute,
  onSelectStation,
  onOpenTrip,
  onFocusMap,
  onClose,
}: AttractionDrawerProps) {
  const trip = useTrip();
  const locale = useLocale();
  const t = useMessages();
  const ex = useExtraMessages();
  const locData = useLocalizedData();
  const isSaved = !!attraction && trip.savedAttractions.includes(attraction.id);
  const reduceMotion = useReducedMotion();
  const { 'main-map': mainMap, current: currentMap } = useMap();
  const map = mainMap ?? currentMap;
  const [routes, setRoutes] = useState<RouteFeature[]>([]);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [lastAddedKey, setLastAddedKey] = useState<string | null>(null);
  const [expandedAttractionId, setExpandedAttractionId] = useState<string | null>(null);

  useEscapeKey(!!attraction, onClose);

  const handleFocusAttraction = () => {
    if (!attraction) return;
    if (map) {
      const isWide = typeof window !== 'undefined' && window.innerWidth >= 900;
      map.flyTo({
        center: [attraction.lng, attraction.lat],
        zoom: Math.max((attraction.minZoom || 5) + 3.5, 10.2),
        padding: isWide ? { top: 80, bottom: 80, left: 360, right: 440 } : { top: 80, bottom: 80, left: 24, right: 24 },
        duration: 1300,
        essential: true,
      });
    }
    onFocusMap?.(attraction);
  };

  useEffect(() => {
    if (!attraction || routes.length > 0) return;
    let cancelled = false;
    loadLowResRoutes()
      .then((fc) => {
        if (!cancelled) setRoutes(fc.features);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [attraction, routes.length]);

  const nearbyRoutes = useMemo<NearbyRouteHit[]>(() => {
    if (!attraction || routes.length === 0) return [];
    return findNearbyRoutes(routes, attraction.lng, attraction.lat, 35, 5);
  }, [attraction, routes]);

  const { nearestStation, legs: suggestedLegs } = useMemo(() => {
    if (!attraction) return { nearestStation: null, legs: [] };
    return findLegsForAttraction(
      attraction.lng,
      attraction.lat,
      nearbyRoutes.map((r) => r.id),
      4
    );
  }, [attraction, nearbyRoutes]);

  const clampedDay = Math.min(Math.max(1, selectedDay), trip.days);

  const nearestSakura = useMemo(() => {
    if (!attraction || !liveSakura) return null;
    return findNearestSeasonCity(liveSakura.cities, attraction.lng, attraction.lat, 120);
  }, [attraction, liveSakura]);

  const nearestKoyo = useMemo(() => {
    if (!attraction || !liveKoyo) return null;
    return findNearestSeasonCity(liveKoyo.cities, attraction.lng, attraction.lat, 120);
  }, [attraction, liveKoyo]);

  const nearestWeather = useMemo(() => {
    if (!attraction || !amedasSnapshot) return null;
    return findNearestStation(amedasSnapshot, attraction.lng, attraction.lat, 65);
  }, [attraction, amedasSnapshot]);

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const mobileExpanded = !!attraction && expandedAttractionId === attraction.id;
  const hidden = reduceMotion
    ? { opacity: 0 }
    : isMobile
      ? { transform: 'translateY(100%)' }
      : { transform: 'translateX(100%)' };
  const shown = reduceMotion ? { opacity: 1 } : { transform: 'translate3d(0, 0, 0)' };
  const nameParts = attraction ? splitLandmarkName(attraction.name) : null;
  const primarySeason =
    attraction && attraction.season_tags.length > 0
      ? attraction.season_tags.includes(activeSeason)
        ? activeSeason
        : (attraction.season_tags[0] as Season)
      : activeSeason;
  const theme = SEASON_THEME_CONFIG[primarySeason] ?? SEASON_THEME_CONFIG.spring;

  const locPoi = attraction ? locData?.attractions?.[attraction.id] : undefined;
  const displayName = attraction
    ? locPoi?.name
      ? { title: splitLandmarkName(locPoi.name).title, subtitle: splitLandmarkName(locPoi.name).subtitle ?? nameParts?.subtitle ?? null }
      : getLocalizedAttractionName(attraction.name, locale)
    : null;
  const displayDesc = locPoi?.description ?? attraction?.description ?? '';

  if (!attraction || !nameParts || !displayName) return null;

  return (
        <motion.aside
          aria-label={displayName.title}
          initial={hidden}
          animate={{ ...shown, transition: { duration: 0.42, ease: DRAWER_EASE } }}
          className={`fixed inset-x-0 bottom-0 sm:inset-x-auto sm:top-0 sm:right-0 sm:bottom-0 ${
            mobileExpanded ? 'h-[90dvh]' : 'h-[52dvh]'
          } sm:h-full w-full sm:w-[420px] z-[100] overflow-y-auto custom-scrollbar glass-panel rounded-t-3xl sm:rounded-none transition-[height] duration-300 ease-out text-ink select-text`}
        >
          {/* Mobile half-sheet grabber & swipe handle */}
          <MobileSheetHandle
            expanded={mobileExpanded}
            onExpand={() => setExpandedAttractionId(attraction.id)}
            onCollapse={() => setExpandedAttractionId(null)}
            onClose={onClose}
            expandAriaLabel={t.drawer.expandAttraction}
            collapseAriaLabel={t.drawer.collapseAttraction}
            expandText={t.drawer.expandAttraction}
            collapseText={t.drawer.collapseAttraction}
          />

          {/* Multi-photo gallery */}
          <AttractionGallery
            key={attraction.id}
            attraction={attraction}
            title={displayName.title}
            theme={theme}
            isSaved={isSaved}
            reduceMotion={!!reduceMotion}
            onToggleSave={() => tripActions.toggleSavedAttraction(attraction.id)}
            onClose={onClose}
          />

          <div className="p-6 space-y-5">
            {/* Title + Subtitle */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-2xl font-serif font-bold tracking-tight text-ink leading-snug">
                  {displayName.title}
                </h2>
                {displayName.subtitle && (
                  <p className="text-xs font-medium text-muted tracking-wide mt-0.5">
                    {displayName.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleFocusAttraction}
                className="tactile-btn shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full glass-frosted text-xs font-medium text-ink transition-colors cursor-pointer"
              >
                <Compass size={13} className="text-clay" />
                <span>{t.drawer.focusMap}</span>
              </button>
            </div>

            {/* Editorial intro */}
            <p className="text-sm leading-relaxed text-ink-2">
              {displayDesc}
            </p>

            {/* 12-month best-season strip */}
            <div className="p-3.5 rounded-xl bg-wash/60 border border-line space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <Calendar size={13} className="text-clay" />
                  {ex.drawerExtra.seasonCalendarTitle}
                </span>
                <span className="text-[11px] text-muted">
                  {attraction.season_tags
                    .map((tag) => ex.drawerExtra.seasonSealLabels[tag as Season] ?? tag)
                    .join(' · ')}
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                {CALENDAR_MONTH_SEASONS.map(({ month, season }) => {
                  const active = attraction.season_tags.includes(season);
                  const cfg = SEASON_THEME_CONFIG[season];
                  return (
                    <div key={month} className="flex flex-col items-center gap-1">
                      <span
                        className={`w-full h-2.5 rounded-sm transition-opacity ${
                          active ? 'opacity-100' : 'opacity-20 bg-faint/40'
                        }`}
                        style={active ? { backgroundColor: cfg.accent } : undefined}
                        title={`${month}月 · ${cfg.sealLabel}`}
                      />
                      <span
                        className={`text-[10px] tabular-nums ${
                          active ? 'font-medium text-ink' : 'text-faint'
                        }`}
                      >
                        {month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Matched JMC live phenology & AMeDAS weather */}
            {(nearestSakura || nearestKoyo || nearestWeather) && (
              <div className="p-3.5 rounded-xl bg-wash/60 border border-line space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <Thermometer size={13} className="text-clay" />
                    {ex.drawerExtra.liveWeatherTitle}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  {nearestSakura && (
                    <div className="flex items-center justify-between py-1 border-b border-line">
                      <span className="text-ink-2">
                        {ex.drawerExtra.liveSakuraTitle} · {nearestSakura.name}
                      </span>
                      <span className="font-medium text-ink tabular-nums">
                        {ex.controlExtra.fullBloomLabel}{formatCnMonthDay(nearestSakura.fullBloomDate) ?? nearestSakura.fullBloomNormal ?? '—'}
                      </span>
                    </div>
                  )}
                  {nearestKoyo && nearestKoyo.mapleDate && (
                    <div className="flex items-center justify-between py-1 border-b border-line">
                      <span className="text-ink-2">
                        {ex.drawerExtra.liveKoyoTitle} · {nearestKoyo.name}
                      </span>
                      <span className="font-medium text-ink tabular-nums">
                        {ex.controlExtra.mapleLabel}{formatCnMonthDay(nearestKoyo.mapleDate)}
                      </span>
                    </div>
                  )}
                  {nearestWeather && (
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-ink-2">
                        AMeDAS · {nearestWeather.name}
                      </span>
                      <span className="font-medium text-ink tabular-nums">
                        {nearestWeather.temp != null ? `${nearestWeather.temp.toFixed(1)}°C` : '—'}
                        {' · '}
                        {ex.controlExtra.rain1hLabel}{nearestWeather.precipitation1h != null ? `${nearestWeather.precipitation1h.toFixed(1)}mm` : '0mm'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Nearby railways */}
            {nearbyRoutes.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <TrainFront size={13} className="text-clay" />
                    {ex.drawerExtra.nearbyRailTitle}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {nearbyRoutes.map((hit) => {
                    const label = splitLandmarkName(
                      getLocalizedRouteName(hit.id, locale, hit.id)
                    ).title;
                    return (
                      <button
                        key={hit.id}
                        type="button"
                        onClick={() => onSelectRoute?.(hit.id)}
                        className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg border border-line bg-paper hover:bg-wash/75 transition-colors text-left cursor-pointer group"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: hit.color }}
                          />
                          <span className="text-xs font-medium text-ink truncate">
                            {label}
                          </span>
                          {hit.isShinkansen && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-wash text-muted shrink-0">
                              {t.station.shinkansenBadge}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-muted tabular-nums shrink-0">
                          {ex.drawerExtra.distanceKm(String(hit.distanceKm))}
                          <ChevronRight
                            size={13}
                            className="text-faint group-hover:translate-x-0.5 transition-transform"
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick railway leg planner */}
            {(nearestStation || suggestedLegs.length > 0) && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <Navigation size={13} className="text-clay" />
                    {ex.drawerExtra.nearbyLegsTitle}
                  </span>
                  {trip.days > 1 && suggestedLegs.length > 0 && (
                    <select
                      aria-label={ex.stationExtra.selectDayAria}
                      value={clampedDay}
                      onChange={(e) => setSelectedDay(Number(e.target.value))}
                      className="text-[11px] bg-wash border border-line rounded-md px-1.5 py-0.5 text-ink focus:outline-none focus:border-clay"
                    >
                      {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {t.pathfinder.dayOption(d)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {nearestStation && (
                  <p className="text-[11px] text-muted">
                    {t.search.badgeStation}:{' '}
                    {onSelectStation ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStation(nearestStation.station.id);
                          if (map) {
                            const isWide = typeof window !== 'undefined' && window.innerWidth >= 900;
                            map.flyTo({
                              center: [nearestStation.station.lng, nearestStation.station.lat],
                              zoom: nearestStation.station.tier === 'hub' ? 10.5 : 12,
                              padding: isWide
                                ? { top: 80, bottom: 80, left: 360, right: 440 }
                                : { top: 80, bottom: 100, left: 24, right: 24 },
                              duration: reduceMotion ? 0 : 1200,
                              essential: true,
                            });
                          }
                        }}
                        className="font-medium text-clay hover:underline cursor-pointer"
                      >
                        {getLocalizedStationName(nearestStation.station, locale)}{t.search.stationSuffix}
                      </button>
                    ) : (
                      <span className="font-medium text-ink-2">
                        {getLocalizedStationName(nearestStation.station, locale)}{t.search.stationSuffix}
                      </span>
                    )}
                    （{nearestStation.station.ja} · {ex.drawerExtra.distanceKm(nearestStation.distanceKm.toFixed(1))}）
                  </p>
                )}

                {suggestedLegs.length > 0 && (
                  <div className="space-y-1.5">
                    {suggestedLegs.map((leg) => {
                      const addKey = `${attraction.id}:${leg.id}`;
                      const isAdded = lastAddedKey === addKey;
                      const locLeg = locData?.fareLegs?.[leg.id];
                      return (
                        <div
                          key={leg.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-wash/75 border border-line"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-ink truncate">
                              {locLeg?.from ?? leg.from} → {locLeg?.to ?? leg.to}
                            </div>
                            <div className="text-[11px] text-muted truncate">
                              {locLeg?.train ?? leg.train} · {locLeg?.duration ?? leg.duration} · ¥{leg.fare.toLocaleString()}
                            </div>
                          </div>
                          {isAdded ? (
                            <button
                              type="button"
                              onClick={() => onOpenTrip?.()}
                              className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-medium cursor-pointer"
                            >
                              <Check size={12} />
                              <span>{ex.stationExtra.goTrip}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                tripActions.addLeg({ day: clampedDay, legId: leg.id });
                                setLastAddedKey(addKey);
                              }}
                              className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-clay/10 hover:bg-clay text-clay hover:text-white border border-clay/30 text-[11px] font-medium transition-colors cursor-pointer"
                            >
                              <Plus size={12} />
                              <span>{t.pathfinder.dayOption(clampedDay)}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Coordinates footer */}
            <div className="pt-3 border-t border-line flex items-center justify-between text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <MapPin size={12} />
                {attraction.lat.toFixed(3)}°N, {attraction.lng.toFixed(3)}°E
              </span>
              <span className="font-mono">Z{attraction.minZoom ?? 0}+</span>
            </div>
          </div>
        </motion.aside>
  );
}
