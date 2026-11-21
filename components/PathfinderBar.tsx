'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowRightLeft, Check, Compass, Plus, TrainFront, X } from 'lucide-react';
import { formatDurationChinese } from '@/data/chronotrains';
import type { RailPathResult } from '@/lib/railPathfinder';
import { STATION_BY_ID } from '@/lib/stationsData';
import { tripActions, useTrip, type TripLeg } from '@/hooks/useTrip';

interface PathfinderBarProps {
  fromStationId: string | null;
  toStationId: string | null;
  path: RailPathResult | null;
  onSwap: () => void;
  onClear: () => void;
  onSelectRoute: (routeId: string) => void;
  onOpenTrip: () => void;
}

export default function PathfinderBar({
  fromStationId,
  toStationId,
  path,
  onSwap,
  onClear,
  onSelectRoute,
  onOpenTrip,
}: PathfinderBarProps) {
  const trip = useTrip();
  const reduceMotion = useReducedMotion();
  const [selectedDay, setSelectedDay] = useState(1);
  const [addedPathKey, setAddedPathKey] = useState<string | null>(null);

  const visible = !!(fromStationId || toStationId);
  if (!visible) return null;

  const fromSt = fromStationId ? STATION_BY_ID[fromStationId] ?? null : null;
  const toSt = toStationId ? STATION_BY_ID[toStationId] ?? null : null;
  const clampedDay = Math.min(Math.max(1, selectedDay), trip.days);
  const currentPathKey = `${fromStationId ?? ''}|${toStationId ?? ''}|${clampedDay}`;
  const justAdded = addedPathKey === currentPathKey;

  const handleAddToTrip = () => {
    if (!path) return;
    const toAdd: Omit<TripLeg, 'uid'>[] = path.legs.map((leg) =>
      leg.fareLegId
        ? { day: clampedDay, legId: leg.fareLegId }
        : {
            day: clampedDay,
            label: `${leg.fromStation.name} → ${leg.toStation.name} (${leg.trainName})`,
            fare: leg.estimatedFare,
            ...(leg.routeId ? { routeIds: [leg.routeId] } : {}),
          }
    );
    tripActions.addLegs(toAdd);
    setAddedPathKey(currentPathKey);
  };

  return (
    <AnimatePresence>
      <motion.section
        aria-label="双站智能铁道寻路"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-[68px] sm:top-[74px] left-1/2 -translate-x-1/2 z-30 w-[min(94vw,460px)] rounded-2xl bg-paper/95 backdrop-blur-md surface border border-hair shadow-xl text-ink overflow-hidden"
      >
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-hair bg-wash/55">
          <div className="flex items-center gap-1.5 min-w-0">
            <Compass size={14} className="text-clay shrink-0" />
            <span className="text-[12.5px] font-semibold text-ink truncate">
              {fromSt ? `${fromSt.name}站` : '未设起点'}
            </span>
            <button
              type="button"
              onClick={() => {
                setAddedPathKey(null);
                onSwap();
              }}
              aria-label="对调起点与终点"
              title="对调起点与终点"
              className="tactile-btn p-1 rounded-md hover:bg-paper text-muted hover:text-clay cursor-pointer shrink-0"
            >
              <ArrowRightLeft size={12} />
            </button>
            <span className="text-[12.5px] font-semibold text-ink truncate">
              {toSt ? `${toSt.name}站` : '未设终点（点地图车站选定）'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClear}
            aria-label="关闭铁道寻路"
            className="tactile-btn w-6 h-6 rounded-full hover:bg-paper text-muted hover:text-ink flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {path ? (
          <div className="px-3.5 py-2.5 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2 text-[12px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-ink tabular-nums">
                  {formatDurationChinese(path.totalMinutes)}
                </span>
                <span className="text-muted">·</span>
                <span className="text-ink-2">
                  {path.transfers === 0 ? '直达免换乘' : `换乘 ${path.transfers} 次`}
                </span>
              </div>
              <span className="text-[12px] font-semibold text-clay tabular-nums shrink-0">
                约 ¥{path.totalFare.toLocaleString('zh-CN')}
              </span>
            </div>

            <ol className="space-y-1.5 max-h-[156px] overflow-y-auto pr-0.5">
              {path.legs.map((leg, idx) => (
                <li
                  key={`${leg.fromStation.id}-${leg.toStation.id}-${idx}`}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-wash/80 border border-hair text-[11.5px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 font-medium text-ink truncate">
                      <span>{leg.fromStation.name}</span>
                      <ArrowRight size={10} className="text-muted shrink-0" />
                      <span>{leg.toStation.name}</span>
                    </div>
                    <div className="text-[10.5px] text-muted truncate flex items-center gap-1">
                      <TrainFront size={10} className="text-clay shrink-0" />
                      {leg.routeId ? (
                        <button
                          type="button"
                          onClick={() => onSelectRoute(leg.routeId!)}
                          className="hover:text-clay hover:underline truncate cursor-pointer"
                        >
                          {leg.trainName}
                        </button>
                      ) : (
                        <span className="truncate">{leg.trainName}</span>
                      )}
                      <span>· {leg.minutes} 分</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-ink-2 tabular-nums shrink-0">
                    ¥{leg.estimatedFare.toLocaleString('zh-CN')}
                  </span>
                </li>
              ))}
            </ol>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10.5px] text-muted truncate">
                参考耗时与通常期票价（含预留换乘）
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {trip.days > 1 && !justAdded && (
                  <select
                    aria-label="选择加入行程第几天"
                    value={clampedDay}
                    onChange={(e) => setSelectedDay(Number(e.target.value))}
                    className="h-7 px-1.5 rounded-lg bg-wash border border-hair text-[11px] text-ink focus:outline-none focus:border-clay"
                  >
                    {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        第{d}天
                      </option>
                    ))}
                  </select>
                )}
                {justAdded ? (
                  <button
                    type="button"
                    onClick={onOpenTrip}
                    className="tactile-btn inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[11.5px] font-medium cursor-pointer"
                  >
                    <Check size={12} />
                    <span>去查看 Pass 算价</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAddToTrip}
                    className="tactile-btn inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-clay hover:bg-clay-deep text-white text-[11.5px] font-medium cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>加入第{clampedDay}天行程</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="px-3.5 py-2.5 text-[11.5px] text-muted">
            {fromSt && toSt
              ? fromSt.id === toSt.id
                ? '起点与终点相同，请选择不同的目的地车站。'
                : '两站之间暂无铁路直连路径（例如跨海冲绳需搭机接驳）。'
              : fromSt
                ? `已设起点 ${fromSt.name}站 — 点击地图另一座车站（或搜索）设为终点，即可自动规划换乘。`
                : `已设终点 ${toSt?.name ?? ''}站 — 再选定起点站即可计算最优换乘。`}
          </div>
        )}
      </motion.section>
    </AnimatePresence>
  );
}
