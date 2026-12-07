import type { Season } from '@/hooks/useMapState';

export type RailCategory =
  | 'all'
  | 'shinkansen'
  | 'scenic_sleeper'
  | 'limited_express'
  | 'private_urban';

export type RouteCategoryTag = Exclude<RailCategory, 'all'>;

/**
 * Location-agnostic ISO YYYY-MM-DD calendar utilities (avoids browser UTC/local midnight shifts).
 */
export interface PlainDate {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parsePlainDate(iso: string | undefined | null): PlainDate | null {
  if (!iso) return null;
  const m = ISO_DATE_RE.exec(iso.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

export function formatPlainDateISO(pd: PlainDate): string {
  const mm = String(pd.month).padStart(2, '0');
  const dd = String(pd.day).padStart(2, '0');
  return `${pd.year}-${mm}-${dd}`;
}

export function addDaysToPlainDate(iso: string, offsetDays: number): PlainDate | null {
  const pd = parsePlainDate(iso);
  if (!pd) return null;
  const utc = Date.UTC(pd.year, pd.month - 1, pd.day + offsetDays);
  const dt = new Date(utc);
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

export function formatPlainDateCn(pd: PlainDate): string {
  const dow = new Date(Date.UTC(pd.year, pd.month - 1, pd.day)).getUTCDay();
  return `${pd.month}/${pd.day} ${WEEKDAYS_ZH[dow]}`;
}

export function plainDateToDoy(pd: PlainDate): number {
  const start = Date.UTC(pd.year, 0, 0);
  const current = Date.UTC(pd.year, pd.month - 1, pd.day);
  return Math.round((current - start) / 86_400_000);
}

export function seasonFromMonth(month: number): Season {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

export function formatClockHm(minuteOfDay: number): string {
  const norm = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getTokyoNowMinutes(): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tokyo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const getNum = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    return getNum('hour') * 60 + getNum('minute') + getNum('second') / 60;
  } catch {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  }
}
