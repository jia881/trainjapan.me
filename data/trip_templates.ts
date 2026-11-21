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
];
