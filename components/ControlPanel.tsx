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

const SEASONS: { value: Season; label: string; theme: string }[] = [
  { value: 'spring', label: '春', theme: '樱花前线' },
  { value: 'summer', label: '夏', theme: '避暑气温' },
  { value: 'autumn', label: '秋', theme: '红叶前线' },
  { value: 'winter', label: '冬', theme: '雪国积雪' },
];

const LAYERS = [
  { value: 'base', title: '四季风物诗', subtitle: '名胜、祭典与时令风景', Icon: Landmark },
  { value: 'transit', title: '特急与新干线', subtitle: '新干线、观光列车与私铁', Icon: TrainFront },
];

const SEASON_RANGE: Partial<Record<Season, { min: number; max: number; label: string }>> = {
  // Okinawa's hikanzakura peaks in early February; southern Kanto / Kyushu maples in mid December
  spring: { min: 15, max: 151, label: '樱花开花推移' },
  autumn: { min: 258, max: 365, label: '红叶见顷推移' },
};

// Where each season's timeline starts when you switch to it
const SEASON_START: Partial<Record<Season, number>> = { spring: 60, autumn: 258 }; // 3月1日, 9月15日
const PLAY_DAYS_PER_MS = 10 / 1000;

const doyToDateString = (doy: number) => {
  const date = new Date(2026, 0, Math.floor(doy));
  return `${date.getMonth() + 1}月${date.getDate()}日`;
};

function SectionLabel({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-1">
      <h3 className="text-[12px] font-medium text-muted">{children}</h3>
      {aside && <span className="text-[11px] text-faint">{aside}</span>}
    </div>
  );
}

const AMEDAS_METRICS: { value: AmedasMetric; label: string }[] = [
  { value: 'temp', label: '实时气温' },
  { value: 'precipitation1h', label: '1h 降水' },
  { value: 'snow', label: '积雪深' },
];

