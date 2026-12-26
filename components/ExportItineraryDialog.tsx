'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Calendar, Check, Copy, Download, FileText, Image as ImageIcon, Loader2, Printer, Share2, X } from 'lucide-react';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import { useExtraMessages, type ExtraMessages } from '@/lib/i18n/ui';
import type { Locale } from '@/lib/i18n/types';
import type { LocalizedDataBundle } from '@/lib/i18n/dataTypes';
import { canShareImageFile, renderItineraryCardPng } from '@/lib/itineraryCard';
import { getLocalizedAttractionName, getLocalizedRouteName } from '@/lib/i18n/helpers';
import { splitLandmarkName } from '@/lib/landmarks';
import { GlassTabs } from '@/components/ui/GlassTabs';
import { GlassButton } from '@/components/ui/GlassButton';
import { FARE_LEG_BY_ID, FARES_VERIFIED_AT } from '@/data/fare_legs';
import { PASS_BY_ID } from '@/data/jr_passes';
import {
  addDaysToPlainDate,
  formatPlainDateCn,
  formatPlainDateISO,
  parsePlainDate,
} from '@/lib/plainDate';
import {
  checkDatePeakAllReserved,
  findMatchingPrivatePasses,
  getPeakAlertsForTrip,
} from '@/data/rail_calendar';
import { ATTRACTION_BY_ID } from '@/hooks/useMapState';
import { legFare, legTitle, TripState } from '@/hooks/useTrip';
import { comparePasses, type LegResult } from '@/lib/passCalculator';

interface ExportItineraryDialogProps {
  open: boolean;
  trip: TripState;
  onClose: () => void;
}

const yen = (n: number) => `¥${n.toLocaleString()}`;

