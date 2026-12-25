import type { Season } from '@/hooks/useMapState';
import type { TripLeg } from '@/hooks/useTrip';
import { FARE_LEG_BY_ID } from '@/data/fare_legs';
import {
  addDaysToPlainDate,
  formatPlainDateCn,
  formatPlainDateISO,
  parsePlainDate,
  plainDateToDoy,
  seasonFromMonth,
  type PlainDate,
  type RailCategory,
  type RouteCategoryTag,
} from '@/lib/plainDate';

export type { PlainDate, RailCategory, RouteCategoryTag };
export {
  addDaysToPlainDate,
  formatPlainDateCn,
  formatPlainDateISO,
  parsePlainDate,
  plainDateToDoy,
  seasonFromMonth,
};

export interface PeakReservedPeriod {
  id: string;
  label: string;
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD
  lines: string;
  detail: string;
  verifiedAt: string;
}

/**
 * JR Central / JR West official Nozomi (Tokaido & Sanyo Shinkansen)
 * all-reserved-seating peak periods for 2026-2027.
 */
export const SHINKANSEN_PEAK_ALL_RESERVED_PERIODS: PeakReservedPeriod[] = [
  {
    id: 'gw-2026',
    label: '2026 黄金周',
    start: '2026-04-24',
    end: '2026-05-06',
    lines: '东海道·山阳新干线「希望号 Nozomi」',
    detail: '全车指定席（原自由席车厢取消自由席），未持指定席券仅可立席站乘普通车通道。光号 Hikari / 回声号 Kodama 仍设自由席。',
    verifiedAt: '2026-11-14',
  },
  {
    id: 'obon-2026',
    label: '2026 盂兰盆节',
    start: '2026-08-07',
    end: '2026-08-16',
    lines: '东海道·山阳新干线「希望号 Nozomi」',
    detail: '全车指定席，建议提前 1 个月于 SmartEX / e5489 预约。持 JR Pass 乘希望号/瑞穗号需另购专用附加券（不能仅凭自由席通行）。',
    verifiedAt: '2026-11-14',
  },
  {
    id: 'yearend-2026',
    label: '2026–2027 年末年始',
    start: '2026-12-25',
    end: '2027-01-05',
    lines: '东海道·山阳新干线「希望号 Nozomi」',
    detail: '全车指定席（含跨年高峰），无自由席。SmartEX 与 e5489 于乘车前 1 个月日本时间 10:00 放票。',
    verifiedAt: '2026-11-14',
  },
];

export interface BookingPortal {
  name: string;
  url: string;
  windowHint: string;
}

