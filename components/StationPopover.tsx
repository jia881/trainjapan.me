'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Check, Compass, Link2, MapPin, Navigation, Plus, TrainFront, Utensils, X } from 'lucide-react';
import {
  getStationFareLegs,
  findStationByName,
  type RailStation,
} from '@/lib/stationsData';
import {
  resolveReachabilityOrigin,
} from '@/lib/chronotrainsMeta';
import { STATION_GUIDES } from '@/data/station_ekiben';
import { PASS_BY_ID } from '@/data/jr_passes';
import { useTrip, tripActions } from '@/hooks/useTrip';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages } from '@/lib/i18n/ui';
import {
  formatDurationLocalized,
  getLocalizedRouteName,
  getLocalizedStationName,
} from '@/lib/i18n/helpers';
import { shareOrCopyLink } from '@/lib/share';

type ChronotrainsModule = typeof import('@/data/chronotrains');
let cachedChronoMod: ChronotrainsModule | null = null;

interface StationPopoverProps {
  station: RailStation | null;
  selectedJrPassId: string | null;
  hasRightDrawerOpen: boolean;
  reachabilityOriginId?: string | null;
  onSetReachabilityOrigin?: (hubId: string) => void;
  pathFromId?: string | null;
  pathToId?: string | null;
  onSetPathFrom?: (stationId: string) => void;
  onSetPathTo?: (stationId: string) => void;
  onSelectRoute: (routeId: string) => void;
  onOpenTrip: () => void;
  onClose: () => void;
}

