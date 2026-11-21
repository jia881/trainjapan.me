import rawDetails from '@/data/route_details.json';
import type { Attraction } from '@/hooks/useMapState';
import { RAIL_STATIONS, STATION_BY_ID, STATION_BY_NAME, type RailStation } from '@/lib/stationsData';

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

/**
 * Verified fastest scheduled rail segment times [stationA, stationB, minutes]
 * compiled from JR Group official timetables, Navitime, and data/fare_legs.ts.
 */
export const VERIFIED_RAIL_EDGES: readonly [string, string, number][] = [
  // ---- Tokaido Shinkansen & Tokyo-Osaka core ----
  ['tokyo', 'shinagawa', 7],
  ['shinagawa', 'shin-yokohama', 11],
  ['tokyo', 'shin-yokohama', 18],
  ['shin-yokohama', 'odawara', 15],
  ['tokyo', 'odawara', 32],
  ['tokyo', 'atami', 35],
  ['odawara', 'atami', 12],
  ['atami', 'shizuoka', 24],
  ['tokyo', 'shizuoka', 53],
  ['shizuoka', 'nagoya', 55],
  ['shin-yokohama', 'nagoya', 80],
  ['tokyo', 'nagoya', 96],
  ['nagoya', 'kyoto', 34],
  ['kyoto', 'shin-osaka', 13],
  ['tokyo', 'kyoto', 130],
  ['tokyo', 'shin-osaka', 141],

  // ---- Sanyo & Kyushu Shinkansen ----
  ['shin-osaka', 'osaka', 4],
  ['osaka', 'kyoto', 29],
  ['shin-osaka', 'shin-kobe', 12],
  ['shin-kobe', 'himeji', 16],
  ['himeji', 'okayama', 19],
  ['shin-osaka', 'okayama', 44],
  ['okayama', 'hiroshima', 35],
  ['shin-osaka', 'hiroshima', 79],
  ['hiroshima', 'shin-yamaguchi', 31],
  ['shin-yamaguchi', 'kokura', 19],
  ['kokura', 'hakata', 15],
  ['hiroshima', 'hakata', 61],
  ['shin-osaka', 'kokura', 120],
  ['shin-osaka', 'hakata', 141],
  ['hakata', 'kurume', 17],
  ['kurume', 'kumamoto', 17],
  ['hakata', 'kumamoto', 31],
  ['kumamoto', 'sendai-kyushu', 32],
  ['sendai-kyushu', 'kagoshima-chuo', 12],
  ['kumamoto', 'kagoshima-chuo', 43],
  ['hakata', 'kagoshima-chuo', 79],
  // Nishi-Kyushu relay + Kamome
  ['hakata', 'takeo-onsen', 55],
  ['takeo-onsen', 'ureshino-onsen', 6],
  ['ureshino-onsen', 'shin-omura', 8],
  ['shin-omura', 'isahaya', 7],
  ['isahaya', 'nagasaki', 8],
  ['hakata', 'nagasaki', 80],

  // ---- Tohoku / Hokkaido / Akita / Yamagata Shinkansen ----
  ['tokyo', 'ueno', 5],
  ['ueno', 'omiya', 20],
  ['tokyo', 'omiya', 25],
  ['omiya', 'fukushima', 62],
  ['fukushima', 'sendai', 23],
  ['tokyo', 'sendai', 90],
  ['sendai', 'morioka', 38],
  ['morioka', 'hachinohe', 26],
  ['hachinohe', 'shin-aomori', 23],
  ['morioka', 'shin-aomori', 47],
  ['tokyo', 'shin-aomori', 178],
  ['shin-aomori', 'oku-tsugaru-imabetsu', 15],
  ['oku-tsugaru-imabetsu', 'kikonai', 29],
  ['kikonai', 'shin-hakodate-hokuto', 13],
  ['shin-aomori', 'shin-hakodate-hokuto', 57],
  ['tokyo', 'shin-hakodate-hokuto', 237],
  ['shin-hakodate-hokuto', 'hakodate', 17],
  ['morioka', 'kakunodate', 51],
  ['kakunodate', 'omagari', 17],
  ['omagari', 'akita', 30],
  ['tokyo', 'akita', 217],
  ['fukushima', 'yonezawa', 33],
  ['yonezawa', 'yamagata', 30],
  ['yamagata', 'shinjo', 45],
  ['tokyo', 'yamagata', 142],

  // ---- Joetsu & Hokuriku Shinkansen ----
  ['omiya', 'takasaki', 25],
  ['takasaki', 'echigo-yuzawa', 27],
  ['echigo-yuzawa', 'nagaoka', 23],
  ['nagaoka', 'niigata', 22],
  ['tokyo', 'niigata', 89],
  ['takasaki', 'karuizawa', 17],
  ['karuizawa', 'sakudaira', 9],
  ['sakudaira', 'nagano', 20],
  ['tokyo', 'nagano', 80],
  ['nagano', 'joetsu-myoko', 23],
  ['joetsu-myoko', 'itoigawa', 13],
  ['itoigawa', 'toyama', 24],
  ['tokyo', 'toyama', 124],
  ['toyama', 'kanazawa', 18],
  ['tokyo', 'kanazawa', 150],
  ['kanazawa', 'fukui', 23],
  ['fukui', 'tsuruga', 18],
  ['kanazawa', 'tsuruga', 41],

  // ---- Kanto Metro, Airports & Scenic Spokes ----
  ['tokyo', 'shinjuku', 14],
  ['tokyo', 'ikebukuro', 20],
  ['shinjuku', 'shibuya', 7],
  ['shibuya', 'shinagawa', 13],
  ['ikebukuro', 'shinjuku', 9],
  ['ueno', 'asakusa', 6],
  ['tokyo', 'chiba', 40],
  ['tokyo', 'airport-terminal-2', 50],
  ['airport-terminal-2', 'narita-airport', 3],
  ['tokyo', 'narita-airport', 53],
  ['tokyo', 'yokohama', 25],
  ['shinagawa', 'yokohama', 17],
  ['yokohama', 'ofuna', 15],
  ['ofuna', 'kamakura', 6],
  ['ofuna', 'fujisawa', 5],
  ['fujisawa', 'enoshima', 10],
  ['enoshima', 'kamakura', 24],
  ['shinjuku', 'hachioji', 35],
  ['hachioji', 'otsuki', 32],
  ['otsuki', 'kawaguchiko', 50],
  ['shinjuku', 'kawaguchiko', 115],
  ['otsuki', 'kofu', 34],
  ['kofu', 'kobuchizawa', 26],
  ['kobuchizawa', 'chino', 17],
  ['chino', 'matsumoto', 38],
  ['shinjuku', 'matsumoto', 143],
  ['kobuchizawa', 'kiyosato', 24],
  ['kiyosato', 'nobeyama', 9],
  ['nobeyama', 'komoro', 65],
  ['komoro', 'sakudaira', 12],
  ['shinjuku', 'machida', 32],
  ['machida', 'odawara', 45],
  ['odawara', 'hakone-yumoto', 15],
  ['hakone-yumoto', 'gora', 40],
  ['atami', 'ito', 23],
  ['ito', 'izukyu-shimoda', 65],
  ['tokyo', 'izukyu-shimoda', 150],
  ['ikebukuro', 'tokorozawa', 22],
  ['tokorozawa', 'hanno', 18],
  ['hanno', 'seibu-chichibu', 40],
  ['asakusa', 'tokyo-skytree', 3],
  ['asakusa', 'kasukabe', 34],
  ['kasukabe', 'shimo-imaichi', 65],
  ['shimo-imaichi', 'tobu-nikko', 8],
  ['shimo-imaichi', 'kinugawa-onsen', 22],
  ['tokyo', 'tobu-nikko', 110],

  // ---- Chubu & Hokuriku Regional ----
  ['matsumoto', 'nagano', 52],
  ['nagoya', 'matsumoto', 125],
  ['nagoya', 'nagano', 175],
  ['nagoya', 'gifu', 20],
  ['gifu', 'mino-ota', 27],
  ['mino-ota', 'gero', 68],
  ['gero', 'takayama', 45],
  ['nagoya', 'takayama', 135],
  ['takayama', 'toyama', 85],
  ['nagoya', 'tsu', 50],
  ['tsu', 'matsusaka', 16],
  ['matsusaka', 'iseshi', 18],
  ['matsusaka', 'kii-katsuura', 145],
  ['kanazawa', 'hakui', 33],
  ['hakui', 'nanao', 22],
  ['nanao', 'wakura-onsen', 7],
  ['joetsu-myoko', 'naoetsu', 14],
  ['naoetsu', 'itoigawa', 45],
  ['joetsu-myoko', 'tokamachi', 55],
  ['tokamachi', 'nagaoka', 42],

  // ---- Kansai & San'in ----
  ['osaka', 'tennoji', 17],
  ['osaka', 'osaka-namba', 10],
  ['osaka-namba', 'namba', 2],
  ['tennoji', 'kansai-airport', 33],
  ['namba', 'izumisano', 28],
  ['izumisano', 'kansai-airport', 9],
  ['kyoto', 'nara', 44],
  ['osaka', 'nara', 48],
  ['osaka-namba', 'yamato-yagi', 35],
  ['yamato-yagi', 'iseshi', 70],
  ['iseshi', 'kashikojima', 43],
  ['nagoya', 'osaka-namba', 128],
  ['tsuruga', 'kyoto', 54],
  ['tsuruga', 'osaka', 78],
  ['tsuruga', 'shin-osaka', 74],
  ['kyoto', 'nijo', 6],
  ['kyoto', 'torokko-saga', 16],
  ['torokko-saga', 'torokko-kameoka', 25],
  ['nijo', 'kameoka', 15],
  ['kameoka', 'sonobe', 14],
  ['sonobe', 'ayabe', 40],
  ['ayabe', 'fukuchiyama', 11],
  ['ayabe', 'higashi-maizuru', 22],
  ['higashi-maizuru', 'nishi-maizuru', 6],
  ['nishi-maizuru', 'miyazu', 32],
  ['miyazu', 'amanohashidate', 6],
  ['amanohashidate', 'toyooka', 60],
  ['fukuchiyama', 'kinosaki-onsen', 62],
  ['kyoto', 'kinosaki-onsen', 140],
  ['shin-osaka', 'wakayama', 60],
  ['wakayama', 'kii-tanabe', 68],
  ['kii-tanabe', 'shirahama', 12],
  ['shirahama', 'kii-katsuura', 100],
  ['kii-katsuura', 'shingu', 18],

  // ---- Chugoku & Shikoku ----
  ['himeji', 'kamigori', 20],
  ['kamigori', 'chizu', 58],
  ['chizu', 'tottori', 32],
  ['kyoto', 'tottori', 180],
  ['okayama', 'tottori', 108],
  ['okayama', 'kurashiki', 11],
  ['kurashiki', 'bitchu-takahashi', 24],
  ['bitchu-takahashi', 'niimi', 32],
  ['niimi', 'yonago', 60],
  ['yonago', 'yasugi', 8],
  ['yasugi', 'matsue', 16],
  ['tottori', 'matsue', 82],
  ['okayama', 'matsue', 152],
  ['matsue', 'tamatsukuri-onsen', 7],
  ['tamatsukuri-onsen', 'izumoshi', 20],
  ['matsue', 'izumoshi', 25],
  ['shin-yamaguchi', 'yamaguchi', 15],
  ['yamaguchi', 'tsuwano', 90],
  ['okayama', 'kojima', 22],
  ['kojima', 'utazu', 13],
  ['utazu', 'marugame', 4],
  ['marugame', 'tadotsu', 5],
  ['okayama', 'sakaide', 38],
  ['sakaide', 'takamatsu', 15],
  ['okayama', 'takamatsu', 53],
  ['sakaide', 'tadotsu', 13],
  ['tadotsu', 'kotohira', 12],
  ['kotohira', 'awa-ikeda', 42],
  ['awa-ikeda', 'oboke', 22],
  ['oboke', 'gomen', 45],
  ['gomen', 'kochi', 8],
  ['oboke', 'kochi', 55],
  ['takamatsu', 'kochi', 132],
  ['okayama', 'kochi', 152],
  ['tadotsu', 'kanonji', 22],
  ['kanonji', 'kawanoe', 14],
  ['kawanoe', 'iyo-mishima', 6],
  ['iyo-mishima', 'iyo-saijo', 20],
  ['iyo-saijo', 'imabari', 24],
  ['imabari', 'matsuyama', 36],
  ['takamatsu', 'matsuyama', 150],
  ['matsuyama', 'shimonada', 45],
  ['shimonada', 'iyo-ozu', 28],
  ['iyo-ozu', 'yawatahama', 18],

  // ---- Kyushu ----
  ['hakata', 'tosu', 22],
  ['tosu', 'shin-tosu', 4],
  ['shin-tosu', 'saga', 14],
  ['saga', 'kohoku', 12],
  ['kohoku', 'takeo-onsen', 12],
  ['takeo-onsen', 'arita', 14],
  ['arita', 'haiki', 12],
  ['haiki', 'sasebo', 10],
  ['hakata', 'takeo-onsen', 62],
  ['hakata', 'sasebo', 110],
  ['kokura', 'beppu', 72],
  ['beppu', 'oita', 9],
  ['hakata', 'oita', 110],
  ['oita', 'yufuin', 46],
  ['yufuin', 'hita', 48],
  ['hita', 'kurume', 46],
  ['hakata', 'yufuin', 132],
  ['oita', 'nobeoka', 125],
  ['nobeoka', 'hyugashi', 16],
  ['hyugashi', 'miyazaki', 48],
  ['oita', 'miyazaki', 190],
  ['miyazaki', 'minami-miyazaki', 4],
  ['minami-miyazaki', 'miyazaki-airport', 6],
  ['miyazaki', 'miyazaki-airport', 10],
  ['miyazaki', 'aoshima', 25],
  ['miyazaki', 'nango', 80],
  ['miyazaki', 'miyakonojo', 50],
  ['miyakonojo', 'kirishima-jingu', 28],
  ['kirishima-jingu', 'hayato', 16],
  ['hayato', 'kagoshima-chuo', 30],
  ['miyazaki', 'kagoshima-chuo', 124],
  ['kumamoto', 'aso', 70],
  ['aso', 'miyaji', 8],
  ['kumamoto', 'misumi', 40],
  ['kagoshima-chuo', 'ibusuki', 52],

  // ---- Tohoku Branch & Hokkaido ----
  ['shin-aomori', 'aomori', 6],
  ['aomori', 'hirosaki', 34],
  ['hirosaki', 'higashi-noshiro', 62],
  ['akita', 'higashi-noshiro', 55],
  ['hachinohe', 'kuji', 105],
  ['shin-hakodate-hokuto', 'onuma-koen', 12],
  ['onuma-koen', 'toya', 95],
  ['toya', 'noboribetsu', 40],
  ['noboribetsu', 'sapporo', 72],
  ['hakodate', 'sapporo', 225],
  ['shin-hakodate-hokuto', 'sapporo', 223],
  ['sapporo', 'new-chitose-airport', 37],
  ['sapporo', 'minami-chitose', 33],
  ['minami-chitose', 'tomamu', 62],
  ['tomamu', 'shintoku', 26],
  ['shintoku', 'obihiro', 32],
  ['obihiro', 'ikeda-hokkaido', 19],
  ['ikeda-hokkaido', 'kushiro', 75],
  ['sapporo', 'otaru', 32],
  ['sapporo', 'asahikawa', 85],
  ['sapporo', 'kushiro', 239],
  ['kushiro', 'higashi-kushiro', 6],
  ['higashi-kushiro', 'shibecha', 55],

  // ---- Regional Spur / Mainland Branch Bridges ----
  ['kagoshima-chuo', 'kagoshima', 5],
  ['hiroshima', 'miyajimaguchi', 28],
  ['tobu-nikko', 'nikko', 5],
  ['kokura', 'shimonoseki', 15],
];

