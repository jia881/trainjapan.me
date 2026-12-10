import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { splitLandmarkName } from '@/lib/landmarks';
import type { RailStation } from '@/lib/stationsData';
import { getCachedLocalizedData } from '@/hooks/useLocalizedData';
import type { Locale } from './types';

/** Resolves a route's localized display name for any of the 5 supported locales. */
export function getLocalizedRouteName(routeId: string, locale: Locale, fallback?: string): string {
  const entry = ROUTE_TRANSLATIONS[routeId];
  if (!entry) return fallback ?? routeId;
  switch (locale) {
    case 'zh-CN':
      return entry.zh;
    case 'zh-TW':
      return entry.zhHant ?? entry.zh;
    case 'ja':
      return entry.ja;
    case 'ko':
      return entry.ko ?? entry.en;
    case 'en':
      return entry.en;
  }
}

/** Resolves a station's primary display name for the active locale. */
export function getLocalizedStationName(station: Pick<RailStation, 'id' | 'name' | 'ja'>, locale: Locale): string {
  if (locale !== 'zh-CN') {
    const cached = getCachedLocalizedData(locale)?.stations?.[station.id];
    if (cached) return cached;
  }
  if (locale === 'ja') return station.ja;
  if (locale === 'en' || locale === 'ko') {
    return station.id
      .split('-')
      .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
      .join(' ');
  }
  return station.name;
}

/** Resolves an attraction's primary and secondary title from `"中文名 (English Name)"`. */
export function getLocalizedAttractionName(rawName: string, locale: Locale): { title: string; subtitle: string | null } {
  const { title, subtitle } = splitLandmarkName(rawName);
  if (locale === 'en' && subtitle) {
    return { title: subtitle, subtitle: title };
  }
  return { title, subtitle };
}

/** Formats duration in minutes for the active locale. */
export function formatDurationLocalized(minutes: number, locale: Locale): string {
  const rounded = Math.max(1, Math.round(minutes));
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (locale === 'en') {
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} hr`;
    return `${h} hr ${m} min`;
  }
  if (locale === 'ja') {
    if (h === 0) return `${m}分`;
    if (m === 0) return `${h}時間`;
    return `${h}時間${m}分`;
  }
  if (locale === 'ko') {
    if (h === 0) return `${m}분`;
    if (m === 0) return `${h}시간`;
    return `${h}시간 ${m}분`;
  }
  const hourUnit = locale === 'zh-TW' ? '小時' : '小时';
  if (h === 0) return `${m}分钟`.replace('钟', locale === 'zh-TW' ? '鐘' : '钟');
  if (m === 0) return `${h}${hourUnit}`;
  return `${h}${hourUnit}${m}分`;
}

/** Formats day-of-year (1..365) as a localized month-day string. */
export function formatDoyLocalized(doy: number, locale: Locale): string {
  const date = new Date(2026, 0, Math.floor(doy));
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (locale === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[month - 1]} ${day}`;
  }
  if (locale === 'ko') {
    return `${month}월 ${day}일`;
  }
  return `${month}月${day}日`;
}
