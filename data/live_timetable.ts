import {
  getRouteKey,
  type RouteCollection,
  type Season,
} from '@/hooks/useMapState';
import {
  isRouteOperatingInSeason,
  matchesRailCategory,
  type RailCategory,
} from '@/data/rail_calendar';
import { STATION_BY_ID } from '@/lib/stationsData';

export type SimulatedTrainKind = 'shinkansen' | 'sleeper' | 'scenic' | 'express';

export interface SimulatedTrainService {
  id: string;
  routeId: string;
  trainName: string;
  directionLabel: string;
  originStationId: string;
  destStationId: string;
  durationMin: number;
  kind: SimulatedTrainKind;
  color: string;
  scheduleNote: string;
  /** Exact daily departure times (minutes from 00:00 JST) */
  departures?: readonly number[];
  /** Regular headway window (minutes from 00:00 JST) */
  window?: {
    startMin: number;
    endMin: number;
    headwayMin: number;
  };
}

const hm = (h: number, m: number) => h * 60 + m;

/**
 * Representative scheduled train flows derived from verified JR & private
 * railway public timetables (first/last departures, typical intervals,
 * and overnight sleeper timings). Positions are interpolated strictly along
 * official MLIT track geometries and presented as schedule-based simulations.
 */
export const SIMULATED_TRAIN_SERVICES: SimulatedTrainService[] = [
  // ---- Overnight Sleepers (Exact JR Central / West / East schedules) ----
  {
    id: 'sunrise-seto-down',
    routeId: 'sunrise-seto',
    trainName: 'Sunrise 濑户 (下行)',
    directionLabel: '东京 → 高松',
    originStationId: 'tokyo',
    destStationId: 'takamatsu',
    durationMin: 577, // 21:50 -> 07:27+1
    kind: 'sleeper',
    color: '#7e22ce',
    departures: [hm(21, 50)],
    scheduleNote: '每日定期夜行 · 东京 21:50 发 → 冈山解挂 → 高松 07:27 着（模拟估算）',
  },
  {
    id: 'sunrise-seto-up',
    routeId: 'sunrise-seto',
    trainName: 'Sunrise 濑户 (上行)',
    directionLabel: '高松 → 东京',
    originStationId: 'takamatsu',
    destStationId: 'tokyo',
    durationMin: 582, // 21:26 -> 07:08+1
    kind: 'sleeper',
    color: '#7e22ce',
    departures: [hm(21, 26)],
    scheduleNote: '每日定期夜行 · 高松 21:26 发 → 冈山连结 → 东京 07:08 着（模拟估算）',
  },
  {
    id: 'sunrise-izumo-down',
    routeId: 'sunrise-izumo',
    trainName: 'Sunrise 出云 (下行)',
    directionLabel: '东京 → 出云市',
    originStationId: 'tokyo',
    destStationId: 'izumoshi',
    durationMin: 730, // 21:50 -> 10:00+1
    kind: 'sleeper',
    color: '#9333ea',
    departures: [hm(21, 50)],
    scheduleNote: '每日定期夜行 · 东京 21:50 发 → 冈山后北上伯备线 → 出云市 10:00 着（模拟估算）',
  },
  {
    id: 'sunrise-izumo-up',
    routeId: 'sunrise-izumo',
    trainName: 'Sunrise 出云 (上行)',
    directionLabel: '出云市 → 东京',
    originStationId: 'izumoshi',
    destStationId: 'tokyo',
    durationMin: 731, // 18:57 -> 07:08+1
    kind: 'sleeper',
    color: '#9333ea',
    departures: [hm(18, 57)],
    scheduleNote: '每日定期夜行 · 出云市 18:57 发 → 冈山连结 → 东京 07:08 着（模拟估算）',
  },

  // ---- Trunk Shinkansen Corridors ----
  {
    id: 'tokaido-nozomi-down',
    routeId: 'tokaido-shinkansen',
    trainName: '希望号 Nozomi (下行)',
    directionLabel: '东京 → 新大阪',
    originStationId: 'tokyo',
    destStationId: 'shin-osaka',
    durationMin: 147,
    kind: 'shinkansen',
    color: '#0284c7',
    window: { startMin: hm(6, 0), endMin: hm(21, 24), headwayMin: 20 },
    scheduleNote: '依 06:00–21:24 代表发班频次（每 20 分抽取代表班次模拟，约 2h27m）',
  },
  {
    id: 'tokaido-nozomi-up',
    routeId: 'tokaido-shinkansen',
    trainName: '希望号 Nozomi (上行)',
    directionLabel: '新大阪 → 东京',
    originStationId: 'shin-osaka',
    destStationId: 'tokyo',
    durationMin: 147,
    kind: 'shinkansen',
    color: '#0284c7',
    window: { startMin: hm(6, 0), endMin: hm(21, 24), headwayMin: 20 },
    scheduleNote: '依 06:00–21:24 代表发班频次（每 20 分抽取代表班次模拟，约 2h27m）',
  },
  {
    id: 'sanyo-down',
    routeId: 'sanyo-shinkansen',
    trainName: '山阳新干线 (下行)',
    directionLabel: '新大阪 → 博多',
    originStationId: 'shin-osaka',
    destStationId: 'hakata',
    durationMin: 150,
    kind: 'shinkansen',
    color: '#0369a1',
    window: { startMin: hm(6, 0), endMin: hm(21, 15), headwayMin: 30 },
    scheduleNote: '依 06:00–21:15 代表发班频次（每 30 分模拟班次，约 2h30m）',
  },
  {
    id: 'sanyo-up',
    routeId: 'sanyo-shinkansen',
    trainName: '山阳新干线 (上行)',
    directionLabel: '博多 → 新大阪',
    originStationId: 'hakata',
    destStationId: 'shin-osaka',
    durationMin: 150,
    kind: 'shinkansen',
    color: '#0369a1',
    window: { startMin: hm(6, 0), endMin: hm(21, 15), headwayMin: 30 },
    scheduleNote: '依 06:00–21:15 代表发班频次（每 30 分模拟班次，约 2h30m）',
  },
  {
    id: 'tohoku-hayabusa-down',
    routeId: 'tohoku-shinkansen',
    trainName: '隼号 Hayabusa (下行)',
    directionLabel: '东京 → 新青森',
    originStationId: 'tokyo',
    destStationId: 'shin-aomori',
    durationMin: 185,
    kind: 'shinkansen',
    color: '#059669',
    window: { startMin: hm(6, 32), endMin: hm(20, 32), headwayMin: 45 },
    scheduleNote: '依东京 06:32–20:32 代表排点估算（全车指定席，约 3h05m）',
  },
  {
    id: 'tohoku-hayabusa-up',
    routeId: 'tohoku-shinkansen',
    trainName: '隼号 Hayabusa (上行)',
    directionLabel: '新青森 → 东京',
    originStationId: 'shin-aomori',
    destStationId: 'tokyo',
    durationMin: 185,
    kind: 'shinkansen',
    color: '#059669',
    window: { startMin: hm(6, 17), endMin: hm(20, 17), headwayMin: 45 },
    scheduleNote: '依新青森 06:17–20:17 代表排点估算（约 3h05m）',
  },
  {
    id: 'hokkaido-hayabusa-down',
    routeId: 'hokkaido-shinkansen',
    trainName: '北海道新干线 隼号',
    directionLabel: '新青森 → 新函馆北斗',
    originStationId: 'shin-aomori',
    destStationId: 'shin-hakodate-hokuto',
    durationMin: 58,
    kind: 'shinkansen',
    color: '#10b981',
    window: { startMin: hm(6, 35), endMin: hm(21, 35), headwayMin: 60 },
    scheduleNote: '依青函隧道约每小时 1 班排点估算（单程约 58 分）',
  },
  {
    id: 'hokkaido-hayabusa-up',
    routeId: 'hokkaido-shinkansen',
    trainName: '北海道新干线 隼号',
    directionLabel: '新函馆北斗 → 新青森',
    originStationId: 'shin-hakodate-hokuto',
    destStationId: 'shin-aomori',
    durationMin: 58,
    kind: 'shinkansen',
    color: '#10b981',
    window: { startMin: hm(6, 39), endMin: hm(21, 39), headwayMin: 60 },
    scheduleNote: '依新函馆北斗约每小时 1 班排点估算（单程约 58 分）',
  },
  {
    id: 'hokuriku-kagayaki-down',
    routeId: 'hokuriku-shinkansen',
    trainName: '光辉号 Kagayaki (下行)',
    directionLabel: '东京 → 敦贺',
    originStationId: 'tokyo',
    destStationId: 'tsuruga',
    durationMin: 195,
    kind: 'shinkansen',
    color: '#2563eb',
    window: { startMin: hm(6, 16), endMin: hm(20, 16), headwayMin: 60 },
    scheduleNote: '依东京 06:16 首班起每小时排点估算（全程约 3h15m）',
  },
  {
    id: 'hokuriku-kagayaki-up',
    routeId: 'hokuriku-shinkansen',
    trainName: '光辉号 Kagayaki (上行)',
    directionLabel: '敦贺 → 东京',
    originStationId: 'tsuruga',
    destStationId: 'tokyo',
    durationMin: 195,
    kind: 'shinkansen',
    color: '#2563eb',
    window: { startMin: hm(6, 11), endMin: hm(20, 11), headwayMin: 60 },
    scheduleNote: '依敦贺首班起每小时排点估算（全程约 3h15m）',
  },
  {
    id: 'kyushu-sakura-down',
    routeId: 'kyushu-shinkansen',
    trainName: '樱花号 Sakura (下行)',
    directionLabel: '博多 → 鹿儿岛中央',
    originStationId: 'hakata',
    destStationId: 'kagoshima-chuo',
    durationMin: 85,
    kind: 'shinkansen',
    color: '#dc2626',
    window: { startMin: hm(6, 10), endMin: hm(21, 55), headwayMin: 45 },
    scheduleNote: '依博多–鹿儿岛中央每 45 分代表排点估算（约 1h25m）',
  },
  {
    id: 'kyushu-sakura-up',
    routeId: 'kyushu-shinkansen',
    trainName: '樱花号 Sakura (上行)',
    directionLabel: '鹿儿岛中央 → 博多',
    originStationId: 'kagoshima-chuo',
    destStationId: 'hakata',
    durationMin: 85,
    kind: 'shinkansen',
    color: '#dc2626',
    window: { startMin: hm(6, 15), endMin: hm(21, 45), headwayMin: 45 },
    scheduleNote: '依鹿儿岛中央–博多每 45 分代表排点估算（约 1h25m）',
  },
  {
    id: 'joetsu-toki-down',
    routeId: 'joetsu-shinkansen',
    trainName: '朱鹭号 Toki',
    directionLabel: '东京 → 新潟',
    originStationId: 'tokyo',
    destStationId: 'niigata',
    durationMin: 105,
    kind: 'shinkansen',
    color: '#ec4899',
    window: { startMin: hm(6, 12), endMin: hm(21, 12), headwayMin: 60 },
    scheduleNote: '依东京 06:12 起约每小时排点估算（约 1h45m）',
  },

  // ---- Representative Sightseeing & Airport / Regional Express ----
  {
    id: 'sl-fuyu-down',
    routeId: 'sl-fuyu-shitsugen',
    trainName: 'SL 冬之湿原号 (下行)',
    directionLabel: '钏路 → 标茶',
    originStationId: 'kushiro',
    destStationId: 'shibecha',
    durationMin: 90, // 11:05 -> 12:35
    kind: 'scenic',
    color: '#1f2937',
    departures: [hm(11, 5)],
    scheduleNote: '冬季 1–3 月特定日 · 钏路 11:05 发 → 标茶 12:35 着',
  },
  {
    id: 'sl-fuyu-up',
    routeId: 'sl-fuyu-shitsugen',
    trainName: 'SL 冬之湿原号 (上行)',
    directionLabel: '标茶 → 钏路',
    originStationId: 'shibecha',
    destStationId: 'kushiro',
    durationMin: 102, // 14:00 -> 15:42
    kind: 'scenic',
    color: '#1f2937',
    departures: [hm(14, 0)],
    scheduleNote: '冬季 1–3 月特定日 · 标茶 14:00 发 → 钏路 15:42 着',
  },
  {
    id: 'sennen-down',
    routeId: 'sennen-monogatari',
    trainName: '四国正中千年物语',
    directionLabel: '多度津 → 大步危',
    originStationId: 'tadotsu',
    destStationId: 'oboke',
    durationMin: 150, // 10:18 -> 12:48
    kind: 'scenic',
    color: '#15803d',
    departures: [hm(10, 18)],
    scheduleNote: '周末假日为主 · 多度津 10:18 发 → 琴平 10:48 → 大步危 12:48 着',
  },
  {
    id: 'sennen-up',
    routeId: 'sennen-monogatari',
    trainName: '四国正中千年物语',
    directionLabel: '大步危 → 多度津',
    originStationId: 'oboke',
    destStationId: 'tadotsu',
    durationMin: 130, // 14:21 -> 16:31 approx Tadotsu/Kotohira
    kind: 'scenic',
    color: '#15803d',
    departures: [hm(14, 21)],
    scheduleNote: '周末假日为主 · 大步危 14:21 发返程多度津',
  },
  {
    id: 'yufuin-no-mori-yufuin',
    routeId: 'yufuin-no-mori',
    trainName: '由布院之森 1/5号',
    directionLabel: '博多 → 由布院',
    originStationId: 'hakata',
    destStationId: 'yufuin',
    durationMin: 135, // 1号 09:17 -> 11:31 (134m), 5号 14:38 -> 16:54 (136m)
    kind: 'scenic',
    color: '#047857',
    departures: [hm(9, 17), hm(14, 38)],
    scheduleNote: '每日 1/5 号（09:17 / 14:38 博多发 → 约 2h15m 抵由布院）实表估算',
  },
  {
    id: 'yufuin-no-mori-oita',
    routeId: 'yufuin-no-mori',
    trainName: '由布院之森 3号',
    directionLabel: '博多 → 由布院 · 大分',
    originStationId: 'hakata',
    destStationId: 'oita',
    durationMin: 189, // 3号 10:11 -> 12:32 由布院 -> 13:20 大分
    kind: 'scenic',
    color: '#047857',
    departures: [hm(10, 11)],
    scheduleNote: '每日 3 号延长班次（10:11 博多发 → 12:32 由布院 → 13:20 大分）实表估算',
  },
  {
    id: 'resort-shirakami-down',
    routeId: 'resort-shirakami',
    trainName: '白神度假号 1号',
    directionLabel: '秋田 → 青森',
    originStationId: 'akita',
    destStationId: 'aomori',
    durationMin: 309, // 08:20 -> 13:29
    kind: 'scenic',
    color: '#0f766e',
    departures: [hm(8, 20), hm(10, 50)],
    scheduleNote: '依五能线周末/旺季代表时刻（08:20 / 10:50 秋田发）估算',
  },
  {
    id: 'sagano-down',
    routeId: 'sagano-romantic',
    trainName: '嵯峨野小火车',
    directionLabel: '小火车嵯峨 → 小火车龟冈',
    originStationId: 'torokko-saga',
    destStationId: 'torokko-kameoka',
    durationMin: 25,
    kind: 'scenic',
    color: '#b45309',
    window: { startMin: hm(9, 2), endMin: hm(16, 2), headwayMin: 60 },
    scheduleNote: '3–12 月营业日 09:02–16:02 每小时 :02 发（单程 25 分）',
  },
  {
    id: 'nex-down',
    routeId: 'narita-express',
    trainName: "成田特快 N'EX",
    directionLabel: '成田机场 → 东京/新宿',
    originStationId: 'narita-airport',
    destStationId: 'shinjuku',
    durationMin: 75,
    kind: 'express',
    color: '#e11d48',
    window: { startMin: hm(7, 45), endMin: hm(21, 45), headwayMin: 45 },
    scheduleNote: '依日间 07:45–21:45 代表班次模拟',
  },
  {
    id: 'haruka-down',
    routeId: 'haruka-express',
    trainName: '关空特快 Haruka',
    directionLabel: '关西机场 → 京都',
    originStationId: 'kansai-airport',
    destStationId: 'kyoto',
    durationMin: 80,
    kind: 'express',
    color: '#0284c7',
    window: { startMin: hm(6, 30), endMin: hm(22, 0), headwayMin: 40 },
    scheduleNote: '依日间 06:30–22:00 代表班次模拟（单程约 80 分）',
  },
  {
    id: 'hokuto-down',
    routeId: 'hokuto',
    trainName: '特急 北斗号',
    directionLabel: '函馆 → 札幌',
    originStationId: 'hakodate',
    destStationId: 'sapporo',
    durationMin: 225,
    kind: 'express',
    color: '#0891b2',
    window: { startMin: hm(6, 5), endMin: hm(19, 30), headwayMin: 90 },
    scheduleNote: '依函馆–札幌日间特急频次估算（单程约 3h45m）',
  },
  {
    id: 'nichirin-down',
    routeId: 'nichirin',
    trainName: '特急 日轮号 Nichirin',
    directionLabel: '大分 → 宫崎机场',
    originStationId: 'oita',
    destStationId: 'miyazaki-airport',
    durationMin: 200,
    kind: 'express',
    color: '#0e7c86',
    window: { startMin: hm(6, 40), endMin: hm(19, 40), headwayMin: 90 },
    scheduleNote: '依大分–宫崎机场日间 787 系排点估算（单程约 3h20m）',
  },
  {
    id: 'kirishima-down',
    routeId: 'kirishima',
    trainName: '特急 雾岛号 Kirishima',
    directionLabel: '宫崎 → 鹿儿岛中央',
    originStationId: 'miyazaki',
    destStationId: 'kagoshima-chuo',
    durationMin: 130,
    kind: 'express',
    color: '#843179',
    window: { startMin: hm(6, 50), endMin: hm(20, 20), headwayMin: 95 },
    scheduleNote: '依宫崎–鹿儿岛中央日间 9 往复排点估算（单程约 2h10m）',
  },
  {
    id: 'ozora-down',
    routeId: 'ozora',
    trainName: '特急 大空号 Ozora',
    directionLabel: '札幌 → 钏路',
    originStationId: 'sapporo',
    destStationId: 'kushiro',
    durationMin: 240,
    kind: 'express',
    color: '#5b4bc4',
    window: { startMin: hm(6, 48), endMin: hm(18, 48), headwayMin: 140 },
    scheduleNote: '依札幌–钏路 6 往复排点估算（全车指定席，单程约 4h00m）',
  },
  {
    id: 'nanpu-down',
    routeId: 'nanpu',
    trainName: '特急 南风号 Nanpu',
    directionLabel: '冈山 → 高知',
    originStationId: 'okayama',
    destStationId: 'kochi',
    durationMin: 152,
    kind: 'express',
    color: '#d9480f',
    window: { startMin: hm(7, 5), endMin: hm(21, 5), headwayMin: 60 },
    scheduleNote: '依冈山–高知日间每小时 1 班代表排点估算（经濑户大桥，约 2h32m）',
  },
  {
    id: 'yakumo-down',
    routeId: 'yakumo',
    trainName: '特急 八云号 Yakumo',
    directionLabel: '冈山 → 出云市',
    originStationId: 'okayama',
    destStationId: 'izumoshi',
    durationMin: 190,
    kind: 'express',
    color: '#9c5221',
    window: { startMin: hm(7, 5), endMin: hm(21, 5), headwayMin: 60 },
    scheduleNote: '依冈山–出云市 273 系每小时 1 班估算（单程约 3h10m）',
  },
  {
    id: 'midori-down',
    routeId: 'midori',
    trainName: '特急 绿号 Midori',
    directionLabel: '博多 → 佐世保',
    originStationId: 'hakata',
    destStationId: 'sasebo',
    durationMin: 110,
    kind: 'express',
    color: '#1f8a4c',
    window: { startMin: hm(7, 30), endMin: hm(22, 30), headwayMin: 60 },
    scheduleNote: '依博多–佐世保每小时 1 班代表排点估算（约 1h50m）',
  },
];