export default function StationPopover({
  station,
  selectedJrPassId,
  hasRightDrawerOpen,
  reachabilityOriginId = null,
  onSetReachabilityOrigin,
  pathFromId = null,
  pathToId = null,
  onSetPathFrom,
  onSetPathTo,
  onSelectRoute,
  onOpenTrip,
  onClose,
}: StationPopoverProps) {
  const trip = useTrip();
  const locale = useLocale();
  const t = useMessages();
  const ex = useExtraMessages();
  const locData = useLocalizedData('detail');
  const reduceMotion = useReducedMotion();
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [addedLegId, setAddedLegId] = useState<string | null>(null);
  const [directionFilter, setDirectionFilter] = useState<'all' | 'from' | 'to'>('all');
  const [copiedStationId, setCopiedStationId] = useState<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const [chronoMod, setChronoMod] = useState<ChronotrainsModule | null>(() => cachedChronoMod);

  useEffect(() => () => {
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
  }, []);

  useEscapeKey(!!station, onClose);

  useEffect(() => {
    if (!reachabilityOriginId || chronoMod) return;
    let cancelled = false;
    import('@/data/chronotrains')
      .then((m) => {
        cachedChronoMod = m;
        if (!cancelled) setChronoMod(m);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [reachabilityOriginId, chronoMod]);

  const legs = useMemo(() => (station ? getStationFareLegs(station) : []), [station]);

  const filteredLegs = useMemo(() => {
    if (!station) return [];
    if (directionFilter === 'all') return legs;
    return legs.filter((leg) => {
      const fromSt = findStationByName(leg.from);
      const toSt = findStationByName(leg.to);
      return directionFilter === 'from' ? fromSt?.id === station.id : toSt?.id === station.id;
    });
  }, [legs, station, directionFilter]);

  const isBoundaryForCurrentPass =
    !!station?.boundaryNote &&
    !!selectedJrPassId &&
    !!station.boundaryPassIds?.includes(selectedJrPassId);

  const clampedDay = Math.min(Math.max(1, selectedDay), trip.days);

  const reachMap = useMemo(
    () => (reachabilityOriginId && chronoMod ? chronoMod.computeStationReachability(reachabilityOriginId) : null),
    [reachabilityOriginId, chronoMod]
  );
  const stationReach = station && reachMap ? reachMap.get(station.id) ?? null : null;
  const originHub = reachabilityOriginId
    ? resolveReachabilityOrigin(reachabilityOriginId)
    : null;
  const canBeReachabilityOrigin =
    !!station && !station.routes.every((r) => r === 'yui-rail');
  const isCurrentReachOrigin =
    !!station && !!originHub && originHub.stationIds.includes(station.id);

  const isCopied = !!station && copiedStationId === station.id;
  const guide = station ? STATION_GUIDES[station.id] : undefined;

  const handleAddLeg = (legId: string) => {
    tripActions.addLeg({ day: clampedDay, legId });
    setAddedLegId(legId);
  };

  if (!station) return null;
  const stationTitle = `${locData?.stations?.[station.id] ?? getLocalizedStationName(station, locale)}${t.search.stationSuffix}`;

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?station=${encodeURIComponent(station.id)}${window.location.hash}`;
    const outcome = await shareOrCopyLink({
      title: `${stationTitle} · ${t.brand.title}`,
      url,
    });
    if (outcome === 'copied' || outcome === 'shared') {
      setCopiedStationId(station.id);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopiedStationId(null), 2000);
    }
  };

  return (
        <motion.aside
          key={station.id}
          aria-label={`${stationTitle} ${t.station.ariaSuffix}`}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed z-30 bottom-[78px] left-3 right-3 sm:left-auto ${
            hasRightDrawerOpen ? 'sm:right-[476px]' : 'sm:right-5'
          } sm:w-[368px] max-w-[calc(100vw-1.5rem)] max-h-[54vh] sm:max-h-[62vh] flex flex-col glass-panel rounded-3xl overflow-hidden text-ink`}
        >
          {/* Header */}
          <div className="px-4 pt-3.5 pb-3 border-b border-line bg-white/45 flex items-start justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-1.5">
                <h3 className="text-[16px] font-serif font-bold text-ink truncate">
                  {stationTitle}
                </h3>
                <span className="text-[11px] text-muted">{station.ja}</span>
                {station.isShinkansen && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-800 border border-emerald-500/25 text-[10px] font-medium">
                    {t.station.shinkansenBadge}
                  </span>
                )}
                {station.tier === 'hub' && !station.isShinkansen && (
                  <span className="px-1.5 py-0.5 rounded bg-wash border border-hair text-[10px] text-muted font-medium">
                    {t.station.hubBadge}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-muted flex items-center gap-1">
                <MapPin size={10} className="shrink-0" />
                <span>
                  {station.lat.toFixed(4)}°N, {station.lng.toFixed(4)}°E · {t.station.mlitTag}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label={t.station.shareAria}
                className={`tactile-btn h-8 px-2.5 rounded-full text-[11.5px] font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                  isCopied
                    ? 'bg-emerald-600 text-white'
                    : 'glass-frosted text-ink-2 hover:text-ink'
                }`}
              >
                {isCopied ? <Check size={11} /> : <Link2 size={11} />}
                <span>{isCopied ? t.station.copied : t.station.share}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.station.closeAria}
                className="tactile-btn w-8 h-8 rounded-full glass-frosted flex items-center justify-center text-muted hover:text-ink shrink-0 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-3.5 space-y-3 overflow-y-auto overscroll-contain">
            {/* A -> B Pathfinder Quick Bar */}
            {(onSetPathFrom || onSetPathTo) && (
              <div className="rounded-2xl px-3 py-2 glass-frosted flex items-center justify-between gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1 font-medium text-ink-2 shrink-0">
                  <Navigation size={11} className="text-clay" />
                  {t.station.pathfinderLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  {onSetPathFrom && (
                    <button
                      type="button"
                      onClick={() => onSetPathFrom(station.id)}
                      className={`tactile-btn h-7 px-2.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                        pathFromId === station.id
                          ? 'glass-tinted text-white'
                          : 'glass-frosted text-ink hover:text-clay'
                      }`}
                    >
                      {pathFromId === station.id ? t.station.originSet : t.station.setOrigin}
                    </button>
                  )}
                  {onSetPathTo && (
                    <button
                      type="button"
                      onClick={() => onSetPathTo(station.id)}
                      className={`tactile-btn h-7 px-2.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                        pathToId === station.id
                          ? 'bg-emerald-600 text-white'
                          : 'glass-frosted text-ink hover:text-emerald-700'
                      }`}
                    >
                      {pathToId === station.id ? t.station.destSet : t.station.setDest}
                    </button>
                  )}
                </div>
              </div>
            )}
            {/* Chronotrains Reachability Callout */}
            {(stationReach || (canBeReachabilityOrigin && onSetReachabilityOrigin)) && (
              <div className="rounded-xl px-3 py-2 border border-hair bg-wash/80 flex items-center justify-between gap-2 text-[11.5px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: stationReach?.bandColor ?? '#c4623f' }}
                  />
                  <span className="text-ink-2 truncate">
                    {stationReach && originHub
                      ? isCurrentReachOrigin
                        ? ex.stationExtra.reachOriginCurrent(t.explore.hubs[originHub.id] ?? originHub.name)
                        : ex.stationExtra.reachOriginDuration(
                            t.explore.hubs[originHub.id] ?? originHub.name,
                            formatDurationLocalized(stationReach.minutes ?? 0, locale)
                          )
                      : t.station.reachHintIdle}
                  </span>
                </div>
                {canBeReachabilityOrigin && onSetReachabilityOrigin && !isCurrentReachOrigin && (
                  <button
                    type="button"
                    onClick={() => onSetReachabilityOrigin(station.id)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-paper border border-hair hover:border-clay/40 text-[11px] font-medium text-clay cursor-pointer"
                  >
                    <Compass size={11} />
                    <span>{t.station.setReachOrigin}</span>
                  </button>
                )}
              </div>
            )}

            {/* Boundary / Private Segment Callout */}
            {station.boundaryNote && (
              <div
                className={`rounded-xl p-2.5 border text-[11.5px] leading-relaxed ${
                  isBoundaryForCurrentPass
                    ? 'bg-amber-500/12 border-amber-500/35 text-amber-950'
                    : 'bg-wash border-hair text-ink/90'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold mb-1">
                  <AlertTriangle
                    size={13}
                    className={isBoundaryForCurrentPass ? 'text-amber-600 shrink-0' : 'text-clay shrink-0'}
                  />
                  <span>
                    {isBoundaryForCurrentPass ? ex.stationExtra.boundaryActiveTitle : ex.stationExtra.boundaryDefaultTitle}
                  </span>
                </div>
                <p>{locData?.stationBoundaries?.[station.id] ?? station.boundaryNote}</p>
                {station.boundaryPassIds && station.boundaryPassIds.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {station.boundaryPassIds.slice(0, 4).map((pid) => (
                      <span
                        key={pid}
                        className={`px-1.5 py-0.5 rounded text-[10px] border ${
                          pid === selectedJrPassId
                            ? 'bg-amber-600 text-white border-amber-600 font-medium'
                            : 'bg-paper/80 border-hair text-muted'
                        }`}
                      >
                        {locData?.jrPasses?.[pid]?.name ?? PASS_BY_ID[pid]?.name ?? pid}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Connecting Routes */}
            {station.routes.length > 0 && (
              <div>
                <div className="text-[11px] font-medium text-muted mb-1.5 flex items-center gap-1">
                  <TrainFront size={12} className="text-clay" />
                  <span>{ex.stationExtra.connectingRoutes(station.routes.length)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {station.routes.map((routeId) => {
                    const label = getLocalizedRouteName(routeId, locale, routeId);
                    return (
                      <button
                        key={routeId}
                        type="button"
                        onClick={() => onSelectRoute(routeId)}
                        className="tactile-btn inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-wash hover:bg-clay/10 border border-hair hover:border-clay/35 text-[11.5px] font-medium text-ink transition-colors"
                      >
                        <span>{label}</span>
                        <ArrowRight size={11} className="text-muted" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ekiben & Local Station Tips */}
            {guide && (() => {
              const locGuide = locData?.stationGuides?.[station.id];
              const facilities = locGuide?.facilities ?? guide.facilities;
              return (
              <div className="rounded-xl p-2.5 border border-amber-500/25 bg-amber-500/[0.06] space-y-2 text-[11.5px]">
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <Utensils size={12} className="text-amber-700 shrink-0" />
                  <span>{ex.stationExtra.ekibenTitle}</span>
                </div>
                {guide.ekiben && (
                  <div className="rounded-lg bg-paper/90 border border-hair px-2.5 py-1.5 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-ink">{locGuide?.ekibenName ?? guide.ekiben.name}</span>
                      <span className="text-[10.5px] text-muted shrink-0">{guide.ekiben.ja}</span>
                    </div>
                    <p className="text-[11px] text-ink-2 leading-relaxed">{locGuide?.ekibenNote ?? guide.ekiben.note}</p>
                  </div>
                )}
                {facilities.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {facilities.map((fac) => (
                      <span
                        key={fac}
                        className="px-1.5 py-0.5 rounded bg-paper/85 border border-hair text-[10.5px] text-ink-2"
                      >
                        {fac}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              );
            })()}

            {/* Quick Fare Legs */}
            {legs.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-medium text-muted">
                    {ex.stationExtra.quickLegs(filteredLegs.length)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {trip.days > 1 && (
                      <select
                        aria-label={ex.stationExtra.selectDayAria}
                        value={clampedDay}
                        onChange={(e) => setSelectedDay(Number(e.target.value))}
                        className="text-[11px] bg-wash border border-hair rounded-md px-1.5 py-0.5 text-ink focus:outline-none focus:border-clay"
                      >
                        {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => (
                          <option key={d} value={d}>
                            {ex.stationExtra.addDayOption(d)}
                          </option>
                        ))}
                      </select>
                    )}
                    <div className="inline-flex rounded-md bg-wash p-0.5 border border-hair text-[10.5px]">
                      {(['all', 'from', 'to'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setDirectionFilter(mode)}
                          className={`px-1.5 py-0.5 rounded transition-colors ${
                            directionFilter === mode
                              ? 'bg-paper text-ink font-medium shadow-xs'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          {mode === 'all' ? ex.stationExtra.dirAll : mode === 'from' ? ex.stationExtra.dirFrom : ex.stationExtra.dirTo}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {filteredLegs.slice(0, 6).map((leg) => {
                    const isAdded = addedLegId === leg.id;
                    const locLeg = locData?.fareLegs?.[leg.id];
                    return (
                      <div
                        key={leg.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-wash/80 border border-hair"
                      >
                        <div className="min-w-0">
                          <div className="text-[12px] font-medium text-ink truncate">
                            {locLeg?.from ?? leg.from} → {locLeg?.to ?? leg.to}
                          </div>
                          <div className="text-[10.5px] text-muted truncate">
                            {locLeg?.train ?? leg.train} · {locLeg?.duration ?? leg.duration} · ¥{leg.fare.toLocaleString()}
                          </div>
                        </div>
                        {isAdded ? (
                          <button
                            type="button"
                            onClick={onOpenTrip}
                            className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-medium"
                          >
                            <Check size={11} />
                            <span>{ex.stationExtra.goTrip}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddLeg(leg.id)}
                            className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-clay/10 hover:bg-clay text-clay hover:text-white border border-clay/30 text-[11px] font-medium transition-colors"
                          >
                            <Plus size={11} />
                            <span>{ex.stationExtra.dayBadge(clampedDay)}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-[11.5px] text-muted bg-wash/60 border border-hair rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <span>{ex.stationExtra.noLegsHint}</span>
                <button
                  type="button"
                  onClick={onOpenTrip}
                  className="shrink-0 text-clay font-medium hover:underline"
                >
                  {ex.stationExtra.openTrip}
                </button>
              </div>
            )}
          </div>
        </motion.aside>
  );
}