const CRUISE_OR_ISOLATED_ROUTES = new Set([
  'shiki-shima',
  'seven-stars',
  'twilight-mizukaze',
  'yui-rail',
]);

interface RawRouteDetailEntry {
  duration?: string;
  stops?: string[];
}

function approxKm(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const rad = Math.PI / 180;
  const kx = Math.cos(((a.lat + b.lat) * 0.5) * rad) * 111.32;
  const ky = 111.32;
  return Math.hypot((b.lng - a.lng) * kx, (b.lat - a.lat) * ky);
}

type Edge = { to: string; minutes: number };
let cachedGraph: Map<string, Edge[]> | null = null;

function addBidirectionalEdge(graph: Map<string, Map<string, number>>, a: string, b: string, minutes: number) {
  if (a === b || !STATION_BY_ID[a] || !STATION_BY_ID[b] || !Number.isFinite(minutes) || minutes <= 0) return;
  if (!graph.has(a)) graph.set(a, new Map());
  if (!graph.has(b)) graph.set(b, new Map());
  const curAB = graph.get(a)!.get(b);
  if (curAB === undefined || minutes < curAB) graph.get(a)!.set(b, minutes);
  const curBA = graph.get(b)!.get(a);
  if (curBA === undefined || minutes < curBA) graph.get(b)!.set(a, minutes);
}

