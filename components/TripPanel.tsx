"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, useReducedMotion } from 'framer-motion';
import { X, Plus, Minus, Search, Share2, Check, Heart, TrainFront, MapPin, ChevronDown, ChevronUp, Trash2, LocateFixed, Pin, Calendar, Sparkles, AlertTriangle, ExternalLink, Download } from 'lucide-react';
import { FARE_LEGS, FARE_LEG_BY_ID, FARES_VERIFIED_AT, LEG_REGIONS, LegRegion } from '@/data/fare_legs';
import { PASS_BY_ID } from '@/data/jr_passes';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { TRIP_TEMPLATES } from '@/data/trip_templates';
import {
  addDaysToPlainDate,
  checkDatePeakAllReserved,
  findMatchingPrivatePasses,
  formatPlainDateCn,
  formatPlainDateISO,
  getPeakAlertsForTrip,
} from '@/data/rail_calendar';
import { ATTRACTION_BY_ID, Attraction } from '@/hooks/useMapState';
import { useDrawerFocus } from '@/hooks/useDrawerFocus';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { splitLandmarkName } from '@/lib/landmarks';
import {
  useTrip, tripActions, legFare, legTitle, encodeItineraryShareHash, MAX_DAYS, SharedItinerary, TripState,
} from '@/hooks/useTrip';
import { shareOrCopyLink } from '@/lib/share';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages } from '@/lib/i18n/ui';
import { getLocalizedAttractionName, getLocalizedRouteName } from '@/lib/i18n/helpers';
import { comparePasses, Plan } from '@/lib/passCalculator';

const ExportItineraryDialog = dynamic(() => import('@/components/ExportItineraryDialog'), { ssr: false });

const DRAWER_EASE = [0.32, 0.72, 0, 1] as const;
const yen = (n: number) => `¥${n.toLocaleString()}`;

type Tab = 'trip' | 'saved';

interface TripPanelProps {
  open: boolean;
  onClose: () => void;
  onOpenRoute: (routeId: string) => void;
  onOpenAttraction: (poi: Attraction) => void;
  /** Itinerary from a share link, waiting for the user to accept it */
  pendingImport: SharedItinerary | null;
  onResolveImport: (accept: boolean) => void;
  focusedTripDay?: number | null;
  onChangeFocusedDay?: (day: number | null) => void;
  keepMapHighlight?: boolean;
  onToggleKeepMapHighlight?: () => void;
  onFitTrip?: (day?: number | null) => void;
  onHoverLeg?: (uid: string | null) => void;
  onSyncSeasonToDate?: (isoDate: string) => void;
}

