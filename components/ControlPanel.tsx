"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Season, ClimateMode, SeasonDataMode } from '@/hooks/useMapState';
import { seasonClock, useSeasonDoy } from '@/lib/seasonClock';
import { JR_PASSES, PASS_BY_ID } from '@/data/jr_passes';
import {
  SAKURA_STOPS,
  MOMIJI_STOPS,
  SUMMER_STOPS,
  SNOW_STOPS,
  AMEDAS_TEMP_STOPS,
  AMEDAS_RAIN_STOPS,
  AMEDAS_SNOW_STOPS,
  amedasScale,
  legendGradient,
  type AmedasMetric,
  type PaletteStop,
} from '@/lib/seasonPaint';
import type { AmedasSnapshot, AmedasStationReading } from '@/lib/amedas';
import {
  formatCnMonthDay,
  getTodayDoy,
  type LiveKoyoCity,
  type LiveKoyoSnapshot,
  type LiveSakuraCity,
  type LiveSakuraSnapshot,
} from '@/lib/liveSeasons';
import { CloudSun, Landmark, TrainFront, ChevronDown, Play, Pause, Check, RefreshCw, X } from 'lucide-react';
import type { RailCategory } from '@/lib/plainDate';
import RailExploreControls from '@/components/RailExploreControls';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { GlassTabs } from '@/components/ui/GlassTabs';
import { GlassButton } from '@/components/ui/GlassButton';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages, type ExtraMessages } from '@/lib/i18n/ui';
import { formatDoyLocalized } from '@/lib/i18n/helpers';

type RouteOperationsMap = typeof import('@/data/rail_calendar').ROUTE_OPERATIONS;
let cachedRouteOps: RouteOperationsMap | null = null;

interface ControlPanelProps {
  season: Season;
  setSeason: (season: Season) => void;
  climateVisible: boolean;
  setClimateVisible: (visible: boolean) => void;
  climateMode: ClimateMode;
  setClimateMode: (mode: ClimateMode) => void;
  seasonDataMode: SeasonDataMode;
  setSeasonDataMode: (mode: SeasonDataMode) => void;
  liveSakura: LiveSakuraSnapshot | null;
  liveKoyo: LiveKoyoSnapshot | null;
  phenologyLoading: boolean;
  phenologyError: string | null;
  selectedSakuraCity: LiveSakuraCity | null;
  selectedKoyoCity: LiveKoyoCity | null;
  onClearSeasonCity: () => void;
  amedasMetric: AmedasMetric;
  setAmedasMetric: (metric: AmedasMetric) => void;
  amedasSnapshot: AmedasSnapshot | null;
  amedasLoading: boolean;
  amedasError: string | null;
  onRefreshAmedas: () => void;
  selectedStation: AmedasStationReading | null;
  onClearStation: () => void;
  activeLayers: string[];
  toggleLayer: (layer: string) => void;
  selectedJrPassId: string | null;
  setSelectedJrPassId: (id: string | null) => void;
  railCategory?: RailCategory;
  setRailCategory?: (cat: RailCategory) => void;
  onlyOperatingInSeason?: boolean;
  onToggleOnlyOperatingInSeason?: () => void;
  reachabilityOriginId?: string | null;
  setReachabilityOriginId?: (id: string | null) => void;
  reachabilityMaxMinutes?: number | null;
  setReachabilityMaxMinutes?: (min: number | null) => void;
  liveTrainsEnabled?: boolean;
  onToggleLiveTrains?: () => void;
  liveTrainsPlaying?: boolean;
  onToggleLiveTrainsPlaying?: () => void;
  liveTrainsSpeed?: 1 | 60 | 300;
  setLiveTrainsSpeed?: (speed: 1 | 60 | 300) => void;
}

const SEASON_RANGE: Partial<Record<Season, { min: number; max: number; label: string }>> = {
  // Okinawa's hikanzakura peaks in early February; southern Kanto / Kyushu maples in mid December
  spring: { min: 15, max: 151, label: '樱花开花推移' },
  autumn: { min: 258, max: 365, label: '红叶见顷推移' },
};

// Where each season's timeline starts when you switch to it
const SEASON_START: Partial<Record<Season, number>> = { spring: 60, autumn: 258 }; // 3月1日, 9月15日
const PLAY_DAYS_PER_MS = 10 / 1000;

function SectionLabel({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-1">
      <h3 className="text-[12px] font-medium text-muted">{children}</h3>
      {aside && <span className="text-[11px] text-faint">{aside}</span>}
    </div>
  );
}

