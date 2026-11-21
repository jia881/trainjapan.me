import { getRouteKey, type RouteCollection } from '@/hooks/useMapState';
import { STATION_BY_ID } from '@/lib/stationsData';

export interface ScenicCorridor {
  id: string;
  routeId: string;
  title: string;
  badge: string;
  fromStationId: string;
  toStationId: string;
  seatSide: string;
  description: string;
  camera: {
    center: [number, number];
    zoom: number;
    pitch?: number;
    bearing?: number;
  };
}

export interface ElevationStop {
  station: string;
  elevationM: number;
  note?: string;
}

export const SCENIC_CORRIDORS: ScenicCorridor[] = [
  {
    id: 'tokaido-fuji',
    routeId: 'tokaido-shinkansen',
    title: '新干线车窗富士山黄金视角',
    badge: '🗻 富士山绝景段 · 选 E 席',
    fromStationId: 'shin-yokohama',
    toStationId: 'shizuoka',
    seatSide: '东京/京都双向均选右侧 E 席（D/E 双人靠窗，下行在右侧、上行亦面向富士）',
    description: '列车掠过三岛与新富士站田园一带，晴日可毫无遮挡仰望富士山完整对称雪顶。',
    camera: { center: [138.68, 35.14], zoom: 9.6, pitch: 48, bearing: -18 },
  },
  {
    id: 'hokuriku-tateyama',
    routeId: 'hokuriku-shinkansen',
    title: '立山连峰雪壁眺望段',
    badge: '🏔️ 立山连峰 · 下行选左/A 席',
    fromStationId: 'toyama',
    toStationId: 'kanazawa',
    seatSide: '金泽/敦贺往东京选右侧 E 席；东京往下行选左侧 A 席',
    description: '越过黑部宇奈月温泉至富山平原，南侧 3,000 米级立山雪峰群屏障扑面而来。',
    camera: { center: [137.16, 36.68], zoom: 9.4, pitch: 45, bearing: 140 },
  },
  {
    id: 'resort-shirakami-coast',
    routeId: 'resort-shirakami',
    title: '五能线日本海惊涛绝壁段',
    badge: '🌊 日本海奇岩 · 选海侧 A 席',
    fromStationId: 'senjojiki',
    toStationId: 'juniko',
    seatSide: '秋田→青森（北上）选左侧 A 席；青森南下选 D 席紧贴礁石波浪',
    description: '铁轨筑于千叠敷海蚀平台与绝壁之间，遇夕阳与冬季雪浪尤显壮阔，多处区间刻意降速行驶。',
    camera: { center: [139.94, 40.58], zoom: 9.8, pitch: 42, bearing: -25 },
  },
  {
    id: 'saphir-izu-coast',
    routeId: 'saphir-odoriko',
    title: '东伊豆相模湾断崖海景段',
    badge: '🌊 伊豆海湾段 · 南下选左/A 席',
    fromStationId: 'atami',
    toStationId: 'izukyu-shimoda',
    seatSide: '东京→下田选左侧 A 席（全车面向东海的宽景斜窗或包厢）',
    description: '自热海进入伊东线·伊豆急行线，片濑白田至伊豆稲取铁轨紧贴蔚蓝太平洋崖壁前行。',
    camera: { center: [139.06, 34.86], zoom: 9.8, pitch: 42, bearing: 20 },
  },
  {
    id: 'high-rail-roof',
    routeId: 'high-rail-1375',
    title: 'JR 海拔最高铁道点（1,375m）',
    badge: '✨ 最高地点 1,375m · 野边山高原',
    fromStationId: 'kobuchizawa',
    toStationId: 'nobeyama',
    seatSide: '清里—野边山之间行驶于森林弯道右侧窗可遥望八岳主峰，夜间仰望星空无光害',
    description: '小海线跨越山梨·长野高原鞍部，在清里与野边山之间抵达全日本 JR 普通铁路海拔极点 1,375 米。',
    camera: { center: [138.43, 35.93], zoom: 10.6, pitch: 48, bearing: 15 },
  },
  {
    id: 'hakone-switchback',
    routeId: 'hakone-tozan',
    title: '80‰ 之字形登山紫阳花急坂',
    badge: '🌺 80‰ 之字形登山 · 早云山麓',
    fromStationId: 'hakone-yumoto',
    toStationId: 'gora',
    seatSide: '大平台与出山信号场三次前后换向调头，车头车尾轮流成为最前列风景窗',
    description: '不依靠齿轨，仅凭钢轮黏着攀上 80‰ 千分比极限陡坡，夏季绣球花、秋日箱根枫叶近触车窗。',
    camera: { center: [139.06, 35.24], zoom: 12.2, pitch: 50, bearing: -20 },
  },
  {
    id: 'hida-hidagawa',
    routeId: 'hida',
    title: '飞驒川·中山七里翡翠峡谷',
    badge: '🏞️ 中山七里峡谷 · 北上选 A 席',
    fromStationId: 'mino-ota',
    toStationId: 'gero',
    seatSide: '名古屋→高山方向全程主要峡谷景色位于右侧 A 席（奇岩急流与发电水坝相映）',
    description: '穿过飞驒川险峻的「中山七里」与飞水峡峡谷带，HC85 系大面积观景窗把四季溪涧悉数收入画框。',
    camera: { center: [137.18, 35.66], zoom: 10.1, pitch: 44, bearing: 25 },
  },
  {
    id: 'sagano-hozu',
    routeId: 'sagano-romantic',
    title: '保津川峡谷露天风物段',
    badge: '🍁 保津峡绝壁 · 选双号/D 侧兼优',
    fromStationId: 'torokko-saga',
    toStationId: 'torokko-kameoka',
    seatSide: '往龟冈去程前半段右侧贴山、越保津峡桥后左侧转为临水悬崖，5号富贵车无玻璃最通透',
    description: '沿着旧山阴本线铁桥蜿蜒深入保津川急流谷底，春樱、夏绿与秋枫几乎触手可及。',
    camera: { center: [135.64, 35.02], zoom: 12.2, pitch: 48, bearing: -15 },
  },
  {
    id: 'enoden-shonan',
    routeId: 'enoden',
    title: '镰仓高校前—七里之滨海岸',
    badge: '🌊 湘南江之岛海岸 · 南侧海景',
    fromStationId: 'kamakurakokomae',
    toStationId: 'inamuragasaki',
    seatSide: '面向相模湾一侧可望江之岛与晴日富士山剪影，闻名亚洲动漫的平交道近在尺咫',
    description: '百年复古墨绿电车紧挨国道 134 号海堤与冲浪海滩缓缓驶过，海天一色一览无遗。',
    camera: { center: [139.505, 35.306], zoom: 13.0, pitch: 45, bearing: 10 },
  },
  {
    id: 'kuroshio-pacific',
    routeId: 'kuroshio',
    title: '枯木滩黑潮太平洋绝壁段',
    badge: '🌊 太平洋黑潮 · 南下选右/海侧',
    fromStationId: 'kii-tanabe',
    toStationId: 'shirahama',
    seatSide: '大阪→白滨/新宫（下行）选右侧海岸窗，列车切入南部海湾与白滨奇岩海岸',
    description: '绕行纪伊半岛南端的太平洋沿岸铁道，海蚀岩壁与无垠黑潮洋面跃然窗畔。',
    camera: { center: [135.37, 33.71], zoom: 10.2, pitch: 42, bearing: 165 },
  },
  {
    id: 'iyonada-shimonada',
    routeId: 'iyonada-monogatari',
    title: '下滩海岸伊予滩落日线',
    badge: '🌅 下滩海滨段 · 全席面海',
    fromStationId: 'iyo-hojo',
    toStationId: 'iyo-ozu',
    seatSide: '海岸席位专程面朝瀬戸内海设计，经过下滩站停靠 8–10 分钟供旅客月台拍照',
    description: '穿过高架下滩站迎面望向零遮挡的海平线，“青春 18 车票”三度取景的日本最浪漫海边铁路。',
    camera: { center: [132.60, 33.66], zoom: 10.5, pitch: 42, bearing: -35 },
  },
  {
    id: 'nanpu-oboke',
    routeId: 'nanpu',
    title: '大步危·小步危吉野川断崖',
    badge: '⛰️ 大步危峡谷 · 南下选右/西侧',
    fromStationId: 'awa-ikeda',
    toStationId: 'oboke',
    seatSide: '冈山→高知方向跨吉野川铁桥后，西侧翠绿激流峡谷与悬崖紧邻车窗下方',
    description: '四国最具代表性的 V 字形大理岩峡谷地带，铁桥横空飞越翡翠色吉野川激流。',
    camera: { center: [133.77, 33.92], zoom: 11.2, pitch: 45, bearing: 170 },
  },
  {
    id: 'sennen-oboke',
    routeId: 'sennen-monogatari',
    title: '祖谷大步危千年物语峡谷',
    badge: '🏞️ 吉野川小步危 · 慢行赏峡谷',
    fromStationId: 'awa-ikeda',
    toStationId: 'oboke',
    seatSide: '全车横排面窗观光座椅，途经小步危段慢速通过令游客静赏峡谷四季倒影',
    description: '串联四国山地古老庄园聚落与祖谷秘境风貌的慢旅观光车窗走廊。',
    camera: { center: [133.77, 33.91], zoom: 11.1, pitch: 44, bearing: 170 },
  },
  {
    id: 'yakumo-shinji-lake',
    routeId: 'yakumo',
    title: '宍道湖白沙夕阳水岸线',
    badge: '🌅 宍道湖水岸 · 北侧右窗',
    fromStationId: 'matsue',
    toStationId: 'tamatsukuri-onsen',
    seatSide: '冈山→出云市方向在松江—玉造温泉间选右侧北窗，水鸟与湖心嫁岛夕阳齐映眼帘',
    description: '古铜色 273 系列车沿着日本第七大湖「宍道湖」南岸弧线疾驰，湖光山色清冽动人。',
    camera: { center: [133.03, 35.43], zoom: 10.8, pitch: 42, bearing: -85 },
  },
  {
    id: 'nichirin-hyuganada',
    routeId: 'nichirin',
    title: '日向滩东九州太平洋海岸段',
    badge: '🌊 日向滩海岸 · 南下选左/东窗',
    fromStationId: 'hyugashi',
    toStationId: 'takanabe',
    seatSide: '大分→宫崎方向选行进左侧（东窗），美美津—都农区间太平洋波涛涌至路堤下',
    description: '穿越“宗太郎越え”幽深山谷之后豁然开朗，碧蓝太平洋一路绵延相送直至南国宫崎。',
    camera: { center: [131.59, 32.27], zoom: 10.0, pitch: 40, bearing: 180 },
  },
  {
    id: 'umisachi-nichinan',
    routeId: 'umisachi-yamasachi',
    title: '日南海岸鬼之洗衣板段',
    badge: '🌴 鬼之洗衣板 · 南下选左/东窗',
    fromStationId: 'aoshima',
    toStationId: 'obi',
    seatSide: '宫崎→南乡选行进左侧（东侧），青岛海湾奇特海蚀波状地貌紧贴木造车窗',
    description: '充满南洋棕榈海风气息的木质列车穿过堀切峠隧道群，尽览波状海蚀地质奇观。',
    camera: { center: [131.46, 31.73], zoom: 10.6, pitch: 42, bearing: 185 },
  },
  {
    id: 'kirishima-sakurajima',
    routeId: 'kirishima',
    title: '锦江湾樱岛活火山正面画廊',
    badge: '🌋 樱岛火山海岸 · 南下选左窗',
    fromStationId: 'hayato',
    toStationId: 'kagoshima',
    seatSide: '宫崎→鹿儿岛中央选左侧；返程选右侧，海湾对面整座樱岛火山仿佛触手可及',
    description: '日丰本线南段最高潮的一幕：铁轨全程贴紧锦江湾砾石海岸线与冒烟的樱岛隔海对望。',
    camera: { center: [130.65, 31.69], zoom: 10.4, pitch: 44, bearing: 225 },
  },
  {
    id: 'ozora-karikachi',
    routeId: 'ozora',
    title: '石胜·狩胜峠十胜大平原俯瞰',
    badge: '🏔️ 狩胜峠牧野 · 下行选右窗',
    fromStationId: 'tomamu',
    toStationId: 'obihiro',
    seatSide: '札幌→钏路在穿越新狩胜隧道出山后选右侧 D 席俯瞰壮阔十胜棋盘农田',
    description: '跨过苫鹉高山森林与深长隧道后海拔迅速下降，眼底铺开日本面积第一的农业原野。',
    camera: { center: [142.84, 43.02], zoom: 9.7, pitch: 45, bearing: 110 },
  },
  {
    id: 'kushiro-wetland',
    routeId: 'sl-fuyu-shitsugen',
    title: '钏路湿原丹顶鹤雪原漫行段',
    badge: '🦢 钏路湿原 · 达尔玛炉暖风窗',
    fromStationId: 'higashi-kushiro',
    toStationId: 'toro',
    seatSide: '两侧均为广阔冰雪湿地与钏路川河曲，野生丹顶鹤与虾夷鹿频现草甸林边',
    description: '黑烟腾空的蒸汽机车牵引怀旧客车缓缓切开无垠雪原，车厢内炭火鱿鱼香气飘荡。',
    camera: { center: [144.46, 43.11], zoom: 11.2, pitch: 42, bearing: 20 },
  },
];