function getRailGraph(): Map<string, Edge[]> {
  if (cachedGraph) return cachedGraph;

  const temp = new Map<string, Map<string, number>>();
  for (const st of RAIL_STATIONS) temp.set(st.id, new Map());

  // 1. Add all verified direct rail segment timings
  for (const [a, b, min] of VERIFIED_RAIL_EDGES) {
    addBidirectionalEdge(temp, a, b, min);
  }

  // 2. Link minor local stops along non-cruise, non-shinkansen routes at conservative rail speed
  const details = rawDetails as Record<string, RawRouteDetailEntry>;
  for (const [routeId, detail] of Object.entries(details)) {
    if (CRUISE_OR_ISOLATED_ROUTES.has(routeId) || routeId.includes('shinkansen') || !Array.isArray(detail.stops)) {
      continue;
    }
    const stopIds = detail.stops
      .map((name) => STATION_BY_NAME[name]?.id)
      .filter((id): id is string => !!id);
    const speedKmPerMin = 48 / 60;
    for (let i = 0; i < stopIds.length - 1; i++) {
      const a = stopIds[i];
      const b = stopIds[i + 1];
      if (a === b) continue;
      // Do not bypass real existing trunk edges across long distances (> 180km)
      const sa = STATION_BY_ID[a];
      const sb = STATION_BY_ID[b];
      if (!sa || !sb) continue;
      const km = approxKm(sa, sb);
      if (km > 180) continue;
      const estimatedMin = Math.max(5, Math.round(km / speedKmPerMin) + 3);
      addBidirectionalEdge(temp, a, b, estimatedMin);
    }
  }

  // 3. Connect any remaining local mainland stations not yet adjacent to their closest same-route neighbor
  for (const st of RAIL_STATIONS) {
    if (st.routes.every((r) => CRUISE_OR_ISOLATED_ROUTES.has(r))) continue;
    if ((temp.get(st.id)?.size ?? 0) > 0) continue;
    const candidates = RAIL_STATIONS.filter(
      (other) => other.id !== st.id && other.routes.some((r) => st.routes.includes(r))
    );
    if (candidates.length === 0) continue;
    candidates.sort((x, y) => approxKm(st, x) - approxKm(st, y));
    const nearest = candidates[0];
    const km = approxKm(st, nearest);
    const min = Math.max(4, Math.round(km / (50 / 60)) + 2);
    addBidirectionalEdge(temp, st.id, nearest.id, min);
  }

  const out = new Map<string, Edge[]>();
  for (const [u, map] of temp.entries()) {
    out.set(
      u,
      Array.from(map.entries()).map(([to, minutes]) => ({ to, minutes }))
    );
  }
  cachedGraph = out;
  return out;
}

