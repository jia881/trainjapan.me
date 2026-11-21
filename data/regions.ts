import type { Attraction } from '@/hooks/useMapState';

export type RegionId =
  | 'hokkaido'
  | 'tohoku'
  | 'kanto'
  | 'hokuriku_chubu'
  | 'kansai'
  | 'chugoku_shikoku'
  | 'kyushu'
  | 'okinawa';

export interface RegionMeta {
  id: RegionId;
  label: string;
  shortLabel: string;
  sealChar: string;
  color: string;
}

export const JAPAN_REGIONS: RegionMeta[] = [
  { id: 'hokkaido', label: '北海道', shortLabel: '北海道', sealChar: '北', color: '#0284c7' },
  { id: 'tohoku', label: '东北地区', shortLabel: '东北', sealChar: '奥', color: '#2563eb' },
  { id: 'kanto', label: '关东·富士', shortLabel: '关东', sealChar: '东', color: '#c4623f' },
  { id: 'hokuriku_chubu', label: '北陆·信越·中部', shortLabel: '中部', sealChar: '中', color: '#0f766e' },
  { id: 'kansai', label: '关西·纪伊', shortLabel: '关西', sealChar: '京', color: '#9333ea' },
  { id: 'chugoku_shikoku', label: '中国·山阴·四国', shortLabel: '中四国', sealChar: '濑', color: '#d97706' },
  { id: 'kyushu', label: '九州全境', shortLabel: '九州', sealChar: '九', color: '#dc2626' },
  { id: 'okinawa', label: '冲绳那霸', shortLabel: '冲绳', sealChar: '琉', color: '#0d9488' },
];

export const REGION_BY_ID: Record<RegionId, RegionMeta> = Object.fromEntries(
  JAPAN_REGIONS.map((r) => [r.id, r])
) as Record<RegionId, RegionMeta>;

/** Primary geographic region for all 60 featured rail routes */
export const ROUTE_REGION: Record<string, RegionId> = {
  // Hokkaido
  'hokkaido-shinkansen': 'hokkaido',
  hokuto: 'hokkaido',
  'sl-fuyu-shitsugen': 'hokkaido',
  ozora: 'hokkaido',

  // Tohoku
  'tohoku-shinkansen': 'tohoku',
  'akita-shinkansen': 'tohoku',
  'yamagata-shinkansen': 'tohoku',
  'resort-shirakami': 'tohoku',
  'tohoku-emotion': 'tohoku',
  'shiki-shima': 'tohoku',

  // Kanto & Fuji
  'saphir-odoriko': 'kanto',
  'spacia-x': 'kanto',
  romancecar: 'kanto',
  'seibu-laview': 'kanto',
  'fuji-excursion': 'kanto',
  'hakone-tozan': 'kanto',
  yamanote: 'kanto',
  'narita-express': 'kanto',
  enoden: 'kanto',
  minatomirai: 'kanto',
  yurikamome: 'kanto',

  // Hokuriku, Koshinetsu & Chubu
  'hokuriku-shinkansen': 'hokuriku_chubu',
  'joetsu-shinkansen': 'hokuriku_chubu',
  azusa: 'hokuriku_chubu',
  shukura: 'hokuriku_chubu',
  'high-rail-1375': 'hokuriku_chubu',
  'hanayome-noren': 'hokuriku_chubu',
  setsugekka: 'hokuriku_chubu',
  hida: 'hokuriku_chubu',
  nanki: 'hokuriku_chubu',

  // Kansai & Kii
  'tokaido-shinkansen': 'kansai',
  'haruka-express': 'kansai',
  thunderbird: 'kansai',
  kuroshio: 'kansai',
  hinotori: 'kansai',
  shimakaze: 'kansai',
  aoniyoshi: 'kansai',
  'nankai-rapit': 'kansai',
  'sagano-romantic': 'kansai',
  hashidate: 'kansai',
  maizuru: 'kansai',
  'tango-railway': 'kansai',

  // Chugoku & Shikoku
  'sanyo-shinkansen': 'chugoku_shikoku',
  'sunrise-seto': 'chugoku_shikoku',
  'sunrise-izumo': 'chugoku_shikoku',
  'twilight-mizukaze': 'chugoku_shikoku',
  'iyonada-monogatari': 'chugoku_shikoku',
  'sennen-monogatari': 'chugoku_shikoku',
  'super-hakuto': 'chugoku_shikoku',
  'sl-yamaguchi': 'chugoku_shikoku',
  ishizuchi: 'chugoku_shikoku',
  nanpu: 'chugoku_shikoku',
  yakumo: 'chugoku_shikoku',

  // Kyushu
  'kyushu-shinkansen': 'kyushu',
  'nishi-kyushu-shinkansen': 'kyushu',
  'yufuin-no-mori': 'kyushu',
  'aso-boy': 'kyushu',
  sonic: 'kyushu',
  'a-train': 'kyushu',
  'ibusuki-tamatebako': 'kyushu',
  'umisachi-yamasachi': 'kyushu',
  'seven-stars': 'kyushu',
  nichirin: 'kyushu',
  kirishima: 'kyushu',
  midori: 'kyushu',

  // Okinawa
  'yui-rail': 'okinawa',
};