const PORTALS: Record<string, BookingPortal> = {
  smartex: {
    name: 'SmartEX / e5489',
    url: 'https://smart-ex.jp/en/',
    windowHint: '乘车前 1 个月 10:00 (JST) 发售（SmartEX 支持特大行李席选座及更早预登记）',
  },
  e5489: {
    name: 'JR 西日本 e5489',
    url: 'https://www.westjr.co.jp/global/en/ticket/overview/',
    windowHint: '乘车前 1 个月 10:00 (JST) 全国统一发售',
  },
  ekinet: {
    name: 'JR-EAST Train Reservation / えきねっと',
    url: 'https://www.eki-net.com/en/jreast-train-reservation/Top/Index',
    windowHint: '乘车前 1 个月 10:00 (JST) 发售（支持提前 1 周受理预申请）',
  },
  jrkyushu: {
    name: 'JR 九州 ネット予約 / e5489',
    url: 'https://www.jrkyushu.co.jp/english/booking/index.html',
    windowHint: '乘车前 1 个月 10:00 (JST) 发售（官网座席表可直接勾选海/山侧座席）',
  },
  jrshikoku_e5489: {
    name: 'e5489 / JR 四国',
    url: 'https://www.jr-shikoku.co.jp/global/en/',
    windowHint: '乘车券于 1 个月前 10:00 在 e5489 发售；餐食需另于 1 个月前–4 日前经 tabiwa / JR 四国 Tour 预约',
  },
  jrhokkaido_ekinet: {
    name: 'えきねっと / JR 北海道',
    url: 'https://www.jrhokkaido.co.jp/global/english/ticket/online.html',
    windowHint: '乘车前 1 个月 10:00 (JST) 于 JR-EAST Train Reservation / えきねっと发售',
  },
  tohoku_emotion_web: {
    name: 'のってたのしい列車官网（网络限定）',
    url: 'https://www.jreast.co.jp/railway/joyful/tohoku.html',
    windowHint: '全席旅行商品套票（含车资与餐饮），须于乘车前 4 日前官网预约，车站窗口通常不售',
  },
  setsugekka_web: {
    name: '越后心动铁道官网预约',
    url: 'https://www.echigo-tokimeki.co.jp/setsugekka/',
    windowHint: '通常于乘车前 3 个月 1 日起仅限官网在线预约（含餐食套票）',
  },
  cruise_lottery: {
    name: '官方旅行商品·抽签制',
    url: 'https://www.jreast.co.jp/',
    windowHint: '不作为普通车票于窗口发售，需提前数月–半年参与官方当期募集抽签',
  },
  willer_tango: {
    name: 'WILLER TRAVEL / 京都丹后铁道',
    url: 'https://trains.willer.co.jp/',
    windowHint: '乘车前 3 个月同日 10:00 (JST) 起可于官网预约',
  },
  sagano_web: {
    name: '嵯峨野观光铁道 / e5489',
    url: 'https://www.sagano-kanko.co.jp/tc/',
    windowHint: '全车指定席，乘车前 1 个月 10:00 官网 / e5489 同步发售',
  },
  odakyu: {
    name: '小田急 EMot / 官网购票',
    url: 'https://www.odakyu.jp/sc/passes/hakone/',
    windowHint: '浪漫特快特急券于乘车前 1 个月 10:00 (JST) 发售（展望席极其抢手）',
  },
  tobu: {
    name: '东武铁道特急预约官网',
    url: 'https://www.tobu.co.jp/cn/express_info/',
    windowHint: '乘车前 1 个月 09:00 / 10:00 起于东武官网发售（包厢等特色席位需早订）',
  },
  kintetsu: {
    name: '近铁电车特急预约官网',
    url: 'https://www.ticket.kintetsu.co.jp/vs/en/T/TZZ/TZZ10.do?op=tDisplayVisitorMenu',
    windowHint: '乘车前 1 个月 10:30 (JST) 起可在线选座购买特急券（需另购基础乘车券或周游券）',
  },
  seibu: {
    name: '西武铁道 Smooz 官网',
    url: 'https://www.seiburailway.jp/railways/tourist/chinese/',
    windowHint: '乘车前 1 个月 07:00 (JST) 起可在线购买 Laview 特急券',
  },
  nankai: {
    name: '南海电铁官网 / 机场窗口',
    url: 'https://www.howto-osaka.com/cn/',
    windowHint: '可于南海官网购买 Rapi:t 特急指定席兑换券或现场购票',
  },
  ic_direct: {
    name: '交通 IC 卡 / 现场购票',
    url: 'https://www.jreast.co.jp/multi/cn/pass/suica.html',
    windowHint: '无需提前预约指定席，刷 Suica / PASMO / ICOCA 或站内购票即可乘车',
  },
};

export interface RouteOperationsInfo {
  categories: RouteCategoryTag[];
  seasons: Season[];
  seasonalNote: string;
  scheduleSummary: string;
  booking: BookingPortal;
  oversizedBaggageRule?: string;
  scenicSeatTip?: string;
  verifiedAt: string;
}

const BAGGAGE_160_RULE =
  '三边之和 160–250 cm 特大行李须免费提前预约「特大行李放置区座席」，未预约上车加收 ¥1,000（超 250 cm 禁带）';

