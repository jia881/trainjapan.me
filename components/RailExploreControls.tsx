'use client';

import { Compass, Pause, Play, RotateCcw, TrainFront } from 'lucide-react';
import {
  REACHABLE_HUBS,
  REACHABILITY_BANDS,
  resolveReachabilityOrigin,
} from '@/lib/chronotrainsMeta';
import { formatClockHm, getTokyoNowMinutes } from '@/lib/plainDate';
import { liveTrainClock, useLiveTrainMinute } from '@/lib/liveTrainClock';
import { useMessages } from '@/hooks/useLocale';
import { useExtraMessages } from '@/lib/i18n/ui';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { GlassButton } from '@/components/ui/GlassButton';
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
} from '@/components/ui/GlassButtonGroup';

export interface RailExploreControlsProps {
  reachabilityOriginId: string | null;
  setReachabilityOriginId: (id: string | null) => void;
  reachabilityMaxMinutes: number | null;
  setReachabilityMaxMinutes: (min: number | null) => void;
  liveTrainsEnabled: boolean;
  onToggleLiveTrains: () => void;
  liveTrainsPlaying: boolean;
  onToggleLiveTrainsPlaying: () => void;
  liveTrainsSpeed: 1 | 60 | 300;
  setLiveTrainsSpeed: (speed: 1 | 60 | 300) => void;
}

const BUDGET_OPTIONS: { label: string; value: number | null }[] = [
  { label: '全部', value: null },
  { label: '≤1h', value: 60 },
  { label: '≤2h', value: 120 },
  { label: '≤3h', value: 180 },
  { label: '≤4h', value: 240 },
];

const SPEED_OPTIONS: { label: string; value: 1 | 60 | 300 }[] = [
  { label: '1×', value: 1 },
  { label: '60×', value: 60 },
  { label: '300×', value: 300 },
];

function LiveTrainSubtitle() {
  const minute = useLiveTrainMinute();
  const ex = useExtraMessages();
  return <>{ex.exploreExtra.liveSubtitle(formatClockHm(minute))}</>;
}

function LiveTrainClockReadout() {
  const minute = useLiveTrainMinute();
  return (
    <span className="font-serif text-[16px] font-bold tabular-nums text-ink">
      {formatClockHm(minute)} <span className="text-[11px] font-sans font-normal text-muted">JST</span>
    </span>
  );
}

function LiveTrainSlider() {
  const minute = useLiveTrainMinute();
  const t = useMessages();
  return (
    <input
      type="range"
      min={0}
      max={1439}
      step={1}
      value={Math.floor(((minute % 1440) + 1440) % 1440)}
      onChange={(e) => liveTrainClock.set(Number(e.target.value))}
      aria-label={t.explore.liveSliderAria}
      className="w-full h-1.5 accent-clay cursor-pointer"
    />
  );
}