/** Classic 2–4 kanji station-stamp inscriptions for routes */
export const ROUTE_STAMP_SEAL: Record<string, string> = {
  'tokaido-shinkansen': '东海富士',
  'sanyo-shinkansen': '山阳快线',
  'tohoku-shinkansen': '东北隼风',
  'hokkaido-shinkansen': '海峡青函',
  'kyushu-shinkansen': '萨摩疾风',
  'joetsu-shinkansen': '雪国上越',
  'hokuriku-shinkansen': '北陆光辉',
  'akita-shinkansen': '秋田小町',
  'yamagata-shinkansen': '藏王之翼',
  'nishi-kyushu-shinkansen': '西海海鸥',
  'sunrise-seto': '濑户夜行',
  'sunrise-izumo': '出云寝台',
  'sl-fuyu-shitsugen': '湿原蒸汽',
  'sl-yamaguchi': '津和野SL',
  'resort-shirakami': '五能绝景',
  'saphir-odoriko': '伊豆蓝宝',
  'sagano-romantic': '保津岚山',
  'yufuin-no-mori': '由布之森',
  'aso-boy': '阿苏火山',
  'iyonada-monogatari': '下滩夕照',
  'sennen-monogatari': '大步危峡',
  'hanayome-noren': '能登花嫁',
  'tohoku-emotion': '三陆美食',
  'high-rail-1375': '野边星空',
  'ibusuki-tamatebako': '萨摩玉手',
  'umisachi-yamasachi': '日南海岸',
  'a-train': '天草南蛮',
  'shiki-shima': '四季华旅',
  'seven-stars': '九州七星',
  'twilight-mizukaze': '山阴瑞风',
  'nankai-rapit': '关空铁甲',
  'haruka-express': '遥号京都',
  'narita-express': '成田空港',
  'fuji-excursion': '河口富士',
  'spacia-x': '日光华驿',
  romancecar: '箱根汤本',
  'hakone-tozan': '强罗登山',
  enoden: '湘南镰仓',
  'seibu-laview': '秩父琉璃',
  yamanote: '都心环状',
  minatomirai: '横滨海港',
  yurikamome: '台场海鸥',
  hinotori: '近铁火鸟',
  shimakaze: '伊势志摩',
  aoniyoshi: '平城京韵',
  hida: '飞驒高山',
  nanki: '熊野速玉',
  thunderbird: '琵琶雷鸟',
  azusa: '信州松本',
  sonic: '丰后音速',
  kuroshio: '南纪白滨',
  'super-hakuto': '因幡白兔',
  hokuto: '道南北斗',
  shukura: '越乃清酒',
  setsugekka: '妙高雪月',
  hashidate: '天桥飞龙',
  maizuru: '若狭舞鹤',
  'tango-railway': '丹后赤松',
  ishizuchi: '伊予石锤',
  'yui-rail': '首里琉球',
  nichirin: '日向太平洋',
  kirishima: '雾岛樱岛',
  ozora: '道东大空',
  nanpu: '土佐南风',
  yakumo: '出云八云',
  midori: '肥前翠绿',
};

