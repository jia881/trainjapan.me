import { FARE_LEG_BY_ID, FARES_VERIFIED_AT } from '@/data/fare_legs';
import { getRouteKey, type RouteCollection, type RouteFeature } from '@/hooks/useMapState';
import { legTitle, type TripState } from '@/hooks/useTrip';
import { getLocalizedStationName } from '@/lib/i18n/helpers';
import type { LocalizedDataBundle } from '@/lib/i18n/dataTypes';
import type { Locale } from '@/lib/i18n/types';
import type { ExtraMessages } from '@/lib/i18n/ui';
import type { PassComparison } from '@/lib/passCalculator';
import { addDaysToPlainDate, parsePlainDate } from '@/lib/plainDate';
import { loadLowResRoutes } from '@/lib/routesData';
import { findStationByName } from '@/lib/stationsData';

export interface GeoBounds {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface ItineraryCardInput {
  trip: TripState;
  locale: Locale;
  ex: ExtraMessages;
  locData: LocalizedDataBundle | null;
  comparison: PassComparison;
}

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 760;

const MIN_VIEW_SPAN_DEG = 3.2;
const VIEW_PAD_RATIO = 0.22;

const yen = (n: number) => `¥${n.toLocaleString()}`;

function extractFeatureRings(feature: RouteFeature): [number, number][][] {
  const geom = feature.geometry as { type?: string; coordinates?: unknown } | undefined;
  if (!geom?.coordinates) return [];
  if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
    return [geom.coordinates as [number, number][]];
  }
  if (geom.type === 'MultiLineString' && Array.isArray(geom.coordinates)) {
    return geom.coordinates as [number, number][][];
  }
  return [];
}