const RAIL_CATEGORY_OPTIONS: { value: RailCategory; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'shinkansen', label: '新干线' },
  { value: 'scenic_sleeper', label: '观光·寝台' },
  { value: 'limited_express', label: 'JR特急' },
  { value: 'private_urban', label: '私铁·都市' },
];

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

  const activeSeason = SEASONS.find((s) => s.value === season)!;
  const range = SEASON_RANGE[season];
  const selectedPass = selectedJrPassId ? PASS_BY_ID[selectedJrPassId] : undefined;
  const activeAmedasInfo = amedasScale(amedasMetric);
  const seasonAside = !climateVisible
    ? '已关闭'
    : climateMode === 'amedas'
      ? 'JMA AMeDAS'
      : seasonDataMode === 'live'
        ? (season === 'spring' || season === 'autumn' ? 'JMC 实况联动' : 'JMA 实况联动')
        : `${activeSeason.theme} · 常年`;
  const summary = (
    <>
      {!climateVisible
        ? '底图 · 气象已隐藏'
        : climateMode === 'amedas'
          ? `实况 · ${activeAmedasInfo.label}`
          : <>{activeSeason.label} · {range ? <DoyDate /> : activeSeason.theme}</>}
      {selectedPass && ` · ${selectedPass.name}`}
    </>
  );

  return (
    <aside
      className="fixed z-20 surface rounded-2xl text-ink
        left-3 right-3 bottom-[100px]
        sm:left-5 sm:right-auto sm:bottom-auto sm:top-[76px] sm:w-[340px]"
    >
      {/* Header */}
      <button
        onClick={toggleCollapsed}
        aria-expanded={userCollapsed === null ? undefined : !userCollapsed}
        className="w-full flex items-center justify-between gap-3 px-4 h-12 text-left select-none"
      >
        <div className="min-w-0 flex items-baseline gap-2.5">
          <h2 className="font-serif text-[15px] font-bold tracking-wide shrink-0">图层与季节</h2>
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
        <div className={`${isAuto ? 'max-sm:hidden' : ''} px-3 pb-4 flex flex-col gap-5 max-h-[min(58vh,520px)] sm:max-h-[calc(100vh-180px)] overflow-y-auto custom-scrollbar border-t border-line pt-4`}>
          {/* Seasons & Live JMA AMeDAS (promoted to primary section) */}
          <section className="flex flex-col gap-2">
            <SectionLabel aside={seasonAside}>
              季节与气象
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
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-line bg-white/60 text-left hover:bg-wash/70 transition-colors"
            >
              <CloudSun size={18} strokeWidth={1.8} className={climateVisible ? 'text-clay' : 'text-faint'} />
              <div className="flex-1 min-w-0">
                <div className="text-[14px] text-ink">
                  {climateVisible ? (climateMode === 'amedas' ? '实时气象叠加' : '四季前线叠加') : '四季与气象叠加'}
                </div>
                <div className="text-[12px] text-muted truncate">
                  {climateVisible ? '樱花 / 红叶 / AMeDAS 实况开启中' : '已关闭，仅看和纸底图与铁道'}
                </div>
              </div>
              <ToggleSwitch on={climateVisible} />
            </button>

            {climateVisible && (
              <>
                {/* Mode switcher: Seasonal Linkage vs Live JMA AMeDAS */}
                <div className="grid grid-cols-2 p-1 rounded-xl bg-wash">
              {(
                [
                  { value: 'season', label: '四季实况' },
                  { value: 'amedas', label: '实时气象' },
                ] as const
              ).map((m) => {
                const active = climateMode === m.value;
                return (
                  <button
                    key={m.value}
                    onClick={() => {
                      if (m.value === 'amedas') setIsPlaying(false);
                      setClimateMode(m.value);
                    }}
                    aria-pressed={active}
                    className={`h-8 rounded-lg text-[12px] font-medium transition-colors ${
                      active ? 'bg-white text-ink shadow-[0_1px_2px_rgb(31_30_29/0.10)]' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {climateMode === 'season' ? (
              <>
                <div className="relative grid grid-cols-4 p-1 rounded-xl bg-wash">
                  {SEASONS.map((s) => {
                    const isActive = season === s.value;
                    return (
                      <button
                        key={s.value}
                        onClick={() => changeSeason(s.value)}
                        aria-pressed={isActive}
                        className={`relative h-9 rounded-lg font-serif text-[15px] font-bold transition-colors duration-150 ${
                          isActive ? 'text-clay' : 'text-faint hover:text-ink-2'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="season-pill"
                            transition={reduceMotion ? { duration: 0 } : { type: 'spring', duration: 0.35, bounce: 0.15 }}
                            className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_3px_rgb(31_30_29/0.12)]"
                          />
                        )}
                        <span className="relative">{s.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Data baseline switcher: 1991-2020 normals (default) vs Live year/AMeDAS linkage */}
                <div className="grid grid-cols-2 p-1 rounded-xl bg-wash">
                  {(
                    [
                      { value: 'normals', label: '常年基准' },
                      { value: 'live', label: '当年实况联动' },
                    ] as const
                  ).map((d) => {
                    const active = seasonDataMode === d.value;
                    return (
                      <button
                        key={d.value}
                        onClick={() => setSeasonDataMode(d.value)}
                        aria-pressed={active}
                        className={`h-7 rounded-lg text-[11.5px] font-medium transition-colors ${
                          active ? 'bg-white text-ink shadow-[0_1px_2px_rgb(31_30_29/0.08)]' : 'text-muted hover:text-ink'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>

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
                        title="花期"
                        stops={SAKURA_STOPS}
                        ticks={[{ at: -8, label: '初绽' }, { at: 0, label: '满开' }, { at: 6, label: '樱吹雪' }]}
                      />
                    )}
                    {season === 'autumn' && (
                      <Legend
                        title="叶色"
                        stops={MOMIJI_STOPS}
                        ticks={[{ at: -14, label: '黄叶' }, { at: 0, label: '见顷' }, { at: 20, label: '落叶' }]}
                      />
                    )}
                    {season === 'summer' && (
                      seasonDataMode === 'live' && amedasSnapshot ? (
                        <Legend
                          title="实时气温 (°C)"
                          stops={AMEDAS_TEMP_STOPS}
                          ticks={[{ at: -5, label: '-5°' }, { at: 10, label: '10°' }, { at: 24, label: '24°' }, { at: 35, label: '35°' }]}
                        />
                      ) : (
                        <Legend
                          title="8月常年平均气温"
                          stops={SUMMER_STOPS}
                          ticks={[{ at: 19, label: '≤19°' }, { at: 22, label: '22°' }, { at: 25, label: '25°' }, { at: 29, label: '≥29°' }]}
                        />
                      )
                    )}
                    {season === 'winter' && (
                      seasonDataMode === 'live' && hasLiveSnow ? (
                        <Legend
                          title="实时积雪深度 (cm)"
                          stops={AMEDAS_SNOW_STOPS}
                          ticks={[{ at: 0, label: '0' }, { at: 30, label: '30' }, { at: 100, label: '100' }, { at: 250, label: '250+' }]}
                        />
                      ) : (
                        <Legend
                          title="年累计降雪量 (cm)"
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
          <section className="flex flex-col gap-2">
            <SectionLabel>地图图层</SectionLabel>
            <div className="flex flex-col rounded-xl border border-line bg-white/60 divide-y divide-line overflow-hidden">
              {LAYERS.map(({ value, title, subtitle, Icon }) => {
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
                    className="flex items-center gap-3 px-3 py-2.5 text-left hover:bg-wash/70 transition-colors"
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
              <div className="flex flex-col gap-2 mt-1">
                {setRailCategory && (
                  <div className="rounded-xl border border-line bg-white/60 p-2 flex flex-col gap-2">
                    <div className="flex flex-wrap gap-1">
                      {RAIL_CATEGORY_OPTIONS.map((opt) => {
                        const active = railCategory === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setRailCategory(opt.value)}
                            aria-pressed={active}
                            className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors cursor-pointer ${
                              active
                                ? 'bg-clay text-white shadow-xs'
                                : 'bg-wash/80 text-ink-2 hover:bg-wash hover:text-ink'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {onToggleOnlyOperatingInSeason && (() => {
                      const seasonLabel = SEASONS.find((s) => s.value === season)?.label ?? '';
                      return (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={onlyOperatingInSeason}
                          onClick={onToggleOnlyOperatingInSeason}
                          className="flex items-center justify-between gap-2 px-1 py-0.5 text-left rounded-lg hover:bg-wash/60 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-[12px] font-medium text-ink">
                              仅显示{seasonLabel}季运行路线
                            </div>
                            <div className="text-[10.5px] text-muted truncate">
                              {onlyOperatingInSeason
                                ? `已过滤 ${hiddenSeasonCount} 条非${seasonLabel}季运行或冬季停运列车`
                                : `可隐藏冬季/非应季停运列车（共 ${hiddenSeasonCount} 条受季别影响）`}
                            </div>
                          </div>
                          <ToggleSwitch on={onlyOperatingInSeason} />
                        </button>
                      );
                    })()}
                  </div>
                )}

                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-line bg-white/60">
                  <button
                    type="button"
                    onClick={() => setJrPassOpen((v) => !v)}
                    aria-expanded={jrPassOpen}
                    className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
                        <span>JR Pass 适用范围</span>
                        {selectedPass && (
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: selectedPass.color }}
                          />
                        )}
                      </div>
                      <div className="text-[13px] font-medium text-ink truncate">
                        {selectedPass ? selectedPass.name : `选择周游券 (${JR_PASSES.length} 种)`}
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
                      className="shrink-0 text-[11px] font-medium text-clay hover:text-clay-deep px-2 py-1 rounded-md bg-clay-soft/80 cursor-pointer"
                    >
                      清除
                    </button>
                  )}
                </div>

                {jrPassOpen && (
                  <div className="grid grid-cols-2 gap-1">
                    {JR_PASSES.map((pass) => {
                      const isPassActive = selectedJrPassId === pass.id;
                      return (
                        <button
                          key={pass.id}
                          onClick={() => setSelectedJrPassId(isPassActive ? null : pass.id)}
                          aria-pressed={isPassActive}
                          className={`tactile-btn flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left ${
                            isPassActive
                              ? 'bg-white border-ink/25 shadow-[0_1px_2px_rgb(31_30_29/0.06)]'
                              : 'border-transparent hover:bg-wash'
                          }`}
                        >
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: pass.color }} />
                          <div className="flex-1 min-w-0">
                            <div className="text-[13px] text-ink leading-snug truncate">{pass.name}</div>
                            <div className="text-[11px] text-muted tabular-nums">¥{pass.price.adult.toLocaleString()}</div>
                          </div>
                          {isPassActive && <Check size={14} className="text-clay shrink-0" strokeWidth={2.4} />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedPass && (
                  <div className="rounded-xl bg-wash px-3.5 py-3 flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-[14px] font-bold">{selectedPass.name}</span>
                      <span className="text-[12px] text-muted shrink-0">{selectedPass.duration}</span>
                    </div>
                    <div className="text-[12px] text-ink-2 tabular-nums">
                      成人 ¥{selectedPass.price.adult.toLocaleString()} · 儿童 ¥{selectedPass.price.child.toLocaleString()}
                    </div>
                    {selectedPass.note && <p className="text-[12px] text-muted leading-relaxed">{selectedPass.note}</p>}
                    <p className="text-[11px] text-faint">
                      核对于 {selectedPass.verifiedAt}
                      {selectedPass.verifiedSource === 'secondary' ? ' · 第三方资料，购票前请以官网为准' : ' · 来源：官网'}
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
  return <>{doyToDateString(useSeasonDoy())}</>;
}

function SeasonTimeline({ range, isPlaying, setIsPlaying }: {
  range: { min: number; max: number; label: string };
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
}) {
  const doy = useSeasonDoy();
  const todayDoy = getTodayDoy();
  const todayInRange = todayDoy >= range.min && todayDoy <= range.max;
  return (
    <div className="mt-2 rounded-xl border border-line bg-white/60 px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          aria-label={isPlaying ? '暂停' : '播放推移'}
          className={`tactile-btn w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${
            isPlaying ? 'bg-clay text-white' : 'bg-ink text-white'
          }`}
        >
          {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="ml-0.5" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] text-muted">{range.label}</div>
          <div className="font-serif text-[17px] font-bold tabular-nums leading-tight">{doyToDateString(doy)}</div>
        </div>
        {todayInRange && (
          <button
            onClick={() => {
              setIsPlaying(false);
              seasonClock.set(todayDoy);
            }}
            className="tactile-btn h-6 px-2 rounded-md border border-line bg-white/80 hover:bg-wash text-[11px] font-medium text-ink-2 shrink-0"
          >
            今日
          </button>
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
        <span>{doyToDateString(range.min)}</span>
        <span>{doyToDateString(range.max)}</span>
      </div>
    </div>
  );
}

function Legend({ title, stops, ticks }: { title: string; stops: PaletteStop[]; ticks: { at: number; label: string }[] }) {
  const min = stops[0].at;
  const span = stops[stops.length - 1].at - min;
  return (
    <div className="mt-2 rounded-xl border border-line bg-white/60 px-3.5 py-3 flex flex-col gap-2">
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
      return '当前暂无积雪深度上报（冬春降雪期启用）';
    }
    if (metric === 'precipitation1h') {
      return activeEventCount > 0 && maxStation
        ? `已接入 ${validCount.toLocaleString()} 站 · ${activeEventCount} 站有降水（最高 ${maxStation.name} ${maxValue.toFixed(1)}mm）`
        : `已接入 ${validCount.toLocaleString()} 站 · 日本全境当前无降水 (0mm)`;
    }
    if (metric === 'snow') {
      return activeEventCount > 0 && maxStation
        ? `已接入 ${validCount.toLocaleString()} 站 · ${activeEventCount} 站有积雪（最深 ${maxStation.name} ${Math.round(maxValue)}cm）`
        : `已接入 ${validCount.toLocaleString()} 站 · 当前各站积雪均为 0cm`;
    }
    return `已接入 ${validCount.toLocaleString()} 个观测站`;
  }, [snapshot, metric]);

  return (
    <div className="flex flex-col gap-2">
      {/* Live metric tabs */}
      <div className="grid grid-cols-3 p-1 rounded-xl bg-wash">
        {AMEDAS_METRICS.map((m) => {
          const active = metric === m.value;
          return (
            <button
              key={m.value}
              onClick={() => setMetric(m.value)}
              aria-pressed={active}
              className={`h-8 rounded-lg text-[12px] font-medium transition-colors ${
                active ? 'bg-white text-ink shadow-[0_1px_2px_rgb(31_30_29/0.10)]' : 'text-muted hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Observation status & refresh */}
      <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          {loading && !snapshot ? (
            <div className="text-[12px] text-muted">正在获取 JMA AMeDAS 实况…</div>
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
          aria-label="刷新实时气象"
          className="tactile-btn w-7 h-7 shrink-0 rounded-lg border border-line bg-white/80 hover:bg-wash text-ink-2 flex items-center justify-center disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {metric === 'temp' && (
        <Legend
          title="实时气温 (°C)"
          stops={AMEDAS_TEMP_STOPS}
          ticks={[{ at: -5, label: '-5°' }, { at: 10, label: '10°' }, { at: 24, label: '24°' }, { at: 35, label: '35°' }]}
        />
      )}
      {metric === 'precipitation1h' && (
        <Legend
          title="1小时降水量 (mm)"
          stops={AMEDAS_RAIN_STOPS}
          ticks={[{ at: 0, label: '0' }, { at: 3, label: '3' }, { at: 10, label: '10' }, { at: 30, label: '30+' }]}
        />
      )}
      {metric === 'snow' && (
        <Legend
          title="实时积雪深度 (cm)"
          stops={AMEDAS_SNOW_STOPS}
          ticks={[{ at: 0, label: '0' }, { at: 30, label: '30' }, { at: 100, label: '100' }, { at: 250, label: '250+' }]}
        />
      )}

      {/* Selected station details */}
      {selectedStation ? (
        <StationReadoutCard station={selectedStation} onClose={onClearStation} />
      ) : (
        <p className="text-[11px] text-faint px-1 leading-relaxed">
          地图圆点为全国 AMeDAS 观测站（缩放 &lt; 8 显示 56 座气象台及有降水站点，放大后显示全部测站），点击可查看详情 · 来源：JMA
        </p>
      )}
    </div>
  );
}

function StationReadoutCard({ station, onClose }: { station: AmedasStationReading; onClose: () => void }) {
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
            {station.type === 'A' ? '气象台观测所' : 'AMeDAS 观测站'}
            {station.alt != null ? ` · 海拔 ${station.alt}m` : ''}
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="关闭站点详情"
          className="w-6 h-6 rounded-md text-faint hover:text-ink flex items-center justify-center shrink-0"
        >
          <X size={13} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px] tabular-nums pt-0.5">
        <div><span className="text-muted">气温：</span>{station.temp != null ? `${station.temp.toFixed(1)} °C` : '—'}</div>
        <div><span className="text-muted">1h 降水：</span>{station.precipitation1h != null ? `${station.precipitation1h.toFixed(1)} mm` : '—'}</div>
        <div>
          <span className="text-muted">风况：</span>
          {station.wind != null
            ? `${station.windDirection ?? ''} ${station.wind.toFixed(1)} m/s`.trim()
            : '—'}
        </div>
        <div>
          <span className="text-muted">{station.snow != null ? '积雪：' : '湿度：'}</span>
          {station.snow != null
            ? `${Math.round(station.snow)} cm`
            : station.humidity != null
              ? `${station.humidity}%`
              : '—'}
        </div>
      </div>
      <div className="text-[10.5px] text-faint">
        点击地图上其他观测点可切换 · 数据源 JMA AMeDAS
      </div>
    </div>
  );
}

function formatDiffLabel(days: number | null | undefined): string {
  if (days == null) return '常年同期';
  if (days === 0) return '与常年持平';
  return days < 0 ? `比常年早 ${Math.abs(days)} 天` : `比常年晚 ${days} 天`;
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
  if (season === 'spring') {
    return (
      <div className="mt-2 flex flex-col gap-2">
        <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
          {phenologyLoading && !liveSakura ? (
            '正在同步 JMC 当季樱花实况…'
          ) : phenologyError && !liveSakura ? (
            <span className="text-clay">{phenologyError}（当前回退常年值）</span>
          ) : liveSakura ? (
            <span className="tabular-nums">
              {liveSakura.year} JMC 樱花实况 · 已接入 {liveSakura.cities.length} 站（{formatDiffLabel(liveSakura.avgDiffDays)}）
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
              <button onClick={onClearSeasonCity} aria-label="关闭城市花期" className="w-6 h-6 rounded-md text-faint hover:text-ink flex items-center justify-center shrink-0">
                <X size={13} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[12px] tabular-nums">
              <div><span className="text-muted">开花：</span>{formatCnMonthDay(selectedSakuraCity.bloomDate) ?? '—'}</div>
              <div><span className="text-muted">满开：</span>{formatCnMonthDay(selectedSakuraCity.fullBloomDate) ?? '—'}</div>
            </div>
            <div className="text-[11px] text-muted">
              {formatDiffLabel(selectedSakuraCity.diffDays)}
              {selectedSakuraCity.fullBloomNormal ? `（平年 ${selectedSakuraCity.fullBloomNormal}）` : ''}
            </div>
          </div>
        ) : liveSakura ? (
          <p className="text-[11px] text-faint px-1">点击地图上任意樱花观测城市查看 {liveSakura.year} 实况日期 · 来源：JMC</p>
        ) : null}
      </div>
    );
  }

  if (season === 'autumn') {
    return (
      <div className="mt-2 flex flex-col gap-2">
        <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
          {phenologyLoading && !liveKoyo ? (
            '正在同步 JMC 当季红叶实况…'
          ) : phenologyError && !liveKoyo ? (
            <span className="text-clay">{phenologyError}（当前回退常年值）</span>
          ) : liveKoyo ? (
            <span className="tabular-nums">
              {liveKoyo.year} JMC 红叶实况（更新 {liveKoyo.lastUpdatedLabel}）· {liveKoyo.cities.length} 站（平均{formatDiffLabel(liveKoyo.avgDiffDays)}）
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
              <button onClick={onClearSeasonCity} aria-label="关闭城市红叶" className="w-6 h-6 rounded-md text-faint hover:text-ink flex items-center justify-center shrink-0">
                <X size={13} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[12px] tabular-nums">
              <div><span className="text-muted">红叶见顷：</span>{formatCnMonthDay(selectedKoyoCity.mapleDate) ?? '—'}</div>
              <div><span className="text-muted">银杏见顷：</span>{formatCnMonthDay(selectedKoyoCity.ginkgoDate) ?? '—'}</div>
            </div>
            <div className="text-[11px] text-muted">
              {formatDiffLabel(selectedKoyoCity.mapleDiffDays)}
              {selectedKoyoCity.mapleSpecies ? ` · ${selectedKoyoCity.mapleSpecies}` : ''}
            </div>
          </div>
        ) : liveKoyo ? (
          <p className="text-[11px] text-faint px-1">点击地图上红叶城市查看 {liveKoyo.year} 预计见顷期 · 来源：JMC</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
        {amedasLoading && !amedasSnapshot ? (
          '正在同步 JMA AMeDAS 实况…'
        ) : amedasError && !amedasSnapshot ? (
          <span className="text-clay">{amedasError}（当前显示常年均值）</span>
        ) : amedasSnapshot ? (
          season === 'summer' ? (
            <span className="tabular-nums">{amedasSnapshot.observedLabel} · 联动 JMA 实时气温场</span>
          ) : hasLiveSnow ? (
            <span className="tabular-nums">{amedasSnapshot.observedLabel} · 联动 JMA 实时积雪分布</span>
          ) : (
            <span className="tabular-nums">{amedasSnapshot.observedLabel} · 当前暂无积雪上报，已回退常年降雪基准</span>
          )
        ) : null}
      </div>
      {selectedStation && (season === 'summer' || hasLiveSnow) && (
        <StationReadoutCard station={selectedStation} onClose={onClearStation} />
      )}
    </div>
  );
}