export const ROUTE_ELEVATION_PROFILES: Record<string, ElevationStop[]> = {
  'high-rail-1375': [
    { station: '小渊泽', elevationM: 887 },
    { station: '清里', elevationM: 1275 },
    { station: '野边山', elevationM: 1345, note: 'JR 最高车站 · 附近达 1,375m' },
    { station: '小诸', elevationM: 663 },
  ],
  'hakone-tozan': [
    { station: '小田原', elevationM: 14 },
    { station: '箱根汤本', elevationM: 96 },
    { station: '塔之泽', elevationM: 165 },
    { station: '大平台', elevationM: 349, note: '之字折返站' },
    { station: '宫之下', elevationM: 436 },
    { station: '小涌谷', elevationM: 523 },
    { station: '强罗', elevationM: 541, note: '攀升坡度最大 80‰' },
  ],
  'aso-boy': [
    { station: '熊本', elevationM: 7 },
    { station: '立野', elevationM: 290, note: '立野峡谷之字爬坡' },
    { station: '阿苏', elevationM: 498 },
    { station: '宫地', elevationM: 536, note: '阿苏火山口破火山口外轮山谷' },
  ],
  hida: [
    { station: '名古屋', elevationM: 4 },
    { station: '美浓太田', elevationM: 78 },
    { station: '下吕', elevationM: 369 },
    { station: '高山', elevationM: 573, note: '飞驒山谷高地枢纽' },
    { station: '富山', elevationM: 10 },
  ],
  ozora: [
    { station: '札幌', elevationM: 17 },
    { station: '南千岁', elevationM: 23 },
    { station: '追分', elevationM: 50 },
    { station: '新夕张', elevationM: 125 },
    { station: '苫鹉', elevationM: 538, note: '道央与道东分水岭石胜高地' },
    { station: '新得', elevationM: 195 },
    { station: '带广', elevationM: 41 },
    { station: '钏路', elevationM: 3 },
  ],
  nanpu: [
    { station: '冈山', elevationM: 5 },
    { station: '儿岛', elevationM: 12, note: '濑户大桥入口' },
    { station: '多度津', elevationM: 5 },
    { station: '琴平', elevationM: 52 },
    { station: '阿波池田', elevationM: 123 },
    { station: '大步危', elevationM: 192, note: '吉野川峡谷纵贯穿山段' },
    { station: '高知', elevationM: 4 },
  ],
  'sennen-monogatari': [
    { station: '多度津', elevationM: 5 },
    { station: '琴平', elevationM: 52 },
    { station: '阿波池田', elevationM: 123 },
    { station: '大步危', elevationM: 192, note: '祖谷大步危峡谷谷底' },
  ],
  azusa: [
    { station: '新宿', elevationM: 38 },
    { station: '八王子', elevationM: 105 },
    { station: '大月', elevationM: 358 },
    { station: '甲府', elevationM: 273 },
    { station: '小渊泽', elevationM: 887, note: '中央东线最高越岭高原' },
    { station: '茅野', elevationM: 790 },
    { station: '松本', elevationM: 586 },
  ],
  yakumo: [
    { station: '冈山', elevationM: 5 },
    { station: '仓敷', elevationM: 8 },
    { station: '备中高梁', elevationM: 74 },
    { station: '新见', elevationM: 210, note: '伯备线中国山地垭口' },
    { station: '米子', elevationM: 5 },
    { station: '松江', elevationM: 5 },
    { station: '出云市', elevationM: 6 },
  ],
  'sl-yamaguchi': [
    { station: '新山口', elevationM: 8 },
    { station: '山口', elevationM: 41 },
    { station: '长门峡', elevationM: 190 },
    { station: '津和野', elevationM: 170, note: '攀爬田代峠越过中国山地' },
  ],
  kirishima: [
    { station: '宫崎', elevationM: 8 },
    { station: '都城', elevationM: 147 },
    { station: '雾岛神宫', elevationM: 185, note: '雾岛火山南麓高地' },
    { station: '国分', elevationM: 16 },
    { station: '鹿儿岛中央', elevationM: 6 },
  ],
};