export const ROUTE_OPERATIONS: Record<string, RouteOperationsInfo> = {
  'tokaido-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行；三大旺季希望号实行全车指定席',
    scheduleSummary: '每日高频开行（高峰数分钟一班）',
    booking: PORTALS.smartex,
    oversizedBaggageRule: BAGGAGE_160_RULE,
    scenicSeatTip: '普通车厢选 E 席、绿色车厢选 D 席（因折返座椅自动转向，往返东京↔新大阪双向均面朝富士山）',
    verifiedAt: '2026-11-14',
  },
  'sanyo-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行；三大旺季希望号实行全车指定席',
    scheduleSummary: '每日高频开行（与东海道·九州新干线直通）',
    booking: PORTALS.smartex,
    oversizedBaggageRule: BAGGAGE_160_RULE,
    verifiedAt: '2026-11-14',
  },
  'tohoku-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行；隼号 Hayabusa / 小町号全车指定席',
    scheduleSummary: '每日开行（隼号全车指定席，山彦号设部分自由席）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'hokkaido-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（经青函隧道，全车指定席）',
    scheduleSummary: '每日开行（全车指定席，含立席特定特急券机制）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'kyushu-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行；瑞穗号·樱号接驳关西/九州',
    scheduleSummary: '每日高频开行',
    booking: PORTALS.jrkyushu,
    oversizedBaggageRule: BAGGAGE_160_RULE,
    verifiedAt: '2026-11-14',
  },
  'joetsu-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行；冬季增加越后汤泽·Gala 汤泽滑雪班次',
    scheduleSummary: '每日开行（冬季滑雪季加密班次）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'hokuriku-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（已延伸至福井·敦贺）；光辉号全车指定席',
    scheduleSummary: '每日高频开行（光辉号全车指定席，白鹰号含自由席）',
    booking: {
      name: 'えきねっと / e5489',
      url: 'https://www.eki-net.com/en/jreast-train-reservation/Top/Index',
      windowHint: '东京↔金泽·敦贺段同时可由 JR 东日本えきねっと与 JR 西日本 e5489 预约',
    },
    verifiedAt: '2026-11-14',
  },
  'akita-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席，盛冈与隼号解联）',
    scheduleSummary: '每日开行（全车指定席）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'yamagata-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席；冬季注意积雪延误公告）',
    scheduleSummary: '每日开行（全车指定席）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'nishi-kyushu-shinkansen': {
    categories: ['shinkansen'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（武雄温泉同台换乘接力海鸥号）',
    scheduleSummary: '每日开行（含指定席与自由席）',
    booking: PORTALS.jrkyushu,
    oversizedBaggageRule: BAGGAGE_160_RULE,
    verifiedAt: '2026-11-14',
  },
  'haruka-express': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（连接关西机场与京都/新大阪）',
    scheduleSummary: '每日约 30 分钟一班',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'yufuin-no-mori': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席，樱花/红叶季需开票即抢）',
    scheduleSummary: '每日 3 往复（全车指定席）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '博多→由布院选右侧 D 席可顺览慈恩瀑布与丰后森机关库；返程看同侧可对应选 A 席',
    verifiedAt: '2026-11-14',
  },
  'resort-shirakami': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '春–秋季多日开行，冬季缩减为周末及特定日开行',
    scheduleSummary: '全车指定席（4–11 月班次密集，冬季仅特定日/周末）',
    booking: PORTALS.ekinet,
    scenicSeatTip: 'A 席为五能线日本海绝景侧（含包厢靠窗亦面向海侧）',
    verifiedAt: '2026-11-14',
  },
  'sunrise-izumo': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每晚开行（日本现存唯一定期寝台特急）',
    scheduleSummary: '每日夜间 1 往复（全车指定席/寝台，Nobi-nobi 亦需指定券）',
    booking: {
      name: 'e5489 / 窗口 10 时抢票',
      url: 'https://www.westjr.co.jp/global/en/ticket/overview/',
      windowHint: '乘车前 1 个月 10:00 (JST) 全国秒抢（单人包厢极抢手，e5489 可直接在线订）',
    },
    verifiedAt: '2026-11-14',
  },
  'sunrise-seto': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每晚开行（于冈山站与出云号解联，部分日期延驶琴平）',
    scheduleSummary: '每日夜间 1 往复（全车指定席/寝台）',
    booking: {
      name: 'e5489 / 窗口 10 时抢票',
      url: 'https://www.westjr.co.jp/global/en/ticket/overview/',
      windowHint: '乘车前 1 个月 10:00 (JST) 发售（濑户大桥日出段建议订南向海景包厢）',
    },
    verifiedAt: '2026-11-14',
  },
  'aso-boy': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '周末及节假日为主（旅游旺季增开平日班次）',
    scheduleSummary: '周六日及国定假日为主（全车指定席）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '行进方向右侧（CD 席）最利于观赏立野折返峡谷与阿苏五岳火山群',
    verifiedAt: '2026-11-14',
  },
  'kuroshio': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席）',
    scheduleSummary: '每日多班（全车指定席，含 Panda Kuroshio 彩绘车）',
    booking: PORTALS.e5489,
    scenicSeatTip: '新大阪→白滨/新宫下行选普通 D 席（绿色车厢选 C 席）为太平洋海侧；返程上行选 A 席',
    verifiedAt: '2026-11-14',
  },
  'saphir-odoriko': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日或以周末·特定日为中心开行（全车绿色/高级绿色席）',
    scheduleSummary: '每天 1 号/2 号定期开行，其余多周末增发',
    booking: {
      name: 'えきねっと（包厢需窗口）',
      url: 'https://www.eki-net.com/en/jreast-train-reservation/Top/Index',
      windowHint: '1 号车高级绿色及 5–8 号车可于えきねっと购买；2–3 号车绿色包厢须于指定席售票机或绿色窗口购买',
    },
    verifiedAt: '2026-11-14',
  },
  'thunderbird': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（全车指定席，敦贺同台换乘北陆新干线）',
    scheduleSummary: '每日约每小时 1–2 班（全车指定席）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'azusa': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（全车指定席，未指定座位特急券仅限坐未亮绿灯空位）',
    scheduleSummary: '每日约 30–60 分钟一班',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'sonic': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行',
    scheduleSummary: '每日约 30 分钟一班（含自由席与指定席）',
    booking: PORTALS.jrkyushu,
    verifiedAt: '2026-11-14',
  },
  'spacia-x': {
    categories: ['limited_express', 'private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（日光红叶季极其抢手，非 JR 私铁）',
    scheduleSummary: '每日多班（全车指定席，6 种特色座席）',
    booking: PORTALS.tobu,
    verifiedAt: '2026-11-14',
  },
  'romancecar': {
    categories: ['limited_express', 'private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席；周游券持有人亦须另购特急券）',
    scheduleSummary: '每日多班（20–40 分钟一班，GSE 展望席极其热门）',
    booking: PORTALS.odakyu,
    verifiedAt: '2026-11-14',
  },
  'a-train': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '周末及节假日为主运行',
    scheduleSummary: '周六日及节假日每日 2–3 往复（全车指定席）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '熊本→三角选左侧 C·D 席（返程选右侧），饱览有明海与御舆来海岸日落海景',
    verifiedAt: '2026-11-14',
  },
  'shukura': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn'],
    seasonalNote: '春–秋季（多为金曜·周末·节假日）运行，12–2 月冬季例行停运休整',
    scheduleSummary: '周五·周六·周日及节假日临时运行（冬季停运期多在 12–2 月）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'high-rail-1375': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '以周末及节假日为主（暑期与观光季增开平日，「星空号」主打夜间观星）',
    scheduleSummary: '周末及旺季每日开行（全车指定席）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'ibusuki-tamatebako': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日 3 往复开行（全车指定席）',
    scheduleSummary: '每日 3 往复（全车指定席）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '鹿儿岛中央→指宿选左侧、返程选右侧，可直接面朝锦江湾与樱岛景致',
    verifiedAt: '2026-11-14',
  },
  'umisachi-yamasachi': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '以周末·节假日为中心每日 1 往复（旺季增开平日）',
    scheduleSummary: '周六日及节假日 1 往复（全车指定席为主）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '宫崎→南乡选行进左侧、返程选右侧，赏日南海岸太平洋与鬼之洗衣板地貌',
    verifiedAt: '2026-11-14',
  },
  'seven-stars': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '顶级邮轮列车（1 泊 2 日 / 3 泊 4 日周游，全年分季募集）',
    scheduleSummary: '按官方旅行行程发班（高倍率事前抽签制）',
    booking: { ...PORTALS.cruise_lottery, url: 'https://www.cruisetrain-sevenstars.jp/' },
    verifiedAt: '2026-11-14',
  },
  'twilight-mizukaze': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '顶级邮轮列车（山阴·山阳周游线路，全年分季募集）',
    scheduleSummary: '按官方旅行行程发班（高倍率事前抽签制）',
    booking: { ...PORTALS.cruise_lottery, url: 'https://www.twilightexpress-mizukaze.jp/' },
    verifiedAt: '2026-11-14',
  },
  'shiki-shima': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn'],
    seasonalNote: '顶级邮轮列车（春夏秋 3 晚 4 日东北·北海道行程，经青函隧道往返函馆与登别）',
    scheduleSummary: '春/夏/秋按官方行程发班（高倍率事前抽签制）',
    booking: { ...PORTALS.cruise_lottery, url: 'https://www.jreast.co.jp/shiki-shima/' },
    verifiedAt: '2026-12-25',
  },
  'shiki-shima-winter': {
    categories: ['scenic_sleeper'],
    seasons: ['winter'],
    seasonalNote: '顶级邮轮列车（冬季限定 2 晚 3 日东北雪景与工艺环线）',
    scheduleSummary: '冬季（12–3月）按官方行程发班（高倍率事前抽签制）',
    booking: { ...PORTALS.cruise_lottery, url: 'https://www.jreast.co.jp/shiki-shima/' },
    verifiedAt: '2026-12-25',
  },
  'hinotori': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（全车指定席，非 JR 私铁）',
    scheduleSummary: '每日约整点 1 班往返名阪',
    booking: PORTALS.kintetsu,
    verifiedAt: '2026-11-14',
  },
  'shimakaze': {
    categories: ['scenic_sleeper', 'private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '原则每日（每周特定周三等轮休）往返大阪/京都/名古屋—贤岛',
    scheduleSummary: '每日 1 往复（每周停休约 1 天；全车观光指定席）',
    booking: PORTALS.kintetsu,
    verifiedAt: '2026-11-14',
  },
  'aoniyoshi': {
    categories: ['scenic_sleeper', 'private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '除周四等每周一天例行休运外每日运行（非 JR 私铁）',
    scheduleSummary: '每周休 1 天外每日多班（全车指定席；含 3–4 人沙龙席）',
    booking: PORTALS.kintetsu,
    verifiedAt: '2026-11-14',
  },
  'hanayome-noren': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '2026年10月–2027年2月起周末为中心恢复1日2往复常规运行；车辆预计于2028年夏退役',
    scheduleSummary: '周五·周六日及节假日为主（全车指定席）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'setsugekka': {
    categories: ['scenic_sleeper', 'private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '周末及节假日为主（含冬季雪景主题班次，非 JR 地方私铁）',
    scheduleSummary: '周六日及节假日 1 往复（含上午/下午餐食行程）',
    booking: PORTALS.setsugekka_web,
    verifiedAt: '2026-11-14',
  },
  'tohoku-emotion': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '以周五·周六·周日·节假日为中心全年各季运行',
    scheduleSummary: '周末节假日 1 往复（全程美食餐车）',
    booking: PORTALS.tohoku_emotion_web,
    verifiedAt: '2026-11-14',
  },
  'iyonada-monogatari': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '周末及节假日为主（部分季中周五加开），串联下滩海滨日落名景',
    scheduleSummary: '周六日及节假日每日 2 往复（全车指定席/绿色包厢）',
    booking: PORTALS.jrshikoku_e5489,
    verifiedAt: '2026-11-14',
  },
  'sennen-monogatari': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '周五·周六日及节假日为中心开行（全车绿色指定席）',
    scheduleSummary: '周五至周日及节假日每日 1 往复',
    booking: PORTALS.jrshikoku_e5489,
    verifiedAt: '2026-11-14',
  },
  'hida': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（HC85 系全车混合动力）',
    scheduleSummary: '每日约每小时 1 班',
    booking: PORTALS.e5489,
    scenicSeatTip: '名古屋→高山/富山方向选 A 席（右侧飞驒川与中山七里峡谷）；高山南下返程选 D 席',
    verifiedAt: '2026-11-14',
  },
  'nanki': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（经私铁伊势铁道河原田—津段）',
    scheduleSummary: '每日 4 往复（含自由席与指定席）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'super-hakuto': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席；经私铁智头急行线）',
    scheduleSummary: '每日约 2 小时 1 班（全车指定席）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'hokuto': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席，洞爷/登别/新函馆北斗干线）',
    scheduleSummary: '每日多班（全车指定席）',
    booking: PORTALS.jrhokkaido_ekinet,
    verifiedAt: '2026-11-14',
  },
  'sl-yamaguchi': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn'],
    seasonalNote: '主要于 5–8 月及 10–12 月周末节假日开行（2026 年 9 月无营业运转，冬季深冬停运）',
    scheduleSummary: '春至初冬周末及节假日 1 往复（全车指定席；偶有 DL 代牵公告）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'sl-fuyu-shitsugen': {
    categories: ['scenic_sleeper'],
    seasons: ['winter'],
    seasonalNote: '冬季限定！2026 季于 1 月 17 日–3 月 15 日周末节假日及部分周四五开行',
    scheduleSummary: '仅限每年 1 月中旬–3 月中旬（全车指定席）',
    booking: PORTALS.jrhokkaido_ekinet,
    verifiedAt: '2026-11-14',
  },
  'sagano-romantic': {
    categories: ['scenic_sleeper', 'private_urban'],
    seasons: ['spring', 'summer', 'autumn'],
    seasonalNote: '3 月 1 日–12 月 29 日开行（多休周三，12/30–2 月底冬季停运；现役列车 2026-12-29 退役、2027 春换新车）',
    scheduleSummary: '3–12 月每日 8 往复左右（周三多定休，樱花红叶季每日运行）',
    booking: PORTALS.sagano_web,
    scenicSeatTip: '5 号车厢「富贵号 Rich」无窗全通透，秋枫与保津峡视野最佳但防雨需留意天气',
    verifiedAt: '2026-11-14',
  },
  'seibu-laview': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（全车指定席，非 JR 私铁）',
    scheduleSummary: '每日约 30–60 分钟一班',
    booking: PORTALS.seibu,
    verifiedAt: '2026-11-14',
  },
  'nankai-rapit': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（全车指定席，关西机场至难波）',
    scheduleSummary: '每日约 30 分钟一班',
    booking: PORTALS.nankai,
    verifiedAt: '2026-11-14',
  },
  'fuji-excursion': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（全车指定席，大月以南直通私铁富士急行线）',
    scheduleSummary: '每日早晚多往复（全车指定席，旺季常提前满席）',
    booking: PORTALS.ekinet,
    scenicSeatTip: '新宿→河口湖选行进右侧 D 席、返程回新宿选 A 席可正对近距离富士山景观',
    verifiedAt: '2026-11-14',
  },
  'hakone-tozan': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（初夏绣球花季与深秋红叶季最热门）',
    scheduleSummary: '每日约 15–20 分钟一班（无需预约，周游券可用）',
    booking: PORTALS.ic_direct,
    verifiedAt: '2026-11-14',
  },
  'hashidate': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（福知山以北进入私铁京都丹后铁道线）',
    scheduleSummary: '每日多往复（全车指定席）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'maizuru': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（常与城崎号/桥立号于绫部分割并发）',
    scheduleSummary: '每日多往复（全车指定席）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'tango-railway': {
    categories: ['scenic_sleeper', 'private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '丹后青松号每日普通车开行；赤松号多周二三/黑松号多周末假日需提前预约',
    scheduleSummary: '依黑松/赤松/青松车次排班（非 JR 私铁）',
    booking: PORTALS.willer_tango,
    verifiedAt: '2026-11-14',
  },
  'yamanote': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年高频都市环线',
    scheduleSummary: '每日 2–5 分钟一班',
    booking: PORTALS.ic_direct,
    verifiedAt: '2026-11-14',
  },
  'narita-express': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（全车指定席）',
    scheduleSummary: '每日约 30 分钟一班（全车指定席）',
    booking: PORTALS.ekinet,
    verifiedAt: '2026-11-14',
  },
  'enoden': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年高频运行（非 JR 私铁，江之电 1 日券/小田急江之岛镰仓周游券适用）',
    scheduleSummary: '每日约 12–14 分钟一班',
    booking: PORTALS.ic_direct,
    verifiedAt: '2026-11-14',
  },
  'ishizuchi': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日高频开行（濑户内沿岸往返高松—松山）',
    scheduleSummary: '每日约每小时 1 班（全四国 Pass 适用）',
    booking: PORTALS.e5489,
    verifiedAt: '2026-11-14',
  },
  'yui-rail': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年高频都市单轨（冲绳地区唯一轨道交通，非 JR）',
    scheduleSummary: '每日约 6–12 分钟一班',
    booking: PORTALS.ic_direct,
    verifiedAt: '2026-11-14',
  },
  'minatomirai': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年高频都市地下铁（非 JR 私铁）',
    scheduleSummary: '每日 3–10 分钟一班',
    booking: PORTALS.ic_direct,
    verifiedAt: '2026-11-14',
  },
  'yurikamome': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年高频无人驾驶海滨线（非 JR 第三部门）',
    scheduleSummary: '每日 4–8 分钟一班（可购一日券畅游台场·丰洲）',
    booking: PORTALS.ic_direct,
    verifiedAt: '2026-11-14',
  },
  'nichirin': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（787 系担当；佐伯—延冈「宗太郎越え」秘境段普通车极少，特急为过境刚需）',
    scheduleSummary: '每日约 10 往复（含直通博多/小仓的「日轮喜凯亚 Nichirin Seagaia」）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '大分→宫崎南下选行进左侧（东侧海景）、北上返程选右侧，臼杵湾及日向市—高锅段紧贴日向滩太平洋海岸',
    verifiedAt: '2026-11-18',
  },
  'kirishima': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（787 系 4 节编组，串联宫崎、雾岛神宫与鹿儿岛中央）',
    scheduleSummary: '每日 9 往复（另含国分—鹿儿岛中央区间车共 10 往复）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '宫崎→鹿儿岛中央选行进左侧（南侧）、返程选右侧，隼人—鹿儿岛段紧贴锦江湾海岸正面饱览樱岛活火山',
    verifiedAt: '2026-11-18',
  },
  'ozora': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（キハ261 系 1000 番台全车指定席，直达带广·钏路并接驳 SL 冬之湿原号）',
    scheduleSummary: '每日 6 往复（全车指定席，无自由席）',
    booking: PORTALS.jrhokkaido_ekinet,
    scenicSeatTip: '札幌→钏路方向新得—十胜清水（狩胜峠越山）选右侧（D席）俯瞰十胜大平原；钏路返程选左侧',
    verifiedAt: '2026-11-18',
  },
  'soya': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（日本最北端定期特急，キハ261 系 0 番台直达稚内）',
    scheduleSummary: '每日 1 往复（札幌—稚内，另有旭川起讫的サロベツ号 2 往复）',
    booking: PORTALS.jrhokkaido_ekinet,
    scenicSeatTip: '札幌→稚内方向幌延—南稚内段靠左侧（A席）可在晴天远眺日本海与利尻富士',
    verifiedAt: '2026-12-25',
  },
  'okhotsk': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（キハ283 系全车指定席，横穿石北峠连接札幌与鄂霍次克海侧的网走）',
    scheduleSummary: '每日 2 往复（札幌—网走，另有旭川—网走区间大雪号）',
    booking: PORTALS.jrhokkaido_ekinet,
    scenicSeatTip: '旭川→网走方向北见以东至网走湖畔（女满别—呼人）选左侧可近观网走湖与冬季冰面',
    verifiedAt: '2026-12-25',
  },
  'rapid-airport': {
    categories: ['private_urban'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年高频开行（北海道机场门户动脉，串联新千岁机场、札幌与小樽）',
    scheduleSummary: '日间每 10–12 分钟 1 班（含自由席与 u-seat 指定席）',
    booking: PORTALS.jrhokkaido_ekinet,
    scenicSeatTip: '札幌→小樽方向钱函—朝里—小樽筑港段选右侧可紧贴石狩湾海岸行驶',
    verifiedAt: '2026-12-25',
  },
  'shiretoko-mashu': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（沿钏路湿原、摩周湖方向与鄂霍次克海连通道东两端）',
    scheduleSummary: '每日 1 往复（钏路—网走，自由席为主）',
    booking: PORTALS.jrhokkaido_ekinet,
    scenicSeatTip: '钏路→网走方向北滨—知床斜里段选左侧紧贴鄂霍次克海（冬季可赏流冰）；钏路湿原段两侧皆宜',
    verifiedAt: '2026-12-25',
  },
  'hanasaki': {
    categories: ['scenic_sleeper'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（日本最东端“地球探索铁路”，沿湿原、厚岸湾与落石海岸驶向根室）',
    scheduleSummary: '每日 1 往复（快速花咲号，含普通车厢与自由席）',
    booking: PORTALS.jrhokkaido_ekinet,
    scenicSeatTip: '钏路→根室方向厚岸—落石段选右侧（南侧）饱览太平洋海崖、厚岸湖与野生鹿群',
    verifiedAt: '2026-12-25',
  },
  'furano-biei-norokko': {
    categories: ['scenic_sleeper'],
    seasons: ['summer', 'autumn'],
    seasonalNote: '夏秋季节限定观光慢行小火车（6 月—9 月为主，开放式展望车厢穿梭美瑛丘陵与富良野花海）',
    scheduleSummary: '运营季每日 3 往复（含旭川直达与美瑛—富良野区间）',
    booking: PORTALS.jrhokkaido_ekinet,
    scenicSeatTip: '旭川→富良野方向选右侧（山坡花田与十胜岳连峰视野最佳），开放式席位需提前划位',
    verifiedAt: '2026-12-25',
  },
  'nanpu': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（2700 系摆式气动车；部分班次为面包超人彩绘）',
    scheduleSummary: '每日约 14 往复（串联冈山新干线、濑户大桥与大步危峡谷）',
    booking: PORTALS.jrshikoku_e5489,
    scenicSeatTip: '冈山→高知在大步危—小步危段选右侧（A/D侧中靠西侧河谷窗，即向高知行进左侧为绝壁、吉野川主峡在阿波池田以南紧贴右侧A席方向，推荐查车次座位图选西侧）',
    verifiedAt: '2026-11-18',
  },
  'yakumo': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（273 系新型控倾电车，全车指定席、设木质半包厢）',
    scheduleSummary: '每日 15 往复（约每小时 1 班）',
    booking: PORTALS.e5489,
    scenicSeatTip: '冈山→出云市方向在松江—玉造温泉—宍道段选右侧（北窗）近距离赏宍道湖碧波与傍晚绝美夕阳',
    verifiedAt: '2026-11-18',
  },
  'midori': {
    categories: ['limited_express'],
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    seasonalNote: '全年每日开行（常与豪斯登堡号并结运行，于武雄温泉站同站台衔接西九州新干线）',
    scheduleSummary: '每日约 16 往复（早岐站进行站内调向折返）',
    booking: PORTALS.jrkyushu,
    scenicSeatTip: '博多名产陶瓷之乡有田至早岐段窗外田园起伏，换向后可留意早岐濑户海峡与佐世保军港景色',
    verifiedAt: '2026-11-18',
  },
};

