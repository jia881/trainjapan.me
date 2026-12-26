import { FARE_LEG_BY_ID } from '@/data/fare_legs';
import type { SharedItinerary } from '@/hooks/useTrip';

export interface TripTemplate {
  id: string;
  title: string;
  regionLabel: string;
  days: number;
  highlight: string;
  recommendedPass: string;
  itinerary: SharedItinerary;
}

function validateLegs(legs: { day: number; legId: string }[]): { day: number; legId: string }[] {
  return legs.filter((l) => !!FARE_LEG_BY_ID[l.legId]);
}

export const TRIP_TEMPLATES: TripTemplate[] = [
  {
    id: 'kyushu-loop',
    title: '南九州火山与日向滩 4 日环线',
    regionLabel: '九州',
    days: 4,
    highlight: '博多→别府→宫崎日向滩→雾岛樱岛→指宿→新干线回博多',
    recommendedPass: '全九州 Pass 5日 / 东·南环线高回本',
    itinerary: {
      days: 4,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'hakata-beppu' },
        { day: 2, legId: 'oita-miyazaki' },
        { day: 3, legId: 'miyazaki-kagoshima' },
        { day: 4, legId: 'kagoshima-ibusuki' },
        { day: 4, legId: 'hakata-kagoshima' },
      ]),
    },
  },
  {
    id: 'golden-route',
    title: '东海道·关西经典 7 日黄金周游',
    regionLabel: '东海道·关西',
    days: 7,
    highlight: '成田机场→富士山河口湖→京都→大阪→关西机场往返',
    recommendedPass: '适合单买对比或部分关东近郊券',
    itinerary: {
      days: 7,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'narita-tokyo' },
        { day: 2, legId: 'shinjuku-kawaguchiko' },
        { day: 4, legId: 'tokyo-kyoto' },
        { day: 5, legId: 'kyoto-nara' },
        { day: 6, legId: 'kyoto-osaka' },
        { day: 7, legId: 'kix-kyoto' },
      ]),
    },
  },
  {
    id: 'hokuriku-arch',
    title: '北陆拱形·雪国古都 7 日穿行',
    regionLabel: '北陆·关西',
    days: 7,
    highlight: '东京→轻井泽→金泽兼六园→和仓温泉→敦贺→大阪关西机场',
    recommendedPass: '北陆拱形 Pass / JR 西日本券对比',
    itinerary: {
      days: 7,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'narita-tokyo' },
        { day: 2, legId: 'tokyo-karuizawa' },
        { day: 3, legId: 'tokyo-kanazawa' },
        { day: 4, legId: 'kanazawa-wakura' },
        { day: 5, legId: 'kanazawa-tsuruga' },
        { day: 5, legId: 'tsuruga-osaka' },
        { day: 7, legId: 'kix-kyoto' },
      ]),
    },
  },
  {
    id: 'sanin-shikoku',
    title: '山阳山阴八云号 × 四国南风 6 日',
    regionLabel: '中四国',
    days: 6,
    highlight: '新大阪→冈山→出云大社（273系八云）→高知大步危（南风）→广岛→博多',
    recommendedPass: '山阳&山阴 + 四国 / 全日本 Pass 深度比价',
    itinerary: {
      days: 6,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'osaka-okayama' },
        { day: 2, legId: 'okayama-izumo' },
        { day: 4, legId: 'okayama-kochi' },
        { day: 5, legId: 'osaka-hiroshima' },
        { day: 6, legId: 'hiroshima-hakata' },
      ]),
    },
  },
  {
    id: 'hokkaido-grand',
    title: '北海道大空湿原与函馆 5 日纵贯',
    regionLabel: '北海道',
    days: 5,
    highlight: '新千岁→小樽运河→带广豚丼→钏路 SL 湿原→大空号返札幌→函馆',
    recommendedPass: 'JR 北海道 Pass 5日 轻松大赚',
    itinerary: {
      days: 5,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'chitose-sapporo' },
        { day: 1, legId: 'sapporo-otaru' },
        { day: 2, legId: 'sapporo-kushiro' },
        { day: 3, legId: 'kushiro-shibecha' },
        { day: 4, legId: 'sapporo-hakodate' },
      ]),
    },
  },
  {
    id: 'setouchi-shikoku',
    title: '四国物语列车与濑户内海 4 日',
    regionLabel: '四国',
    days: 4,
    highlight: '冈山→高松→松山伊予滩海景→大步危千年物语→高知太平洋岸',
    recommendedPass: 'JR 四国铁路周游券 高回本闭环',
    itinerary: {
      days: 4,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'okayama-takamatsu' },
        { day: 2, legId: 'takamatsu-matsuyama' },
        { day: 3, legId: 'tadotsu-oboke' },
        { day: 4, legId: 'takamatsu-kochi' },
      ]),
    },
  },
  {
    id: 'kanto-fuji-izu-nikko',
    title: '关东富士山·伊豆·日光 5 日周游',
    regionLabel: '关东',
    days: 5,
    highlight: '成田机场→富士山河口湖→伊豆急下田海景→日光世界遗产→返成田机场',
    recommendedPass: 'JR 东京广域周游券 高性价比覆盖',
    itinerary: {
      days: 5,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'narita-tokyo' },
        { day: 2, legId: 'shinjuku-kawaguchiko' },
        { day: 3, legId: 'tokyo-shimoda' },
        { day: 4, legId: 'tokyo-nikko' },
        { day: 5, legId: 'narita-tokyo' },
      ]),
    },
  },
  {
    id: 'tohoku-shirakami',
    title: '东北新干线·五能线白神 6 日',
    regionLabel: '东北',
    days: 6,
    highlight: '成田→仙台松岛→秋田小町号→五能线白神度假号海景→新青森返东京',
    recommendedPass: 'JR 东日本铁路周游券（东北地区）轻松回本',
    itinerary: {
      days: 6,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'narita-tokyo' },
        { day: 2, legId: 'tokyo-sendai' },
        { day: 3, legId: 'tokyo-akita' },
        { day: 4, legId: 'akita-aomori' },
        { day: 6, legId: 'tokyo-shin-aomori' },
      ]),
    },
  },
  {
    id: 'kansai-kumano-shirahama',
    title: '关西·和歌山熊野·白滨 5 日',
    regionLabel: '关西',
    days: 5,
    highlight: '新大阪→白滨温泉→纪伊胜浦那智瀑布→南纪号经伊势神宫→奈良京都大阪',
    recommendedPass: '伊势·熊野·和歌山地区周游券 5日 超值',
    itinerary: {
      days: 5,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'osaka-shirahama' },
        { day: 2, legId: 'shinosaka-kiikatsuura' },
        { day: 3, legId: 'nagoya-katsuura' },
        { day: 4, legId: 'nagoya-iseshi' },
        { day: 5, legId: 'kyoto-nara' },
        { day: 5, legId: 'kyoto-osaka' },
      ]),
    },
  },
  {
    id: 'sanin-izumo-tottori-amanohashidate',
    title: '山阴出云·鸟取·天桥立 5 日',
    regionLabel: '中国·四国',
    days: 5,
    highlight: '京都→天桥立→城崎温泉→鸟取砂丘（超级白兔）→出云大社（八云号）→冈山大阪',
    recommendedPass: '山阳&山阴地区周游券 7日 轻松大赚',
    itinerary: {
      days: 5,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'kyoto-amanohashidate' },
        { day: 2, legId: 'kyoto-kinosaki' },
        { day: 3, legId: 'kyoto-tottori' },
        { day: 4, legId: 'okayama-izumo' },
        { day: 5, legId: 'osaka-okayama' },
      ]),
    },
  },
  {
    id: 'kyushu-grand-traverse',
    title: '九州北南全纵贯 7 日大环线',
    regionLabel: '九州',
    days: 7,
    highlight: '博多→西九州新干线长崎→由布院之森→阿苏男孩→熊本鹿儿岛指宿玉手箱→博多',
    recommendedPass: '全九州铁路周游券 5日/7日 强推',
    itinerary: {
      days: 7,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'hakata-nagasaki' },
        { day: 2, legId: 'hakata-yufuin' },
        { day: 3, legId: 'hakata-kumamoto' },
        { day: 4, legId: 'kumamoto-aso' },
        { day: 5, legId: 'kumamoto-kagoshima' },
        { day: 6, legId: 'kagoshima-ibusuki' },
        { day: 7, legId: 'hakata-kagoshima' },
      ]),
    },
  },
  {
    id: 'tokyo-alps-takayama',
    title: '东京·长野·松本·高山阿尔卑斯 6 日',
    regionLabel: '北陆·中部',
    days: 6,
    highlight: '新宿→松本城→轻井泽→金泽→飞驒高山富山溪谷→名古屋→新干线返东京',
    recommendedPass: '全日本 JR Pass 7日 / 分段组合对比',
    itinerary: {
      days: 6,
      adults: 1,
      children: 0,
      legs: validateLegs([
        { day: 1, legId: 'shinjuku-matsumoto' },
        { day: 2, legId: 'tokyo-karuizawa' },
        { day: 3, legId: 'tokyo-kanazawa' },
        { day: 4, legId: 'takayama-toyama' },
        { day: 5, legId: 'nagoya-takayama' },
        { day: 6, legId: 'tokyo-nagoya' },
      ]),
    },
  },
];