function approxDistSq(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const kx = Math.cos(((lat1 + lat2) * 0.5 * Math.PI) / 180) * 111.32;
  const ky = 111.32;
  const dx = (lng2 - lng1) * kx;
  const dy = (lat2 - lat1) * ky;
  return dx * dx + dy * dy;
}

function stitchRouteCoords(routes: RouteCollection, targetRouteId: string): [number, number][][] {
  const segs: [number, number][][] = [];
  for (const f of routes.features) {
    if (getRouteKey(f.properties) !== targetRouteId) continue;
    if (f.geometry.type === 'LineString') {
      segs.push(f.geometry.coordinates as [number, number][]);
    } else if (f.geometry.type === 'MultiLineString') {
      for (const ring of f.geometry.coordinates) {
        segs.push(ring as [number, number][]);
      }
    }
  }
  return segs;
}

function closestCoordIdx(coords: [number, number][], lng: number, lat: number): { idx: number; d2: number } {
  let bestIdx = 0;
  let bestD2 = Infinity;
  for (let i = 0; i < coords.length; i++) {
    const d2 = approxDistSq(coords[i][0], coords[i][1], lng, lat);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestIdx = i;
    }
  }
  return { idx: bestIdx, d2: bestD2 };
}

function midpointAlongSlice(slice: [number, number][]): [number, number] {
  if (slice.length === 1) return slice[0];
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < slice.length - 1; i++) {
    const len = Math.sqrt(approxDistSq(slice[i][0], slice[i][1], slice[i + 1][0], slice[i + 1][1]));
    segLens.push(len);
    total += len;
  }
  if (total <= 0) return slice[Math.floor(slice.length / 2)];
  const half = total * 0.5;
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    if (acc + segLens[i] >= half && segLens[i] > 0) {
      const t = (half - acc) / segLens[i];
      return [
        slice[i][0] + (slice[i + 1][0] - slice[i][0]) * t,
        slice[i][1] + (slice[i + 1][1] - slice[i][1]) * t,
      ];
    }
    acc += segLens[i];
  }
  return slice[Math.floor(slice.length / 2)];
}

