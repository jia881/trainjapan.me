"use client";

import React, { useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Play, Pause, RefreshCw, X } from 'lucide-react';
import type { Season, ClimateMode, SeasonDataMode } from '@/hooks/useMapState';
import { seasonClock, useSeasonDoy } from '@/lib/seasonClock';
import {
  SAKURA_STOPS,
  MOMIJI_STOPS,
  SUMMER_STOPS,
  SNOW_STOPS,
  AMEDAS_TEMP_STOPS,
  AMEDAS_RAIN_STOPS,
  AMEDAS_SNOW_STOPS,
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
import { GlassTabs } from '@/components/ui/GlassTabs';
import { GlassButton } from '@/components/ui/GlassButton';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useExtraMessages, type ExtraMessages } from '@/lib/i18n/ui';
import { formatDoyLocalized } from '@/lib/i18n/helpers';

export interface ClimateDetailsProps {
  climateMode: ClimateMode;
  setClimateMode: (mode: ClimateMode) => void;
  season: Season;
  localizedSeasons: readonly { value: Season; label: string; theme: string }[];
  changeSeason: (next: Season) => void;
  seasonDataMode: SeasonDataMode;
  setSeasonDataMode: (mode: SeasonDataMode) => void;
  range: { min: number; max: number; label: string } | null;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  liveSakura: LiveSakuraSnapshot | null;
  liveKoyo: LiveKoyoSnapshot | null;
  phenologyLoading: boolean;
  phenologyError: string | null;
  selectedSakuraCity: LiveSakuraCity | null;
  selectedKoyoCity: LiveKoyoCity | null;
  onClearSeasonCity: () => void;
  amedasMetric: AmedasMetric;
  setAmedasMetric: (m: AmedasMetric) => void;
  amedasSnapshot: AmedasSnapshot | null;
  amedasLoading: boolean;
  amedasError: string | null;
  onRefreshAmedas: () => void;
  onRetryPhenology: () => void;
  onSwitchToNormals: () => void;
  selectedStation: AmedasStationReading | null;
  onClearStation: () => void;
  hasLiveSnow: boolean;
}

