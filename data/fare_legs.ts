/**
 * Common point-to-point rides a visitor plans a trip from, with a reference
 * fare and which passes cover them. Coverage is per ride (not per route),
 * because a pass often covers only part of a route (e.g. Tokyo Wide stops at
 * Sakudaira on the Hokuriku Shinkansen and Kobuchizawa on the Chuo Line).
 *
 * Fares: one-way adult, ordinary-class reserved seat, regular season, exact yen
 * (base fare + limited express/seat fee), taken from Yahoo!乗換案内 for a
 * weekday daytime departure on 2026-11-10. Partial amounts are the fare plus
 * express fee of the uncovered section alone. Peak/off-peak seasons shift
 * reserved fees by a few hundred yen; the trip panel lets users overwrite any fare.
 */

export type LegRegion = '关东' | '东北' | '北陆·中部' | '关西' | '中国·四国' | '九州' | '北海道';

export interface FareLeg {
  id: string;
  from: string;
  to: string;
  /** Train used, shown under the leg */
  train: string;
  /** Route keys drawn on the map (see getRouteKey); empty for lines we don't draw */
  routeIds: string[];
  region: LegRegion;
  /** Reference fare in yen (adult, one way) */
  fare: number;
  duration: string;
  /** Passes that cover the whole ride */
  covered: string[];
  /** Passes that cover part of the ride: pass id → yen still paid out of pocket */
  partial?: Record<string, number>;
  /** Caveat shown with the leg, e.g. Nozomi not covered */
  note?: string;
}

export const FARES_VERIFIED_AT = '2026-11-13';

const NOZOMI = '全国 JR Pass 不含希望号：改乘光号/回声号，或另购希望号追加券';
const MIZUHO = '全国 JR Pass 不含瑞穗号：改乘樱花号/燕号';

