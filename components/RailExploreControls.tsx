'use client';

import { Compass, Pause, Play, RotateCcw, TrainFront } from 'lucide-react';
import {
  REACHABLE_HUBS,
  REACHABILITY_BANDS,
  resolveReachabilityOrigin,
} from '@/data/chronotrains';
import { getTokyoNowMinutes } from '@/data/live_timetable';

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
  liveTrainsMinute: number;
  setLiveTrainsMinute: (minute: number) => void;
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

function formatClockHm(minuteOfDay: number): string {
  const norm = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function MiniSwitch({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`relative w-9 h-5 shrink-0 rounded-full transition-colors duration-200 ${
        on ? 'bg-clay' : 'bg-line-strong'
      }`}
    >
      <span
        className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-[0_1px_2px_rgb(31_30_29/0.25)] transition-transform duration-200 ease-[var(--ease-out)]"
        style={{ transform: on ? 'translateX(16px)' : 'translateX(0)' }}
      />
    </span>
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
  liveTrainsMinute,
  setLiveTrainsMinute,
}: RailExploreControlsProps) {
  const activeOrigin = reachabilityOriginId
    ? resolveReachabilityOrigin(reachabilityOriginId)
    : null;
  const isCustomOrigin =
    !!activeOrigin && !REACHABLE_HUBS.some((h) => h.id === activeOrigin.id);

  return (
    <section className="flex flex-col gap-2" aria-label="铁道可达圈与时刻表模拟">
      <div className="flex items-baseline justify-between px-1">
        <h3 className="text-[12px] font-medium text-muted">铁道探索</h3>
        <span className="text-[11px] text-faint">可达圈 · 时刻推演</span>
      </div>

      <div className="flex flex-col rounded-xl border border-line bg-white/60 divide-y divide-line overflow-hidden">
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
              <div className="text-[14px] text-ink">城市出发可达圈</div>
              <div className="text-[11.5px] text-muted truncate">
                {activeOrigin
                  ? `以 ${activeOrigin.name} 为起点着色全网耗时`
                  : 'Chronotrains 式铁路最短耗时着色'}
              </div>
            </div>
            <MiniSwitch on={!!reachabilityOriginId} />
          </button>

          {reachabilityOriginId && (
            <div className="px-3 pb-3 pt-2 bg-wash/45 border-t border-line/70 flex flex-col gap-2.5">
              {isCustomOrigin && activeOrigin && (
                <div className="px-2 py-1 rounded-lg bg-clay/10 border border-clay/25 text-[11px] text-clay font-medium flex items-center justify-between">
                  <span>当前地图选定起点：{activeOrigin.name}站</span>
                  <span className="text-[10px] text-muted">也可切换下方代表城市</span>
                </div>
              )}

              {/* 12 regional representative cities (North -> South) */}
              <div className="grid grid-cols-4 gap-1">
                {REACHABLE_HUBS.map((hub) => {
                  const selected = !!activeOrigin && hub.id === activeOrigin.id;
                  return (
                    <button
                      key={hub.id}
                      type="button"
                      onClick={() => setReachabilityOriginId(hub.id)}
                      aria-pressed={selected}
                      title={hub.subtitle}
                      className={`px-1.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-clay text-white shadow-xs'
                          : 'bg-paper/90 border border-hair text-ink-2 hover:border-clay/40'
                      }`}
                    >
                      {hub.name}
                    </button>
                  );
                })}
              </div>

              {/* Time budget filter */}
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[11px] text-muted mr-1">筛选:</span>
                {BUDGET_OPTIONS.map((opt) => {
                  const selected = reachabilityMaxMinutes === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setReachabilityMaxMinutes(opt.value)}
                      aria-pressed={selected}
                      className={`px-2 py-0.5 rounded-md text-[11px] tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'bg-ink text-white font-medium'
                          : 'bg-paper/80 border border-hair text-muted hover:text-ink'
                      }`}
                    >
                      {opt.label}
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
                依 JR 与私铁公开最短车程计算；冲绳无跨海铁路直连。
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
              <div className="text-[14px] text-ink">动态列车时刻模拟</div>
              <div className="text-[11.5px] text-muted truncate">
                {liveTrainsEnabled
                  ? `${formatClockHm(liveTrainsMinute)} JST · 依公开时刻表估算`
                  : '默认关闭 · 新干线、观光列车与夜行寝台'}
              </div>
            </div>
            <MiniSwitch on={liveTrainsEnabled} />
          </button>

          {liveTrainsEnabled && (
            <div className="px-3 pb-3 pt-2 bg-wash/45 border-t border-line/70 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onToggleLiveTrainsPlaying}
                  className={`tactile-btn inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11.5px] font-medium cursor-pointer ${
                    liveTrainsPlaying
                      ? 'bg-clay text-white'
                      : 'bg-ink text-white'
                  }`}
                >
                  {liveTrainsPlaying ? (
                    <>
                      <Pause size={11} fill="currentColor" />
                      <span>暂停</span>
                    </>
                  ) : (
                    <>
                      <Play size={11} fill="currentColor" />
                      <span>播放</span>
                    </>
                  )}
                </button>

                <span className="font-serif text-[16px] font-bold tabular-nums text-ink">
                  {formatClockHm(liveTrainsMinute)} <span className="text-[11px] font-sans font-normal text-muted">JST</span>
                </span>

                <div className="flex items-center gap-1">
                  {SPEED_OPTIONS.map((sp) => {
                    const active = liveTrainsSpeed === sp.value;
                    return (
                      <button
                        key={sp.value}
                        type="button"
                        onClick={() => setLiveTrainsSpeed(sp.value)}
                        aria-pressed={active}
                        className={`px-1.5 py-0.5 rounded text-[10.5px] tabular-nums cursor-pointer transition-colors ${
                          active
                            ? 'bg-clay/15 text-clay font-medium border border-clay/30'
                            : 'text-muted hover:text-ink hover:bg-paper'
                        }`}
                      >
                        {sp.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={1439}
                step={1}
                value={Math.floor(((liveTrainsMinute % 1440) + 1440) % 1440)}
                onChange={(e) => setLiveTrainsMinute(Number(e.target.value))}
                aria-label="调整日本标准时间时刻"
                className="w-full h-1.5 accent-clay cursor-pointer"
              />

              {/* Time Presets */}
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setLiveTrainsMinute(getTokyoNowMinutes())}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-paper/90 border border-hair text-[11px] text-ink-2 hover:border-clay/40 cursor-pointer"
                >
                  <RotateCcw size={10} />
                  <span>此时东京</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLiveTrainsMinute(10 * 60)}
                  className="px-2 py-0.5 rounded-md bg-paper/90 border border-hair text-[11px] text-ink-2 hover:border-clay/40 cursor-pointer"
                >
                  10:00 日间高峰
                </button>
                <button
                  type="button"
                  onClick={() => setLiveTrainsMinute(22 * 60 + 30)}
                  className="px-2 py-0.5 rounded-md bg-paper/90 border border-hair text-[11px] text-ink-2 hover:border-clay/40 cursor-pointer"
                >
                  22:30 寝台夜行
                </button>
              </div>

              <p className="text-[10.5px] text-faint leading-relaxed">
                依公开时刻表沿 MLIT 轨道推演位置，非实时 GPS；悬停或点击列车可查看详情。
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