function parseDurationMinutes(raw?: string): number {
  if (!raw) return 90;
  const hMatch = raw.match(/(\d+)\s*(?:小时|h|hr)/i);
  const mMatch = raw.match(/(\d+)\s*(?:分|m)/i);
  const hours = hMatch ? Number(hMatch[1]) : 0;
  const mins = mMatch ? Number(mMatch[1]) : 0;
  const total = hours * 60 + mins;
  return total > 0 ? Math.min(total, 12 * 60) : 90;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsLocalDateTime(year: number, month: number, day: number, totalMinutes: number): string {
  const extraDays = Math.floor(totalMinutes / (24 * 60));
  const minOfDay = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const dt = new Date(year, month - 1, day + extraDays, Math.floor(minOfDay / 60), minOfDay % 60, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}${p(dt.getMonth() + 1)}${p(dt.getDate())}T${p(dt.getHours())}${p(dt.getMinutes())}00`;
}

function buildIcsContent(
  trip: TripState,
  legResultMap: Record<string, LegResult>,
  ex: ExtraMessages,
  locData: LocalizedDataBundle | null
): string {

  const parsedStart = trip.startDate ? parsePlainDate(trip.startDate) : null;
  let baseYear: number;
  let baseMonth: number;
  let baseDay: number;
  if (parsedStart) {
    baseYear = parsedStart.year;
    baseMonth = parsedStart.month;
    baseDay = parsedStart.day;
  } else {
    const tmr = new Date();
    tmr.setDate(tmr.getDate() + 1);
    baseYear = tmr.getFullYear();
    baseMonth = tmr.getMonth() + 1;
    baseDay = tmr.getDate();
  }

  const now = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const dtStamp = `${now.getUTCFullYear()}${p(now.getUTCMonth() + 1)}${p(now.getUTCDate())}T${p(now.getUTCHours())}${p(now.getUTCMinutes())}${p(now.getUTCSeconds())}Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Japan Rail Map//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${ex.exportExtra.docTitle} (${trip.days} ${ex.tripExtra.dayUnit})`)}`,
  ];

  for (let d = 1; d <= trip.days; d++) {
    const dayLegs = trip.legs.filter((l) => l.day === d);
    dayLegs.forEach((leg, idx) => {
      const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
      const locLeg = leg.legId ? locData?.fareLegs?.[leg.legId] : undefined;
      const lr = legResultMap[leg.uid];
      const startMin = 9 * 60 + idx * 150;
      const durMin = parseDurationMinutes(known?.duration);
      const dtStart = formatIcsLocalDateTime(baseYear, baseMonth, baseDay + (d - 1), startMin);
      const dtEnd = formatIcsLocalDateTime(baseYear, baseMonth, baseDay + (d - 1), startMin + durMin);

      const title = locLeg ? `${locLeg.from} → ${locLeg.to}` : legTitle(leg);
      const descParts: string[] = [];
      if (known) descParts.push(`${locLeg?.train ?? known.train} (${locLeg?.duration ?? known.duration})`);
      descParts.push(`${ex.tripExtra.totalRegularFare}: ${yen(legFare(leg))}`);
      const passName = lr?.passId ? (locData?.jrPasses?.[lr.passId]?.name ?? PASS_BY_ID[lr.passId]?.name ?? lr.passId) : null;
      if (passName) {
        descParts.push(`Pass: ${passName}${lr.partial ? ` (+${yen(lr.cost)})` : ' ✓'}`);
      } else {
        descParts.push(`Pass: ${ex.tripExtra.noPassNeeded}`);
      }
      const note = locLeg?.note ?? known?.note;
      if (note) descParts.push(note);

      lines.push(
        'BEGIN:VEVENT',
        `UID:jrm-${leg.uid}-${d}@japan-rail-map.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeIcsText(`🚆 D${d} ${title}`)}`,
        `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
        'END:VEVENT'
      );
    });
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

function buildExportStrings(
  trip: TripState,
  locale: Locale,
  ex: ExtraMessages,
  locData: LocalizedDataBundle | null
) {
  const result = comparePasses(trip);
  const best = result.plans[0];
  const legResultMap = Object.fromEntries(best.legs.map((l) => [l.uid, l]));
  const peakAlerts = getPeakAlertsForTrip(trip.startDate, trip.days);
  const privatePasses = findMatchingPrivatePasses(trip.legs);

  const md: string[] = [];
  const txt: string[] = [];

  md.push(`# ${ex.exportExtra.docTitle} (${trip.days} ${ex.tripExtra.dayUnit})`);
  txt.push(`${ex.exportExtra.docTitle} (${trip.days} ${ex.tripExtra.dayUnit})`);
  txt.push('========================================');

  const metaParts: string[] = [
    ex.exportExtra.summaryLine(trip.days, trip.adults, trip.children),
  ];
  const startPd = trip.startDate ? parsePlainDate(trip.startDate) : null;
  if (startPd) {
    const dStr = locale === 'zh-CN' ? `${startPd.year}年${startPd.month}月${startPd.day}日（${formatPlainDateCn(startPd)}）` : `${startPd.year}-${String(startPd.month).padStart(2, '0')}-${String(startPd.day).padStart(2, '0')}`;
    metaParts.push(`${ex.exportExtra.departureDate}: ${dStr}`);
  }
  const metaLine = metaParts.join(' · ');
  md.push('', `> ${metaLine}`, '');
  txt.push(metaLine, '');

  if (peakAlerts.length > 0) {
    const uniquePeriods = Array.from(new Set(peakAlerts.map((a) => `${locData?.peakPeriods?.[a.period.id]?.label ?? a.period.label} (${a.period.start} ~ ${a.period.end})`)));
    md.push(`> ⚠️ ${uniquePeriods.join(' · ')}`, '');
    txt.push(`[!] ${uniquePeriods.join(' · ')}`, '');
  }

  md.push(`## 1. ${ex.tripExtra.passCompareTitle}`, '');
  txt.push(`[1. ${ex.tripExtra.passCompareTitle}]`);

  if (best.windows.length > 0) {
    const passSummary = best.windows
      .map((w) => `${locData?.jrPasses?.[w.pass.id]?.name ?? w.pass.name} (${w.days} ${ex.tripExtra.dayUnit}: D${w.start}–D${w.end}, ${yen(w.price)})`)
      .join(' + ');
    md.push(`- **${ex.exportExtra.recommendedPlan}**: ${passSummary}`);
    md.push(`- **${ex.exportExtra.estimatedTotal}**: ${yen(best.total)} (${yen(result.baseline)} -> -${yen(best.savings)})`, '');
    txt.push(`${ex.exportExtra.recommendedPlan}: ${passSummary}`);
    txt.push(`${ex.exportExtra.estimatedTotal}: ${yen(best.total)} (${yen(result.baseline)} -> -${yen(best.savings)})`, '');
  } else {
    md.push(`- **${ex.exportExtra.recommendedPlan}**: ${ex.tripExtra.noPassNeeded}`);
    md.push(`- **${ex.exportExtra.estimatedTotal}**: ${yen(result.baseline)}`, '');
    txt.push(`${ex.exportExtra.recommendedPlan}: ${ex.tripExtra.noPassNeeded} (${yen(result.baseline)})`, '');
  }

  md.push(`## 2. ${ex.tripExtra.addRideBtn}`, '');
  txt.push(`[2. ${ex.tripExtra.addRideBtn}]`);

  for (let d = 1; d <= trip.days; d++) {
    const dayLegs = trip.legs.filter((l) => l.day === d);
    const dayDate = trip.startDate ? addDaysToPlainDate(trip.startDate, d - 1) : null;
    const dayIso = dayDate ? formatPlainDateISO(dayDate) : null;
    const peak = dayIso ? checkDatePeakAllReserved(dayIso) : null;
    const dateSuffix = dayDate ? ` · ${dayDate.month}/${dayDate.day}` : '';
    const peakSuffix = peak ? ` [${locData?.peakPeriods?.[peak.id]?.label ?? peak.label}]` : '';

    md.push(`### ${ex.exportExtra.dayHeading(d)}${dateSuffix}${peakSuffix}`);
    txt.push(`${ex.exportExtra.dayHeading(d)}${dateSuffix}${peakSuffix}`);

    if (dayLegs.length === 0) {
      md.push(`- ${ex.tripExtra.noRidesInDay}`, '');
      txt.push(`  - ${ex.tripExtra.noRidesInDay}`);
      continue;
    }

    for (const leg of dayLegs) {
      const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
      const locLeg = leg.legId ? locData?.fareLegs?.[leg.legId] : undefined;
      const lr = legResultMap[leg.uid];
      const title = locLeg ? `${locLeg.from} → ${locLeg.to}` : legTitle(leg);
      const primaryRouteId = known?.routeIds[0];
      const routeName = known
        ? (primaryRouteId ? splitLandmarkName(getLocalizedRouteName(primaryRouteId, locale, primaryRouteId)).title : undefined) ?? (locLeg?.train ?? known.train)
        : ex.tripExtra.pickerCustomTitle;
      const dur = known ? ` · ${locLeg?.duration ?? known.duration}` : '';
      const fareStr = yen(legFare(leg));
      const passName = lr?.passId ? (locData?.jrPasses?.[lr.passId]?.name ?? PASS_BY_ID[lr.passId]?.name ?? lr.passId) : null;
      const coverNote = passName
        ? lr.partial
          ? `${passName} (+${yen(lr.cost)})`
          : `${passName} ✓`
        : ex.tripExtra.noPassNeeded;

      md.push(`- **${title}** (${routeName}${dur}) — ${fareStr} | ${coverNote}`);
      txt.push(`  - ${title} (${routeName}${dur}) | ${fareStr} | ${coverNote}`);
      const note = locLeg?.note ?? known?.note;
      if (note) {
        md.push(`  - ${note}`);
        txt.push(`    ${note}`);
      }
    }
    md.push('');
  }

  if (privatePasses.length > 0) {
    md.push(`## 3. Private Passes`, '');
    txt.push('', `[3. Private Passes]`);
    for (const tip of privatePasses) {
      const lt = locData?.privatePasses?.[tip.id];
      md.push(`- **${lt?.name ?? tip.name}** (${tip.operator} · ¥${tip.adultYen.toLocaleString()}+): ${lt?.note ?? tip.note}`);
      txt.push(`- ${lt?.name ?? tip.name} (${tip.operator} / ¥${tip.adultYen.toLocaleString()}+): ${lt?.note ?? tip.note}`);
    }
    md.push('');
  }

  const savedAttrNames = trip.savedAttractions
    .map((id) => {
      const a = ATTRACTION_BY_ID[id];
      if (!a) return null;
      return locData?.attractions?.[id]?.name ?? getLocalizedAttractionName(a.name, locale).title;
    })
    .filter((n): n is string => Boolean(n));
  if (savedAttrNames.length > 0) {
    md.push(`## ${ex.exportExtra.savedPlacesHeading}`, '', ...savedAttrNames.map((n) => `- ${n}`), '');
    txt.push('', `[${ex.exportExtra.savedPlacesHeading}]`, ...savedAttrNames.map((n) => `- ${n}`));
  }

  md.push(`---`, `*${ex.controlExtra.verifiedAt(FARES_VERIFIED_AT)}${ex.controlExtra.sourceSecondary}*`);
  txt.push('', `${ex.controlExtra.verifiedAt(FARES_VERIFIED_AT)}${ex.controlExtra.sourceSecondary}`);

  return {
    markdown: md.join('\n'),
    plainText: txt.join('\n'),
    result,
    best,
    legResultMap,
    peakAlerts,
    privatePasses,
  };
}

const subscribeNoop = () => () => {};
const getFalseSnapshot = () => false;

export default function ExportItineraryDialog({
  open,
  trip,
  onClose,
}: ExportItineraryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const locale = useLocale();
  const t = useMessages();
  const ex = useExtraMessages();
  const locData = useLocalizedData('detail');
  const canShareFiles = useSyncExternalStore(subscribeNoop, canShareImageFile, getFalseSnapshot);
  const [format, setFormat] = useState<'markdown' | 'text' | 'card'>('markdown');
  const [copiedMode, setCopiedMode] = useState<'markdown' | 'text' | null>(null);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardRetryNonce, setCardRetryNonce] = useState(0);
  const [cardResult, setCardResult] = useState<{
    key: string;
    url: string | null;
    blob: Blob | null;
    error: boolean;
  } | null>(null);
  const cardUrlRef = useRef<string | null>(null);

  const exportData = useMemo(() => buildExportStrings(trip, locale, ex, locData), [trip, locale, ex, locData]);
  const previewContent = format === 'markdown' ? exportData.markdown : exportData.plainText;

  const cardKey = useMemo(
    () =>
      `${locale}|${cardRetryNonce}|${trip.days}|${trip.adults}|${trip.children}|${trip.startDate ?? ''}|${trip.legs
        .map((l) => `${l.uid}:${l.day}:${l.legId ?? ''}:${l.label ?? ''}:${l.fare ?? ''}:${(l.routeIds ?? []).join(',')}`)
        .join(';')}`,
    [locale, cardRetryNonce, trip]
  );

  const activeCard = cardResult?.key === cardKey ? cardResult : null;
  const cardLoading = format === 'card' && !activeCard;

  useEffect(() => {
    return () => {
      if (cardUrlRef.current) {
        URL.revokeObjectURL(cardUrlRef.current);
        cardUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!open || format !== 'card') return;
    if (cardResult?.key === cardKey && (cardResult.blob || cardResult.error)) return;
    let cancelled = false;
    renderItineraryCardPng({
      trip,
      locale,
      ex,
      locData,
      comparison: exportData.result,
    })
      .then((blob) => {
        if (cancelled) return;
        if (cardUrlRef.current) URL.revokeObjectURL(cardUrlRef.current);
        const url = URL.createObjectURL(blob);
        cardUrlRef.current = url;
        setCardResult({ key: cardKey, url, blob, error: false });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('[ItineraryCard] Render failed:', err);
        setCardResult({ key: cardKey, url: null, blob: null, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [open, format, cardKey, cardResult, trip, locale, ex, locData, exportData.result]);

  const ensureCardBlob = useCallback(async (): Promise<Blob | null> => {
    if (activeCard?.blob) return activeCard.blob;
    setCardBusy(true);
    try {
      const blob = await renderItineraryCardPng({
        trip,
        locale,
        ex,
        locData,
        comparison: exportData.result,
      });
      if (cardUrlRef.current) URL.revokeObjectURL(cardUrlRef.current);
      const url = URL.createObjectURL(blob);
      cardUrlRef.current = url;
      setCardResult({ key: cardKey, url, blob, error: false });
      return blob;
    } catch (err) {
      console.error('[ItineraryCard] Render failed:', err);
      setCardResult({ key: cardKey, url: null, blob: null, error: true });
      return null;
    } finally {
      setCardBusy(false);
    }
  }, [activeCard, trip, locale, ex, locData, exportData.result, cardKey]);

  // Manage native modal lifecycle + closedby="any" + Safari fallback (modern-web-guidance: dialog & light-dismiss-a-dialog)
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open) {
      el.setAttribute('closedby', 'any');
      if (!el.open) {
        el.showModal();
      }
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el || !open) return;

    const supportsNative = 'closedBy' in HTMLDialogElement.prototype;
    if (supportsNative) return;

    let downOnBackdrop = false;
    const hitBackdrop = (e: MouseEvent | PointerEvent) => {
      if (e.target !== el) return false;
      const rect = el.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      downOnBackdrop = hitBackdrop(e);
    };
    const onClick = (e: MouseEvent) => {
      if (downOnBackdrop && hitBackdrop(e)) {
        el.close();
      }
      downOnBackdrop = false;
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('click', onClick);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('click', onClick);
    };
  }, [open]);

  const handleNativeClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  const handleCopy = async (kind: 'markdown' | 'text') => {
    const text = kind === 'markdown' ? exportData.markdown : exportData.plainText;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(kind);
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      window.prompt('复制行程内容：', text);
    }
  };

  const handleDownloadMd = () => {
    const blob = new Blob([exportData.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `japan-rail-trip-${trip.startDate || 'plan'}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadIcs = () => {
    const ics = buildIcsContent(trip, exportData.legResultMap, ex, locData);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `japan-rail-trip-${trip.startDate || 'plan'}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    const blob = await ensureCardBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `japan-rail-card-${trip.startDate || 'plan'}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSharePng = async () => {
    const blob = await ensureCardBlob();
    if (!blob) return;
    const file = new File([blob], `japan-rail-card-${trip.startDate || 'plan'}.png`, {
      type: 'image/png',
    });
    try {
      await navigator.share({
        files: [file],
        title: ex.exportExtra.docTitle,
      });
    } catch (err) {
      if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
        return;
      }
      console.error('[ItineraryCard] Share failed:', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="export-dialog-title"
        onClose={handleNativeClose}
        className="m-auto p-0 glass-panel text-ink rounded-3xl w-[min(92vw,720px)] max-h-[86vh] overflow-hidden"
      >
        <div className="flex flex-col max-h-[86vh]">
          {/* Header */}
          <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
            <div>
              <h2 id="export-dialog-title" className="font-serif text-[18px] font-bold text-ink">
                {t.exportDialog.title}
              </h2>
              <p className="text-[12px] text-muted mt-0.5">
                {t.exportDialog.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={t.exportDialog.closeAria}
              className="tactile-btn w-9 h-9 rounded-full glass-frosted text-ink-2 hover:text-ink flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>

          {/* Format Toggle + Action Bar */}
          <div className="px-5 py-3 border-b border-line/70 bg-white/45 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <GlassTabs
              value={format}
              onValueChange={setFormat}
              layoutId="export-format-pill"
              size="sm"
              ariaLabel={t.exportDialog.formatAria}
              options={[
                { value: 'markdown', label: t.exportDialog.markdown },
                { value: 'text', label: t.exportDialog.plainText },
                { value: 'card', label: t.exportDialog.cardTab },
              ]}
            />

            <div className="flex flex-wrap items-center gap-2">
              {format !== 'card' && (
                <GlassButton
                  material="frosted"
                  size="sm"
                  onClick={() => handleCopy(format)}
                >
                  {copiedMode === format ? (
                    <>
                      <Check size={13} className="text-emerald-600" />
                      <span>{t.exportDialog.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} className="text-clay" />
                      <span>{t.exportDialog.copyPrefix}{format === 'markdown' ? t.exportDialog.markdown : t.exportDialog.plainText}</span>
                    </>
                  )}
                </GlassButton>
              )}

              <GlassButton
                material="frosted"
                size="sm"
                onClick={handleDownloadPng}
                disabled={cardBusy}
              >
                {cardBusy ? (
                  <Loader2 size={13} className="text-clay animate-spin" />
                ) : (
                  <ImageIcon size={13} className="text-clay" />
                )}
                <span>{t.exportDialog.downloadPng}</span>
              </GlassButton>

              {canShareFiles && (
                <GlassButton
                  material="frosted"
                  size="sm"
                  onClick={handleSharePng}
                  disabled={cardBusy}
                >
                  <Share2 size={13} className="text-clay" />
                  <span>{t.exportDialog.sharePng}</span>
                </GlassButton>
              )}

              <GlassButton
                material="frosted"
                size="sm"
                onClick={handleDownloadMd}
              >
                <Download size={13} className="text-clay" />
                <span>{t.exportDialog.downloadMd}</span>
              </GlassButton>

              <GlassButton
                material="frosted"
                size="sm"
                onClick={handleDownloadIcs}
                title={trip.startDate ? '按当前出发日期导出至手机/系统日历' : '未设出发日期时将从明日起顺排导出日历'}
              >
                <Calendar size={13} className="text-clay" />
                <span>{t.exportDialog.downloadIcs}</span>
              </GlassButton>

              <GlassButton
                material="tinted"
                size="sm"
                onClick={handlePrint}
              >
                <Printer size={13} />
                <span>{t.exportDialog.printPdf}</span>
              </GlassButton>
            </div>
          </div>

          {/* Live Preview */}
          <div className="p-5 overflow-y-auto custom-scrollbar flex-1 min-h-0">
            {format === 'card' ? (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
                  <ImageIcon size={13} />
                  <span>{t.exportDialog.cardSubtitle}</span>
                </div>
                {cardLoading ? (
                  <div className="aspect-[1200/760] rounded-2xl border border-line bg-wash/70 flex flex-col items-center justify-center gap-2 text-muted text-[13px]">
                    <Loader2 size={22} className="animate-spin text-clay" />
                    <span>{t.exportDialog.cardGenerating}</span>
                  </div>
                ) : activeCard?.error || !activeCard?.url ? (
                  <div className="aspect-[1200/760] rounded-2xl border border-line bg-wash/70 flex flex-col items-center justify-center gap-3 text-muted text-[13px]">
                    <span>{t.exportDialog.cardError}</span>
                    <GlassButton
                      material="frosted"
                      size="sm"
                      onClick={() => setCardRetryNonce((n) => n + 1)}
                    >
                      {t.exportDialog.downloadPng}
                    </GlassButton>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-line bg-wash shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeCard.url}
                      alt={t.exportDialog.cardAlt}
                      className="w-full h-auto block"
                    />
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5 text-[11.5px] text-muted mb-2">
                  <FileText size={13} />
                  <span>{t.exportDialog.subtitle}</span>
                </div>
                <pre className="rounded-xl border border-line bg-wash/60 p-4 text-[12px] leading-relaxed font-mono whitespace-pre-wrap break-words text-ink select-text">
                  {previewContent}
                </pre>
              </>
            )}
          </div>
        </div>
      </dialog>

      {/* Print-only clean Japanese rail itinerary sheet rendered in @media print */}
      {open && (
        <section className="print-sheet" aria-hidden="true">
          <div className="border-b border-black/20 pb-3 mb-4 flex items-baseline justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold">{ex.exportExtra.docTitle}</h1>
              <p className="text-sm mt-1">
                {ex.exportExtra.summaryLine(trip.days, trip.adults, trip.children)}
                {(() => {
                  const pd = trip.startDate ? parsePlainDate(trip.startDate) : null;
                  return pd ? ` · ${ex.exportExtra.departureDate} ${pd.year}-${String(pd.month).padStart(2, '0')}-${String(pd.day).padStart(2, '0')}` : '';
                })()}
              </p>
            </div>
            <div className="text-right text-sm">
              <div className="font-bold">{ex.exportExtra.estimatedTotal}: {yen(exportData.best.total)}</div>
              <div>
                {exportData.best.windows.length > 0
                  ? exportData.best.windows.map((w) => `${locData?.jrPasses?.[w.pass.id]?.name ?? w.pass.name} (D${w.start}-D${w.end})`).join(' + ')
                  : ex.tripExtra.noPassNeeded}
              </div>
            </div>
          </div>

          {exportData.peakAlerts.length > 0 && (
            <div className="border border-black/30 rounded px-3 py-2 mb-4 text-xs">
              <strong>⚠️ </strong>
              {Array.from(new Set(exportData.peakAlerts.map((a) => locData?.peakPeriods?.[a.period.id]?.label ?? a.period.label))).join(' · ')}
            </div>
          )}

          <div className="space-y-3">
            {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => {
              const legs = trip.legs.filter((l) => l.day === d);
              const dayDate = trip.startDate ? addDaysToPlainDate(trip.startDate, d - 1) : null;
              return (
                <div key={d} className="border-b border-black/10 pb-2">
                  <h2 className="font-bold text-sm">
                    {ex.exportExtra.dayHeading(d)}{dayDate ? ` (${dayDate.month}/${dayDate.day})` : ''}
                  </h2>
                  {legs.length === 0 ? (
                    <p className="text-xs text-neutral-600 mt-1">{ex.tripExtra.noRidesInDay}</p>
                  ) : (
                    <ul className="mt-1 space-y-1 text-xs">
                      {legs.map((l) => {
                        const known = l.legId ? FARE_LEG_BY_ID[l.legId] : undefined;
                        const locLeg = l.legId ? locData?.fareLegs?.[l.legId] : undefined;
                        return (
                          <li key={l.uid} className="flex justify-between gap-4">
                            <span>
                              {locLeg ? `${locLeg.from} → ${locLeg.to}` : legTitle(l)}
                              {known ? ` (${locLeg?.train ?? known.train} · ${locLeg?.duration ?? known.duration})` : ''}
                            </span>
                            <span className="tabular-nums shrink-0">{yen(legFare(l))}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-neutral-600 mt-4">
            {ex.controlExtra.verifiedAt(FARES_VERIFIED_AT)}{ex.controlExtra.sourceSecondary}
          </p>
        </section>
      )}
    </>
  );
}