export const FARE_LEGS: FareLeg[] = [
  // 关东
  { id: 'narita-tokyo', from: '成田机场', to: '东京', train: "成田特快 N'EX", routeIds: ['narita-express'], region: '关东', fare: 3140, duration: '约 1 小时',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido', 'jr-tokyo-wide', 'hokuriku-arch'] },
  { id: 'shinjuku-kawaguchiko', from: '新宿', to: '河口湖', train: '富士回游', routeIds: ['fuji-excursion'], region: '关东', fare: 4200, duration: '约 1 小时 55 分',
    covered: ['jr-tokyo-wide'], partial: { 'all-japan': 1770, 'jr-east': 1770, 'jr-east-south-hokkaido': 1770 }, note: '大月-河口湖为富士急行线，全国 / 东日本 / 东日本·南北海道 Pass 需另付' },
  { id: 'tokyo-shimoda', from: '东京', to: '伊豆急下田', train: '踊子号', routeIds: ['saphir-odoriko'], region: '关东', fare: 6660, duration: '约 2 小时 40 分',
    covered: ['jr-tokyo-wide'], partial: { 'all-japan': 2660, 'jr-east': 2660, 'jr-east-south-hokkaido': 2660 }, note: '伊东-伊豆急下田为伊豆急行线；蓝宝石踊子号为全绿色车厢，Pass 普通版需补差价' },
  { id: 'shinjuku-hakone', from: '新宿', to: '箱根汤本', train: '小田急浪漫特快', routeIds: ['romancecar'], region: '关东', fare: 2470, duration: '约 1 小时 30 分',
    covered: [], note: '小田急私铁，任何 JR Pass 均不适用（可考虑箱根周游券）' },
  { id: 'tokyo-karuizawa', from: '东京', to: '轻井泽', train: '北陆新干线 浅间号', routeIds: ['hokuriku-shinkansen'], region: '关东', fare: 5930, duration: '约 1 小时 05 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido', 'jr-tokyo-wide', 'hokuriku-arch'] },
  { id: 'tokyo-nikko', from: '东京', to: '日光', train: '东北新干线 + 日光线', routeIds: ['tohoku-shinkansen'], region: '关东', fare: 5590, duration: '约 1 小时 55 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido', 'jr-tokyo-wide'] },
  { id: 'asakusa-nikko', from: '浅草', to: '东武日光', train: '东武 Spacia X', routeIds: ['spacia-x'], region: '关东', fare: 3340, duration: '约 1 小时 50 分',
    covered: [], note: '东武私铁，JR Pass 不适用' },
  { id: 'tokyo-yuzawa', from: '东京', to: '越后汤泽', train: '上越新干线 朱鹭号', routeIds: ['joetsu-shinkansen'], region: '关东', fare: 6700, duration: '约 1 小时 15 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido', 'jr-tokyo-wide'] },
  { id: 'shinjuku-matsumoto', from: '新宿', to: '松本', train: '梓号', routeIds: ['azusa'], region: '北陆·中部', fare: 6730, duration: '约 2 小时 40 分',
    covered: ['all-japan', 'jr-east'], note: 'JR东京广域 / 东日本·南北海道 Pass 止于小渊泽，不含松本' },

  // 东北
  { id: 'tokyo-sendai', from: '东京', to: '仙台', train: '东北新干线 隼号', routeIds: ['tohoku-shinkansen'], region: '东北', fare: 11430, duration: '约 1 小时 35 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido'] },
  { id: 'tokyo-shin-aomori', from: '东京', to: '新青森', train: '东北新干线 隼号', routeIds: ['tohoku-shinkansen'], region: '东北', fare: 17910, duration: '约 3 小时 10 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido'] },
  { id: 'tokyo-hakodate', from: '东京', to: '新函馆北斗', train: '东北·北海道新干线', routeIds: ['tohoku-shinkansen', 'hokkaido-shinkansen'], region: '北海道', fare: 24000, duration: '约 4 小时 15 分',
    covered: ['all-japan', 'jr-east-south-hokkaido'], partial: { 'jr-east': 7850 }, note: '新青森以北为 JR北海道，JR东日本 Pass 不含' },
  { id: 'tokyo-akita', from: '东京', to: '秋田', train: '秋田新干线 小町号', routeIds: ['akita-shinkansen'], region: '东北', fare: 18260, duration: '约 3 小时 45 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido'] },
  { id: 'tokyo-yamagata', from: '东京', to: '山形', train: '山形新干线 翼号', routeIds: ['yamagata-shinkansen'], region: '东北', fare: 11470, duration: '约 2 小时 45 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido'] },
  { id: 'tokyo-niigata', from: '东京', to: '新潟', train: '上越新干线 朱鹭号', routeIds: ['joetsu-shinkansen'], region: '东北', fare: 10780, duration: '约 1 小时 50 分',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido'] },
  { id: 'akita-aomori', from: '秋田', to: '青森', train: '白神度假号', routeIds: ['resort-shirakami'], region: '东北', fare: 5460, duration: '约 5 小时',
    covered: ['all-japan', 'jr-east', 'jr-east-south-hokkaido'], note: '经五能线；全车指定席（指定席券 ¥840），4–11 月部分日期运行' },

  // 北陆·中部
  { id: 'tokyo-kanazawa', from: '东京', to: '金泽', train: '北陆新干线 光辉号', routeIds: ['hokuriku-shinkansen'], region: '北陆·中部', fare: 14400, duration: '约 2 小时 30 分',
    covered: ['all-japan', 'hokuriku-arch'], partial: { 'jr-east': 6050 }, note: '上越妙高以西为 JR西日本，JR东日本 Pass 不含' },
  { id: 'kanazawa-tsuruga', from: '金泽', to: '敦贺', train: '北陆新干线', routeIds: ['hokuriku-shinkansen'], region: '北陆·中部', fare: 5280, duration: '约 40–55 分钟',
    covered: ['all-japan', 'kansai-hokuriku', 'jr-west-all', 'hokuriku-arch', 'takayama-hokuriku'], note: '高山·北陆 Pass 限自由席及最多6次指定席' },
  { id: 'tsuruga-osaka', from: '敦贺', to: '大阪', train: '雷鸟号', routeIds: ['thunderbird'], region: '关西', fare: 4500, duration: '约 1 小时 20 分',
    covered: ['all-japan', 'kansai-wide', 'kansai-hokuriku', 'sanyo-sanin', 'jr-west-all', 'hokuriku-arch', 'takayama-hokuriku'] },
  { id: 'kanazawa-wakura', from: '金泽', to: '和仓温泉', train: '花嫁暖帘号', routeIds: ['hanayome-noren'], region: '北陆·中部', fare: 2900, duration: '约 1 小时',
    covered: ['all-japan', 'kansai-hokuriku', 'jr-west-all', 'hokuriku-arch'], note: '全车指定席，金泽-津幡 IR石川铁道须直通乘车；仅周末及节假日运行' },
  { id: 'nagoya-takayama', from: '名古屋', to: '高山', train: '飞驒号', routeIds: ['hida'], region: '北陆·中部', fare: 6140, duration: '约 2 小时 25 分',
    covered: ['all-japan', 'takayama-hokuriku'] },
  { id: 'takayama-toyama', from: '高山', to: '富山', train: '飞驒号', routeIds: ['hida'], region: '北陆·中部', fare: 3420, duration: '约 1 小时 30 分',
    covered: ['all-japan', 'takayama-hokuriku'] },
  { id: 'nagoya-katsuura', from: '名古屋', to: '纪伊胜浦', train: '南纪号', routeIds: ['nanki'], region: '北陆·中部', fare: 7860, duration: '约 4 小时',
    covered: ['ise-kumano-wakayama'], partial: { 'all-japan': 520 }, note: '河原田-津为伊势铁道，全国 JR Pass 需另付' },
  { id: 'nagoya-iseshi', from: '名古屋', to: '伊势市', train: '快速三重', routeIds: [], region: '北陆·中部', fare: 2570, duration: '约 1 小时 35 分',
    covered: ['ise-kumano-wakayama'], partial: { 'all-japan': 520 }, note: '通常期含指定席券 ¥530（自由席 ¥2,040）；河原田-津为伊势铁道，全国 JR Pass 需另付' },

  // 东海道新干线
  { id: 'tokyo-nagoya', from: '东京', to: '名古屋', train: '东海道新干线', routeIds: ['tokaido-shinkansen'], region: '北陆·中部', fare: 11300, duration: '约 1 小时 40 分',
    covered: ['all-japan'], note: NOZOMI },
  { id: 'tokyo-kyoto', from: '东京', to: '京都', train: '东海道新干线', routeIds: ['tokaido-shinkansen'], region: '关西', fare: 14170, duration: '约 2 小时 15 分',
    covered: ['all-japan'], note: NOZOMI },
  { id: 'tokyo-shin-osaka', from: '东京', to: '新大阪', train: '东海道新干线', routeIds: ['tokaido-shinkansen'], region: '关西', fare: 14720, duration: '约 2 小时 30 分',
    covered: ['all-japan'], note: NOZOMI },
  { id: 'nagoya-kyoto', from: '名古屋', to: '京都', train: '东海道新干线', routeIds: ['tokaido-shinkansen'], region: '关西', fare: 5910, duration: '约 35 分钟',
    covered: ['all-japan'], note: NOZOMI },

  // 关西
  { id: 'kix-kyoto', from: '关西机场', to: '京都', train: '关空特快 Haruka', routeIds: ['haruka-express'], region: '关西', fare: 3590, duration: '约 1 小时 25 分',
    covered: ['all-japan', 'kansai-wide', 'kansai-hiroshima', 'kansai-hokuriku', 'sanyo-sanin', 'jr-west-all', 'setouchi', 'hokuriku-arch', 'takayama-hokuriku'],
    note: '伊势·熊野·和歌山 Pass 仅覆盖至新大阪/大阪市区，不含京都段' },
  { id: 'kix-namba', from: '关西机场', to: '难波', train: '南海 Rapi:t', routeIds: ['nankai-rapit'], region: '关西', fare: 1490, duration: '约 40 分钟',
    covered: [], note: '南海私铁，JR Pass 不适用；含 Regular 座席费' },
  { id: 'kyoto-osaka', from: '京都', to: '大阪', train: 'JR 京都线 新快速', routeIds: [], region: '关西', fare: 580, duration: '约 30 分钟',
    covered: ['all-japan', 'kansai-wide', 'kansai-hiroshima', 'kansai-hokuriku', 'sanyo-sanin', 'jr-west-all', 'setouchi', 'hokuriku-arch', 'takayama-hokuriku'] },
  { id: 'kyoto-nara', from: '京都', to: '奈良', train: 'JR 奈良线 快速', routeIds: [], region: '关西', fare: 720, duration: '约 45 分钟',
    covered: ['all-japan', 'kansai-wide', 'kansai-hiroshima', 'kansai-hokuriku', 'sanyo-sanin', 'jr-west-all'] },
  { id: 'kyoto-amanohashidate', from: '京都', to: '天桥立', train: '桥立号', routeIds: ['hashidate'], region: '关西', fare: 5000, duration: '约 2 小时 10 分',
    covered: ['kansai-wide', 'kansai-hiroshima', 'kansai-hokuriku', 'sanyo-sanin', 'jr-west-all'], partial: { 'all-japan': 1750 }, note: '福知山以北为京都丹后铁道，全国 JR Pass 需另付' },
  { id: 'kyoto-kinosaki', from: '京都', to: '城崎温泉', train: '城崎号', routeIds: [], region: '关西', fare: 5370, duration: '约 2 小时 25 分',
    covered: ['all-japan', 'kansai-wide', 'kansai-hiroshima', 'kansai-hokuriku', 'sanyo-sanin', 'jr-west-all'] },
  { id: 'osaka-shirahama', from: '新大阪', to: '白滨', train: '黑潮号', routeIds: ['kuroshio'], region: '关西', fare: 6140, duration: '约 2 小时 30 分',
    covered: ['all-japan', 'kansai-wide', 'kansai-hokuriku', 'jr-west-all', 'ise-kumano-wakayama'], note: '关西&广岛 / 山阳&山阴 Pass 止于和歌山市区，不含白滨/新宫' },
  { id: 'shinosaka-kiikatsuura', from: '新大阪', to: '纪伊胜浦', train: '黑潮号', routeIds: ['kuroshio'], region: '关西', fare: 7460, duration: '约 4 小时',
    covered: ['all-japan', 'kansai-wide', 'kansai-hokuriku', 'jr-west-all', 'ise-kumano-wakayama'], note: '全车指定席；关西&广岛 / 山阳&山阴 Pass 止于和歌山市区' },
  { id: 'kyoto-tottori', from: '京都', to: '鸟取', train: '超级白兔号', routeIds: ['super-hakuto'], region: '中国·四国', fare: 8620, duration: '约 3 小时 05 分',
    covered: ['kansai-wide', 'sanyo-sanin', 'jr-west-all'], partial: { 'all-japan': 2150 }, note: '上郡-智头为智头急行，全国 JR Pass 需另付；关西&广岛 / 关西&北陆 Pass 不含鸟取' },

  // 山阳·四国
  { id: 'osaka-okayama', from: '新大阪', to: '冈山', train: '山阳新干线', routeIds: ['sanyo-shinkansen'], region: '中国·四国', fare: 6460, duration: '约 45 分钟',
    covered: ['all-japan', 'kansai-wide', 'kansai-hiroshima', 'kansai-hokuriku', 'sanyo-sanin', 'jr-west-all', 'setouchi'], note: NOZOMI },
  { id: 'osaka-hiroshima', from: '新大阪', to: '广岛', train: '山阳新干线', routeIds: ['sanyo-shinkansen'], region: '中国·四国', fare: 10950, duration: '约 1 小时 25 分',
    covered: ['all-japan', 'kansai-hiroshima', 'sanyo-sanin', 'jr-west-all', 'setouchi'], note: NOZOMI },
  { id: 'hiroshima-hakata', from: '广岛', to: '博多', train: '山阳新干线', routeIds: ['sanyo-shinkansen'], region: '中国·四国', fare: 9630, duration: '约 1 小时 05 分',
    covered: ['all-japan', 'sanyo-sanin', 'jr-west-all', 'setouchi'], note: NOZOMI },
  { id: 'osaka-hakata', from: '新大阪', to: '博多', train: '山阳新干线', routeIds: ['sanyo-shinkansen'], region: '九州', fare: 16020, duration: '约 2 小时 30 分',
    covered: ['all-japan', 'sanyo-sanin', 'jr-west-all', 'setouchi'], partial: { 'kansai-hiroshima': 9630 }, note: NOZOMI },
  { id: 'yamaguchi-tsuwano', from: '新山口', to: '津和野', train: 'SL 山口号', routeIds: ['sl-yamaguchi'], region: '中国·四国', fare: 2850, duration: '约 2 小时',
    covered: ['all-japan', 'sanyo-sanin', 'jr-west-all'], note: '含指定席券 ¥1,680；仅部分周末运行（不含关西&广岛 / 濑户内 Pass）' },
  { id: 'okayama-takamatsu', from: '冈山', to: '高松', train: '快速 Marine Liner', routeIds: [], region: '中国·四国', fare: 1660, duration: '约 55 分钟',
    covered: ['all-japan', 'kansai-wide', 'setouchi'] },
  { id: 'okayama-kochi', from: '冈山', to: '高知', train: '南风号 Nanpu', routeIds: ['nanpu'], region: '中国·四国', fare: 6470, duration: '约 2 小时 35 分',
    covered: ['all-japan'], partial: { 'all-shikoku': 510 }, note: '跨濑户大桥直达高知；JR四国 Pass 适用儿岛以南（冈山—儿岛 JR 西日本段需补 ¥510）；关西广域/濑户内不含高知' },
  { id: 'okayama-izumo', from: '冈山', to: '出云市', train: '八云号 Yakumo', routeIds: ['yakumo'], region: '中国·四国', fare: 7020, duration: '约 3 小时 10 分',
    covered: ['all-japan', 'sanyo-sanin', 'jr-west-all'], note: '全车指定席（273 系新型古铜列车），关西广域/关西&广岛/濑户内 Pass 不含山阴伯备线' },
  { id: 'takamatsu-kochi', from: '高松', to: '高知', train: '四万十号', routeIds: [], region: '中国·四国', fare: 5920, duration: '约 2 小时 10 分',
    covered: ['all-japan', 'all-shikoku'] },
  { id: 'takamatsu-matsuyama', from: '高松', to: '松山', train: '石锤号', routeIds: ['ishizuchi'], region: '中国·四国', fare: 6690, duration: '约 2 小时 30 分',
    covered: ['all-japan', 'all-shikoku', 'setouchi'] },
  { id: 'tadotsu-oboke', from: '多度津', to: '大步危', train: '四国正中千年物语', routeIds: ['sennen-monogatari'], region: '中国·四国', fare: 3930, duration: '约 2 小时 30 分',
    covered: [], partial: { 'all-japan': 2500, 'all-shikoku': 2500 }, note: '全车绿色车厢：普通版 Pass 需另付特急+绿色车厢费（按 ¥2,500 估算）；餐食另付' },

  // 九州
  { id: 'hakata-kumamoto', from: '博多', to: '熊本', train: '九州新干线 樱花号', routeIds: ['kyushu-shinkansen'], region: '九州', fare: 5840, duration: '约 35 分钟',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-north'], note: MIZUHO },
  { id: 'kumamoto-kagoshima', from: '熊本', to: '鹿儿岛中央', train: '九州新干线 樱花号', routeIds: ['kyushu-shinkansen'], region: '九州', fare: 7970, duration: '约 50 分钟',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-south'], note: MIZUHO },
  { id: 'hakata-kagoshima', from: '博多', to: '鹿儿岛中央', train: '九州新干线 樱花号', routeIds: ['kyushu-shinkansen'], region: '九州', fare: 11950, duration: '约 1 小时 25 分',
    covered: ['all-japan', 'jr-kyushu-all'], partial: { 'jr-kyushu-north': 7970, 'jr-kyushu-south': 5840 }, note: MIZUHO },
  { id: 'hakata-nagasaki', from: '博多', to: '长崎', train: '接力海鸥号 + 西九州新干线', routeIds: ['nishi-kyushu-shinkansen'], region: '九州', fare: 6490, duration: '约 1 小时 25 分',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-north'] },
  { id: 'hakata-yufuin', from: '博多', to: '由布院', train: '由布院之森', routeIds: ['yufuin-no-mori'], region: '九州', fare: 6130, duration: '约 2 小时 15 分',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-north'], note: '全车指定席，需提前预约座位' },
  { id: 'hakata-beppu', from: '博多', to: '别府', train: '音速号', routeIds: ['sonic'], region: '九州', fare: 6910, duration: '约 1 小时 55 分',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-north'] },
  { id: 'kumamoto-aso', from: '熊本', to: '阿苏', train: '阿苏男孩！', routeIds: ['aso-boy'], region: '九州', fare: 2580, duration: '约 1 小时 25 分',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-north', 'jr-kyushu-south'] },
  { id: 'kagoshima-ibusuki', from: '鹿儿岛中央', to: '指宿', train: '指宿玉手箱', routeIds: ['ibusuki-tamatebako'], region: '九州', fare: 2950, duration: '约 52 分钟',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-south'] },
  { id: 'hakata-sasebo', from: '博多', to: '佐世保', train: '绿号 Midori', routeIds: ['midori'], region: '九州', fare: 4750, duration: '约 1 小时 50 分',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-north'] },
  { id: 'oita-miyazaki', from: '大分', to: '宫崎', train: '日轮号 Nichirin', routeIds: ['nichirin'], region: '九州', fare: 7640, duration: '约 3 小时 15 分',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-south'] },
  { id: 'miyazaki-kagoshima', from: '宫崎', to: '鹿儿岛中央', train: '雾岛号 Kirishima', routeIds: ['kirishima'], region: '九州', fare: 5190, duration: '约 2 小时 10 分',
    covered: ['all-japan', 'jr-kyushu-all', 'jr-kyushu-south'] },
  { id: 'hakata-miyazaki-airport', from: '博多', to: '宫崎机场', train: '音速号 + 日轮号 / 日轮喜凯亚', routeIds: ['sonic', 'nichirin'], region: '九州', fare: 13270, duration: '约 5 小时 35 分',
    covered: ['all-japan', 'jr-kyushu-all'], partial: { 'jr-kyushu-north': 7890, 'jr-kyushu-south': 6910 } },

  // 北海道
  { id: 'chitose-sapporo', from: '新千岁机场', to: '札幌', train: '快速 Airport', routeIds: [], region: '北海道', fare: 1230, duration: '约 40 分钟',
    covered: ['all-japan', 'jr-hokkaido', 'jr-east-south-hokkaido'] },
  { id: 'sapporo-otaru', from: '札幌', to: '小樽', train: 'JR 函馆本线 快速', routeIds: [], region: '北海道', fare: 800, duration: '约 35 分钟',
    covered: ['all-japan', 'jr-hokkaido', 'jr-east-south-hokkaido'] },
  { id: 'sapporo-hakodate', from: '札幌', to: '函馆', train: '北斗号', routeIds: ['hokuto'], region: '北海道', fare: 9770, duration: '约 3 小时 45 分',
    covered: ['all-japan', 'jr-hokkaido', 'jr-east-south-hokkaido'] },
  { id: 'sapporo-obihiro', from: '札幌', to: '带广', train: '大空号 / 十胜号', routeIds: ['ozora'], region: '北海道', fare: 7790, duration: '约 2 小时 35 分',
    covered: ['all-japan', 'jr-hokkaido'], note: '全车指定席，含石胜线山地隧道段' },
  { id: 'sapporo-kushiro', from: '札幌', to: '钏路', train: '大空号 Ozora', routeIds: ['ozora'], region: '北海道', fare: 10320, duration: '约 4 小时',
    covered: ['all-japan', 'jr-hokkaido'], note: '全车指定席，接驳 SL 冬之湿原号直达道东湿地' },
  { id: 'sapporo-asahikawa', from: '札幌', to: '旭川', train: '神威号 / 丁香号', routeIds: [], region: '北海道', fare: 5440, duration: '约 1 小时 25 分',
    covered: ['all-japan', 'jr-hokkaido'] },
  { id: 'kushiro-shibecha', from: '钏路', to: '标茶', train: 'SL 冬之湿原号', routeIds: ['sl-fuyu-shitsugen'], region: '北海道', fare: 3060, duration: '约 1 小时 30 分',
    covered: ['all-japan', 'jr-hokkaido'], note: '含指定席券 ¥1,680；仅 1–3 月运行' },
];

export const FARE_LEG_BY_ID: Record<string, FareLeg> = Object.fromEntries(FARE_LEGS.map((l) => [l.id, l]));

export const LEG_REGIONS: LegRegion[] = ['关东', '东北', '北陆·中部', '关西', '中国·四国', '九州', '北海道'];
