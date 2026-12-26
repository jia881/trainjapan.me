"use client";

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Season, ClimateMode, SeasonDataMode } from '@/hooks/useMapState';
import { seasonClock, useSeasonDoy } from '@/lib/seasonClock';
import { JR_PASSES, PASS_BY_ID } from '@/data/jr_passes';
import { amedasScale, type AmedasMetric } from '@/lib/seasonPaint';
import type { AmedasSnapshot, AmedasStationReading } from '@/lib/amedas';
import {
  getTodayDoy,
  type LiveKoyoCity,
  type LiveKoyoSnapshot,
  type LiveSakuraCity,
  type LiveSakuraSnapshot,
} from '@/lib/liveSeasons';
import { CloudSun, Landmark, TrainFront, ChevronDown } from 'lucide-react';
import type { RailCategory } from '@/lib/plainDate';
import RailExploreControls from '@/components/RailExploreControls';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages } from '@/lib/i18n/ui';
import { formatDoyLocalized } from '@/lib/i18n/helpers';

const ClimateDetails = dynamic(() => import('@/components/panel/ClimateDetails'), { ssr: false });
const JrPassSelector = dynamic(() => import('@/components/panel/JrPassSelector'), { ssr: false });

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
  onRetryPhenology: () => void;
  onSwitchToNormals: () => void;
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
  onRetryPhenology,
  onSwitchToNormals,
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
  const t = useMessages();
  const ex = useExtraMessages();
  const locData = useLocalizedData('core');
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
              <ClimateDetails
                climateMode={climateMode}
                setClimateMode={setClimateMode}
                season={season}
                localizedSeasons={localizedSeasons}
                changeSeason={changeSeason}
                seasonDataMode={seasonDataMode}
                setSeasonDataMode={setSeasonDataMode}
                range={range ?? null}
                isPlaying={isPlaying}
                setIsPlaying={setIsPlaying}
                liveSakura={liveSakura}
                liveKoyo={liveKoyo}
                phenologyLoading={phenologyLoading}
                phenologyError={phenologyError}
                selectedSakuraCity={selectedSakuraCity}
                selectedKoyoCity={selectedKoyoCity}
                onClearSeasonCity={onClearSeasonCity}
                amedasMetric={amedasMetric}
                setAmedasMetric={setAmedasMetric}
                amedasSnapshot={amedasSnapshot}
                amedasLoading={amedasLoading}
                amedasError={amedasError}
                onRefreshAmedas={onRefreshAmedas}
                onRetryPhenology={onRetryPhenology}
                onSwitchToNormals={onSwitchToNormals}
                selectedStation={selectedStation}
                onClearStation={onClearStation}
                hasLiveSnow={hasLiveSnow}
              />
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

                {(jrPassOpen || selectedPass) && (
                  <JrPassSelector
                    selectedJrPassId={selectedJrPassId}
                    setSelectedJrPassId={setSelectedJrPassId}
                    jrPassOpen={jrPassOpen}
                    selectedPass={selectedPass ?? null}
                    selectedPassName={selectedPassName ?? null}
                  />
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