function cleanScenicPinLabel(badge: string): string {
  const head = badge.split('·')[0]?.trim() ?? badge;
  const stripped = head.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  return `📷 观景段 · ${stripped || head}`;
}

export interface ScenicOverlayData {
  lines: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  points: GeoJSON.FeatureCollection<GeoJSON.Point>;
}

export const EMPTY_SCENIC_OVERLAY: ScenicOverlayData = {
  lines: { type: 'FeatureCollection', features: [] },
  points: { type: 'FeatureCollection', features: [] },
};

/**
 * Extracts soft ambient underlay LineString features + midpoint viewpoint Point features
 * for each ScenicCorridor matching `selectedRouteId`, keeping the route's own track style intact.
 */
export function buildScenicOverlayGeoJSON(
  routes: RouteCollection,
  selectedRouteId: string | null
): ScenicOverlayData {
  if (!selectedRouteId) return EMPTY_SCENIC_OVERLAY;

  const corridors = SCENIC_CORRIDORS.filter((c) => c.routeId === selectedRouteId);
  if (corridors.length === 0) return EMPTY_SCENIC_OVERLAY;

  const segs = stitchRouteCoords(routes, selectedRouteId);
  if (segs.length === 0) return EMPTY_SCENIC_OVERLAY;

  // Merge contiguous segment chains cleanly (or fall back to the segment containing both stations)
  const remaining = segs.map((s) => s.slice());
  const chains: [number, number][][] = [];
  while (remaining.length > 0) {
    const cur = remaining.shift()!;
    let progressed = true;
    while (progressed && remaining.length > 0) {
      progressed = false;
      for (let i = 0; i < remaining.length; i++) {
        const cand = remaining[i];
        const head = cur[0];
        const tail = cur[cur.length - 1];
        if (approxDistSq(tail[0], tail[1], cand[0][0], cand[0][1]) < 4) {
          cur.push(...cand.slice(1));
          remaining.splice(i, 1);
          progressed = true;
          break;
        }
        if (approxDistSq(tail[0], tail[1], cand[cand.length - 1][0], cand[cand.length - 1][1]) < 4) {
          cur.push(...cand.slice().reverse().slice(1));
          remaining.splice(i, 1);
          progressed = true;
          break;
        }
        if (approxDistSq(head[0], head[1], cand[cand.length - 1][0], cand[cand.length - 1][1]) < 4) {
          cur.unshift(...cand.slice(0, -1));
          remaining.splice(i, 1);
          progressed = true;
          break;
        }
        if (approxDistSq(head[0], head[1], cand[0][0], cand[0][1]) < 4) {
          cur.unshift(...cand.slice().reverse().slice(0, -1));
          remaining.splice(i, 1);
          progressed = true;
          break;
        }
      }
    }
    chains.push(cur);
  }

  const lineFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  const pointFeatures: GeoJSON.Feature<GeoJSON.Point>[] = [];
  for (const corridor of corridors) {
    const stA = STATION_BY_ID[corridor.fromStationId];
    const stB = STATION_BY_ID[corridor.toStationId];
    if (!stA || !stB) continue;

    let bestChain: [number, number][] | null = null;
    let bestIA = 0;
    let bestIB = 0;
    let bestSumD2 = Infinity;

    for (const ch of chains) {
      if (ch.length < 2) continue;
      const a = closestCoordIdx(ch, stA.lng, stA.lat);
      const b = closestCoordIdx(ch, stB.lng, stB.lat);
      const sum = a.d2 + b.d2;
      if (sum < bestSumD2 && a.idx !== b.idx) {
        bestSumD2 = sum;
        bestChain = ch;
        bestIA = a.idx;
        bestIB = b.idx;
      }
    }

    if (!bestChain) continue;
    const lo = Math.min(bestIA, bestIB);
    const hi = Math.max(bestIA, bestIB);
    const slice = bestChain.slice(lo, hi + 1);
    if (slice.length < 2) continue;

    const sharedProps = {
      id: corridor.id,
      routeId: corridor.routeId,
      badge: corridor.badge,
      pinLabel: cleanScenicPinLabel(corridor.badge),
      title: corridor.title,
      camLng: corridor.camera.center[0],
      camLat: corridor.camera.center[1],
      camZoom: corridor.camera.zoom,
      camPitch: corridor.camera.pitch ?? 44,
      camBearing: corridor.camera.bearing ?? 0,
    };

    lineFeatures.push({
      type: 'Feature',
      properties: sharedProps,
      geometry: {
        type: 'LineString',
        coordinates: slice,
      },
    });

    pointFeatures.push({
      type: 'Feature',
      properties: sharedProps,
      geometry: {
        type: 'Point',
        coordinates: midpointAlongSlice(slice),
      },
    });
  }

  return {
    lines: { type: 'FeatureCollection', features: lineFeatures },
    points: { type: 'FeatureCollection', features: pointFeatures },
  };
}
