import { STATION_BY_ID, type RailStation } from '@/lib/stationsData';

export type ReachabilityBandId = '1h' | '2h' | '3h' | '4h' | '4h+' | 'unreachable';

export interface ReachabilityBand {
  id: ReachabilityBandId;
  label: string;
  shortLabel: string;
  maxMinutes: number;
  color: string;
  textColor: string;
}

export const REACHABILITY_BANDS: ReachabilityBand[] = [
  { id: '1h', label: '1 小时内', shortLabel: '≤1h', maxMinutes: 60, color: '#059669', textColor: '#065f46' },
  { id: '2h', label: '1 – 2 小时', shortLabel: '1–2h', maxMinutes: 120, color: '#0d9488', textColor: '#115e59' },
  { id: '3h', label: '2 – 3 小时', shortLabel: '2–3h', maxMinutes: 180, color: '#d97706', textColor: '#92400e' },
  { id: '4h', label: '3 – 4 小时', shortLabel: '3–4h', maxMinutes: 240, color: '#c4623f', textColor: '#9a3412' },
  { id: '4h+', label: '4 小时以上', shortLabel: '4h+', maxMinutes: Infinity, color: '#6366f1', textColor: '#3730a3' },
  { id: 'unreachable', label: '无跨海铁路直连', shortLabel: '无直连', maxMinutes: Infinity, color: '#9ca3af', textColor: '#4b5563' },
];

export const BAND_COLOR_BY_ID: Record<ReachabilityBandId, string> = Object.fromEntries(
  REACHABILITY_BANDS.map((b) => [b.id, b.color])
) as Record<ReachabilityBandId, string>;

export interface ReachableHub {
  id: string;
  name: string;
  subtitle: string;
  stationIds: string[];
}

/**
 * 12 representative regional gateway cities across Japan (ordered geographically North -> South)
 * using city names rather than railway-only station jargon (e.g. 福冈 -> 博多站, 大阪 -> 大阪/新大阪站).
 */
export const REACHABLE_HUBS: ReachableHub[] = [
  { id: 'sapporo', name: '札幌', subtitle: '北海道中心 · 札幌站', stationIds: ['sapporo'] },
  { id: 'aomori', name: '青森', subtitle: '北东北·青函门户（青森 / 新青森站）', stationIds: ['aomori', 'shin-aomori'] },
  { id: 'sendai', name: '仙台', subtitle: '南东北中心 · 东北新干线枢纽', stationIds: ['sendai'] },
  { id: 'tokyo', name: '东京', subtitle: '首都圈总门户 · 东京站', stationIds: ['tokyo'] },
  { id: 'kanazawa', name: '金泽', subtitle: '北陆中心 · 北陆新干线枢纽', stationIds: ['kanazawa'] },
  { id: 'nagoya', name: '名古屋', subtitle: '东海·中部核心 · 名古屋站', stationIds: ['nagoya'] },
  { id: 'kyoto', name: '京都', subtitle: '近畿古都 · 东海道/山阴门户', stationIds: ['kyoto'] },
  { id: 'osaka', name: '大阪', subtitle: '关西中心（大阪 / 新大阪站）', stationIds: ['osaka', 'shin-osaka'] },
  { id: 'hiroshima', name: '广岛', subtitle: '中国地区核心 · 山阳新干线枢纽', stationIds: ['hiroshima'] },
  { id: 'takamatsu', name: '高松', subtitle: '四国门户 · 濑户大桥联络枢纽', stationIds: ['takamatsu'] },
  { id: 'hakata', name: '福冈', subtitle: '九州总门户 · 福冈市（博多站）', stationIds: ['hakata'] },
  { id: 'kagoshima-chuo', name: '鹿儿岛', subtitle: '南九州核心 · 鹿儿岛中央站', stationIds: ['kagoshima-chuo', 'kagoshima'] },
];

export interface StationReachability {
  station: RailStation;
  minutes: number | null;
  bandId: ReachabilityBandId;
  bandColor: string;
}

export interface AttractionReachability {
  minutes: number | null;
  bandId: ReachabilityBandId;
  nearestStationName: string;
}

export function resolveReachabilityOrigin(
  originId: string
): { id: string; name: string; subtitle: string; stationIds: string[] } | null {
  const hub = REACHABLE_HUBS.find(
    (h) => h.id === originId || h.stationIds.includes(originId)
  );
  if (hub) return hub;
  const st = STATION_BY_ID[originId];
  if (!st) return null;
  return {
    id: st.id,
    name: st.name,
    subtitle: `${st.name}站（${st.ja}）`,
    stationIds: [st.id],
  };
}

export function getBandForMinutes(minutes: number | null): ReachabilityBandId {
  if (minutes == null || !Number.isFinite(minutes)) return 'unreachable';
  if (minutes <= 60) return '1h';
  if (minutes <= 120) return '2h';
  if (minutes <= 180) return '3h';
  if (minutes <= 240) return '4h';
  return '4h+';
}

export function formatDurationCompact(minutes: number | null): string {
  if (minutes == null || !Number.isFinite(minutes)) return '无直连';
  if (minutes === 0) return '出发站';
  if (minutes < 60) return `${minutes}分`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

export function formatDurationChinese(minutes: number | null): string {
  if (minutes == null || !Number.isFinite(minutes)) return '无跨海铁路直连';
  if (minutes === 0) return '当前出发枢纽';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `约 ${m} 分钟`;
  if (m === 0) return `约 ${h} 小时`;
  return `约 ${h} 小时 ${m} 分`;
}