export interface StitchedTrack {
  routeId: string;
  coords: [number, number][];
  cumKm: number[];
  totalKm: number;
}

function approxKmPt(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const kx = Math.cos(((a[1] + b[1]) * 0.5) * rad) * 111.32;
  const ky = 111.32;
  return Math.hypot((b[0] - a[0]) * kx, (b[1] - a[1]) * ky);
}

function closestDistanceSq(pt: [number, number], endpoints: [number, number]): number {
  const d = approxKmPt(pt, endpoints);
  return d * d;
}

/**
 * Stitches multi-segment or split-corridor LineStrings in `routes.json`
 * into a single ordered centerline per canonical `routeId`.
 */
export function buildRouteTracks(routes: RouteCollection): Map<string, StitchedTrack> {
  const grouped = new Map<string, [number, number][][]>();

  for (const feature of routes.features) {
    const key = getRouteKey(feature.properties ?? {});
    if (!key) continue;
    const lines: [number, number][][] =
      feature.geometry.type === 'LineString'
        ? [feature.geometry.coordinates as [number, number][]]
        : feature.geometry.type === 'MultiLineString'
          ? (feature.geometry.coordinates as [number, number][][])
          : [];
    if (lines.length === 0) continue;
    const list = grouped.get(key) ?? [];
    for (const coords of lines) {
      if (coords.length >= 2) list.push(coords);
    }
    if (list.length > 0) grouped.set(key, list);
  }

  // Reference orientation using the primary downward service origin station when available
  const preferredOriginByRoute = new Map<string, [number, number]>();
  for (const svc of SIMULATED_TRAIN_SERVICES) {
    if (preferredOriginByRoute.has(svc.routeId)) continue;
    const st = STATION_BY_ID[svc.originStationId];
    if (st) preferredOriginByRoute.set(svc.routeId, [st.lng, st.lat]);
  }

  const neededRoutes = new Set(SIMULATED_TRAIN_SERVICES.map((s) => s.routeId));
  const out = new Map<string, StitchedTrack>();

  for (const routeId of neededRoutes) {
    const rawSegs = grouped.get(routeId);
    if (!rawSegs || rawSegs.length === 0) continue;

    // Work on shallow clones; stitch endpoints greedily from origin anchor
    const remaining = rawSegs.map((seg) => seg.slice());
    const originAnchor = preferredOriginByRoute.get(routeId);

    // Find segment closest to originAnchor at either end
    let startIdx = 0;
    let flipStart = false;
    if (originAnchor) {
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const dStart = closestDistanceSq(originAnchor, remaining[i][0]);
        const dEnd = closestDistanceSq(originAnchor, remaining[i][remaining[i].length - 1]);
        if (dStart < bestDist) {
          bestDist = dStart;
          startIdx = i;
          flipStart = false;
        }
        if (dEnd < bestDist) {
          bestDist = dEnd;
          startIdx = i;
          flipStart = true;
        }
      }
    }

    const first = remaining.splice(startIdx, 1)[0];
    if (flipStart) first.reverse();
    const merged: [number, number][] = [...first];

    while (remaining.length > 0) {
      const tip = merged[merged.length - 1];
      let bestIdx = 0;
      let bestDist = Infinity;
      let shouldFlip = false;
      for (let i = 0; i < remaining.length; i++) {
        const seg = remaining[i];
        const d0 = approxKmPt(tip, seg[0]);
        const d1 = approxKmPt(tip, seg[seg.length - 1]);
        if (d0 < bestDist) {
          bestDist = d0;
          bestIdx = i;
          shouldFlip = false;
        }
        if (d1 < bestDist) {
          bestDist = d1;
          bestIdx = i;
          shouldFlip = true;
        }
      }
      const next = remaining.splice(bestIdx, 1)[0];
      if (shouldFlip) next.reverse();
      // Skip redundant near-identical junction vertex
      const offset = bestDist < 0.05 ? 1 : 0;
      for (let i = offset; i < next.length; i++) merged.push(next[i]);
    }

    const cumKm: number[] = [0];
    let total = 0;
    for (let i = 1; i < merged.length; i++) {
      total += approxKmPt(merged[i - 1], merged[i]);
      cumKm.push(total);
    }

    out.set(routeId, { routeId, coords: merged, cumKm, totalKm: total });
  }

  return out;
}