export default function ControlPanel({
  season,
  setSeason,
  climateVisible,
  setClimateVisible,
  climateMode,
  setClimateMode,
  seasonDataMode,
  setSeasonDataMode,
  liveSakura,
  liveKoyo,
  phenologyLoading,
  phenologyError,
  selectedSakuraCity,
  selectedKoyoCity,
  onClearSeasonCity,
  amedasMetric,
  setAmedasMetric,
  amedasSnapshot,
  amedasLoading,
  amedasError,
  onRefreshAmedas,
  selectedStation,
  onClearStation,
  activeLayers,
  toggleLayer,
  selectedJrPassId,
  setSelectedJrPassId,
  railCategory = 'all',
  setRailCategory,
  onlyOperatingInSeason = false,
  onToggleOnlyOperatingInSeason,
  reachabilityOriginId = null,
  setReachabilityOriginId,
  reachabilityMaxMinutes = null,
  setReachabilityMaxMinutes,
  liveTrainsEnabled = false,
  onToggleLiveTrains,
  liveTrainsPlaying = true,
  onToggleLiveTrainsPlaying,
  liveTrainsSpeed = 60,
  setLiveTrainsSpeed,
}: ControlPanelProps) {
  // null = not toggled yet: collapsed on phones (bottom sheet), open on desktop — decided in CSS
  // so the server render and first paint already match the screen size
  const [userCollapsed, setUserCollapsed] = useState<boolean | null>(null);
  const reduceMotion = useReducedMotion();
  const locale = useLocale();
  const t = useMessages();
  const ex = useExtraMessages();
  const locData = useLocalizedData();
  const isAuto = userCollapsed === null;
  const toggleCollapsed = () =>
    setUserCollapsed((prev) => !(prev ?? window.matchMedia('(max-width: 639px)').matches));

  const [isPlaying, setIsPlaying] = useState(false);
  const [jrPassOpen, setJrPassOpen] = useState(false);
  const [routeOps, setRouteOps] = useState<RouteOperationsMap | null>(() => cachedRouteOps);
  const isTransitActive = activeLayers.includes('transit');

  useEffect(() => {
    if (!isTransitActive || routeOps) return;
    let cancelled = false;
    import('@/data/rail_calendar')
      .then((m) => {
        cachedRouteOps = m.ROUTE_OPERATIONS;
        if (!cancelled) setRouteOps(m.ROUTE_OPERATIONS);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isTransitActive, routeOps]);

  const hiddenSeasonCount = useMemo(
    () => (routeOps ? Object.values(routeOps).filter((op) => !op.seasons.includes(season)).length : 0),
    [routeOps, season]
  );

  const hasLiveSnow = useMemo(
    () => !!amedasSnapshot?.stations.some((s) => (s.snow ?? 0) > 0),
    [amedasSnapshot]
  );

  const changeSeason = (next: Season) => {
    setIsPlaying(false);
    setSeason(next);
    onClearSeasonCity();
    const range = SEASON_RANGE[next];
    const todayDoy = getTodayDoy();
    if (seasonDataMode === 'live' && range && todayDoy >= range.min && todayDoy <= range.max) {
      seasonClock.set(todayDoy);
      return;
    }
    const start = SEASON_START[next];
    if (start) seasonClock.set(start);
  };

  // Playback advances the shared clock every frame by elapsed time, so the front glides
  // instead of stepping a whole day at a time
  useEffect(() => {
    const r = SEASON_RANGE[season];
    if (!isPlaying || !r) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100); // a backgrounded tab shouldn't leap ahead
      last = now;
      if (!document.hidden) {
        const next = seasonClock.get() + dt * PLAY_DAYS_PER_MS;
        seasonClock.set(next > r.max ? r.min : next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, season]);

  const localizedSeasons = useMemo(
    () => [
      { value: 'spring' as const, label: t.control.seasonSpring, theme: t.control.themeSpring },
      { value: 'summer' as const, label: t.control.seasonSummer, theme: t.control.themeSummer },
      { value: 'autumn' as const, label: t.control.seasonAutumn, theme: t.control.themeAutumn },
      { value: 'winter' as const, label: t.control.seasonWinter, theme: t.control.themeWinter },
    ],
    [t]
  );

  const localizedLayers = useMemo(
    () => [
      { value: 'base', title: t.control.layerBaseTitle, subtitle: t.control.layerBaseSub, Icon: Landmark },
      { value: 'transit', title: t.control.layerTransitTitle, subtitle: t.control.layerTransitSub, Icon: TrainFront },
    ],
    [t]
  );

  const localizedRailCategories = useMemo(
    () => [
      { value: 'all' as const, label: t.control.railAll },
      { value: 'shinkansen' as const, label: t.control.railShinkansen },
      { value: 'scenic_sleeper' as const, label: t.control.railScenic },
      { value: 'limited_express' as const, label: t.control.railLimited },
      { value: 'private_urban' as const, label: t.control.railPrivate },
    ],
    [t]
  );

  const activeSeason = localizedSeasons.find((s) => s.value === season)!;
  const rawRange = SEASON_RANGE[season];
  const range = rawRange
    ? {
        ...rawRange,
        label: season === 'spring' ? t.control.timelineSpring : t.control.timelineAutumn,
      }
    : undefined;
  const selectedPass = selectedJrPassId ? PASS_BY_ID[selectedJrPassId] : undefined;
  const localizedSelectedPass = selectedPass ? locData?.jrPasses?.[selectedPass.id] : undefined;
  const selectedPassName = localizedSelectedPass?.name ?? selectedPass?.name;
  const activeAmedasInfo = amedasScale(amedasMetric);
  const seasonAside = !climateVisible
    ? t.control.closed
    : climateMode === 'amedas'
      ? 'JMA AMeDAS'
      : seasonDataMode === 'live'
        ? (season === 'spring' || season === 'autumn' ? t.control.liveJmc : t.control.liveJma)
        : `${activeSeason.theme} · ${t.control.normalsSuffix}`;
  const summary = (
    <>
      {!climateVisible
        ? t.control.summaryHidden
        : climateMode === 'amedas'
          ? `${t.control.summaryLivePrefix} · ${activeAmedasInfo.label}`
          : <>{activeSeason.label} · {range ? <DoyDate /> : activeSeason.theme}</>}
      {selectedPassName && ` · ${selectedPassName}`}
    </>
  );

  return (
    <aside
      className="fixed z-20 glass-panel rounded-3xl text-ink
        left-3 right-3 bottom-[104px]
        sm:left-5 sm:right-auto sm:bottom-auto sm:top-[80px] sm:w-[344px]"
    >
      {/* Header */}
      <button
        onClick={toggleCollapsed}
        aria-expanded={userCollapsed === null ? undefined : !userCollapsed}
        className="w-full flex items-center justify-between gap-3 px-4 h-12 text-left select-none cursor-pointer"
      >
        <div className="min-w-0 flex items-baseline gap-2.5">
          <h2 className="font-serif text-[15px] font-bold tracking-wide shrink-0">{t.control.panelTitle}</h2>
          {(isAuto || userCollapsed) && (
            <span className={`text-[12px] text-muted truncate ${isAuto ? 'sm:hidden' : ''}`}>{summary}</span>
          )}
        </div>
        <ChevronDown
          size={18}
          className={`text-muted shrink-0 transition-transform duration-200 ${
            isAuto ? 'max-sm:rotate-180' : userCollapsed ? 'rotate-180' : ''
          }`}
        />
      </button>

      {!userCollapsed && (
        <div className={`${isAuto ? 'max-sm:hidden' : ''} px-4 pb-4 flex flex-col gap-5 max-h-[min(58vh,520px)] sm:max-h-[calc(100dvh-168px)] overflow-y-auto custom-scrollbar border-t border-line pt-4`}>
          {/* Seasons & Live JMA AMeDAS (promoted to primary section) */}
          <section className="flex flex-col gap-3">
            <SectionLabel aside={seasonAside}>
              {t.control.seasonSection}
            </SectionLabel>

            {/* Master toggle for weather / seasonal overlay */}
            <button
              type="button"
              role="switch"
              aria-checked={climateVisible}
              onClick={() => {
                const next = !climateVisible;
                if (!next) setIsPlaying(false);
                setClimateVisible(next);
              }}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl glass-frosted text-left transition-colors cursor-pointer"
            >
              <CloudSun size={18} strokeWidth={1.8} className={climateVisible ? 'text-clay' : 'text-faint'} />
              <div className="flex-1 min-w-0">
                <div className="text-[14px] text-ink">
                  {climateVisible
                    ? (climateMode === 'amedas' ? t.control.climateMasterActiveAmedas : t.control.climateMasterActiveSeason)
                    : t.control.climateMasterIdle}
                </div>
                <div className="text-[12px] text-muted truncate">
                  {climateVisible ? t.control.climateMasterActiveSub : t.control.climateMasterIdleSub}
                </div>
              </div>
              <ToggleSwitch on={climateVisible} />
            </button>

            {climateVisible && (
              <>
                {/* Mode switcher: Seasonal Linkage vs Live JMA AMeDAS */}
                <GlassTabs
                  value={climateMode}
                  onValueChange={(next) => {
                    if (next === 'amedas') setIsPlaying(false);
                    setClimateMode(next);
                  }}
                  layoutId="climate-mode-pill"
                  size="sm"
                  fullWidth
                  ariaLabel={t.control.modeAria}
                  options={[
                    { value: 'season', label: t.control.modeSeason },
                    { value: 'amedas', label: t.control.modeAmedas },
                  ]}
                />

            {climateMode === 'season' ? (
              <>
                <div className="relative grid grid-cols-4 p-1 rounded-full glass-track h-10">
                  {localizedSeasons.map((s) => {
                    const isActive = season === s.value;
                    return (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => changeSeason(s.value)}
                        aria-pressed={isActive}
                        className={`relative h-full rounded-full ${
                          locale === 'en' ? 'text-[12.5px] font-semibold' : 'font-serif text-[15px] font-bold'
                        } transition-colors duration-150 cursor-pointer ${
                          isActive ? 'text-clay' : 'text-muted hover:text-ink'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="season-pill"
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }
                            }
                            className="absolute inset-0 rounded-full glass-lens"
                          />
                        )}
                        <span className="relative z-10">{s.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Data baseline switcher: 1991-2020 normals (default) vs Live year/AMeDAS linkage */}
                <GlassTabs
                  value={seasonDataMode}
                  onValueChange={setSeasonDataMode}
                  layoutId="season-data-pill"
                  size="sm"
                  fullWidth
                  ariaLabel={t.control.baselineAria}
                  options={[
                    { value: 'normals', label: t.control.baselineNormals },
                    { value: 'live', label: t.control.baselineLive },
                  ]}
                />

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={season}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
                  >
                    {range && <SeasonTimeline range={range} isPlaying={isPlaying} setIsPlaying={setIsPlaying} />}

                    {season === 'spring' && (
                      <Legend
                        title={t.control.legendSakura}
                        stops={SAKURA_STOPS}
                        ticks={[
                          { at: -8, label: t.control.legendSakuraTicks[0] },
                          { at: 0, label: t.control.legendSakuraTicks[1] },
                          { at: 6, label: t.control.legendSakuraTicks[2] },
                        ]}
                      />
                    )}
                    {season === 'autumn' && (
                      <Legend
                        title={t.control.legendMomiji}
                        stops={MOMIJI_STOPS}
                        ticks={[
                          { at: -14, label: t.control.legendMomijiTicks[0] },
                          { at: 0, label: t.control.legendMomijiTicks[1] },
                          { at: 20, label: t.control.legendMomijiTicks[2] },
                        ]}
                      />
                    )}
                    {season === 'summer' && (
                      seasonDataMode === 'live' && amedasSnapshot ? (
                        <Legend
                          title={t.control.legendSummerLive}
                          stops={AMEDAS_TEMP_STOPS}
                          ticks={[{ at: -5, label: '-5°' }, { at: 10, label: '10°' }, { at: 24, label: '24°' }, { at: 35, label: '35°' }]}
                        />
                      ) : (
                        <Legend
                          title={t.control.legendSummerNormals}
                          stops={SUMMER_STOPS}
                          ticks={[{ at: 19, label: '≤19°' }, { at: 22, label: '22°' }, { at: 25, label: '25°' }, { at: 29, label: '≥29°' }]}
                        />
                      )
                    )}
                    {season === 'winter' && (
                      seasonDataMode === 'live' && hasLiveSnow ? (
                        <Legend
                          title={t.control.legendWinterLive}
                          stops={AMEDAS_SNOW_STOPS}
                          ticks={[{ at: 0, label: '0' }, { at: 30, label: '30' }, { at: 100, label: '100' }, { at: 250, label: '250+' }]}
                        />
                      ) : (
                        <Legend
                          title={t.control.legendWinterNormals}
                          stops={SNOW_STOPS}
                          ticks={[{ at: 0, label: '0' }, { at: 150, label: '150' }, { at: 300, label: '300' }, { at: 600, label: '600+' }]}
                        />
                      )
                    )}

                    {seasonDataMode === 'live' && (
                      <SeasonLiveDetails
                        season={season}
                        liveSakura={liveSakura}
                        liveKoyo={liveKoyo}
                        phenologyLoading={phenologyLoading}
                        phenologyError={phenologyError}
                        selectedSakuraCity={selectedSakuraCity}
                        selectedKoyoCity={selectedKoyoCity}
                        onClearSeasonCity={onClearSeasonCity}
                        amedasSnapshot={amedasSnapshot}
                        amedasLoading={amedasLoading}
                        amedasError={amedasError}
                        selectedStation={selectedStation}
                        onClearStation={onClearStation}
                        hasLiveSnow={hasLiveSnow}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </>
            ) : (
              <AmedasPanel
                metric={amedasMetric}
                setMetric={setAmedasMetric}
                snapshot={amedasSnapshot}
                loading={amedasLoading}
                error={amedasError}
                onRefresh={onRefreshAmedas}
                selectedStation={selectedStation}
                onClearStation={onClearStation}
              />
            )}
              </>
            )}
          </section>

          {/* Layers */}
          <section className="flex flex-col gap-3">
            <SectionLabel>{t.control.layersSection}</SectionLabel>
            <div className="flex flex-col rounded-2xl glass-frosted divide-y divide-line overflow-hidden">
              {localizedLayers.map(({ value, title, subtitle, Icon }) => {
                const isActive = activeLayers.includes(value);
                return (
                  <button
                    key={value}
                    role="switch"
                    aria-checked={isActive}
                    onClick={() => {
                      toggleLayer(value);
                      if (value === 'transit' && isActive) setSelectedJrPassId(null);
                    }}
                    className="flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-white/60 transition-colors cursor-pointer"
                  >
                    <Icon size={18} strokeWidth={1.8} className={isActive ? 'text-clay' : 'text-faint'} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] text-ink">{title}</div>
                      <div className="text-[12px] text-muted truncate">{subtitle}</div>
                    </div>
                    <ToggleSwitch on={isActive} />
                  </button>
                );
              })}
            </div>

            {/* Rail category + seasonal operating filter + Collapsible JR Pass filter */}
            {activeLayers.includes('transit') && (
              <div className="flex flex-col gap-2.5">
                {setRailCategory && (
                  <div className="rounded-2xl glass-frosted p-2.5 flex flex-col gap-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {localizedRailCategories.map((opt) => {
                        const active = railCategory === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setRailCategory(opt.value)}
                            aria-pressed={active}
                            className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium transition-colors cursor-pointer ${
                              active
                                ? 'glass-tinted text-white'
                                : 'bg-ink/5 text-ink-2 hover:bg-ink/8 hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {onToggleOnlyOperatingInSeason && (() => {
                      const seasonLabel = activeSeason.label;
                      return (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={onlyOperatingInSeason}
                          onClick={onToggleOnlyOperatingInSeason}
                          className="flex items-center justify-between gap-2 px-1 py-0.5 text-left rounded-xl hover:bg-white/50 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-[12px] font-medium text-ink">
                              {t.control.onlyOperatingPrefix}{seasonLabel}{t.control.onlyOperatingSuffix}
                            </div>
                            <div className="text-[10.5px] text-muted truncate">
                              {onlyOperatingInSeason
                                ? ex.controlExtra.onlySeasonActive(hiddenSeasonCount, seasonLabel)
                                : ex.controlExtra.onlySeasonIdle(hiddenSeasonCount)}
                            </div>
                          </div>
                          <ToggleSwitch on={onlyOperatingInSeason} />
                        </button>
                      );
                    })()}
                  </div>
                )}

                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl glass-frosted">
                  <button
                    type="button"
                    onClick={() => setJrPassOpen((v) => !v)}
                    aria-expanded={jrPassOpen}
                    className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
                        <span>{t.control.jrPassLabel}</span>
                        {selectedPass && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: selectedPass.color }}
                          />
                        )}
                      </div>
                      <div className="text-[13px] font-medium text-ink truncate">
                        {selectedPassName ? selectedPassName : t.control.jrPassPlaceholder(JR_PASSES.length)}
                      </div>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-muted shrink-0 transition-transform duration-200 ${jrPassOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {selectedJrPassId && (
                    <button
                      type="button"
                      onClick={() => setSelectedJrPassId(null)}
                      className="shrink-0 text-[11px] font-medium text-clay hover:text-clay-deep px-2.5 py-1 rounded-full bg-clay-soft/85 cursor-pointer"
                    >
                      {t.control.clear}
                    </button>
                  )}
                </div>

                {jrPassOpen && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {JR_PASSES.map((pass) => {
                      const isPassActive = selectedJrPassId === pass.id;
                      const passName = locData?.jrPasses?.[pass.id]?.name ?? pass.name;
                      return (
                        <button
                          key={pass.id}
                          onClick={() => setSelectedJrPassId(isPassActive ? null : pass.id)}
                          aria-pressed={isPassActive}
                          className={`tactile-btn flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left cursor-pointer ${
                            isPassActive
                              ? 'glass-lens border-clay/30!'
                              : 'border-transparent hover:bg-white/60'
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: pass.color }} />
                          <div className="flex-1 min-w-0">
                            <div className="text-[13px] text-ink leading-snug truncate">{passName}</div>
                            <div className="text-[11px] text-muted tabular-nums">¥{pass.price.adult.toLocaleString()}</div>
                          </div>
                          {isPassActive && <Check size={14} className="text-clay shrink-0" strokeWidth={2.4} />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedPass && (
                  <div className="rounded-2xl bg-ink/4 border border-line px-3.5 py-3 flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-[14px] font-bold">{selectedPassName}</span>
                      <span className="text-[12px] text-muted shrink-0">
                        {localizedSelectedPass?.duration ?? selectedPass.duration}
                      </span>
                    </div>
                    <div className="text-[12px] text-ink-2 tabular-nums">
                      {t.control.adult} ¥{selectedPass.price.adult.toLocaleString()} · {t.control.child} ¥{selectedPass.price.child.toLocaleString()}
                    </div>
                    {(localizedSelectedPass?.note ?? selectedPass.note) && (
                      <p className="text-[12px] text-muted leading-relaxed">
                        {localizedSelectedPass?.note ?? selectedPass.note}
                      </p>
                    )}
                    <p className="text-[11px] text-faint">
                      {ex.controlExtra.verifiedAt(selectedPass.verifiedAt)}
                      {selectedPass.verifiedSource === 'secondary' ? ex.controlExtra.sourceSecondary : ex.controlExtra.sourceOfficial}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {setReachabilityOriginId && setReachabilityMaxMinutes && onToggleLiveTrains && onToggleLiveTrainsPlaying && setLiveTrainsSpeed && (
            <RailExploreControls
              reachabilityOriginId={reachabilityOriginId}
              setReachabilityOriginId={setReachabilityOriginId}
              reachabilityMaxMinutes={reachabilityMaxMinutes}
              setReachabilityMaxMinutes={setReachabilityMaxMinutes}
              liveTrainsEnabled={liveTrainsEnabled}
              onToggleLiveTrains={onToggleLiveTrains}
              liveTrainsPlaying={liveTrainsPlaying}
              onToggleLiveTrainsPlaying={onToggleLiveTrainsPlaying}
              liveTrainsSpeed={liveTrainsSpeed}
              setLiveTrainsSpeed={setLiveTrainsSpeed}
            />
          )}
        </div>
      )}
    </aside>
  );
}

/** Current date of the season clock; re-renders on its own as the clock moves */
function DoyDate() {
  const locale = useLocale();
  return <>{formatDoyLocalized(useSeasonDoy(), locale)}</>;
}

function SeasonTimeline({ range, isPlaying, setIsPlaying }: {
  range: { min: number; max: number; label: string };
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
}) {
  const doy = useSeasonDoy();
  const locale = useLocale();
  const t = useMessages();
  const todayDoy = getTodayDoy();
  const todayInRange = todayDoy >= range.min && todayDoy <= range.max;
  return (
    <div className="mt-2.5 rounded-2xl glass-frosted px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <GlassButton
          material={isPlaying ? 'tinted' : 'frosted'}
          size="sm"
          iconOnly
          onClick={() => setIsPlaying(!isPlaying)}
          aria-label={isPlaying ? t.control.pause : t.control.play}
          className="shrink-0"
        >
          {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
        </GlassButton>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] text-muted">{range.label}</div>
          <div className="font-serif text-[17px] font-bold tabular-nums leading-tight">{formatDoyLocalized(doy, locale)}</div>
        </div>
        {todayInRange && (
          <GlassButton
            material="frosted"
            size="sm"
            onClick={() => {
              setIsPlaying(false);
              seasonClock.set(todayDoy);
            }}
            className="shrink-0 !h-7 !px-2.5 text-[11px]"
          >
            {t.control.today}
          </GlassButton>
        )}
      </div>
      <input
        type="range"
        min={range.min}
        max={range.max}
        step="any"
        value={doy}
        aria-label={range.label}
        onChange={(e) => {
          setIsPlaying(false);
          seasonClock.set(parseFloat(e.target.value));
        }}
        className="w-full"
      />
      <div className="flex justify-between text-[11px] text-faint tabular-nums -mt-1">
        <span>{formatDoyLocalized(range.min, locale)}</span>
        <span>{formatDoyLocalized(range.max, locale)}</span>
      </div>
    </div>
  );
}

function Legend({ title, stops, ticks }: { title: string; stops: PaletteStop[]; ticks: { at: number; label: string }[] }) {
  const min = stops[0].at;
  const span = stops[stops.length - 1].at - min;
  return (
    <div className="mt-2.5 rounded-2xl glass-frosted px-3.5 py-3 flex flex-col gap-2">
      <span className="text-[12px] text-muted">{title}</span>
      <div className="h-2 w-full rounded-full ring-1 ring-inset ring-line" style={{ background: legendGradient(stops) }} />
      {/* Ticks sit at their value's position, since the scales are not linear */}
      <div className="relative h-3.5 text-[11px] text-faint tabular-nums">
        {ticks.map((t) => {
          const pct = ((t.at - min) / span) * 100;
          const shift = pct < 6 ? '0%' : pct > 94 ? '-100%' : '-50%';
          return (
            <span key={t.label} className="absolute top-0 whitespace-nowrap" style={{ left: `${pct}%`, transform: `translateX(${shift})` }}>
              {t.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function AmedasPanel({
  metric,
  setMetric,
  snapshot,
  loading,
  error,
  onRefresh,
  selectedStation,
  onClearStation,
}: {
  metric: AmedasMetric;
  setMetric: (m: AmedasMetric) => void;
  snapshot: AmedasSnapshot | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  selectedStation: AmedasStationReading | null;
  onClearStation: () => void;
}) {
  const t = useMessages();
  const ex = useExtraMessages();
  const statusSummary = useMemo(() => {
    const validStations = snapshot
      ? snapshot.stations.filter((s) => s[metric] != null)
      : [];
    const validCount = validStations.length;

    let activeEventCount = 0;
    let maxStation: AmedasStationReading | null = null;
    let maxValue = 0;
    for (const s of validStations) {
      const val = s[metric] ?? 0;
      if (val > 0) activeEventCount++;
      if (!maxStation || val > maxValue) {
        maxStation = s;
        maxValue = val;
      }
    }

    if (metric === 'snow' && validCount === 0) {
      return ex.controlExtra.amedasNoSnow;
    }
    if (metric === 'precipitation1h') {
      return activeEventCount > 0 && maxStation
        ? ex.controlExtra.amedasRainActive(validCount, activeEventCount, maxStation.name, maxValue.toFixed(1))
        : ex.controlExtra.amedasRainNone(validCount);
    }
    if (metric === 'snow') {
      return activeEventCount > 0 && maxStation
        ? ex.controlExtra.amedasSnowActive(validCount, activeEventCount, maxStation.name, Math.round(maxValue))
        : ex.controlExtra.amedasSnowNone(validCount);
    }
    return ex.controlExtra.amedasStationsCount(validCount);
  }, [snapshot, metric, ex]);

  const localizedMetrics = useMemo(
    () => [
      { value: 'temp' as const, label: t.control.amedasTemp },
      { value: 'precipitation1h' as const, label: t.control.amedasRain },
      { value: 'snow' as const, label: t.control.amedasSnow },
    ],
    [t]
  );

  return (
    <div className="flex flex-col gap-2.5">
      {/* Live metric tabs */}
      <GlassTabs
        value={metric}
        onValueChange={setMetric}
        layoutId="amedas-metric-pill"
        size="sm"
        fullWidth
        ariaLabel={t.control.amedasMetricAria}
        options={localizedMetrics}
      />

      {/* Observation status & refresh */}
      <div className="rounded-2xl glass-frosted px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          {loading && !snapshot ? (
            <div className="text-[12px] text-muted">{t.control.amedasLoading}</div>
          ) : error && !snapshot ? (
            <div className="text-[12px] text-clay leading-snug">{error}</div>
          ) : snapshot ? (
            <>
              <div className="text-[12px] font-medium text-ink tabular-nums">
                {snapshot.observedLabel}
              </div>
              <div className="text-[11px] text-muted tabular-nums leading-snug">
                {statusSummary}
              </div>
            </>
          ) : null}
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          aria-label={ex.controlExtra.refreshAmedasAria}
          className="tactile-btn w-7 h-7 shrink-0 rounded-lg border border-line bg-white/80 hover:bg-wash text-ink-2 flex items-center justify-center disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {metric === 'temp' && (
        <Legend
          title={ex.controlExtra.legendTemp}
          stops={AMEDAS_TEMP_STOPS}
          ticks={[{ at: -5, label: '-5°' }, { at: 10, label: '10°' }, { at: 24, label: '24°' }, { at: 35, label: '35°' }]}
        />
      )}
      {metric === 'precipitation1h' && (
        <Legend
          title={ex.controlExtra.legendRain1h}
          stops={AMEDAS_RAIN_STOPS}
          ticks={[{ at: 0, label: '0' }, { at: 3, label: '3' }, { at: 10, label: '10' }, { at: 30, label: '30+' }]}
        />
      )}
      {metric === 'snow' && (
        <Legend
          title={ex.controlExtra.legendSnow}
          stops={AMEDAS_SNOW_STOPS}
          ticks={[{ at: 0, label: '0' }, { at: 30, label: '30' }, { at: 100, label: '100' }, { at: 250, label: '250+' }]}
        />
      )}

      {/* Selected station details */}
      {selectedStation ? (
        <StationReadoutCard station={selectedStation} onClose={onClearStation} />
      ) : (
        <p className="text-[11px] text-faint px-1 leading-relaxed">
          {ex.controlExtra.amedasHint}
        </p>
      )}
    </div>
  );
}

function StationReadoutCard({ station, onClose }: { station: AmedasStationReading; onClose: () => void }) {
  const ex = useExtraMessages();
  return (
    <div className="rounded-xl bg-wash px-3.5 py-2.5 flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-serif text-[14px] font-bold text-ink truncate">
            {station.name}
            {station.enName && (
              <span className="font-sans text-[12px] font-normal text-muted ml-1.5">{station.enName}</span>
            )}
          </div>
          <div className="text-[11px] text-muted">
            {station.type === 'A' ? ex.controlExtra.stationTypeA : ex.controlExtra.stationTypeB}
            {station.alt != null ? ex.controlExtra.altitude(station.alt) : ''}
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label={ex.controlExtra.closeStationDetailAria}
          className="w-6 h-6 rounded-md text-faint hover:text-ink flex items-center justify-center shrink-0"
        >
          <X size={13} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] tabular-nums pt-0.5">
        <div><span className="text-muted">{ex.controlExtra.tempLabel}</span>{station.temp != null ? `${station.temp.toFixed(1)} °C` : '—'}</div>
        <div><span className="text-muted">{ex.controlExtra.rain1hLabel}</span>{station.precipitation1h != null ? `${station.precipitation1h.toFixed(1)} mm` : '—'}</div>
        <div>
          <span className="text-muted">{ex.controlExtra.windLabel}</span>
          {station.wind != null
            ? `${station.windDirection ?? ''} ${station.wind.toFixed(1)} m/s`.trim()
            : '—'}
        </div>
        <div>
          <span className="text-muted">{station.snow != null ? ex.controlExtra.snowLabel : ex.controlExtra.humidityLabel}</span>
          {station.snow != null
            ? `${Math.round(station.snow)} cm`
            : station.humidity != null
              ? `${station.humidity}%`
              : '—'}
        </div>
      </div>
      <div className="text-[10.5px] text-faint">
        {ex.controlExtra.amedasCardFooter}
      </div>
    </div>
  );
}

function formatDiffLabel(days: number | null | undefined, ex: ExtraMessages): string {
  if (days == null) return ex.controlExtra.diffNormal;
  if (days === 0) return ex.controlExtra.diffSame;
  return days < 0 ? ex.controlExtra.diffEarlier(Math.abs(days)) : ex.controlExtra.diffLater(days);
}

function SeasonLiveDetails({
  season,
  liveSakura,
  liveKoyo,
  phenologyLoading,
  phenologyError,
  selectedSakuraCity,
  selectedKoyoCity,
  onClearSeasonCity,
  amedasSnapshot,
  amedasLoading,
  amedasError,
  selectedStation,
  onClearStation,
  hasLiveSnow,
}: {
  season: Season;
  liveSakura: LiveSakuraSnapshot | null;
  liveKoyo: LiveKoyoSnapshot | null;
  phenologyLoading: boolean;
  phenologyError: string | null;
  selectedSakuraCity: LiveSakuraCity | null;
  selectedKoyoCity: LiveKoyoCity | null;
  onClearSeasonCity: () => void;
  amedasSnapshot: AmedasSnapshot | null;
  amedasLoading: boolean;
  amedasError: string | null;
  selectedStation: AmedasStationReading | null;
  onClearStation: () => void;
  hasLiveSnow: boolean;
}) {
  const ex = useExtraMessages();
  if (season === 'spring') {
    return (
      <div className="mt-2 flex flex-col gap-2">
        <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
          {phenologyLoading && !liveSakura ? (
            ex.controlExtra.sakuraLoading
          ) : phenologyError && !liveSakura ? (
            <span className="text-clay">{phenologyError}{ex.controlExtra.fallbackNormals}</span>
          ) : liveSakura ? (
            <span className="tabular-nums">
              {ex.controlExtra.sakuraStatus(liveSakura.year, liveSakura.cities.length, formatDiffLabel(liveSakura.avgDiffDays, ex))}
            </span>
          ) : null}
        </div>
        {selectedSakuraCity ? (
          <div className="rounded-xl bg-wash px-3.5 py-2.5 flex flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <div className="font-serif text-[14px] font-bold text-ink">
                {selectedSakuraCity.name}
                <span className="font-sans text-[12px] font-normal text-muted ml-1.5">{selectedSakuraCity.enName}</span>
              </div>
              <button onClick={onClearSeasonCity} aria-label={ex.controlExtra.closeSakuraAria} className="w-6 h-6 rounded-md text-faint hover:text-ink flex items-center justify-center shrink-0">
                <X size={13} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[12px] tabular-nums">
              <div><span className="text-muted">{ex.controlExtra.bloomLabel}</span>{formatCnMonthDay(selectedSakuraCity.bloomDate) ?? '—'}</div>
              <div><span className="text-muted">{ex.controlExtra.fullBloomLabel}</span>{formatCnMonthDay(selectedSakuraCity.fullBloomDate) ?? '—'}</div>
            </div>
            <div className="text-[11px] text-muted">
              {formatDiffLabel(selectedSakuraCity.diffDays, ex)}
              {selectedSakuraCity.fullBloomNormal ? ex.controlExtra.normalPrefix(selectedSakuraCity.fullBloomNormal) : ''}
            </div>
          </div>
        ) : liveSakura ? (
          <p className="text-[11px] text-faint px-1">{ex.controlExtra.sakuraClickHint(liveSakura.year)}</p>
        ) : null}
      </div>
    );
  }

  if (season === 'autumn') {
    return (
      <div className="mt-2 flex flex-col gap-2">
        <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
          {phenologyLoading && !liveKoyo ? (
            ex.controlExtra.koyoLoading
          ) : phenologyError && !liveKoyo ? (
            <span className="text-clay">{phenologyError}{ex.controlExtra.fallbackNormals}</span>
          ) : liveKoyo ? (
            <span className="tabular-nums">
              {ex.controlExtra.koyoStatus(liveKoyo.year, liveKoyo.lastUpdatedLabel, liveKoyo.cities.length, formatDiffLabel(liveKoyo.avgDiffDays, ex))}
            </span>
          ) : null}
        </div>
        {selectedKoyoCity ? (
          <div className="rounded-xl bg-wash px-3.5 py-2.5 flex flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <div className="font-serif text-[14px] font-bold text-ink">
                {selectedKoyoCity.name}
                <span className="font-sans text-[12px] font-normal text-muted ml-1.5">{selectedKoyoCity.enName}</span>
              </div>
              <button onClick={onClearSeasonCity} aria-label={ex.controlExtra.closeKoyoAria} className="w-6 h-6 rounded-md text-faint hover:text-ink flex items-center justify-center shrink-0">
                <X size={13} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[12px] tabular-nums">
              <div><span className="text-muted">{ex.controlExtra.mapleLabel}</span>{formatCnMonthDay(selectedKoyoCity.mapleDate) ?? '—'}</div>
              <div><span className="text-muted">{ex.controlExtra.ginkgoLabel}</span>{formatCnMonthDay(selectedKoyoCity.ginkgoDate) ?? '—'}</div>
            </div>
            <div className="text-[11px] text-muted">
              {formatDiffLabel(selectedKoyoCity.mapleDiffDays, ex)}
              {selectedKoyoCity.mapleSpecies ? ` · ${selectedKoyoCity.mapleSpecies}` : ''}
            </div>
          </div>
        ) : liveKoyo ? (
          <p className="text-[11px] text-faint px-1">{ex.controlExtra.koyoClickHint(liveKoyo.year)}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
        {amedasLoading && !amedasSnapshot ? (
          ex.controlExtra.amedasSyncing
        ) : amedasError && !amedasSnapshot ? (
          <span className="text-clay">{amedasError}{ex.controlExtra.amedasFallbackNote}</span>
        ) : amedasSnapshot ? (
          season === 'summer' ? (
            <span className="tabular-nums">{amedasSnapshot.observedLabel}{ex.controlExtra.amedasSummerLive}</span>
          ) : hasLiveSnow ? (
            <span className="tabular-nums">{amedasSnapshot.observedLabel}{ex.controlExtra.amedasSnowLive}</span>
          ) : (
            <span className="tabular-nums">{amedasSnapshot.observedLabel}{ex.controlExtra.amedasSnowFallback}</span>
          )
        ) : null}
      </div>
      {selectedStation && (season === 'summer' || hasLiveSnow) && (
        <StationReadoutCard station={selectedStation} onClose={onClearStation} />
      )}
    </div>
  );
}