function computePointsBounds(rings: readonly (readonly [number, number][])[]): GeoBounds | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const ring of rings) {
    for (const pt of ring) {
      const lng = pt[0];
      const lat = pt[1];
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
      if (lng < minLng) minLng = lng;
      if (lat < minLat) minLat = lat;
      if (lng > maxLng) maxLng = lng;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return Number.isFinite(minLng) ? { minLng, minLat, maxLng, maxLat } : null;
}

export function computeCardViewportBounds(
  tripRings: readonly (readonly [number, number][])[],
  stationCoords: readonly [number, number][],
  japanBounds: GeoBounds
): GeoBounds {
  const combined: (readonly [number, number][])[] = [...tripRings];
  if (stationCoords.length > 0) combined.push(stationCoords);
  const raw = computePointsBounds(combined);
  if (!raw) return { ...japanBounds };

  const rawSpanLng = Math.max(raw.maxLng - raw.minLng, 0.2);
  const rawSpanLat = Math.max(raw.maxLat - raw.minLat, 0.2);
  const paddedLng = Math.max(rawSpanLng * (1 + VIEW_PAD_RATIO * 2), MIN_VIEW_SPAN_DEG);
  const paddedLat = Math.max(rawSpanLat * (1 + VIEW_PAD_RATIO * 2), MIN_VIEW_SPAN_DEG);

  const centerLng = (raw.minLng + raw.maxLng) / 2;
  const centerLat = (raw.minLat + raw.maxLat) / 2;

  const halfLng = paddedLng / 2;
  const halfLat = paddedLat / 2;

  let minLng = centerLng - halfLng;
  let maxLng = centerLng + halfLng;
  let minLat = centerLat - halfLat;
  let maxLat = centerLat + halfLat;

  const jpSpanLng = japanBounds.maxLng - japanBounds.minLng;
  const jpSpanLat = japanBounds.maxLat - japanBounds.minLat;

  if (maxLng - minLng >= jpSpanLng) {
    minLng = japanBounds.minLng;
    maxLng = japanBounds.maxLng;
  } else {
    if (minLng < japanBounds.minLng) {
      maxLng += japanBounds.minLng - minLng;
      minLng = japanBounds.minLng;
    }
    if (maxLng > japanBounds.maxLng) {
      minLng -= maxLng - japanBounds.maxLng;
      maxLng = japanBounds.maxLng;
    }
    minLng = Math.max(japanBounds.minLng, minLng);
    maxLng = Math.min(japanBounds.maxLng, maxLng);
  }

  if (maxLat - minLat >= jpSpanLat) {
    minLat = japanBounds.minLat;
    maxLat = japanBounds.maxLat;
  } else {
    if (minLat < japanBounds.minLat) {
      maxLat += japanBounds.minLat - minLat;
      minLat = japanBounds.minLat;
    }
    if (maxLat > japanBounds.maxLat) {
      minLat -= maxLat - japanBounds.maxLat;
      maxLat = japanBounds.maxLat;
    }
    minLat = Math.max(japanBounds.minLat, minLat);
    maxLat = Math.min(japanBounds.maxLat, maxLat);
  }

  return { minLng, minLat, maxLng, maxLat };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let cur = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = cur + ch;
    if (ctx.measureText(next).width <= maxWidth) {
      cur = next;
    } else if (lines.length < maxLines - 1) {
      // Break on last space when wrapping Latin/spaced words
      const lastSpace = cur.lastIndexOf(' ');
      if (lastSpace > cur.length * 0.45) {
        lines.push(cur.slice(0, lastSpace).trim());
        cur = (cur.slice(lastSpace + 1) + ch).trimStart();
      } else {
        lines.push(cur);
        cur = ch.trimStart();
      }
    } else {
      lines.push(truncateText(ctx, next + chars.slice(i + 1).join(''), maxWidth));
      return lines;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function getFontFamilies(locale: Locale) {
  const cjkSerif =
    locale === 'ja'
      ? '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", Georgia, serif'
      : locale === 'ko'
        ? '"AppleMyungjo", "Noto Serif KR", Georgia, serif'
        : '"Noto Serif SC", "Songti SC", "Hiragino Mincho ProN", Georgia, serif';
  const sans =
    locale === 'ja'
      ? '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", system-ui, sans-serif'
      : locale === 'ko'
        ? '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif'
        : '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif';
  return { serif: cjkSerif, sans };
}

function createProjector(
  bounds: GeoBounds,
  box: { x: number; y: number; w: number; h: number; pad: number }
) {
  const midLatRad = (((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.45, Math.cos(midLatRad));
  const spanX = Math.max((bounds.maxLng - bounds.minLng) * cosLat, 0.2);
  const spanY = Math.max(bounds.maxLat - bounds.minLat, 0.2);
  const innerW = box.w - box.pad * 2;
  const innerH = box.h - box.pad * 2;
  const scale = Math.min(innerW / spanX, innerH / spanY);
  const offsetX = box.x + (box.w - spanX * scale) / 2;
  const offsetY = box.y + (box.h - spanY * scale) / 2;

  return ([lng, lat]: readonly [number, number]): [number, number] => [
    offsetX + (lng - bounds.minLng) * cosLat * scale,
    offsetY + (bounds.maxLat - lat) * scale,
  ];
}

function strokeRings(
  ctx: CanvasRenderingContext2D,
  rings: readonly (readonly [number, number][])[],
  project: (pt: readonly [number, number]) => [number, number]
) {
  ctx.beginPath();
  for (const ring of rings) {
    if (ring.length < 2) continue;
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = project(ring[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
}

export function canShareImageFile(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare !== 'function' || typeof File === 'undefined') {
    return false;
  }
  try {
    const probe = new File([new Uint8Array([0])], 'trip.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          const dataUrl = canvas.toDataURL('image/png');
          const bin = atob(dataUrl.split(',')[1] || '');
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          resolve(new Blob([bytes], { type: 'image/png' }));
        } catch (err) {
          reject(err);
        }
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const bin = atob(dataUrl.split(',')[1] || '');
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      resolve(new Blob([bytes], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });
}

export async function renderItineraryCardPng({
  trip,
  locale,
  ex,
  locData,
  comparison,
}: ItineraryCardInput): Promise<Blob> {
  const routesFc: RouteCollection = await loadLowResRoutes();
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const fonts = getFontFamilies(locale);
  const best = comparison.plans[0];

  // Collect trip route IDs and stations
  const tripRouteIds = new Set<string>();
  const stationMap = new Map<string, { id: string; name: string; lng: number; lat: number }>();

  for (const leg of trip.legs) {
    const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
    if (known) {
      for (const rid of known.routeIds) tripRouteIds.add(rid);
      const fromSt = findStationByName(known.from);
      const toSt = findStationByName(known.to);
      if (fromSt) {
        stationMap.set(fromSt.id, {
          id: fromSt.id,
          name: locData?.stations?.[fromSt.id] ?? getLocalizedStationName(fromSt, locale),
          lng: fromSt.lng,
          lat: fromSt.lat,
        });
      }
      if (toSt) {
        stationMap.set(toSt.id, {
          id: toSt.id,
          name: locData?.stations?.[toSt.id] ?? getLocalizedStationName(toSt, locale),
          lng: toSt.lng,
          lat: toSt.lat,
        });
      }
    } else if (leg.routeIds) {
      for (const rid of leg.routeIds) tripRouteIds.add(rid);
    }
  }

  // Classify nationwide simplified rail rings
  const allBgRings: [number, number][][] = [];
  const fgByColor = new Map<string, [number, number][][]>();
  const fgAllRings: [number, number][][] = [];
  const matchedRouteKeys = new Set<string>();

  for (const feature of routesFc.features) {
    const rings = extractFeatureRings(feature);
    if (rings.length === 0) continue;
    allBgRings.push(...rings);
    const rk = getRouteKey(feature.properties ?? {});
    if (rk && tripRouteIds.has(rk)) {
      matchedRouteKeys.add(rk);
      const color =
        typeof feature.properties?.color === 'string' && feature.properties.color
          ? feature.properties.color
          : '#c4623f';
      const bucket = fgByColor.get(color) ?? [];
      bucket.push(...rings);
      fgByColor.set(color, bucket);
      fgAllRings.push(...rings);
    }
  }

  const fallbackJapan: GeoBounds = { minLng: 129.0, minLat: 30.8, maxLng: 145.8, maxLat: 45.6 };
  const japanBounds = computePointsBounds(allBgRings) ?? fallbackJapan;
  const stationList = Array.from(stationMap.values());
  const stationCoords: [number, number][] = stationList.map((s) => [s.lng, s.lat]);
  const viewportBounds = computeCardViewportBounds(fgAllRings, stationCoords, japanBounds);

  // 1. Base Washi paper background
  ctx.fillStyle = '#faf9f5';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.strokeStyle = '#e4dfd4';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, CARD_WIDTH - 2, CARD_HEIGHT - 2);

  // Left terracotta accent stripe
  ctx.fillStyle = '#c4623f';
  ctx.fillRect(0, 0, 14, CARD_HEIGHT);

  // 2. Right Panel: simplified Japan rail network + highlighted itinerary
  const mapBox = { x: 676, y: 38, w: 486, h: 684, pad: 30 };
  ctx.save();
  drawRoundedRect(ctx, mapBox.x, mapBox.y, mapBox.w, mapBox.h, 24);
  ctx.fillStyle = '#f3efe6';
  ctx.fill();
  ctx.strokeStyle = '#ded8ca';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.clip();

  const project = createProjector(viewportBounds, mapBox);

  // Subtle lat/lon gridlines
  ctx.strokeStyle = '#e8e3d8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = Math.ceil(viewportBounds.minLng / 2) * 2; gx <= viewportBounds.maxLng; gx += 2) {
    const [px] = project([gx, viewportBounds.minLat]);
    ctx.moveTo(px, mapBox.y);
    ctx.lineTo(px, mapBox.y + mapBox.h);
  }
  for (let gy = Math.ceil(viewportBounds.minLat / 2) * 2; gy <= viewportBounds.maxLat; gy += 2) {
    const [, py] = project([viewportBounds.minLng, gy]);
    ctx.moveTo(mapBox.x, py);
    ctx.lineTo(mapBox.x + mapBox.w, py);
  }
  ctx.stroke();

  // Simplified nationwide rail silhouette
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#cbc5b8';
  ctx.lineWidth = 1.5;
  strokeRings(ctx, allBgRings, project);

  // Highlighted itinerary route halo + colored stroke
  if (fgAllRings.length > 0) {
    ctx.strokeStyle = 'rgba(196, 98, 63, 0.24)';
    ctx.lineWidth = 9;
    strokeRings(ctx, fgAllRings, project);
    for (const [color, rings] of fgByColor.entries()) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.8;
      strokeRings(ctx, rings, project);
    }
  }

  // Station dots + collision-avoided pill labels
  const placedBoxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
  ctx.font = `600 12px ${fonts.sans}`;
  for (const st of stationList) {
    const [cx, cy] = project([st.lng, st.lat]);
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#faf9f5';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#c4623f';
    ctx.stroke();
  }

  // Draw pill labels after dots so dots never obscure text
  for (const st of stationList) {
    const [cx, cy] = project([st.lng, st.lat]);
    const label = st.name;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 14;
    const pillH = 21;
    const offsets: [number, number][] = [
      [10, -pillH / 2],
      [-pillW - 10, -pillH / 2],
      [-pillW / 2, -pillH - 9],
      [-pillW / 2, 10],
    ];
    for (const [dx, dy] of offsets) {
      const px = cx + dx;
      const py = cy + dy;
      if (px < mapBox.x + 12 || px + pillW > mapBox.x + mapBox.w - 12) continue;
      if (py < mapBox.y + 48 || py + pillH > mapBox.y + mapBox.h - 46) continue;
      const collides = placedBoxes.some(
        (b) => !(px + pillW + 4 < b.x1 || px - 4 > b.x2 || py + pillH + 3 < b.y1 || py - 3 > b.y2)
      );
      if (!collides) {
        placedBoxes.push({ x1: px, y1: py, x2: px + pillW, y2: py + pillH });
        drawRoundedRect(ctx, px, py, pillW, pillH, 10);
        ctx.fillStyle = 'rgba(250, 249, 245, 0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(31, 30, 29, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#1f1e1d';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(label, px + 7, py + pillH / 2 + 0.5);
        break;
      }
    }
  }

  // Top-left eyebrow pill
  drawRoundedRect(ctx, mapBox.x + 18, mapBox.y + 18, 174, 28, 14);
  ctx.fillStyle = 'rgba(31, 30, 29, 0.82)';
  ctx.fill();
  ctx.fillStyle = '#faf9f5';
  ctx.font = `700 11px ${fonts.sans}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('JAPAN RAIL NETWORK', mapBox.x + 32, mapBox.y + 32.5);

  // Bottom-right legend pill
  const legendText = ex.exportExtra.cardMapLegend(matchedRouteKeys.size);
  ctx.font = `600 12px ${fonts.sans}`;
  const legendW = ctx.measureText(legendText).width + 34;
  const legendX = mapBox.x + mapBox.w - legendW - 18;
  const legendY = mapBox.y + mapBox.h - 46;
  drawRoundedRect(ctx, legendX, legendY, legendW, 28, 14);
  ctx.fillStyle = 'rgba(250, 249, 245, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#d8d2c7';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(legendX + 14, legendY + 14, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#c4623f';
  ctx.fill();
  ctx.fillStyle = '#3d3a35';
  ctx.fillText(legendText, legendX + 24, legendY + 14.5);

  ctx.restore();

  // 3. Left Panel editorial layout
  const leftX = 52;
  const leftW = 588;

  // Hanko seal + brand wordmark
  drawRoundedRect(ctx, leftX, 42, 36, 36, 8);
  ctx.fillStyle = '#c4623f';
  ctx.fill();
  ctx.fillStyle = '#faf9f5';
  ctx.font = `700 20px ${fonts.serif}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('旅', leftX + 18, 61);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#c4623f';
  ctx.font = `700 12px ${fonts.sans}`;
  ctx.fillText('TRAINJAPAN.ME', leftX + 48, 56);
  ctx.fillStyle = '#75716a';
  ctx.font = `600 13px ${fonts.serif}`;
  ctx.fillText('四季の旅', leftX + 48, 74);

  // Title (max 2 lines)
  ctx.fillStyle = '#1f1e1d';
  ctx.font = `700 30px ${fonts.serif}`;
  const titleLines = wrapTextLines(ctx, ex.exportExtra.docTitle, leftW, 2);
  let cursorY = 122;
  for (const line of titleLines) {
    ctx.fillText(line, leftX, cursorY);
    cursorY += 40;
  }

  // Meta chips row
  const startPd = trip.startDate ? parsePlainDate(trip.startDate) : null;
  const metaChips: string[] = [
    ex.exportExtra.summaryLine(trip.days, trip.adults, trip.children),
  ];
  if (startPd) {
    const iso = `${startPd.year}-${String(startPd.month).padStart(2, '0')}-${String(startPd.day).padStart(2, '0')}`;
    metaChips.push(`${ex.exportExtra.departureDate}: ${iso}`);
  }
  let chipX = leftX;
  const chipY = cursorY - 10;
  ctx.font = `500 13px ${fonts.sans}`;
  for (const chip of metaChips) {
    const cw = ctx.measureText(chip).width + 24;
    if (chipX + cw > leftX + leftW) break;
    drawRoundedRect(ctx, chipX, chipY, cw, 28, 14);
    ctx.fillStyle = '#efeae0';
    ctx.fill();
    ctx.fillStyle = '#4a4640';
    ctx.textBaseline = 'middle';
    ctx.fillText(chip, chipX + 12, chipY + 14.5);
    chipX += cw + 10;
  }
  ctx.textBaseline = 'alphabetic';

  // Recommended JR Pass card
  const bannerY = chipY + 46;
  const bannerH = 104;
  drawRoundedRect(ctx, leftX, bannerY, leftW, bannerH, 16);
  ctx.fillStyle = '#1f1e1d';
  ctx.fill();

  ctx.fillStyle = '#d8d2c7';
  ctx.font = `600 12px ${fonts.sans}`;
  ctx.fillText(ex.exportExtra.recommendedPlan, leftX + 20, bannerY + 28);

  const hasPass = best.windows.length > 0;
  const passLine = hasPass
    ? best.windows
        .map((w) => `${locData?.jrPasses?.[w.pass.id]?.name ?? w.pass.name} (D${w.start}-D${w.end})`)
        .join(' + ')
    : ex.tripExtra.noPassNeeded;

  ctx.fillStyle = '#faf9f5';
  ctx.font = `700 18px ${fonts.serif}`;
  ctx.fillText(truncateText(ctx, passLine, leftW - 40), leftX + 20, bannerY + 58);

  ctx.fillStyle = '#dfd9ce';
  ctx.font = `600 14px ${fonts.sans}`;
  const totalText = hasPass
    ? `${ex.exportExtra.estimatedTotal}: ${yen(best.total)}  (vs ${yen(comparison.baseline)})`
    : `${ex.exportExtra.estimatedTotal}: ${yen(comparison.baseline)}`;
  ctx.fillText(truncateText(ctx, totalText, leftW - 190), leftX + 20, bannerY + 84);

  if (hasPass && best.savings > 0) {
    const saveText = ex.tripExtra.savesMoney(yen(best.savings));
    ctx.font = `700 13px ${fonts.sans}`;
    const sw = ctx.measureText(saveText).width + 24;
    const sx = leftX + leftW - sw - 18;
    const sy = bannerY + 64;
    drawRoundedRect(ctx, sx, sy, sw, 28, 14);
    ctx.fillStyle = '#c4623f';
    ctx.fill();
    ctx.fillStyle = '#faf9f5';
    ctx.textBaseline = 'middle';
    ctx.fillText(saveText, sx + 12, sy + 14.5);
    ctx.textBaseline = 'alphabetic';
  }

  // Daily key rides summary
  let rowY = bannerY + bannerH + 34;
  ctx.fillStyle = '#1f1e1d';
  ctx.font = `700 15px ${fonts.serif}`;
  ctx.fillText(ex.exportExtra.cardDailySummaryTitle, leftX, rowY);
  rowY += 16;

  const dayRows: { day: number; dateLabel: string | null; text: string }[] = [];
  for (let d = 1; d <= trip.days; d++) {
    const dayLegs = trip.legs.filter((l) => l.day === d);
    if (dayLegs.length === 0) continue;
    const dd = trip.startDate ? addDaysToPlainDate(trip.startDate, d - 1) : null;
    const dateLabel = dd ? `${dd.month}/${dd.day}` : null;
    const summary = dayLegs
      .map((l) => {
        const locLeg = l.legId ? locData?.fareLegs?.[l.legId] : undefined;
        return locLeg ? `${locLeg.from} → ${locLeg.to}` : legTitle(l);
      })
      .join(' · ');
    dayRows.push({ day: d, dateLabel, text: summary });
  }

  const maxVisibleRows = Math.floor((684 - rowY) / 38);
  if (dayRows.length === 0) {
    ctx.fillStyle = '#75716a';
    ctx.font = `400 14px ${fonts.sans}`;
    ctx.fillText(ex.exportExtra.cardNoRides, leftX, rowY + 26);
  } else {
    const overflow = dayRows.length > maxVisibleRows;
    const showCount = overflow ? Math.max(1, maxVisibleRows - 1) : dayRows.length;
    for (let i = 0; i < showCount; i++) {
      const row = dayRows[i];
      drawRoundedRect(ctx, leftX, rowY + 6, leftW, 32, 10);
      ctx.fillStyle = i % 2 === 0 ? '#f4f0e7' : '#faf9f5';
      ctx.fill();

      drawRoundedRect(ctx, leftX + 6, rowY + 11, 38, 22, 8);
      ctx.fillStyle = '#c4623f';
      ctx.fill();
      ctx.fillStyle = '#faf9f5';
      ctx.font = `700 11.5px ${fonts.sans}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`D${row.day}`, leftX + 25, rowY + 22.5);

      ctx.textAlign = 'left';
      let textX = leftX + 54;
      if (row.dateLabel) {
        ctx.fillStyle = '#75716a';
        ctx.font = `500 12px ${fonts.sans}`;
        ctx.fillText(row.dateLabel, textX, rowY + 22.5);
        textX += ctx.measureText(row.dateLabel).width + 10;
      }

      ctx.fillStyle = '#2d2b27';
      ctx.font = `500 13.5px ${fonts.sans}`;
      const maxTxtW = leftX + leftW - textX - 12;
      ctx.fillText(truncateText(ctx, row.text, maxTxtW), textX, rowY + 22.5);
      ctx.textBaseline = 'alphabetic';
      rowY += 38;
    }
    if (overflow) {
      const remaining = dayRows.length - showCount;
      ctx.fillStyle = '#75716a';
      ctx.font = `500 12.5px ${fonts.sans}`;
      ctx.fillText(ex.exportExtra.cardMoreLegs(remaining), leftX + 10, rowY + 22);
    }
  }

  // Footer
  ctx.strokeStyle = '#dfd9ce';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX, 696);
  ctx.lineTo(leftX + leftW, 696);
  ctx.stroke();

  ctx.fillStyle = '#75716a';
  ctx.font = `600 12px ${fonts.sans}`;
  ctx.textAlign = 'left';
  ctx.fillText('https://trainjapan.me', leftX, 720);
  ctx.textAlign = 'right';
  ctx.font = `400 12px ${fonts.sans}`;
  ctx.fillText(ex.controlExtra.verifiedAt(FARES_VERIFIED_AT), leftX + leftW, 720);
  ctx.textAlign = 'left';

  return canvasToPngBlob(canvas);
}
