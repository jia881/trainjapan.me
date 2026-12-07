'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Check, Compass, Link2, MapPin, Navigation, Plus, TrainFront, Utensils, X } from 'lucide-react';
import {
  getStationFareLegs,
  findStationByName,
  type RailStation,
} from '@/lib/stationsData';
import {
  formatDurationChinese,
  resolveReachabilityOrigin,
} from '@/lib/chronotrainsMeta';
import { STATION_GUIDES } from '@/data/station_ekiben';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { PASS_BY_ID } from '@/data/jr_passes';
import { useTrip, tripActions } from '@/hooks/useTrip';
import { useEscapeKey } from '@/hooks/useEscapeKey';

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
  const reduceMotion = useReducedMotion();
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [addedLegId, setAddedLegId] = useState<string | null>(null);
  const [directionFilter, setDirectionFilter] = useState<'all' | 'from' | 'to'>('all');
  const [copiedStationId, setCopiedStationId] = useState<string | null>(null);
  const [chronoMod, setChronoMod] = useState<ChronotrainsModule | null>(() => cachedChronoMod);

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

  const handleCopyShareLink = () => {
    if (!station) return;
    const url = `${window.location.origin}${window.location.pathname}?station=${encodeURIComponent(station.id)}${window.location.hash}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedStationId(station.id);
  };

  if (!station) return null;

  return (
        <motion.aside
          key={station.id}
          aria-label={`${station.name} 车站信息`}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed z-30 bottom-[74px] left-3 right-3 sm:left-auto ${
            hasRightDrawerOpen ? 'sm:right-[476px]' : 'sm:right-4'
          } sm:w-[360px] max-w-[calc(100vw-1.5rem)] max-h-[54vh] sm:max-h-[62vh] flex flex-col bg-paper/95 backdrop-blur-md surface rounded-2xl border border-hair shadow-xl overflow-hidden text-ink`}
        >
          {/* Header */}
          <div className="px-4 pt-3.5 pb-3 border-b border-hair flex items-start justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-1.5">
                <h3 className="text-[16px] font-serif font-bold text-ink truncate">
                  {station.name}站
                </h3>
                <span className="text-[11px] text-muted">{station.ja}</span>
                {station.isShinkansen && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-800 border border-emerald-500/25 text-[10px] font-medium">
                    新干线
                  </span>
                )}
                {station.tier === 'hub' && !station.isShinkansen && (
                  <span className="px-1.5 py-0.5 rounded bg-wash border border-hair text-[10px] text-muted font-medium">
                    换乘枢纽
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-muted flex items-center gap-1">
                <MapPin size={10} className="shrink-0" />
                <span>
                  {station.lat.toFixed(4)}°N, {station.lng.toFixed(4)}°E · MLIT 官方站位
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label="分享车站链接"
                className={`tactile-btn h-7 px-2 rounded-full border text-[11px] font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                  isCopied
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-wash hover:bg-paper text-ink-2 border-hair'
                }`}
              >
                {isCopied ? <Check size={11} /> : <Link2 size={11} />}
                <span>{isCopied ? '已复制' : '分享'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭车站卡片"
                className="tactile-btn w-7 h-7 rounded-full hover:bg-wash flex items-center justify-center text-muted hover:text-ink shrink-0"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-3.5 space-y-3 overflow-y-auto overscroll-contain">
            {/* A -> B Pathfinder Quick Bar */}
            {(onSetPathFrom || onSetPathTo) && (
              <div className="rounded-xl px-2.5 py-2 border border-hair bg-wash/75 flex items-center justify-between gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1 font-medium text-ink-2 shrink-0">
                  <Navigation size={11} className="text-clay" />
                  铁道寻路
                </span>
                <div className="flex items-center gap-1.5">
                  {onSetPathFrom && (
                    <button
                      type="button"
                      onClick={() => onSetPathFrom(station.id)}
                      className={`tactile-btn px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                        pathFromId === station.id
                          ? 'bg-clay text-white border-clay'
                          : 'bg-paper hover:border-clay/45 text-ink border-hair'
                      }`}
                    >
                      {pathFromId === station.id ? '✓ 已设起点' : '设为寻路起点'}
                    </button>
                  )}
                  {onSetPathTo && (
                    <button
                      type="button"
                      onClick={() => onSetPathTo(station.id)}
                      className={`tactile-btn px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                        pathToId === station.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-paper hover:border-emerald-500/45 text-ink border-hair'
                      }`}
                    >
                      {pathToId === station.id ? '✓ 已设终点' : '设为寻路终点'}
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
                        ? `当前可达圈出发起点（${originHub.name}）`
                        : `距${originHub.name}铁路最快：${formatDurationChinese(stationReach.minutes)}`
                      : '可从此站测算全网铁路可达圈'}
                  </span>
                </div>
                {canBeReachabilityOrigin && onSetReachabilityOrigin && !isCurrentReachOrigin && (
                  <button
                    type="button"
                    onClick={() => onSetReachabilityOrigin(station.id)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-paper border border-hair hover:border-clay/40 text-[11px] font-medium text-clay cursor-pointer"
                  >
                    <Compass size={11} />
                    <span>设为可达起点</span>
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
                    {isBoundaryForCurrentPass ? '当前周游券边界 / 补票节点' : '周游券分界与私铁衔接提示'}
                  </span>
                </div>
                <p>{station.boundaryNote}</p>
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
                        {PASS_BY_ID[pid]?.name ?? pid}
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
                  <span>关联收录路线（{station.routes.length} 条，点击查看详情）</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {station.routes.map((routeId) => {
                    const label = ROUTE_TRANSLATIONS[routeId]?.zh ?? routeId;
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
            {guide && (
              <div className="rounded-xl p-2.5 border border-amber-500/25 bg-amber-500/[0.06] space-y-2 text-[11.5px]">
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <Utensils size={12} className="text-amber-700 shrink-0" />
                  <span>🍱 名物驿便与站内贴士</span>
                </div>
                {guide.ekiben && (
                  <div className="rounded-lg bg-paper/90 border border-hair px-2.5 py-1.5 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-ink">{guide.ekiben.name}</span>
                      <span className="text-[10.5px] text-muted shrink-0">{guide.ekiben.ja}</span>
                    </div>
                    <p className="text-[11px] text-ink-2 leading-relaxed">{guide.ekiben.note}</p>
                  </div>
                )}
                {guide.facilities.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {guide.facilities.map((fac) => (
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
            )}

            {/* Quick Fare Legs */}
            {legs.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-medium text-muted">
                    快捷行程区间（{filteredLegs.length}）
                  </span>
                  <div className="flex items-center gap-1.5">
                    {trip.days > 1 && (
                      <select
                        aria-label="选择加入行程的天数"
                        value={clampedDay}
                        onChange={(e) => setSelectedDay(Number(e.target.value))}
                        className="text-[11px] bg-wash border border-hair rounded-md px-1.5 py-0.5 text-ink focus:outline-none focus:border-clay"
                      >
                        {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => (
                          <option key={d} value={d}>
                            加入第 {d} 天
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
                          {mode === 'all' ? '全部' : mode === 'from' ? '出发' : '抵达'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {filteredLegs.slice(0, 6).map((leg) => {
                    const isAdded = addedLegId === leg.id;
                    return (
                      <div
                        key={leg.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-wash/80 border border-hair"
                      >
                        <div className="min-w-0">
                          <div className="text-[12px] font-medium text-ink truncate">
                            {leg.from} → {leg.to}
                          </div>
                          <div className="text-[10.5px] text-muted truncate">
                            {leg.train} · {leg.duration} · ¥{leg.fare.toLocaleString('zh-CN')}
                          </div>
                        </div>
                        {isAdded ? (
                          <button
                            type="button"
                            onClick={onOpenTrip}
                            className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-medium"
                          >
                            <Check size={11} />
                            <span>去行程</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddLeg(leg.id)}
                            className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-clay/10 hover:bg-clay text-clay hover:text-white border border-clay/30 text-[11px] font-medium transition-colors"
                          >
                            <Plus size={11} />
                            <span>第{clampedDay}天</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-[11.5px] text-muted bg-wash/60 border border-hair rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                <span>暂无以此站为端点的预设区间，可在行程面板手动新增自定义路段。</span>
                <button
                  type="button"
                  onClick={onOpenTrip}
                  className="shrink-0 text-clay font-medium hover:underline"
                >
                  打开行程
                </button>
              </div>
            )}
          </div>
        </motion.aside>
  );
}