const ATTRACTION_REGION_OVERRIDE: Record<string, RegionId> = {
  'mount-fuji': 'kanto',
  'arakurayama-sengen': 'kanto',
  'lake-ashi-hakone': 'kanto',
  'kamakura-daibutsu': 'kanto',
  'nikko-toshogu': 'kanto',
  'motomachi-chukagai': 'kanto',
  'ise-jingu': 'hokuriku_chubu',
  'shirakawa-go': 'hokuriku_chubu',
  'takayama-old-town': 'hokuriku_chubu',
  'tateyama-kurobe': 'hokuriku_chubu',
  'matsumoto-castle': 'hokuriku_chubu',
  'jigokudani': 'hokuriku_chubu',
  'kenroku-en': 'hokuriku_chubu',
  'nachi-falls': 'kansai',
  'amanohashidate': 'kansai',
  'himeji-castle': 'kansai',
};

export function getAttractionRegion(poi: Pick<Attraction, 'id' | 'lng' | 'lat'>): RegionId {
  const manual = ATTRACTION_REGION_OVERRIDE[poi.id];
  if (manual) return manual;

  const { lng, lat } = poi;
  if (lat < 29) return 'okinawa';
  if (lat >= 41.35) return 'hokkaido';
  if (lat >= 37.65 && lng >= 139.2) return 'tohoku';
  if (lng < 132.1 && lat < 34.4) return 'kyushu';
  if (lng < 134.8 && lat < 35.85) return 'chugoku_shikoku';
  if (lng >= 138.6) return 'kanto';
  if (lng >= 136.4 && lat >= 34.2) return 'hokuriku_chubu';
  return 'kansai';
}

export interface RegionalStampStat {
  meta: RegionMeta;
  routeIds: string[];
  riddenRouteIds: string[];
  attractionIds: string[];
  visitedAttractionIds: string[];
}

export function getRegionalStampStats(
  allRouteIds: string[],
  attractions: Attraction[],
  riddenRoutes: string[],
  visitedAttractions: string[]
): RegionalStampStat[] {
  const riddenSet = new Set(riddenRoutes);
  const visitedSet = new Set(visitedAttractions);
  const routeBuckets: Record<RegionId, string[]> = {
    hokkaido: [],
    tohoku: [],
    kanto: [],
    hokuriku_chubu: [],
    kansai: [],
    chugoku_shikoku: [],
    kyushu: [],
    okinawa: [],
  };
  const attractionBuckets: Record<RegionId, string[]> = {
    hokkaido: [],
    tohoku: [],
    kanto: [],
    hokuriku_chubu: [],
    kansai: [],
    chugoku_shikoku: [],
    kyushu: [],
    okinawa: [],
  };

  for (const rId of allRouteIds) {
    const reg = ROUTE_REGION[rId] ?? 'kanto';
    routeBuckets[reg].push(rId);
  }
  for (const poi of attractions) {
    const reg = getAttractionRegion(poi);
    attractionBuckets[reg].push(poi.id);
  }

  return JAPAN_REGIONS.map((meta) => {
    const rList = routeBuckets[meta.id];
    const aList = attractionBuckets[meta.id];
    return {
      meta,
      routeIds: rList,
      riddenRouteIds: rList.filter((id) => riddenSet.has(id)),
      attractionIds: aList,
      visitedAttractionIds: aList.filter((id) => visitedSet.has(id)),
    };
  });
}