export interface StationReachability {
  station: RailStation;
  minutes: number | null;
  bandId: ReachabilityBandId;
  bandColor: string;
}

const BAND_COLOR_BY_ID: Record<ReachabilityBandId, string> = Object.fromEntries(
  REACHABILITY_BANDS.map((b) => [b.id, b.color])
) as Record<ReachabilityBandId, string>;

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

/**
 * Computes shortest rail travel time in minutes from `originStationId`
 * to every station in `RAIL_STATIONS` using Dijkstra's algorithm.
 */
export function computeStationReachability(
  originStationId: string
): Map<string, StationReachability> {
  const graph = getRailGraph();
  const dist = new Map<string, number>();
  const visited = new Set<string>();

  const origin = resolveReachabilityOrigin(originStationId);
  const seedIds = origin ? origin.stationIds : [originStationId];
  for (const sid of seedIds) {
    if (STATION_BY_ID[sid]) {
      dist.set(sid, 0);
    }
  }

  // O(V^2) Dijkstra over ~293 nodes runs in < 0.3ms
  while (true) {
    let u: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        u = id;
      }
    }
    if (u === null) break;
    visited.add(u);

    const edges = graph.get(u);
    if (!edges) continue;
    for (const edge of edges) {
      if (visited.has(edge.to)) continue;
      const alt = best + edge.minutes;
      const prev = dist.get(edge.to);
      if (prev === undefined || alt < prev) {
        dist.set(edge.to, alt);
      }
    }
  }

  const out = new Map<string, StationReachability>();
  for (const st of RAIL_STATIONS) {
    const minutes = dist.get(st.id) ?? null;
    const bandId = getBandForMinutes(minutes);
    out.set(st.id, {
      station: st,
      minutes,
      bandId,
      bandColor: BAND_COLOR_BY_ID[bandId],
    });
  }
  return out;
}