function sampleTrack(track: StitchedTrack, fraction: number): { coord: [number, number]; bearingDeg: number } {
  const f = Math.max(0, Math.min(1, fraction));
  const targetKm = f * track.totalKm;
  const { cumKm, coords } = track;
  let lo = 0;
  let hi = cumKm.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cumKm[mid] <= targetKm) lo = mid;
    else hi = mid;
  }
  const segLen = cumKm[hi] - cumKm[lo];
  const t = segLen > 1e-6 ? (targetKm - cumKm[lo]) / segLen : 0;
  const a = coords[lo];
  const b = coords[hi];
  const lng = a[0] + (b[0] - a[0]) * t;
  const lat = a[1] + (b[1] - a[1]) * t;
  const dx = (b[0] - a[0]) * Math.cos(((a[1] + b[1]) * 0.5 * Math.PI) / 180);
  const dy = b[1] - a[1];
  const bearingDeg = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
  return { coord: [lng, lat], bearingDeg };
}

function formatHm(minuteOfDay: number): string {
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

function getServiceDepartures(svc: SimulatedTrainService): number[] {
  if (svc.departures) return [...svc.departures];
  if (!svc.window) return [];
  const list: number[] = [];
  for (let t = svc.window.startMin; t <= svc.window.endMin; t += svc.window.headwayMin) {
    list.push(t);
  }
  return list;
}

export interface ActiveTrainInstance {
  instanceId: string;
  serviceId: string;
  routeId: string;
  trainName: string;
  directionLabel: string;
  kind: SimulatedTrainKind;
  color: string;
  coord: [number, number];
  bearingDeg: number;
  fraction: number;
  progressPct: number;
  depLabel: string;
  arrLabel: string;
  scheduleNote: string;
}

function nearestTrackFraction(track: StitchedTrack, lng: number, lat: number): number {
  const { coords, cumKm, totalKm } = track;
  if (totalKm <= 1e-6 || coords.length < 2) return 0;
  const kx = Math.cos((lat * Math.PI) / 180) * 111.32;
  let bestDistSq = Infinity;
  let bestKm = 0;

  for (let i = 0; i < coords.length - 1; i++) {
    const ax = (coords[i][0] - lng) * kx;
    const ay = (coords[i][1] - lat) * 111.32;
    const bx = (coords[i + 1][0] - lng) * kx;
    const by = (coords[i + 1][1] - lat) * 111.32;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 1e-12 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq)) : 0;
    const px = ax + dx * t;
    const py = ay + dy * t;
    const dSq = px * px + py * py;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      const segKm = cumKm[i + 1] - cumKm[i];
      bestKm = cumKm[i] + segKm * t;
    }
  }
  return Math.max(0, Math.min(1, bestKm / totalKm));
}