export function matchesRailCategory(routeId: string, filter: RailCategory): boolean {
  if (filter === 'all') return true;
  const info = ROUTE_OPERATIONS[routeId];
  return info ? info.categories.includes(filter) : false;
}

export function isRouteOperatingInSeason(routeId: string, season: Season): boolean {
  const info = ROUTE_OPERATIONS[routeId];
  return info ? info.seasons.includes(season) : true;
}

export function checkDatePeakAllReserved(iso: string): PeakReservedPeriod | null {
  for (const period of SHINKANSEN_PEAK_ALL_RESERVED_PERIODS) {
    if (iso >= period.start && iso <= period.end) {
      return period;
    }
  }
  return null;
}

export function getPeakAlertsForTrip(startDate: string | undefined, days: number): {
  day: number;
  iso: string;
  period: PeakReservedPeriod;
}[] {
  if (!startDate || !parsePlainDate(startDate)) return [];
  const hits: { day: number; iso: string; period: PeakReservedPeriod }[] = [];
  for (let d = 1; d <= days; d++) {
    const pd = addDaysToPlainDate(startDate, d - 1);
    if (!pd) continue;
    const iso = formatPlainDateISO(pd);
    const period = checkDatePeakAllReserved(iso);
    if (period) hits.push({ day: d, iso, period });
  }
  return hits;
}

