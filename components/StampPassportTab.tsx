'use client';

import { useMemo, useState } from 'react';
import { Check, MapPin, Sparkles, Stamp, TrainFront } from 'lucide-react';
import routeDetailsRaw from '@/data/route_details.json';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { FARE_LEG_BY_ID } from '@/data/fare_legs';
import {
  getAttractionRegion,
  getRegionalStampStats,
  JAPAN_REGIONS,
  ROUTE_REGION,
  ROUTE_STAMP_SEAL,
  type RegionId,
} from '@/data/regions';
import { ATTRACTIONS, type Attraction } from '@/hooks/useMapState';
import { tripActions, type TripState } from '@/hooks/useTrip';

interface RouteDetailLite {
  id: string;
  name: string;
  operator?: string;
}

const ROUTE_DETAILS = routeDetailsRaw as Record<string, RouteDetailLite>;
const ALL_ROUTE_IDS = Object.keys(ROUTE_DETAILS);

function getRankTitle(stampedRoutes: number, visitedAttractions: number): {
  title: string;
  subtitle: string;
} {
  const score = stampedRoutes + visitedAttractions;
  if (score >= 50) return { title: '铁道大师 · 全岛达人', subtitle: '已点亮半百名胜与核心铁道，纵贯列岛' };
  if (score >= 25) return { title: '周游旅人 · 印章匠人', subtitle: '足迹遍及多个地方与干线走廊' };
  if (score >= 10) return { title: '青春行者 · 沿线巡礼', subtitle: '正在逐步收集列岛铁道记忆' };
  if (score >= 1) return { title: '初启检票口', subtitle: '已盖下第一枚日本旅途印章' };
  return { title: '见习站员 · 待启程', subtitle: '在路线或景点详情页点击「打卡印章」即可集章' };
}