export interface AttractionReachability {
  minutes: number | null;
  bandId: ReachabilityBandId;
  nearestStationName: string;
}

/**
 * Estimates fastest rail reachability to each attraction by pairing the closest
 * reachable station within 60km with conservative last-mile transfer access time.
 */
export function computeAttractionReachability(
  attractions: Attraction[],
  stationMap: ReadonlyMap<string, StationReachability>
): Map<string, AttractionReachability> {
  const out = new Map<string, AttractionReachability>();
  const reachableList = Array.from(stationMap.values()).filter((s) => s.minutes !== null);

  for (const poi of attractions) {
    let bestTotal: number | null = null;
    let bestStationName = '';

    for (const sr of reachableList) {
      const km = approxKm(poi, sr.station);
      if (km > 65 || sr.minutes === null) continue;
      // Last-mile access (bus/local train): 0m if within 1km, else ~2.5 min/km capped sensibly
      const accessMin = km <= 1.2 ? 0 : Math.min(90, Math.round(km * 2.2) + 5);
      const total = sr.minutes + accessMin;
      if (bestTotal === null || total < bestTotal) {
        bestTotal = total;
        bestStationName = sr.station.name;
      }
    }

    out.set(poi.id, {
      minutes: bestTotal,
      bandId: getBandForMinutes(bestTotal),
      nearestStationName: bestStationName,
    });
  }

  return out;
}