export default function ClimateDetails({
  climateMode,
  setClimateMode,
  season,
  localizedSeasons,
  changeSeason,
  seasonDataMode,
  setSeasonDataMode,
  range,
  isPlaying,
  setIsPlaying,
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
  hasLiveSnow,
}: ClimateDetailsProps) {
  const locale = useLocale();
  const t = useMessages();
  const reduceMotion = useReducedMotion();

  return (
    <>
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
                  onRefreshAmedas={onRefreshAmedas}
                  onRetryPhenology={onRetryPhenology}
                  onSwitchToNormals={onSwitchToNormals}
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
          onSwitchToNormals={onSwitchToNormals}
          selectedStation={selectedStation}
          onClearStation={onClearStation}
        />
      )}
    </>
  );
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
  onSwitchToNormals,
  selectedStation,
  onClearStation,
}: {
  metric: AmedasMetric;
  setMetric: (m: AmedasMetric) => void;
  snapshot: AmedasSnapshot | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onSwitchToNormals: () => void;
  selectedStation: AmedasStationReading | null;
  onClearStation: () => void;
}) {
  const t = useMessages();
  const ex = useExtraMessages();
  const statusSummary = useMemo(() => {
    const validStations = snapshot ? snapshot.stations.filter((s) => s[metric] != null) : [];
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
    if (metric === 'snow' && validCount === 0) return ex.controlExtra.amedasNoSnow;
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
      <GlassTabs
        value={metric}
        onValueChange={setMetric}
        layoutId="amedas-metric-pill"
        size="sm"
        fullWidth
        ariaLabel={t.control.amedasMetricAria}
        options={localizedMetrics}
      />

      <div className="rounded-2xl glass-frosted px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          {loading && !snapshot ? (
            <div className="text-[12px] text-muted">{t.control.amedasLoading}</div>
          ) : error && !snapshot ? (
            <div className="text-[12px] text-clay leading-snug">{error}</div>
          ) : snapshot ? (
            <>
              <div className="text-[12px] font-medium text-ink tabular-nums">{snapshot.observedLabel}</div>
              <div className="text-[11px] text-muted tabular-nums leading-snug">{statusSummary}</div>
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

      {error && (
        <div className="rounded-xl border border-clay/30 bg-clay-soft/40 px-3 py-2 flex flex-col gap-2">
          <div className="text-[11px] text-clay leading-snug">
            {snapshot?.isStale ? ex.controlExtra.staleAmedasNotice : error}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/85 border border-line text-ink hover:bg-wash disabled:opacity-50 cursor-pointer"
            >
              {ex.controlExtra.retryLiveBtn}
            </button>
            <button
              type="button"
              onClick={onSwitchToNormals}
              className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-clay text-white hover:bg-clay-deep cursor-pointer"
            >
              {ex.controlExtra.switchToNormalsBtn}
            </button>
          </div>
        </div>
      )}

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

      {selectedStation ? (
        <StationReadoutCard station={selectedStation} onClose={onClearStation} />
      ) : (
        <p className="text-[11px] text-faint px-1 leading-relaxed">{ex.controlExtra.amedasHint}</p>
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
            {station.enName && <span className="font-sans text-[12px] font-normal text-muted ml-1.5">{station.enName}</span>}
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
          {station.wind != null ? `${station.windDirection ?? ''} ${station.wind.toFixed(1)} m/s`.trim() : '—'}
        </div>
        <div>
          <span className="text-muted">{station.snow != null ? ex.controlExtra.snowLabel : ex.controlExtra.humidityLabel}</span>
          {station.snow != null ? `${Math.round(station.snow)} cm` : station.humidity != null ? `${station.humidity}%` : '—'}
        </div>
      </div>
      <div className="text-[10.5px] text-faint">{ex.controlExtra.amedasCardFooter}</div>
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
  onRefreshAmedas,
  onRetryPhenology,
  onSwitchToNormals,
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
  onRefreshAmedas: () => void;
  onRetryPhenology: () => void;
  onSwitchToNormals: () => void;
  selectedStation: AmedasStationReading | null;
  onClearStation: () => void;
  hasLiveSnow: boolean;
}) {
  const ex = useExtraMessages();
  if (season === 'spring') {
    const showFallback = !!(phenologyError || liveSakura?.isFallback);
    return (
      <div className="mt-2 flex flex-col gap-2">
        <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
          {phenologyLoading && !liveSakura ? (
            ex.controlExtra.sakuraLoading
          ) : showFallback ? (
            <div className="flex flex-col gap-2">
              <span className="text-clay">
                {phenologyError ? `${phenologyError} · ` : ''}
                {ex.controlExtra.fallbackActiveBadge}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onRetryPhenology}
                  disabled={phenologyLoading}
                  className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/85 border border-line text-ink hover:bg-wash disabled:opacity-50 cursor-pointer"
                >
                  {ex.controlExtra.retryLiveBtn}
                </button>
                <button
                  type="button"
                  onClick={onSwitchToNormals}
                  className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-clay text-white hover:bg-clay-deep cursor-pointer"
                >
                  {ex.controlExtra.switchToNormalsBtn}
                </button>
              </div>
            </div>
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
    const showFallback = !!(phenologyError || liveKoyo?.isFallback);
    return (
      <div className="mt-2 flex flex-col gap-2">
        <div className="rounded-xl border border-line bg-white/60 px-3.5 py-2 text-[11.5px] text-muted leading-snug">
          {phenologyLoading && !liveKoyo ? (
            ex.controlExtra.koyoLoading
          ) : showFallback ? (
            <div className="flex flex-col gap-2">
              <span className="text-clay">
                {phenologyError ? `${phenologyError} · ` : ''}
                {ex.controlExtra.fallbackActiveBadge}
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onRetryPhenology}
                  disabled={phenologyLoading}
                  className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/85 border border-line text-ink hover:bg-wash disabled:opacity-50 cursor-pointer"
                >
                  {ex.controlExtra.retryLiveBtn}
                </button>
                <button
                  type="button"
                  onClick={onSwitchToNormals}
                  className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-clay text-white hover:bg-clay-deep cursor-pointer"
                >
                  {ex.controlExtra.switchToNormalsBtn}
                </button>
              </div>
            </div>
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
        ) : amedasError ? (
          <div className="flex flex-col gap-2">
            <span className="text-clay">
              {amedasSnapshot?.isStale
                ? ex.controlExtra.staleAmedasNotice
                : `${amedasError}${ex.controlExtra.amedasFallbackNote}`}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={onRefreshAmedas}
                disabled={amedasLoading}
                className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/85 border border-line text-ink hover:bg-wash disabled:opacity-50 cursor-pointer"
              >
                {ex.controlExtra.retryLiveBtn}
              </button>
              <button
                type="button"
                onClick={onSwitchToNormals}
                className="tactile-btn px-2.5 py-1 rounded-full text-[11px] font-medium bg-clay text-white hover:bg-clay-deep cursor-pointer"
              >
                {ex.controlExtra.switchToNormalsBtn}
              </button>
            </div>
          </div>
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