export default function StampPassportTab({
  trip,
  onOpenRoute,
  onOpenAttraction,
}: {
  trip: TripState;
  onOpenRoute: (routeId: string) => void;
  onOpenAttraction: (poi: Attraction) => void;
}) {
  const [regionFilter, setRegionFilter] = useState<'all' | RegionId>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'routes' | 'attractions'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'stamped' | 'unstamped'>('all');

  const regionalStats = useMemo(
    () =>
      getRegionalStampStats(
        ALL_ROUTE_IDS,
        ATTRACTIONS,
        trip.riddenRoutes,
        trip.visitedAttractions
      ),
    [trip.riddenRoutes, trip.visitedAttractions]
  );

  const tripRouteIds = useMemo(() => {
    const ids = new Set<string>();
    for (const leg of trip.legs) {
      if (!leg.legId) continue;
      const fareLeg = FARE_LEG_BY_ID[leg.legId];
      for (const rId of fareLeg?.routeIds ?? []) {
        if (ROUTE_DETAILS[rId]) {
          ids.add(rId);
        }
      }
    }
    return Array.from(ids);
  }, [trip.legs]);

  const unStampedTripRouteIds = useMemo(() => {
    const riddenSet = new Set(trip.riddenRoutes);
    return tripRouteIds.filter((id) => !riddenSet.has(id));
  }, [tripRouteIds, trip.riddenRoutes]);

  const riddenSet = useMemo(() => new Set(trip.riddenRoutes), [trip.riddenRoutes]);
  const visitedSet = useMemo(() => new Set(trip.visitedAttractions), [trip.visitedAttractions]);

  const rank = getRankTitle(trip.riddenRoutes.length, trip.visitedAttractions.length);

  const filteredRoutes = useMemo(() => {
    if (kindFilter === 'attractions') return [];
    return ALL_ROUTE_IDS.filter((id) => {
      if (regionFilter !== 'all' && ROUTE_REGION[id] !== regionFilter) return false;
      const stamped = riddenSet.has(id);
      if (statusFilter === 'stamped' && !stamped) return false;
      if (statusFilter === 'unstamped' && stamped) return false;
      return true;
    });
  }, [kindFilter, regionFilter, statusFilter, riddenSet]);

  const filteredAttractions = useMemo(() => {
    if (kindFilter === 'routes') return [];
    return ATTRACTIONS.filter((poi) => {
      if (regionFilter !== 'all' && getAttractionRegion(poi) !== regionFilter) return false;
      const stamped = visitedSet.has(poi.id);
      if (statusFilter === 'stamped' && !stamped) return false;
      if (statusFilter === 'unstamped' && stamped) return false;
      return true;
    });
  }, [kindFilter, regionFilter, statusFilter, visitedSet]);

  return (
    <div className="p-5 flex flex-col gap-5 select-none">
      {/* Passport Summary Hero */}
      <section className="rounded-2xl border border-line bg-wash/75 p-4 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-clay">
              <Stamp size={12} />
              <span>驿站印章手帳 · EKI-STAMP</span>
            </div>
            <h3 className="font-serif text-[18px] font-bold text-ink mt-0.5">{rank.title}</h3>
            <p className="text-[12px] text-muted mt-0.5">{rank.subtitle}</p>
          </div>
          <div className="shrink-0 w-12 h-12 rounded-xl border-2 border-clay/45 bg-clay-soft/70 flex flex-col items-center justify-center text-clay font-serif rotate-[-4deg]">
            <span className="text-[16px] font-bold leading-none tabular-nums">
              {trip.riddenRoutes.length + trip.visitedAttractions.length}
            </span>
            <span className="text-[9px] tracking-wider mt-0.5">印章数</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[12px]">
          <div className="rounded-xl bg-paper border border-hair px-3 py-2 flex items-center justify-between">
            <span className="text-muted inline-flex items-center gap-1.5">
              <TrainFront size={13} className="text-clay" />
              <span>铁道路线</span>
            </span>
            <span className="font-bold text-ink tabular-nums">
              {trip.riddenRoutes.length} / {ALL_ROUTE_IDS.length}
            </span>
          </div>
          <div className="rounded-xl bg-paper border border-hair px-3 py-2 flex items-center justify-between">
            <span className="text-muted inline-flex items-center gap-1.5">
              <MapPin size={13} className="text-clay" />
              <span>四季风物</span>
            </span>
            <span className="font-bold text-ink tabular-nums">
              {trip.visitedAttractions.length} / {ATTRACTIONS.length}
            </span>
          </div>
        </div>

        {unStampedTripRouteIds.length > 0 && (
          <button
            type="button"
            onClick={() => tripActions.markRoutesRidden(unStampedTripRouteIds)}
            className="tactile-btn w-full h-9 rounded-xl bg-clay hover:bg-clay-deep text-white text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles size={13} />
            <span>将当前行程中的 {unStampedTripRouteIds.length} 条路线一键盖章</span>
          </button>
        )}
      </section>

      {/* 8-Region Mastery */}
      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <h4 className="font-serif text-[14px] font-bold text-ink">列岛 8 大区域巡礼进度</h4>
          <span className="text-[11px] text-faint">点击区域可筛选印章</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {regionalStats.map(({ meta, routeIds, riddenRouteIds, attractionIds, visitedAttractionIds }) => {
            const total = routeIds.length + attractionIds.length;
            const done = riddenRouteIds.length + visitedAttractionIds.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const selected = regionFilter === meta.id;
            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => setRegionFilter(selected ? 'all' : meta.id)}
                aria-pressed={selected}
                className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-paper border-clay shadow-xs'
                    : 'bg-white/65 border-line hover:bg-wash/70'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-5 h-5 rounded-md text-[11px] font-serif font-bold text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: meta.color }}
                    >
                      {meta.sealChar}
                    </span>
                    <span className="text-[12.5px] font-medium text-ink truncate">{meta.shortLabel}</span>
                  </span>
                  <span className="text-[11px] text-muted tabular-nums shrink-0">
                    {done}/{total}
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-wash overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-300"
                    style={{ width: `${pct}%`, backgroundColor: meta.color }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-line">
        <div className="flex items-center gap-1">
          {([
            ['all', '全部'],
            ['routes', '铁道'],
            ['attractions', '风物'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setKindFilter(val)}
              aria-pressed={kindFilter === val}
              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                kindFilter === val ? 'bg-ink text-white' : 'bg-wash text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {([
            ['all', '不限'],
            ['stamped', '已盖章'],
            ['unstamped', '待打卡'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              aria-pressed={statusFilter === val}
              className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                statusFilter === val ? 'bg-amber-600 text-white' : 'bg-wash text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {regionFilter !== 'all' && (
        <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-clay-soft/60 text-[11.5px] text-ink-2">
          <span>
            当前仅看：{JAPAN_REGIONS.find((r) => r.id === regionFilter)?.label}
          </span>
          <button
            type="button"
            onClick={() => setRegionFilter('all')}
            className="text-clay font-medium hover:underline cursor-pointer"
          >
            显示全国
          </button>
        </div>
      )}

      {/* Rail Route Hanko Grid */}
      {filteredRoutes.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-[12px] font-medium text-muted">
            铁道御朱印（{filteredRoutes.length}）
          </h4>
          <div className="grid grid-cols-1 gap-1.5">
            {filteredRoutes.map((routeId) => {
              const stamped = riddenSet.has(routeId);
              const detail = ROUTE_DETAILS[routeId];
              const name = ROUTE_TRANSLATIONS[routeId]?.zh ?? detail?.name ?? routeId;
              const seal = ROUTE_STAMP_SEAL[routeId] ?? name.slice(0, 2);
              return (
                <div
                  key={routeId}
                  className={`cv-auto-row rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 transition-colors ${
                    stamped
                      ? 'bg-amber-50/70 border-amber-500/35'
                      : 'bg-white/60 border-line'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenRoute(routeId)}
                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className={`w-9 h-9 rounded-lg border-2 font-serif text-[11px] font-bold flex items-center justify-center shrink-0 leading-tight text-center ${
                        stamped
                          ? 'border-amber-600 bg-amber-600 text-white rotate-[-3deg] shadow-xs'
                          : 'border-dashed border-ink/25 bg-wash text-faint'
                      }`}
                    >
                      {seal}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-ink truncate">{name}</div>
                      <div className="text-[11px] text-muted truncate">
                        {detail?.operator || '点击查看路线'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => tripActions.toggleRiddenRoute(routeId)}
                    aria-pressed={stamped}
                    className={`tactile-btn shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                      stamped
                        ? 'bg-amber-600 text-white'
                        : 'bg-wash hover:bg-clay hover:text-white text-ink-2'
                    }`}
                  >
                    {stamped ? <Check size={11} /> : <Stamp size={11} />}
                    <span>{stamped ? '已盖章' : '盖章'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Attraction Hanko Grid */}
      {filteredAttractions.length > 0 && (
        <section className="flex flex-col gap-2">
          <h4 className="text-[12px] font-medium text-muted">
            风物景点印章（{filteredAttractions.length}）
          </h4>
          <div className="grid grid-cols-1 gap-1.5">
            {filteredAttractions.map((poi) => {
              const visited = visitedSet.has(poi.id);
              return (
                <div
                  key={poi.id}
                  className={`cv-auto-row rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 transition-colors ${
                    visited
                      ? 'bg-emerald-50/60 border-emerald-500/35'
                      : 'bg-white/60 border-line'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenAttraction(poi)}
                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        visited
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                          : 'border-dashed border-ink/25 bg-wash text-faint'
                      }`}
                    >
                      <MapPin size={14} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-ink truncate">{poi.name}</div>
                      <div className="text-[11px] text-muted truncate">
                        {poi.season_tags.join(' · ').toUpperCase()}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => tripActions.toggleVisitedAttraction(poi.id)}
                    aria-pressed={visited}
                    className={`tactile-btn shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                      visited
                        ? 'bg-emerald-600 text-white'
                        : 'bg-wash hover:bg-emerald-600 hover:text-white text-ink-2'
                    }`}
                  >
                    {visited ? <Check size={11} /> : <Stamp size={11} />}
                    <span>{visited ? '已访' : '打卡'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {filteredRoutes.length === 0 && filteredAttractions.length === 0 && (
        <div className="rounded-xl border border-hair bg-wash/60 px-4 py-8 text-center text-[12.5px] text-muted">
          当前筛选条件下暂无条目，可切换筛选条件或先去地图探索。
        </div>
      )}
    </div>
  );
}