export default function RailExploreControls({
  reachabilityOriginId,
  setReachabilityOriginId,
  reachabilityMaxMinutes,
  setReachabilityMaxMinutes,
  liveTrainsEnabled,
  onToggleLiveTrains,
  liveTrainsPlaying,
  onToggleLiveTrainsPlaying,
  liveTrainsSpeed,
  setLiveTrainsSpeed,
}: RailExploreControlsProps) {
  const t = useMessages();
  const activeOrigin = reachabilityOriginId
    ? resolveReachabilityOrigin(reachabilityOriginId)
    : null;
  const activeOriginLabel = activeOrigin ? (t.explore.hubs[activeOrigin.id] ?? activeOrigin.name) : '';
  const isCustomOrigin =
    !!activeOrigin && !REACHABLE_HUBS.some((h) => h.id === activeOrigin.id);

  return (
    <section className="flex flex-col gap-2" aria-label={t.explore.sectionAria}>
      <div className="flex items-baseline justify-between px-1">
        <h3 className="text-[12px] font-medium text-muted">{t.explore.title}</h3>
        <span className="text-[11px] text-faint">{t.explore.subtitle}</span>
      </div>

      <div className="flex flex-col rounded-2xl glass-frosted divide-y divide-line overflow-hidden">
        {/* 1. Chronotrains Reachable Circles */}
        <div className="flex flex-col">
          <button
            type="button"
            role="switch"
            aria-checked={!!reachabilityOriginId}
            onClick={() => {
              if (reachabilityOriginId) {
                setReachabilityOriginId(null);
                setReachabilityMaxMinutes(null);
              } else {
                setReachabilityOriginId('tokyo');
              }
            }}
            className="flex items-center gap-3 px-3 py-2.5 text-left hover:bg-wash/70 transition-colors cursor-pointer"
          >
            <Compass
              size={18}
              strokeWidth={1.8}
              className={reachabilityOriginId ? 'text-clay shrink-0' : 'text-faint shrink-0'}
            />
            <div className="flex-1 min-w-0">
              <div className="text-[14px] text-ink">{t.explore.reachTitle}</div>
              <div className="text-[11.5px] text-muted truncate">
                {activeOrigin
                  ? t.explore.reachActiveSub(activeOriginLabel)
                  : t.explore.reachIdleSub}
              </div>
            </div>
            <ToggleSwitch on={!!reachabilityOriginId} />
          </button>

          {reachabilityOriginId && (
            <div className="px-3 pb-3 pt-2 bg-wash/45 border-t border-line/70 flex flex-col gap-2.5">
              {isCustomOrigin && activeOrigin && (
                <div className="px-2 py-1 rounded-lg bg-clay/10 border border-clay/25 text-[11px] text-clay font-medium flex items-center justify-between">
                  <span>{t.explore.customOriginLabel(activeOriginLabel)}</span>
                  <span className="text-[10px] text-muted">{t.explore.customOriginHint}</span>
                </div>
              )}

              {/* 12 regional representative cities (North -> South) */}
              <div className="grid grid-cols-4 gap-1.5">
                {REACHABLE_HUBS.map((hub) => {
                  const selected = !!activeOrigin && hub.id === activeOrigin.id;
                  const hubLabel = t.explore.hubs[hub.id] ?? hub.name;
                  return (
                    <button
                      key={hub.id}
                      type="button"
                      onClick={() => setReachabilityOriginId(hub.id)}
                      aria-pressed={selected}
                      title={hub.subtitle}
                      className={`h-7 px-1.5 rounded-full text-[11.5px] font-medium transition-colors cursor-pointer truncate ${
                        selected
                          ? 'glass-tinted text-white'
                          : 'glass-frosted text-ink-2 hover:text-ink'
                      }`}
                    >
                      {hubLabel}
                    </button>
                  );
                })}
              </div>

              {/* Time budget filter */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-muted mr-0.5">{t.explore.filterLabel}</span>
                {BUDGET_OPTIONS.map((opt) => {
                  const selected = reachabilityMaxMinutes === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setReachabilityMaxMinutes(opt.value)}
                      aria-pressed={selected}
                      className={`h-6 px-2.5 rounded-full text-[11px] tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'glass-lens-ink text-white font-medium'
                          : 'glass-frosted text-muted hover:text-ink'
                      }`}
                    >
                      {opt.value === null ? t.explore.budgetAll : opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5">
                {REACHABILITY_BANDS.map((band) => (
                  <span key={band.id} className="inline-flex items-center gap-1 text-[10.5px] text-ink-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: band.color }}
                    />
                    {band.shortLabel}
                  </span>
                ))}
              </div>
              <p className="text-[10.5px] text-faint leading-relaxed">
                {t.explore.reachFootnote}
              </p>
            </div>
          )}
        </div>

        {/* 2. Timetable-interpolated Live Trains */}
        <div className="flex flex-col">
          <button
            type="button"
            role="switch"
            aria-checked={liveTrainsEnabled}
            onClick={onToggleLiveTrains}
            className="flex items-center gap-3 px-3 py-2.5 text-left hover:bg-wash/70 transition-colors cursor-pointer"
          >
            <TrainFront
              size={18}
              strokeWidth={1.8}
              className={liveTrainsEnabled ? 'text-clay shrink-0' : 'text-faint shrink-0'}
            />
            <div className="flex-1 min-w-0">
              <div className="text-[14px] text-ink">{t.explore.liveTitle}</div>
              <div className="text-[11.5px] text-muted truncate">
                {liveTrainsEnabled
                  ? <LiveTrainSubtitle />
                  : t.explore.liveIdleSub}
              </div>
            </div>
            <ToggleSwitch on={liveTrainsEnabled} />
          </button>

          {liveTrainsEnabled && (
            <div className="px-3 pb-3 pt-2 bg-wash/45 border-t border-line/70 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <GlassButton
                  material={liveTrainsPlaying ? 'tinted' : 'frosted'}
                  size="sm"
                  iconOnly
                  onClick={onToggleLiveTrainsPlaying}
                  aria-label={liveTrainsPlaying ? t.explore.livePauseAria : t.explore.livePlayAria}
                  title={liveTrainsPlaying ? t.control.pause : t.control.play}
                >
                  {liveTrainsPlaying ? (
                    <Pause size={12} fill="currentColor" />
                  ) : (
                    <Play size={12} fill="currentColor" className="ml-0.5" />
                  )}
                </GlassButton>

                <LiveTrainClockReadout />

                <GlassButtonGroup material="frosted" size="sm" aria-label={t.explore.liveSpeedAria}>
                  {SPEED_OPTIONS.map((sp) => {
                    const active = liveTrainsSpeed === sp.value;
                    return (
                      <GlassButtonGroupItem
                        key={sp.value}
                        size="sm"
                        active={active}
                        onClick={() => setLiveTrainsSpeed(sp.value)}
                        aria-pressed={active}
                        className="tabular-nums !px-2 text-[11px]"
                      >
                        {sp.label}
                      </GlassButtonGroupItem>
                    );
                  })}
                </GlassButtonGroup>
              </div>

              <LiveTrainSlider />

              {/* Time Presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => liveTrainClock.set(getTokyoNowMinutes())}
                  className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full glass-frosted text-[11px] text-ink-2 hover:text-ink cursor-pointer"
                >
                  <RotateCcw size={10} />
                  <span>{t.explore.presetNow}</span>
                </button>
                <button
                  type="button"
                  onClick={() => liveTrainClock.set(10 * 60)}
                  className="h-6 px-2.5 rounded-full glass-frosted text-[11px] text-ink-2 hover:text-ink cursor-pointer"
                >
                  {t.explore.presetDay}
                </button>
                <button
                  type="button"
                  onClick={() => liveTrainClock.set(22 * 60 + 30)}
                  className="h-6 px-2.5 rounded-full glass-frosted text-[11px] text-ink-2 hover:text-ink cursor-pointer"
                >
                  {t.explore.presetNight}
                </button>
              </div>

              <p className="text-[10.5px] text-faint leading-relaxed">
                {t.explore.liveFootnote}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