export default function TripPanel({
  open,
  onClose,
  onOpenRoute,
  onOpenAttraction,
  pendingImport,
  onResolveImport,
  focusedTripDay = null,
  onChangeFocusedDay,
  keepMapHighlight = false,
  onToggleKeepMapHighlight,
  onFitTrip,
  onHoverLeg,
  onSyncSeasonToDate,
}: TripPanelProps) {
  const trip = useTrip();
  const t = useMessages();
  const ex = useExtraMessages();
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<Tab>('trip');
  const [pickerDay, setPickerDay] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const handleEscape = useCallback(() => {
    if (pickerDay !== null) setPickerDay(null);
    else onClose();
  }, [pickerDay, onClose]);

  useEscapeKey(open && !exportOpen, handleEscape);
  const drawerRef = useDrawerFocus<HTMLElement>(open);

  const hidden = reduceMotion ? { opacity: 0 } : { transform: 'translateX(100%)' };
  const shown = reduceMotion ? { opacity: 1 } : { transform: 'translateX(0%)' };
  const savedCount = trip.savedRoutes.length + trip.savedAttractions.length;

  return (
    <>
        {open && (
          <motion.aside
            ref={drawerRef}
            role="dialog"
            aria-modal="false"
            tabIndex={-1}
            aria-label={t.trip.ariaLabel}
            initial={hidden}
            animate={{ ...shown, transition: { duration: 0.42, ease: DRAWER_EASE } }}
            className="no-print fixed top-0 right-0 h-full w-full sm:w-[460px] z-[90] flex flex-col glass-panel text-ink outline-none"
          >
            {/* Header */}
            <div className="shrink-0 px-5 pt-5 pb-3 flex items-center justify-between gap-3">
              <h2 className="font-serif text-[22px] font-bold">{t.trip.title}</h2>
              <div className="flex items-center gap-2">
                {tab === 'trip' && (trip.legs.length > 0 || trip.savedAttractions.length > 0) && (
                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="tactile-btn h-9 px-3.5 rounded-full glass-frosted text-ink-2 hover:text-ink flex items-center gap-1.5 text-[13px] font-medium cursor-pointer"
                  >
                    <Download size={14} />
                    <span>{t.trip.exportBtn}</span>
                  </button>
                )}
                {tab === 'trip' && trip.legs.length > 0 && <ShareButton trip={trip} />}
                <button
                  onClick={onClose}
                  aria-label={t.trip.closeAria}
                  className="tactile-btn w-9 h-9 rounded-full glass-frosted text-ink-2 hover:text-ink flex items-center justify-center cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="shrink-0 px-5 pb-3">
              <div
                role="tablist"
                aria-label={t.trip.tablistAria}
                className="relative grid grid-cols-2 p-1 h-10 rounded-full glass-track"
              >
                {([
                  ['trip', t.trip.tabTrip],
                  ['saved', `${t.trip.tabSaved}${savedCount ? ` ${savedCount}` : ''}`],
                ] as const).map(([value, label], idx, arr) => {
                  const isActive = tab === value;
                  return (
                    <button
                      key={value}
                      id={`trip-tab-${value}`}
                      type="button"
                      role="tab"
                      tabIndex={isActive ? 0 : -1}
                      aria-selected={isActive}
                      onClick={() => { setTab(value); setPickerDay(null); }}
                      onKeyDown={(e) => {
                        let nextIdx: number | null = null;
                        if (e.key === 'ArrowRight') nextIdx = (idx + 1) % arr.length;
                        else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + arr.length) % arr.length;
                        else if (e.key === 'Home') nextIdx = 0;
                        else if (e.key === 'End') nextIdx = arr.length - 1;
                        if (nextIdx !== null) {
                          e.preventDefault();
                          const nextVal = arr[nextIdx][0];
                          setTab(nextVal);
                          setPickerDay(null);
                          document.getElementById(`trip-tab-${nextVal}`)?.focus();
                        }
                      }}
                      className={`relative h-full rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                        isActive ? 'text-ink font-semibold' : 'text-muted hover:text-ink-2'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="trip-tab-pill"
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }
                          }
                          className="absolute inset-0 rounded-full glass-lens"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {pendingImport && (
              <div className="shrink-0 mx-5 mb-3 rounded-xl border border-clay/30 bg-clay-soft px-4 py-3 flex flex-col gap-2">
                <p className="text-[13px] text-ink-2 leading-relaxed">
                  {ex.tripExtra.sharedNotice(pendingImport.days, pendingImport.legs.length)}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => onResolveImport(true)} className="tactile-btn h-8 px-3 rounded-lg bg-clay hover:bg-clay-deep text-white text-[13px] font-medium">
                    {t.trip.importBtn}
                  </button>
                  <button onClick={() => onResolveImport(false)} className="tactile-btn h-8 px-3 rounded-lg hover:bg-white/70 text-ink-2 text-[13px]">
                    {t.trip.ignoreBtn}
                  </button>
                </div>
              </div>
            )}

            <div
              role="tabpanel"
              aria-labelledby={`trip-tab-${tab}`}
              className="flex-1 min-h-0 overflow-y-auto custom-scrollbar select-text"
            >
              {tab === 'saved' ? (
                <SavedList trip={trip} onOpenRoute={onOpenRoute} onOpenAttraction={onOpenAttraction} />
              ) : pickerDay !== null ? (
                <LegPicker day={pickerDay} onDone={() => setPickerDay(null)} />
              ) : (
                <Itinerary
                  trip={trip}
                  onAdd={setPickerDay}
                  onOpenRoute={onOpenRoute}
                  focusedTripDay={focusedTripDay}
                  onChangeFocusedDay={onChangeFocusedDay}
                  keepMapHighlight={keepMapHighlight}
                  onToggleKeepMapHighlight={onToggleKeepMapHighlight}
                  onFitTrip={onFitTrip}
                  onHoverLeg={onHoverLeg}
                  onSyncSeasonToDate={onSyncSeasonToDate}
                />
              )}
            </div>
          </motion.aside>
        )}

      {exportOpen && (
        <ExportItineraryDialog
          open
          trip={trip}
          onClose={() => setExportOpen(false)}
        />
      )}
    </>
  );
}

function ShareButton({ trip }: { trip: TripState }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const ex = useExtraMessages();

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
  }, []);

  const share = async () => {
    const hash = await encodeItineraryShareHash(trip);
    const url = `${location.origin}${location.pathname}${hash}`;
    const outcome = await shareOrCopyLink({
      title: ex.exportExtra.docTitle,
      url,
      promptLabel: ex.tripExtra.shareTripBtn,
    });
    if (outcome === 'copied' || outcome === 'shared') {
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  };
  return (
    <button
      onClick={share}
      className="tactile-btn h-9 px-3 rounded-full glass-frosted text-ink-2 hover:text-ink flex items-center gap-1.5 text-[13px] cursor-pointer"
    >
      {copied ? <Check size={15} className="text-clay" /> : <Share2 size={15} />}
      {copied ? ex.tripExtra.linkCopied : ex.tripExtra.shareTripBtn}
    </button>
  );
}

function Stepper({ label, value, min, max, onChange, suffix }: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void; suffix?: string;
}) {
  const ex = useExtraMessages();
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[12px] text-muted">{label}</span>
      <div className="flex items-center h-9 rounded-lg border border-line bg-white/70">
        <button
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          aria-label={ex.tripExtra.decreaseAria(label)}
          className="w-8 h-full flex items-center justify-center text-ink-2 disabled:text-faint/60"
        >
          <Minus size={14} />
        </button>
        <span className="flex-1 text-center text-[14px] tabular-nums">{value}{suffix}</span>
        <button
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={ex.tripExtra.increaseAria(label)}
          className="w-8 h-full flex items-center justify-center text-ink-2 disabled:text-faint/60"
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}

function Itinerary({
  trip,
  onAdd,
  onOpenRoute,
  focusedTripDay = null,
  onChangeFocusedDay,
  keepMapHighlight = false,
  onToggleKeepMapHighlight,
  onFitTrip,
  onHoverLeg,
  onSyncSeasonToDate,
}: {
  trip: TripState;
  onAdd: (day: number) => void;
  onOpenRoute?: (routeId: string) => void;
  focusedTripDay?: number | null;
  onChangeFocusedDay?: (day: number | null) => void;
  keepMapHighlight?: boolean;
  onToggleKeepMapHighlight?: () => void;
  onFitTrip?: (day?: number | null) => void;
  onHoverLeg?: (uid: string | null) => void;
  onSyncSeasonToDate?: (isoDate: string) => void;
}) {
  const locale = useLocale();
  const ex = useExtraMessages();
  const locData = useLocalizedData('detail');
  const result = useMemo(() => comparePasses(trip), [trip]);
  const best = result.plans[0];
  const legResult = useMemo(
    () => Object.fromEntries(best.legs.map((l) => [l.uid, l])),
    [best]
  );
  const [showTemplateSwitcher, setShowTemplateSwitcher] = useState(false);
  const activeDays = useMemo(() => {
    const s = new Set<number>();
    for (const l of trip.legs) {
      if (l.day <= trip.days) s.add(l.day);
    }
    return Array.from(s).sort((a, b) => a - b);
  }, [trip.legs, trip.days]);

  const peakAlerts = useMemo(
    () => getPeakAlertsForTrip(trip.startDate, trip.days),
    [trip.startDate, trip.days]
  );
  const privatePasses = useMemo(() => findMatchingPrivatePasses(trip.legs), [trip.legs]);
  const peakPeriodSummary = useMemo(() => {
    const seen = new Set<string>();
    return peakAlerts.filter((a) => {
      if (seen.has(a.period.id)) return false;
      seen.add(a.period.id);
      return true;
    });
  }, [peakAlerts]);

  return (
    <div className="px-5 pb-8 flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-2">
        <Stepper label={ex.tripExtra.daysLabel} value={trip.days} min={1} max={MAX_DAYS} onChange={tripActions.setDays} suffix={` ${ex.tripExtra.dayUnit}`} />
        <Stepper label={ex.tripExtra.adultLabel} value={trip.adults} min={trip.children === 0 ? 1 : 0} max={9} onChange={(v) => tripActions.setTravellers(v, trip.children)} />
        <Stepper label={ex.tripExtra.childLabel} value={trip.children} min={trip.adults === 0 ? 1 : 0} max={9} onChange={(v) => tripActions.setTravellers(trip.adults, v)} />
      </div>

      {/* Departure Date + Map Phenology Sync + Peak Season Warning */}
      <div className="rounded-xl border border-line bg-white/70 p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label className="flex items-center gap-2 text-[12px] text-ink-2">
            <Calendar size={13} className="text-clay shrink-0" />
            <span>{ex.tripExtra.startDateLabel}</span>
            <input
              type="date"
              aria-label={ex.tripExtra.startDateLabel}
              value={trip.startDate ?? ''}
              onChange={(e) => tripActions.setStartDate(e.target.value || undefined)}
              className="h-7 px-2 rounded-lg border border-line bg-paper text-[12px] text-ink tabular-nums focus:outline-none focus:border-clay"
            />
          </label>
          <div className="flex items-center gap-1.5">
            {trip.startDate && onSyncSeasonToDate && (
              <button
                type="button"
                onClick={() => {
                  onSyncSeasonToDate(trip.startDate!);
                }}
                className="tactile-btn inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-clay/10 hover:bg-clay text-clay hover:text-white border border-clay/30 text-[11px] font-medium transition-colors"
              >
                <Sparkles size={11} />
                <span>{ex.tripExtra.syncSeasonBtn}</span>
              </button>
            )}
            {trip.startDate && (
              <button
                type="button"
                onClick={() => {
                  tripActions.setStartDate(undefined);
                }}
                className="text-[11px] text-muted hover:text-ink px-1.5 py-1"
              >
                {ex.tripExtra.clearDate}
              </button>
            )}
          </div>
        </div>

        {peakPeriodSummary.length > 0 && (
          <div className="rounded-lg bg-amber-500/12 border border-amber-500/35 px-3 py-2 text-[11.5px] text-amber-950 flex items-start gap-2 leading-relaxed">
            <AlertTriangle size={14} className="text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">
                {peakPeriodSummary.map((p) => locData?.peakPeriods?.[p.period.id]?.label ?? p.period.label).join(' · ')}
              </div>
              {peakPeriodSummary.map((p) => {
                const lp = locData?.peakPeriods?.[p.period.id];
                return (
                <p key={p.period.id}>
                  <span className="font-medium">{lp?.lines ?? p.period.lines}</span> ({p.period.start} ~ {p.period.end}):{' '}
                  {lp?.detail ?? p.period.detail}
                </p>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {trip.legs.length > 0 && <Verdict result={result} />}

      <section className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-[16px] font-bold">{ex.tripExtra.addRideBtn}</h3>
          {trip.legs.length > 0 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowTemplateSwitcher((v) => !v)}
                className="text-[12px] text-clay hover:text-clay-deep cursor-pointer"
              >
                {showTemplateSwitcher ? ex.tripExtra.pickerDone : ex.tripExtra.applyTemplate}
              </button>
              <button
                onClick={() => { if (window.confirm(`${ex.tripExtra.clearAllLegs}?`)) tripActions.clearLegs(); }}
                className="text-[12px] text-muted hover:text-clay"
              >
                {ex.tripExtra.clearDate}
              </button>
            </div>
          )}
        </div>

        {(trip.legs.length === 0 || showTemplateSwitcher) && (
          <div className="rounded-xl border border-hair bg-wash/75 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink">
                <Sparkles size={13} className="text-clay shrink-0" />
                <span>{ex.tripExtra.quickTemplatesTitle}</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TRIP_TEMPLATES.map((tpl) => {
                const locTpl = locData?.tripTemplates?.[tpl.id];
                const tplTitle = locTpl?.name ?? tpl.title;
                const tplSub = locTpl?.subtitle ?? tpl.highlight;
                return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    if (
                      trip.legs.length > 0 &&
                      !window.confirm(`${ex.tripExtra.applyTemplate}: ${tplTitle}?`)
                    ) {
                      return;
                    }
                    tripActions.importItinerary(tpl.itinerary);
                    setShowTemplateSwitcher(false);
                  }}
                  className="tactile-btn text-left rounded-lg bg-paper hover:bg-white border border-line hover:border-clay/45 p-2.5 flex flex-col gap-1 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-clay/10 text-clay text-[10px] font-medium">
                      {tpl.days} {ex.tripExtra.dayUnit}
                    </span>
                  </div>
                  <div className="text-[12.5px] font-semibold text-ink leading-snug">{tplTitle}</div>
                  <div className="text-[11px] text-muted line-clamp-2 leading-relaxed">{tplSub}</div>
                </button>
                );
              })}
            </div>
          </div>
        )}

        {trip.legs.length === 0 ? (
          <p className="text-[13px] text-muted leading-relaxed">
            {ex.tripExtra.passCompareEmpty}
          </p>
        ) : (
          onChangeFocusedDay && (
            <div className="rounded-xl bg-wash/75 border border-line px-2.5 py-2 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    onChangeFocusedDay(null);
                    onFitTrip?.(null);
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    focusedTripDay === null
                      ? 'bg-clay text-white shadow-xs'
                      : 'text-ink-2 hover:bg-paper'
                  }`}
                >
                  {ex.tripExtra.fitMapBtn}
                </button>
                {activeDays.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      onChangeFocusedDay(d);
                      onFitTrip?.(d);
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] tabular-nums transition-colors ${
                      focusedTripDay === d
                        ? 'bg-clay text-white font-medium shadow-xs'
                        : 'text-muted hover:text-ink hover:bg-paper'
                    }`}
                  >
                    D{d}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {onFitTrip && (
                  <button
                    type="button"
                    onClick={() => onFitTrip(focusedTripDay)}
                    title={ex.tripExtra.fitMapBtn}
                    className="tactile-btn inline-flex items-center gap-1 px-2 py-1 rounded-md bg-paper border border-line hover:border-clay/40 text-[11px] text-ink-2 hover:text-clay"
                  >
                    <LocateFixed size={12} />
                    <span>{ex.tripExtra.fitMapBtn}</span>
                  </button>
                )}
                {onToggleKeepMapHighlight && (
                  <button
                    type="button"
                    onClick={onToggleKeepMapHighlight}
                    aria-pressed={keepMapHighlight}
                    title={ex.tripExtra.keepHighlight}
                    className={`tactile-btn inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] transition-colors ${
                      keepMapHighlight
                        ? 'bg-indigo-600/12 border-indigo-600/35 text-indigo-800 font-medium'
                        : 'bg-paper border-line text-muted hover:text-ink'
                    }`}
                  >
                    <Pin size={11} />
                    <span>{ex.tripExtra.keepHighlight}</span>
                  </button>
                )}
              </div>
            </div>
          )
        )}
        <ol className="flex flex-col">
          {Array.from({ length: trip.days }, (_, i) => i + 1).map((day) => {
            const legs = trip.legs.filter((l) => l.day === day);
            const windows = best.windows.filter((w) => day >= w.start && day <= w.end);
            const isDayDimmed = focusedTripDay !== null && focusedTripDay !== day;
            const dayDate = trip.startDate ? addDaysToPlainDate(trip.startDate, day - 1) : null;
            const dayIso = dayDate ? formatPlainDateISO(dayDate) : null;
            const dayPeak = dayIso ? checkDatePeakAllReserved(dayIso) : null;
            return (
              <li
                key={day}
                className={`border-t border-line py-2.5 flex flex-col gap-1.5 transition-opacity ${
                  isDayDimmed ? 'opacity-60 hover:opacity-100' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="text-[13px] font-medium text-ink-2 tabular-nums shrink-0">{ex.tripExtra.dayHeader(day)}</span>
                    {dayDate && (
                      <span className="text-[11px] text-muted tabular-nums shrink-0">
                        {locale === 'zh-CN' ? formatPlainDateCn(dayDate) : `${dayDate.month}/${dayDate.day}`}
                      </span>
                    )}
                    {dayPeak && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-900 border border-amber-500/30 text-[10px] font-medium shrink-0">
                        {locData?.peakPeriods?.[dayPeak.id]?.label ?? dayPeak.label}
                      </span>
                    )}
                    {windows.map((w) => (
                      <span key={w.pass.id} className="flex items-center gap-1 text-[11px] text-muted truncate">
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: w.pass.color }} />
                        {locData?.jrPasses?.[w.pass.id]?.name ?? w.pass.name}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {legs.length > 0 && onFitTrip && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeFocusedDay?.(day);
                          onFitTrip(day);
                        }}
                        title={ex.tripExtra.dayHeader(day)}
                        className="tactile-btn h-7 px-1.5 rounded-md text-[11px] text-muted hover:text-clay hover:bg-wash flex items-center gap-0.5"
                      >
                        <LocateFixed size={12} />
                      </button>
                    )}
                    <button
                      onClick={() => onAdd(day)}
                      className="tactile-btn shrink-0 h-7 px-2 rounded-md text-[12px] text-clay hover:bg-clay-soft flex items-center gap-1"
                    >
                      <Plus size={13} /> {ex.tripExtra.pickerCustomAdd}
                    </button>
                  </div>
                </div>
                {legs.map((leg, legIdx) => {
                  const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
                  const locLeg = leg.legId ? locData?.fareLegs?.[leg.legId] : undefined;
                  const r = legResult[leg.uid];
                  const pass = r?.passId ? PASS_BY_ID[r.passId] : undefined;
                  const passName = pass ? (locData?.jrPasses?.[pass.id]?.name ?? pass.name) : undefined;
                  const primaryRoute = known?.routeIds[0] ?? leg.routeIds?.[0];
                  const displayTitle = locLeg ? `${locLeg.from} → ${locLeg.to}` : legTitle(leg);
                  const displayTrain = locLeg?.train ?? known?.train;
                  const displayDur = locLeg?.duration ?? known?.duration;
                  const displayNote = locLeg?.note ?? known?.note;
                  return (
                    <div
                      key={leg.uid}
                      onMouseEnter={() => onHoverLeg?.(leg.uid)}
                      onMouseLeave={() => onHoverLeg?.(null)}
                      className="rounded-lg bg-white/70 hover:bg-white border border-line hover:border-clay/35 px-3 py-2 flex flex-col gap-1 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-[14px] text-ink truncate">{displayTitle}</div>
                          {known ? (
                            primaryRoute && onOpenRoute ? (
                              <button
                                type="button"
                                onClick={() => onOpenRoute(primaryRoute)}
                                className="text-left text-[12px] text-muted hover:text-clay truncate block max-w-full transition-colors cursor-pointer"
                              >
                                {displayTrain} · {displayDur}
                              </button>
                            ) : (
                              <div className="text-[12px] text-muted truncate">{displayTrain} · {displayDur}</div>
                            )
                          ) : primaryRoute && onOpenRoute ? (
                            <button
                              type="button"
                              onClick={() => onOpenRoute(primaryRoute)}
                              className="text-left text-[11.5px] text-clay hover:underline truncate block max-w-full cursor-pointer"
                            >
                              🗺️ {splitLandmarkName(getLocalizedRouteName(primaryRoute, locale, primaryRoute)).title}
                            </button>
                          ) : null}
                        </div>
                        <FareInput leg={leg.uid} value={legFare(leg)} reference={known?.fare} />
                        <button
                          onClick={() => tripActions.removeLeg(leg.uid)}
                          aria-label={ex.tripExtra.removeBtn}
                          className="w-7 h-7 shrink-0 rounded-md text-faint hover:text-clay hover:bg-wash flex items-center justify-center"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 text-[11px] min-w-0">
                          {pass ? (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: pass.color }} />
                              <span className="text-ink-2 truncate">{passName}{r.partial ? ` · +${yen(r.cost)}` : ' ✓'}</span>
                            </>
                          ) : (
                            <span className="text-muted truncate">
                              {ex.tripExtra.noPassNeeded}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {legs.length > 1 && (
                            <>
                              <button
                                type="button"
                                disabled={legIdx === 0}
                                onClick={() => tripActions.moveLeg(leg.uid, -1)}
                                aria-label="Move up"
                                className="w-5 h-5 rounded border border-line bg-paper hover:border-clay/40 text-ink-2 disabled:opacity-30 flex items-center justify-center cursor-pointer disabled:cursor-default"
                              >
                                <ChevronUp size={11} />
                              </button>
                              <button
                                type="button"
                                disabled={legIdx === legs.length - 1}
                                onClick={() => tripActions.moveLeg(leg.uid, 1)}
                                aria-label="Move down"
                                className="w-5 h-5 rounded border border-line bg-paper hover:border-clay/40 text-ink-2 disabled:opacity-30 flex items-center justify-center cursor-pointer disabled:cursor-default"
                              >
                                <ChevronDown size={11} />
                              </button>
                            </>
                          )}
                          {trip.days > 1 && (
                            <select
                              aria-label={ex.stationExtra.selectDayAria}
                              value={leg.day}
                              onChange={(e) => tripActions.setLegDay(leg.uid, Number(e.target.value))}
                              className="h-5 px-1 rounded border border-line bg-paper text-[10.5px] text-ink-2 focus:outline-none focus:border-clay cursor-pointer"
                            >
                              {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => (
                                <option key={d} value={d}>
                                  D{d}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                      {displayNote && <p className="text-[11px] text-faint leading-relaxed">{displayNote}</p>}
                    </div>
                  );
                })}
              </li>
            );
          })}
        </ol>
      </section>

      {trip.legs.length > 0 && <PassTable result={result} />}

      {privatePasses.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-serif text-[15px] font-bold">{ex.tripExtra.passCompareTitle}</h3>
          </div>
          <div className="space-y-2">
            {privatePasses.map((tip) => {
              const locTip = locData?.privatePasses?.[tip.id];
              return (
              <div key={tip.id} className="rounded-xl border border-line bg-white/70 px-3 py-2.5 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-medium text-ink">{locTip?.name ?? tip.name}</span>
                  <span className="text-[11.5px] font-medium text-clay tabular-nums shrink-0">
                    ¥{tip.adultYen.toLocaleString()}+
                  </span>
                </div>
                <p className="text-[11.5px] text-ink-2 leading-relaxed">{locTip?.note ?? tip.note}</p>
                <div className="flex items-center justify-between text-[10.5px] text-faint pt-0.5">
                  <span>{tip.operator} · {ex.controlExtra.verifiedAt(tip.verifiedAt)}</span>
                  <a
                    href={tip.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-clay hover:underline font-medium"
                  >
                    {ex.drawerExtra.officialWebsite} <ExternalLink size={10} />
                  </a>
                </div>
              </div>
              );
            })}
          </div>
        </section>
      )}

      <p className="text-[11px] text-faint leading-relaxed">
        {ex.controlExtra.verifiedAt(FARES_VERIFIED_AT)} · {ex.controlExtra.sourceSecondary.replace(/^ · /, '')}
      </p>
    </div>
  );
}

function FareInput({ leg, value, reference }: { leg: string; value: number; reference?: number }) {
  const ex = useExtraMessages();
  const [draft, setDraft] = useState<string | null>(null);
  const edited = reference != null && value !== reference;
  const commit = () => {
    if (draft === null) return;
    const n = parseInt(draft.replace(/[^\d]/g, ''), 10);
    // Clearing a known leg's fare restores the reference fare
    tripActions.updateLeg(leg, { fare: Number.isFinite(n) ? n : reference != null ? undefined : 0 });
    setDraft(null);
  };
  return (
    <label className="shrink-0 flex items-center h-7 rounded-md hover:bg-wash focus-within:bg-white focus-within:ring-1 focus-within:ring-line-strong px-1.5">
      <span className="text-[12px] text-muted">¥</span>
      <input
        inputMode="numeric"
        aria-label={ex.tripExtra.fareInputAria}
        value={draft ?? value.toLocaleString()}
        maxLength={7}
        onFocus={(e) => { setDraft(String(value)); const el = e.target; setTimeout(() => el.select(), 0); }}
        // Clicking (on the input or its label) can collapse that selection; keep the
        // untouched value selected so typing replaces it
        onClick={(e) => { if (draft === null || draft === String(value)) e.currentTarget.select(); }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        className={`w-[58px] bg-transparent text-right text-[13px] tabular-nums outline-none ${edited ? 'text-clay' : 'text-ink'}`}
      />
    </label>
  );
}

function Verdict({ result }: { result: ReturnType<typeof comparePasses> }) {
  const ex = useExtraMessages();
  const locData = useLocalizedData('detail');
  const best = result.plans[0];
  const others = result.plans.slice(1);
  const [showOthers, setShowOthers] = useState(false);
  const noPass = best.windows.length === 0;
  const formatPlan = (plan: Plan) =>
    plan.windows.length === 0
      ? ex.tripExtra.noPassNeeded
      : plan.windows
          .map((w) => `${locData?.jrPasses?.[w.pass.id]?.name ?? w.pass.name} ${w.days} ${ex.tripExtra.dayUnit}`)
          .join(' + ');

  return (
    <section className="rounded-2xl bg-ink text-white px-4 py-4 flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <span className="text-[12px] text-white/60">{ex.tripExtra.recommendedPass}</span>
        <span className="font-serif text-[18px] font-bold leading-snug">
          {noPass ? ex.tripExtra.noPassNeeded : formatPlan(best)}
        </span>
        {!noPass && (
          <span className="text-[12px] text-white/70">
            {best.windows
              .map(
                (w) =>
                  `${locData?.jrPasses?.[w.pass.id]?.name ?? w.pass.name}: ${ex.tripExtra.dayHeader(w.start)} – ${ex.tripExtra.dayHeader(w.end)}`
              )
              .join(' · ')}
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 tabular-nums">
        <Figure label={ex.tripExtra.totalRegularFare} value={yen(result.baseline)} />
        <Figure label={ex.tripExtra.recommendedPass} value={yen(best.total)} />
        <Figure
          label={noPass ? ex.tripExtra.passCompareTitle : ex.tripExtra.savesMoney('').trim()}
          value={noPass ? closestGap(result) : yen(best.savings)}
          accent={!noPass}
        />
      </div>
      {others.length > 0 && (
        <div className="border-t border-white/15 pt-2">
          <button onClick={() => setShowOthers((v) => !v)} className="w-full flex items-center justify-between text-[12px] text-white/70 hover:text-white cursor-pointer">
            <span>{ex.tripExtra.passCompareTitle}</span>
            <ChevronDown size={14} className={`transition-transform ${showOthers ? 'rotate-180' : ''}`} />
          </button>
          {showOthers && (
            <ul className="mt-2 flex flex-col gap-1.5">
              {others.map((p, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3 text-[12px]">
                  <span className="text-white/85 min-w-0">{formatPlan(p)}</span>
                  <span className="shrink-0 tabular-nums text-white/70">{yen(p.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/** For the no-pass verdict: how much more the nearest pass would cost */
function closestGap(result: ReturnType<typeof comparePasses>) {
  const near = result.perPass.find((p) => p.best);
  return near?.best ? `+${yen(-near.best.savings)}` : '—';
}

function Figure({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <span className="text-[11px] text-white/55">{label}</span>
      <span className={`text-[15px] font-medium truncate ${accent ? 'text-[#f3b49c]' : 'text-white'}`}>{value}</span>
    </div>
  );
}

function PassTable({ result }: { result: ReturnType<typeof comparePasses> }) {
  const ex = useExtraMessages();
  const locData = useLocalizedData('detail');
  const rows = result.perPass.filter((p) => p.best);
  const none = result.perPass.filter((p) => !p.best);
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-serif text-[16px] font-bold">{ex.tripExtra.passCompareTitle}</h3>
      {rows.length === 0 ? (
        <p className="text-[13px] text-muted">{ex.tripExtra.passCompareEmpty}</p>
      ) : (
        <ul className="rounded-xl border border-line bg-white/60 divide-y divide-line">
          {rows.map(({ pass, best, coveredRides }) => {
            const w = best!;
            const passName = locData?.jrPasses?.[pass.id]?.name ?? pass.name;
            return (
              <li key={pass.id} className="px-3 py-2.5 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: pass.color }} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] text-ink truncate">{passName} · {w.days} {ex.tripExtra.dayUnit}</div>
                  <div className="text-[11px] text-muted tabular-nums">
                    {ex.tripExtra.dayHeader(w.start)} · {coveredRides} · {yen(w.price)}
                  </div>
                </div>
                <span className={`shrink-0 text-[13px] tabular-nums font-medium ${w.savings > 0 ? 'text-[#2f7d4f]' : 'text-muted'}`}>
                  {w.savings > 0 ? `-${yen(w.savings)}` : `+${yen(-w.savings)}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {none.length > 0 && rows.length > 0 && (
        <p className="text-[11px] text-faint">
          {none.map((p) => locData?.jrPasses?.[p.pass.id]?.name ?? p.pass.name).join(' · ')}
        </p>
      )}
    </section>
  );
}

function LegPicker({ day, onDone }: { day: number; onDone: () => void }) {
  const locale = useLocale();
  const ex = useExtraMessages();
  const locData = useLocalizedData('detail');
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<LegRegion | null>(null);
  const [customName, setCustomName] = useState('');
  const [customFare, setCustomFare] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus({ preventScroll: true }); }, []);

  const regionLabel = (r: LegRegion | null): string => {
    if (!r) return ex.tripExtra.legRegions.all ?? 'All';
    const map: Record<LegRegion, Record<string, string>> = {
      '关东': { 'zh-CN': '关东', 'zh-TW': '關東', ja: '関東', ko: '간토', en: 'Kanto' },
      '东北': { 'zh-CN': '东北', 'zh-TW': '東北', ja: '東北', ko: '도호쿠', en: 'Tohoku' },
      '北陆·中部': { 'zh-CN': '北陆·中部', 'zh-TW': '北陸·中部', ja: '北陸・中部', ko: '호쿠리쿠·주부', en: 'Hokuriku & Chubu' },
      '关西': { 'zh-CN': '关西', 'zh-TW': '關西', ja: '関西', ko: '간사이', en: 'Kansai' },
      '中国·四国': { 'zh-CN': '中国·四国', 'zh-TW': '中國·四國', ja: '中国・四国', ko: '주고쿠·시코쿠', en: 'Chugoku & Shikoku' },
      '九州': { 'zh-CN': '九州', 'zh-TW': '九州', ja: '九州', ko: '규슈', en: 'Kyushu' },
      '北海道': { 'zh-CN': '北海道', 'zh-TW': '北海道', ja: '北海道', ko: '홋카이도', en: 'Hokkaido' },
    };
    return map[r]?.[locale] ?? r;
  };

  const q = query.trim().toLowerCase();
  const legs = FARE_LEGS.filter((l) => {
    if (region && l.region !== region) return false;
    if (!q) return true;
    const loc = locData?.fareLegs?.[l.id];
    const hay = `${l.from} ${l.to} ${l.train} ${loc?.from ?? ''} ${loc?.to ?? ''} ${loc?.train ?? ''}`.toLowerCase();
    return hay.includes(q);
  });

  const add = (legId: string) => {
    tripActions.addLeg({ day, legId });
    onDone();
  };
  const addCustom = () => {
    const fare = parseInt(customFare.replace(/[^\d]/g, ''), 10);
    if (!customName.trim() || !Number.isFinite(fare)) return;
    tripActions.addLeg({ day, label: customName.trim(), fare });
    onDone();
  };

  return (
    <div className="px-5 pb-8 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-[16px] font-bold">{ex.tripExtra.pickerTitle(day)}</h3>
        <button onClick={onDone} className="text-[13px] text-muted hover:text-ink">{ex.tripExtra.pickerDone}</button>
      </div>
      <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-line bg-white/70 focus-within:border-line-strong">
        <Search aria-hidden="true" size={15} className="text-faint" />
        <input
          ref={inputRef}
          aria-label={ex.tripExtra.pickerSearchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={ex.tripExtra.pickerSearchPlaceholder}
          className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint"
        />
      </label>
      <div className="flex flex-wrap gap-1">
        {[null, ...LEG_REGIONS].map((r) => (
          <button
            key={r ?? 'all'}
            type="button"
            onClick={() => setRegion(r)}
            aria-pressed={region === r}
            className={`tactile-btn h-7 px-2.5 rounded-full text-[12px] ${region === r ? 'bg-ink text-white' : 'bg-wash text-ink-2 hover:text-ink'}`}
          >
            {regionLabel(r)}
          </button>
        ))}
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {legs.map((l) => {
          const loc = locData?.fareLegs?.[l.id];
          return (
          <li key={l.id} className="cv-auto-row">
            <button type="button" onClick={() => add(l.id)} className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-wash/60 rounded-md px-1">
              <div className="flex-1 min-w-0">
                <div className="text-[14px] text-ink">{loc?.from ?? l.from} → {loc?.to ?? l.to}</div>
                <div className="text-[12px] text-muted truncate">{loc?.train ?? l.train} · {loc?.duration ?? l.duration}</div>
              </div>
              <span className="text-[13px] text-ink-2 tabular-nums shrink-0">{yen(l.fare)}</span>
              <Plus aria-hidden="true" size={15} className="text-clay shrink-0" />
            </button>
          </li>
          );
        })}
        {legs.length === 0 && <li className="py-4 text-[13px] text-muted">{ex.stationExtra.noLegsHint}</li>}
      </ul>

      <div className="mt-2 rounded-xl border border-dashed border-line-strong px-3.5 py-3 flex flex-col gap-2">
        <span id="custom-leg-desc" className="text-[12px] text-muted">{ex.tripExtra.pickerCustomTitle}</span>
        <div className="flex gap-2">
          <input
            aria-label={ex.tripExtra.pickerCustomLabelPlaceholder}
            aria-describedby="custom-leg-desc"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addCustom(); }}
            placeholder={ex.tripExtra.pickerCustomLabelPlaceholder}
            maxLength={40}
            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-line bg-white/70 text-[13px] outline-none focus:border-line-strong"
          />
          <input
            aria-label={ex.tripExtra.pickerCustomFarePlaceholder}
            value={customFare}
            onChange={(e) => setCustomFare(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addCustom(); }}
            inputMode="numeric"
            placeholder="¥"
            className="w-20 h-9 px-2.5 rounded-lg border border-line bg-white/70 text-[13px] tabular-nums outline-none focus:border-line-strong"
          />
          <button
            type="button"
            onClick={addCustom}
            disabled={!customName.trim() || !customFare.trim()}
            className="tactile-btn h-9 px-3 rounded-lg bg-ink text-white text-[13px] disabled:opacity-40"
          >
            {ex.tripExtra.pickerCustomAdd}
          </button>
        </div>
      </div>
    </div>
  );
}

function SavedList({ trip, onOpenRoute, onOpenAttraction }: {
  trip: TripState; onOpenRoute: (id: string) => void; onOpenAttraction: (poi: Attraction) => void;
}) {
  const locale = useLocale();
  const ex = useExtraMessages();
  const locData = useLocalizedData('detail');
  const attractions = trip.savedAttractions
    .map((id) => ATTRACTION_BY_ID[id])
    .filter((a): a is Attraction => !!a);

  if (trip.savedRoutes.length === 0 && attractions.length === 0) {
    return (
      <div className="px-5 py-10 flex flex-col items-center gap-2 text-center">
        <Heart size={22} className="text-faint" />
        <p className="text-[13px] text-muted leading-relaxed">{ex.tripExtra.savedEmpty}</p>
      </div>
    );
  }

  return (
    <div className="px-5 pb-8 flex flex-col gap-6">
      {trip.savedRoutes.length > 0 && (
        <section className="flex flex-col gap-1">
          <h3 className="font-serif text-[16px] font-bold mb-1">{ex.tripExtra.savedRoutesTitle}</h3>
          {trip.savedRoutes.map((id) => {
            const tr = ROUTE_TRANSLATIONS[id];
            const title = splitLandmarkName(getLocalizedRouteName(id, locale, id)).title;
            return (
              <SavedRow
                key={id}
                icon={<TrainFront size={16} strokeWidth={1.8} />}
                title={title}
                subtitle={tr?.ja}
                onOpen={() => onOpenRoute(id)}
                onRemove={() => tripActions.toggleSavedRoute(id)}
              />
            );
          })}
        </section>
      )}
      {attractions.length > 0 && (
        <section className="flex flex-col gap-1">
          <h3 className="font-serif text-[16px] font-bold mb-1">{ex.tripExtra.savedAttractionsTitle}</h3>
          {attractions.map((a) => {
            const locPoi = locData?.attractions?.[a.id];
            const title = locPoi?.name ?? getLocalizedAttractionName(a.name, locale).title;
            const desc = locPoi?.description ?? a.description;
            return (
              <SavedRow
                key={a.id}
                icon={<MapPin size={16} strokeWidth={1.8} />}
                title={title}
                subtitle={desc}
                onOpen={() => onOpenAttraction(a)}
                onRemove={() => tripActions.toggleSavedAttraction(a.id)}
              />
            );
          })}
        </section>
      )}
    </div>
  );
}

function SavedRow({ icon, title, subtitle, onOpen, onRemove }: {
  icon: React.ReactNode; title: string; subtitle?: string; onOpen: () => void; onRemove: () => void;
}) {
  const ex = useExtraMessages();
  return (
    <div className="flex items-center gap-2 rounded-lg hover:bg-wash/70 -mx-2 px-2">
      <button onClick={onOpen} className="flex-1 min-w-0 py-2.5 flex items-center gap-3 text-left">
        <span className="text-clay shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className="text-[14px] text-ink truncate">{title}</div>
          {subtitle && <div className="text-[12px] text-muted truncate">{subtitle}</div>}
        </div>
      </button>
      <button
        onClick={onRemove}
        aria-label={ex.tripExtra.unsaveAria(title)}
        className="w-8 h-8 shrink-0 rounded-md text-faint hover:text-clay flex items-center justify-center"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