export function computeActiveTrains(
  minuteOfDay: number,
  tracks: ReadonlyMap<string, StitchedTrack>,
  season: Season,
  railCategory: RailCategory = 'all',
  onlyOperatingInSeason = false,
  allowedRouteIds?: ReadonlySet<string> | null
): ActiveTrainInstance[] {
  const active: ActiveTrainInstance[] = [];

  for (const svc of SIMULATED_TRAIN_SERVICES) {
    if (allowedRouteIds && !allowedRouteIds.has(svc.routeId)) continue;
    if (!matchesRailCategory(svc.routeId, railCategory)) continue;
    if (onlyOperatingInSeason && !isRouteOperatingInSeason(svc.routeId, season)) continue;
    const track = tracks.get(svc.routeId);
    if (!track || track.totalKm <= 0) continue;

    const origSt = STATION_BY_ID[svc.originStationId];
    const destSt = STATION_BY_ID[svc.destStationId];
    const origFrac = origSt ? nearestTrackFraction(track, origSt.lng, origSt.lat) : 0;
    const destFrac = destSt ? nearestTrackFraction(track, destSt.lng, destSt.lat) : 1;
    const isForward = destFrac >= origFrac;

    const deps = getServiceDepartures(svc);
    for (const dep of deps) {
      // Check both today and yesterday departures (handles overnight Sunrise sleepers)
      for (const shift of [0, -1440]) {
        const effDep = dep + shift;
        const elapsed = minuteOfDay - effDep;
        if (elapsed < 0 || elapsed > svc.durationMin) continue;

        const progress = elapsed / svc.durationMin;
        const trackFrac = origFrac + (destFrac - origFrac) * progress;
        const { coord, bearingDeg } = sampleTrack(track, trackFrac);
        const dirBearing = isForward ? bearingDeg : (bearingDeg + 180) % 360;

        active.push({
          instanceId: `${svc.id}:${dep}:${shift}`,
          serviceId: svc.id,
          routeId: svc.routeId,
          trainName: svc.trainName,
          directionLabel: svc.directionLabel,
          kind: svc.kind,
          color: svc.color,
          coord,
          bearingDeg: dirBearing,
          fraction: progress,
          progressPct: Math.round(progress * 100),
          depLabel: formatHm(dep),
          arrLabel: formatHm(dep + svc.durationMin),
          scheduleNote: svc.scheduleNote,
        });
      }
    }
  }

  return active;
}

export function toLiveTrainsGeoJSON(
  trains: ActiveTrainInstance[]
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: trains.map((t) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: t.coord,
      },
      properties: {
        instanceId: t.instanceId,
        serviceId: t.serviceId,
        routeId: t.routeId,
        trainName: t.trainName,
        directionLabel: t.directionLabel,
        kind: t.kind,
        color: t.color,
        bearingDeg: t.bearingDeg,
        progressPct: t.progressPct,
        depLabel: t.depLabel,
        arrLabel: t.arrLabel,
        scheduleNote: t.scheduleNote,
        shortBadge:
          t.kind === 'sleeper'
            ? '寝台'
            : t.kind === 'shinkansen'
              ? '新幹線'
              : t.kind === 'scenic'
                ? '観光'
                : '特急',
      },
    })),
  };
}
