'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check, Copy, Download, FileText, Printer, X } from 'lucide-react';
import { FARE_LEG_BY_ID, FARES_VERIFIED_AT } from '@/data/fare_legs';
import { JR_PASSES } from '@/data/jr_passes';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import {
  addDaysToPlainDate,
  checkDatePeakAllReserved,
  findMatchingPrivatePasses,
  formatPlainDateCn,
  formatPlainDateISO,
  getPeakAlertsForTrip,
  parsePlainDate,
} from '@/data/rail_calendar';
import { ATTRACTIONS } from '@/hooks/useMapState';
import { legFare, legTitle, TripState } from '@/hooks/useTrip';
import { comparePasses } from '@/lib/passCalculator';

interface ExportItineraryDialogProps {
  open: boolean;
  trip: TripState;
  onClose: () => void;
}

const ATTRACTION_BY_ID = Object.fromEntries(ATTRACTIONS.map((a) => [a.id, a]));
const PASS_NAME_MAP = Object.fromEntries(JR_PASSES.map((p) => [p.id, p.name]));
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

function buildIcsContent(trip: TripState): string {
  const result = comparePasses(trip);
  const best = result.plans[0];
  const legResultMap = Object.fromEntries(best.legs.map((l) => [l.uid, l]));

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
    `X-WR-CALNAME:${escapeIcsText(`日本铁道行程（${trip.days}天）`)}`,
  ];

  for (let d = 1; d <= trip.days; d++) {
    const dayLegs = trip.legs.filter((l) => l.day === d);
    dayLegs.forEach((leg, idx) => {
      const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
      const lr = legResultMap[leg.uid];
      const startMin = 9 * 60 + idx * 150;
      const durMin = parseDurationMinutes(known?.duration);
      const dtStart = formatIcsLocalDateTime(baseYear, baseMonth, baseDay + (d - 1), startMin);
      const dtEnd = formatIcsLocalDateTime(baseYear, baseMonth, baseDay + (d - 1), startMin + durMin);

      const descParts: string[] = [];
      if (known) descParts.push(`列车：${known.train}（约 ${known.duration}）`);
      descParts.push(`参考单程票价：${yen(legFare(leg))}`);
      const passName = lr?.passId ? (PASS_NAME_MAP[lr.passId] ?? lr.passId) : null;
      if (passName) {
        descParts.push(`周游券：${passName}${lr.partial ? `（需补 ${yen(lr.cost)}）` : ' 全额覆盖'}`);
      } else {
        descParts.push('周游券：建议单独购票');
      }
      if (known?.note) descParts.push(`贴士：${known.note}`);

      lines.push(
        'BEGIN:VEVENT',
        `UID:jrm-${leg.uid}-${d}@japan-rail-map.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${escapeIcsText(`🚆 D${d} ${legTitle(leg)}`)}`,
        `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
        'END:VEVENT'
      );
    });
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

function buildExportStrings(trip: TripState) {
  const result = comparePasses(trip);
  const best = result.plans[0];
  const legResultMap = Object.fromEntries(best.legs.map((l) => [l.uid, l]));
  const peakAlerts = getPeakAlertsForTrip(trip.startDate, trip.days);
  const privatePasses = findMatchingPrivatePasses(trip.legs);

  const md: string[] = [];
  const txt: string[] = [];

  md.push(`# 四季の旅 · 日本铁道行程单（${trip.days} 天）`);
  txt.push(`四季の旅 · 日本铁道行程单（${trip.days} 天）`);
  txt.push('========================================');

  const metaParts: string[] = [
    `出行人数：成人 ${trip.adults} 位${trip.children > 0 ? `、儿童 ${trip.children} 位` : ''}`,
  ];
  const startPd = trip.startDate ? parsePlainDate(trip.startDate) : null;
  if (startPd) {
    metaParts.push(`出发日期：${startPd.year}年${startPd.month}月${startPd.day}日（${formatPlainDateCn(startPd)}）`);
  }
  const metaLine = metaParts.join(' · ');
  md.push('', `> ${metaLine}`, '');
  txt.push(metaLine, '');

  if (peakAlerts.length > 0) {
    const uniquePeriods = Array.from(new Set(peakAlerts.map((a) => `${a.period.label}（${a.period.start} 至 ${a.period.end}）`)));
    md.push(`> ⚠️ **Nozomi 全车指定席提醒**：行程日期跨越 ${uniquePeriods.join('、')}，期间东海道·山阳新干线「Nozomi 希望号」取消自由席，需提前预订指定席。`, '');
    txt.push(`[提醒] 行程跨越 Nozomi 全车指定席期间：${uniquePeriods.join('、')}，请提前划位。`, '');
  }

  md.push('## 1. 费用与周游券方案对比', '');
  txt.push('【1. 费用与周游券方案对比】');

  if (best.windows.length > 0) {
    const passSummary = best.windows
      .map((w) => `${w.pass.name}（${w.days} 日券：D${w.start}–D${w.end}，${yen(w.price)}）`)
      .join(' + ');
    md.push(`- **推荐方案**：${passSummary}`);
    md.push(`- **预估总交通费**：${yen(best.total)}（对比逐段单买 ${yen(result.baseline)}，可省 **${yen(best.savings)}**）`, '');
    txt.push(`推荐方案：${passSummary}`);
    txt.push(`预估总交通费：${yen(best.total)}（逐段单买 ${yen(result.baseline)}，省 ${yen(best.savings)}）`, '');
  } else {
    md.push(`- **推荐方案**：逐段单独购票更划算`);
    md.push(`- **预估总交通费**：${yen(result.baseline)}（暂无需购买 JR Pass）`, '');
    txt.push(`推荐方案：逐段单独购票更划算（预估总计 ${yen(result.baseline)}）`, '');
  }

  md.push('## 2. 逐日乘车明细', '');
  txt.push('【2. 逐日乘车明细】');

  for (let d = 1; d <= trip.days; d++) {
    const dayLegs = trip.legs.filter((l) => l.day === d);
    const dayDate = trip.startDate ? addDaysToPlainDate(trip.startDate, d - 1) : null;
    const dayIso = dayDate ? formatPlainDateISO(dayDate) : null;
    const peak = dayIso ? checkDatePeakAllReserved(dayIso) : null;
    const dateSuffix = dayDate ? ` · ${dayDate.month}月${dayDate.day}日` : '';
    const peakSuffix = peak ? ` [${peak.label}]` : '';

    md.push(`### 第 ${d} 天${dateSuffix}${peakSuffix}`);
    txt.push(`第 ${d} 天${dateSuffix}${peakSuffix}`);

    if (dayLegs.length === 0) {
      md.push('- 自由移动 / 市内交通', '');
      txt.push('  - 自由移动 / 市内交通');
      continue;
    }

    for (const leg of dayLegs) {
      const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
      const lr = legResultMap[leg.uid];
      const title = legTitle(leg);
      const primaryRouteId = known?.routeIds[0];
      const routeName = known
        ? (primaryRouteId ? ROUTE_TRANSLATIONS[primaryRouteId]?.zh : undefined) ?? known.train
        : '自定义行程';
      const dur = known ? ` · ${known.duration}` : '';
      const fareStr = yen(legFare(leg));
      const coverNote = lr?.passId
        ? lr.partial
          ? `JR Pass 部分覆盖，补差 ${yen(lr.cost)}`
          : 'Pass 全额覆盖'
        : known && known.covered.length === 0 && !known.partial
          ? '私铁/非 JR，单独购票'
          : '单独购票';

      md.push(`- **${title}**（${routeName}${dur}）— 单程参考 ${fareStr}｜${coverNote}`);
      txt.push(`  - ${title}（${routeName}${dur}）| 参考 ${fareStr} | ${coverNote}`);
      if (known?.note) {
        md.push(`  - 备注：${known.note}`);
        txt.push(`    备注：${known.note}`);
      }
    }
    md.push('');
  }

  if (privatePasses.length > 0) {
    md.push('## 3. 私铁区间优惠券参考', '');
    txt.push('', '【3. 私铁区间优惠券参考】');
    for (const tip of privatePasses) {
      md.push(`- **${tip.name}**（${tip.operator} · ${tip.daysLabel} · ¥${tip.adultYen.toLocaleString()} 起）：${tip.note}`);
      txt.push(`- ${tip.name}（${tip.operator} / ${tip.daysLabel} / ¥${tip.adultYen.toLocaleString()} 起）：${tip.note}`);
    }
    md.push('');
  }

  const savedAttrNames = trip.savedAttractions
    .map((id) => ATTRACTION_BY_ID[id]?.name)
    .filter((n): n is string => Boolean(n));
  if (savedAttrNames.length > 0) {
    md.push('## 收藏关注风物景点', '', ...savedAttrNames.map((n) => `- ${n}`), '');
    txt.push('', '【收藏关注风物景点】', ...savedAttrNames.map((n) => `- ${n}`));
  }

  md.push(`---`, `*票价按通常期普通车指定席核对（${FARES_VERIFIED_AT}），实际购票与时刻请以 JR 官网及车站窗口为准。*`);
  txt.push('', `注：票价按通常期指定席参考（${FARES_VERIFIED_AT}），实际购票请以 JR 官网及车站为准。`);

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

export default function ExportItineraryDialog({
  open,
  trip,
  onClose,
}: ExportItineraryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState<'markdown' | 'text'>('markdown');
  const [copiedMode, setCopiedMode] = useState<'markdown' | 'text' | null>(null);

  const exportData = useMemo(() => buildExportStrings(trip), [trip]);
  const previewContent = format === 'markdown' ? exportData.markdown : exportData.plainText;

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
    const ics = buildIcsContent(trip);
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

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="export-dialog-title"
        onClose={handleNativeClose}
        className="m-auto p-0 bg-paper text-ink border border-hair rounded-2xl shadow-2xl w-[min(92vw,660px)] max-h-[86vh] overflow-hidden"
      >
        <div className="flex flex-col max-h-[86vh]">
          {/* Header */}
          <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
            <div>
              <h2 id="export-dialog-title" className="font-serif text-[18px] font-bold text-ink">
                导出行程单与备忘
              </h2>
              <p className="text-[12px] text-muted mt-0.5">
                支持 Markdown 文本、纯文本备忘，或直接排版打印 / 存储为 PDF
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="关闭导出弹窗"
              className="tactile-btn w-8 h-8 rounded-full hover:bg-wash text-ink-2 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>

          {/* Format Toggle + Action Bar */}
          <div className="px-5 py-3 border-b border-line/70 bg-wash/40 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="inline-flex p-0.5 rounded-lg bg-wash border border-hair">
              <button
                type="button"
                onClick={() => setFormat('markdown')}
                aria-pressed={format === 'markdown'}
                className={`px-3 py-1 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                  format === 'markdown' ? 'bg-paper text-ink shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                Markdown
              </button>
              <button
                type="button"
                onClick={() => setFormat('text')}
                aria-pressed={format === 'text'}
                className={`px-3 py-1 rounded-md text-[12px] font-medium cursor-pointer transition-colors ${
                  format === 'text' ? 'bg-paper text-ink shadow-xs' : 'text-muted hover:text-ink'
                }`}
              >
                纯文本
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopy(format)}
                className="tactile-btn inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-paper border border-hair hover:border-clay/40 text-[12px] font-medium text-ink cursor-pointer"
              >
                {copiedMode === format ? (
                  <>
                    <Check size={13} className="text-emerald-600" />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} className="text-clay" />
                    <span>复制{format === 'markdown' ? ' Markdown' : '纯文本'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadMd}
                className="tactile-btn inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-paper border border-hair hover:border-clay/40 text-[12px] font-medium text-ink cursor-pointer"
              >
                <Download size={13} className="text-clay" />
                <span>下载 .md</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadIcs}
                className="tactile-btn inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-paper border border-hair hover:border-clay/40 text-[12px] font-medium text-ink cursor-pointer"
                title={trip.startDate ? '按当前出发日期导出至手机/系统日历' : '未设出发日期时将从明日起顺排导出日历'}
              >
                <Calendar size={13} className="text-clay" />
                <span>下载 .ics 日历</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="tactile-btn inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-clay hover:bg-clay-deep text-white text-[12px] font-medium cursor-pointer"
              >
                <Printer size={13} />
                <span>打印 / PDF</span>
              </button>
            </div>
          </div>

          {/* Live Preview */}
          <div className="p-5 overflow-y-auto custom-scrollbar flex-1 min-h-0">
            <div className="flex items-center gap-1.5 text-[11.5px] text-muted mb-2">
              <FileText size={13} />
              <span>内容预览（可直接划选或点击上方按钮一键导出）</span>
            </div>
            <pre className="rounded-xl border border-line bg-wash/60 p-4 text-[12px] leading-relaxed font-mono whitespace-pre-wrap break-words text-ink select-text">
              {previewContent}
            </pre>
          </div>
        </div>
      </dialog>

      {/* Print-only clean Japanese rail itinerary sheet rendered in @media print */}
      {open && (
        <section className="print-sheet" aria-hidden="true">
          <div className="border-b border-black/20 pb-3 mb-4 flex items-baseline justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold">四季の旅 · 日本铁道行程单</h1>
              <p className="text-sm mt-1">
                {trip.days} 天 · 成人 {trip.adults} 位{trip.children > 0 ? ` · 儿童 ${trip.children} 位` : ''}
                {(() => {
                  const pd = trip.startDate ? parsePlainDate(trip.startDate) : null;
                  return pd ? ` · 出发日期 ${pd.year}年${pd.month}月${pd.day}日` : '';
                })()}
              </p>
            </div>
            <div className="text-right text-sm">
              <div className="font-bold">预估交通总计：{yen(exportData.best.total)}</div>
              <div>
                {exportData.best.windows.length > 0
                  ? exportData.best.windows.map((w) => `${w.pass.name} (D${w.start}-D${w.end})`).join(' + ')
                  : '逐段单独购票更省'}
              </div>
            </div>
          </div>

          {exportData.peakAlerts.length > 0 && (
            <div className="border border-black/30 rounded px-3 py-2 mb-4 text-xs">
              <strong>Nozomi 全车指定席提醒：</strong>
              行程日期含旺季（{Array.from(new Set(exportData.peakAlerts.map((a) => a.period.label))).join('、')}），请提前划位。
            </div>
          )}

          <div className="space-y-3">
            {Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => {
              const legs = trip.legs.filter((l) => l.day === d);
              const dayDate = trip.startDate ? addDaysToPlainDate(trip.startDate, d - 1) : null;
              return (
                <div key={d} className="border-b border-black/10 pb-2">
                  <h2 className="font-bold text-sm">
                    第 {d} 天{dayDate ? `（${dayDate.month}月${dayDate.day}日）` : ''}
                  </h2>
                  {legs.length === 0 ? (
                    <p className="text-xs text-neutral-600 mt-1">自由移动 / 市内交通</p>
                  ) : (
                    <ul className="mt-1 space-y-1 text-xs">
                      {legs.map((l) => {
                        const known = l.legId ? FARE_LEG_BY_ID[l.legId] : undefined;
                        return (
                          <li key={l.uid} className="flex justify-between gap-4">
                            <span>
                              {legTitle(l)}
                              {known ? `（${known.train} · ${known.duration}）` : ''}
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
            票价按通常期普通车指定席参考（{FARES_VERIFIED_AT}），实际班次与售票请以 JR 官网为准。
          </p>
        </section>
      )}
    </>
  );
}
