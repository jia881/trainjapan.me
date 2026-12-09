'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowRightLeft, Check, Compass, Plus, TrainFront, X } from 'lucide-react';
import type { RailPathResult } from '@/lib/railPathfinder';
import { STATION_BY_ID } from '@/lib/stationsData';
import { tripActions, useTrip, type TripLeg } from '@/hooks/useTrip';
import { useLocale, useMessages } from '@/hooks/useLocale';
import {
  formatDurationLocalized,
  getLocalizedRouteName,
  getLocalizedStationName,
} from '@/lib/i18n/helpers';
import { GlassButton } from '@/components/ui/GlassButton';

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
  const locale = useLocale();
  const t = useMessages();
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
      <motion.section
        aria-label={t.pathfinder.sectionAria}
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-[72px] sm:top-[80px] left-1/2 -translate-x-1/2 z-30 w-[min(94vw,460px)] rounded-3xl glass-panel text-ink overflow-hidden"
      >
        <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-line bg-white/45">
          <div className="flex items-center gap-1.5 min-w-0">
            <Compass size={14} className="text-clay shrink-0" />
            <span className="text-[12.5px] font-semibold text-ink truncate">
              {fromSt ? `${getLocalizedStationName(fromSt, locale)}${t.search.stationSuffix}` : t.pathfinder.unsetOrigin}
            </span>
            <button
              type="button"
              onClick={() => {
                setAddedPathKey(null);
                onSwap();
              }}
              aria-label={t.pathfinder.swapAria}
              title={t.pathfinder.swapAria}
              className="tactile-btn p-1 rounded-md hover:bg-paper text-muted hover:text-clay cursor-pointer shrink-0"
            >
              <ArrowRightLeft size={12} />
            </button>
            <span className="text-[12.5px] font-semibold text-ink truncate">
              {toSt ? `${getLocalizedStationName(toSt, locale)}${t.search.stationSuffix}` : t.pathfinder.unsetDest}
            </span>
          </div>
          <button
            type="button"
            onClick={onClear}
            aria-label={t.pathfinder.closeAria}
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
                  {formatDurationLocalized(path.totalMinutes, locale)}
                </span>
                <span className="text-muted">·</span>
                <span className="text-ink-2">
                  {path.transfers === 0 ? t.pathfinder.direct : t.pathfinder.transfers(path.transfers)}
                </span>
              </div>
              <span className="text-[12px] font-semibold text-clay tabular-nums shrink-0">
                {t.pathfinder.approxFare}¥{path.totalFare.toLocaleString()}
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
                      <span>{getLocalizedStationName(leg.fromStation, locale)}</span>
                      <ArrowRight size={10} className="text-muted shrink-0" />
                      <span>{getLocalizedStationName(leg.toStation, locale)}</span>
                    </div>
                    <div className="text-[10.5px] text-muted truncate flex items-center gap-1">
                      <TrainFront size={10} className="text-clay shrink-0" />
                      {leg.routeId ? (
                        <button
                          type="button"
                          onClick={() => onSelectRoute(leg.routeId!)}
                          className="hover:text-clay hover:underline truncate cursor-pointer"
                        >
                          {getLocalizedRouteName(leg.routeId, locale, leg.trainName)}
                        </button>
                      ) : (
                        <span className="truncate">{leg.trainName}</span>
                      )}
                      <span>· {leg.minutes} {t.pathfinder.minUnit}</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-ink-2 tabular-nums shrink-0">
                    ¥{leg.estimatedFare.toLocaleString()}
                  </span>
                </li>
              ))}
            </ol>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10.5px] text-muted truncate">
                {t.pathfinder.fareNote}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {trip.days > 1 && !justAdded && (
                  <select
                    aria-label={t.pathfinder.selectDayAria}
                    value={clampedDay}
                    onChange={(e) => setSelectedDay(Number(e.target.value))}
                    className="h-8 px-2 rounded-full glass-frosted text-[11.5px] text-ink focus:outline-none focus:border-clay"
                  >
                    {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {t.pathfinder.dayOption(d)}
                      </option>
                    ))}
                  </select>
                )}
                {justAdded ? (
                  <button
                    type="button"
                    onClick={onOpenTrip}
                    className="tactile-btn inline-flex items-center gap-1 h-8 px-3 rounded-full bg-emerald-600 text-white text-[12px] font-medium cursor-pointer shadow-xs"
                  >
                    <Check size={12} />
                    <span>{t.pathfinder.viewPassBtn}</span>
                  </button>
                ) : (
                  <GlassButton
                    material="tinted"
                    size="sm"
                    onClick={handleAddToTrip}
                  >
                    <Plus size={12} />
                    <span>{t.pathfinder.addDayBtn(clampedDay)}</span>
                  </GlassButton>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="px-3.5 py-2.5 text-[11.5px] text-muted">
            {fromSt && toSt
              ? fromSt.id === toSt.id
                ? t.pathfinder.sameStationErr
                : t.pathfinder.noPathErr
              : fromSt
                ? t.pathfinder.needDestHint(getLocalizedStationName(fromSt, locale))
                : t.pathfinder.needOriginHint(toSt ? getLocalizedStationName(toSt, locale) : '')}
          </div>
        )}
      </motion.section>
  );
}