/**
 * Verified active private-railway passes complementary to JR Pass.
 * Discontinued products (e.g. Kanku Chikatoku) are explicitly omitted.
 */
export interface PrivateRailPassTip {
  id: string;
  name: string;
  operator: string;
  daysLabel: string;
  adultYen: number;
  childYen?: number;
  triggerRouteIds: string[];
  note: string;
  officialUrl: string;
  verifiedAt: string;
}

export const PRIVATE_RAIL_PASS_TIPS: PrivateRailPassTip[] = [
  {
    id: 'hakone-freepass',
    name: '箱根周游券 (Hakone Freepass)',
    operator: '小田急电铁',
    daysLabel: '2 日 / 3 日',
    adultYen: 7100,
    childYen: 1600,
    triggerRouteIds: ['romancecar', 'hakone-tozan'],
    note: '新宿发 2日 ¥7,100 / 3日 ¥7,500（小田原发 2日 ¥6,000 / 3日 ¥6,400），含登山电车·缆车·海贼船；乘浪漫特快须另购特急券。',
    officialUrl: 'https://www.odakyu.jp/sc/passes/hakone/',
    verifiedAt: '2026-11-14',
  },
  {
    id: 'enoshima-kamakura-freepass',
    name: '江之岛·镰仓周游券',
    operator: '小田急电铁',
    daysLabel: '当日有效',
    adultYen: 1640,
    triggerRouteIds: ['enoden'],
    note: '新宿出发成人 ¥1,640，含小田急往返及江之电全线当日无限次上下车。',
    officialUrl: 'https://www.odakyu.jp/sc/passes/enoshima_kamakura/',
    verifiedAt: '2026-11-14',
  },
  {
    id: 'tobu-nikko-pass',
    name: '东武日光周游券 (NIKKO PASS)',
    operator: '东武铁道',
    daysLabel: '2 日 / 4 日',
    adultYen: 3000,
    childYen: 1500,
    triggerRouteIds: ['spacia-x'],
    note: '世界遗产 2 日券 ¥3,000 / 全区域 4 日券 ¥8,000，含浅草往返基础车资；乘 Spacia X 须另加特急指定席费。',
    officialUrl: 'https://www.tobu.co.jp/cn/ticket/nikko/all.html',
    verifiedAt: '2026-11-14',
  },
  {
    id: 'kintetsu-rail-pass',
    name: '近铁电车周游券 (Kintetsu Rail Pass)',
    operator: '近畿日本铁道',
    daysLabel: '1 / 2 / 5 日',
    adultYen: 4900,
    childYen: 2450,
    triggerRouteIds: ['hinotori', 'shimakaze', 'aoniyoshi'],
    note: '1日 ¥1,900 / 2日 ¥3,700（京阪奈）/ 5日 ¥4,900（全线含伊势志摩·名古屋）/ 5日 Plus ¥6,700；乘火之鸟·志摩之风·青丹吉须另购特急券。',
    officialUrl: 'https://www.kintetsu.co.jp/foreign/chinese-han/ticket/',
    verifiedAt: '2026-11-14',
  },
  {
    id: 'seibu-chichibu-pass',
    name: '西武秩父漫游通票 (Chichibu Free Kippu)',
    operator: '西武铁道',
    daysLabel: '2 日有效',
    adultYen: 2540,
    childYen: 1190,
    triggerRouteIds: ['seibu-laview'],
    note: '池袋/西武新宿发 ¥2,540，含西武往返及秩父区间自由上下；乘 Laview 特急须另付特急券。',
    officialUrl: 'https://www.seiburailway.jp/railways/tourist/chinese/ticket/chichibu/',
    verifiedAt: '2026-11-14',
  },
];

export function findMatchingPrivatePasses(legs: TripLeg[]): PrivateRailPassTip[] {
  const routeSet = new Set<string>();
  for (const leg of legs) {
    const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
    if (!known) continue;
    for (const rId of known.routeIds) routeSet.add(rId);
  }
  if (routeSet.size === 0) return [];
  return PRIVATE_RAIL_PASS_TIPS.filter((tip) =>
    tip.triggerRouteIds.some((rId) => routeSet.has(rId))
  );
}
