import type { Locale } from './types';
import { useLocale } from '@/hooks/useLocale';

export interface ExtraMessages {
  errors: {
    amedasFetch: string;
    sakuraFetch: string;
    koyoFetch: string;
  };
  controlExtra: {
    onlySeasonActive: (count: number, seasonLabel: string) => string;
    onlySeasonIdle: (count: number) => string;
    verifiedAt: (date: string) => string;
    sourceSecondary: string;
    sourceOfficial: string;
    refreshAmedasAria: string;
    legendTemp: string;
    legendRain1h: string;
    legendSnow: string;
    amedasHint: string;
    amedasNoSnow: string;
    amedasRainActive: (total: number, active: number, maxName: string, maxVal: string) => string;
    amedasRainNone: (total: number) => string;
    amedasSnowActive: (total: number, active: number, maxName: string, maxVal: number) => string;
    amedasSnowNone: (total: number) => string;
    amedasStationsCount: (total: number) => string;
    stationTypeA: string;
    stationTypeB: string;
    altitude: (m: number) => string;
    closeStationDetailAria: string;
    tempLabel: string;
    rain1hLabel: string;
    windLabel: string;
    snowLabel: string;
    humidityLabel: string;
    amedasCardFooter: string;
    diffNormal: string;
    diffSame: string;
    diffEarlier: (d: number) => string;
    diffLater: (d: number) => string;
    sakuraLoading: string;
    koyoLoading: string;
    fallbackNormals: string;
    sakuraStatus: (year: number, count: number, diff: string) => string;
    koyoStatus: (year: number, updated: string, count: number, diff: string) => string;
    closeSakuraAria: string;
    closeKoyoAria: string;
    bloomLabel: string;
    fullBloomLabel: string;
    normalPrefix: (d: string) => string;
    sakuraClickHint: (year: number) => string;
    mapleLabel: string;
    ginkgoLabel: string;
    koyoClickHint: (year: number) => string;
    amedasSyncing: string;
    amedasFallbackNote: string;
    amedasSummerLive: string;
    amedasSnowLive: string;
    amedasSnowFallback: string;
    retryLiveBtn: string;
    switchToNormalsBtn: string;
    fallbackActiveBadge: string;
    staleAmedasNotice: string;
  };
  stationExtra: {
    reachOriginCurrent: (name: string) => string;
    reachOriginDuration: (name: string, duration: string) => string;
    boundaryActiveTitle: string;
    boundaryDefaultTitle: string;
    connectingRoutes: (count: number) => string;
    ekibenTitle: string;
    quickLegs: (count: number) => string;
    selectDayAria: string;
    addDayOption: (d: number) => string;
    dirAll: string;
    dirFrom: string;
    dirTo: string;
    goTrip: string;
    dayBadge: (d: number) => string;
    noLegsHint: string;
    openTrip: string;
  };
  drawerExtra: {
    seasonCalendarTitle: string;
    seasonSealLabels: Record<'spring' | 'summer' | 'autumn' | 'winter', string>;
    seasonFullLabels: Record<'spring' | 'summer' | 'autumn' | 'winter', string>;
    verifiedInfo: (date: string) => string;
    opsTitle: string;
    opsRunning: (season: string) => string;
    opsSuspended: (season: string) => string;
    opsFrequency: string;
    opsScenicSeat: string;
    opsOversizedBaggage: string;
    opsBookingChannel: string;
    opsBookingLink: string;
    scenicCorridorTitle: string;
    elevationTitle: string;
    stopsTitle: string;
    stopsHint: string;
    amenitiesTitle: string;
    trainTypesTitle: string;
    officialWebsite: string;
    addToTripSection: string;
    addedToTrip: string;
    viewInTrip: string;
    nearbyRailTitle: string;
    nearbyLegsTitle: string;
    liveWeatherTitle: string;
    liveSakuraTitle: string;
    liveKoyoTitle: string;
    distanceKm: (km: string) => string;
    switchToImageAria: (index: number) => string;
  };
  tripExtra: {
    sharedNotice: (days: number, legs: number) => string;
    daysLabel: string;
    dayUnit: string;
    travellersLabel: string;
    adultLabel: string;
    childLabel: string;
    startDateLabel: string;
    startDateOptional: string;
    clearDate: string;
    syncSeasonBtn: string;
    quickTemplatesTitle: string;
    applyTemplate: string;
    passCompareTitle: string;
    passCompareEmpty: string;
    totalRegularFare: string;
    recommendedPass: string;
    savesMoney: (amount: string) => string;
    notWorthIt: (diff: string) => string;
    noPassNeeded: string;
    addRideBtn: string;
    clearAllLegs: string;
    dayHeader: (d: number) => string;
    noRidesInDay: string;
    fitMapBtn: string;
    keepHighlight: string;
    shareTripBtn: string;
    linkCopied: string;
    pickerTitle: (d: number) => string;
    pickerDone: string;
    pickerSearchPlaceholder: string;
    pickerCustomTitle: string;
    pickerCustomLabelPlaceholder: string;
    pickerCustomFarePlaceholder: string;
    pickerCustomAdd: string;
    savedRoutesTitle: string;
    savedAttractionsTitle: string;
    savedEmpty: string;
    removeBtn: string;
    decreaseAria: (label: string) => string;
    increaseAria: (label: string) => string;
    fareInputAria: string;
    unsaveAria: (title: string) => string;
    legRegions: Record<string, string>;
  };
  exploreExtra: {
    liveSubtitle: (hm: string) => string;
    bands: Record<string, string>;
  };
  exportExtra: {
    docTitle: string;
    summaryLine: (days: number, adults: number, children: number) => string;
    departureDate: string;
    estimatedTotal: string;
    recommendedPlan: string;
    dayHeading: (d: number) => string;
    savedPlacesHeading: string;
    emptyPreview: string;
    cardMapLegend: (count: number) => string;
    cardMoreLegs: (count: number) => string;
    cardNoRides: string;
    cardDailySummaryTitle: string;
  };
}

const ZH_CN: ExtraMessages = {
  errors: {
    amedasFetch: '无法连接 JMA AMeDAS 实况接口，请稍后重试',
    sakuraFetch: '无法连接 JMC 樱花实况接口',
    koyoFetch: '无法连接 JMC 红叶实况接口',
  },
  controlExtra: {
    onlySeasonActive: (c, s) => `已过滤 ${c} 条非${s}季运行或冬季停运列车`,
    onlySeasonIdle: (c) => `可隐藏冬季/非应季停运列车（共 ${c} 条受季别影响）`,
    verifiedAt: (d) => `核对于 ${d}`,
    sourceSecondary: ' · 第三方资料，购票前请以官网为准',
    sourceOfficial: ' · 来源：官网',
    refreshAmedasAria: '刷新实时气象',
    legendTemp: '实时气温 (°C)',
    legendRain1h: '1小时降水量 (mm)',
    legendSnow: '实时积雪深度 (cm)',
    amedasHint: '地图圆点为全国 AMeDAS 观测站（缩放 < 8 显示 56 座气象台及有降水站点，放大后显示全部测站），点击可查看详情 · 来源：JMA',
    amedasNoSnow: '当前暂无积雪深度上报（冬春降雪期启用）',
    amedasRainActive: (t, a, n, v) => `已接入 ${t.toLocaleString()} 站 · ${a} 站有降水（最高 ${n} ${v}mm）`,
    amedasRainNone: (t) => `已接入 ${t.toLocaleString()} 站 · 日本全境当前无降水 (0mm)`,
    amedasSnowActive: (t, a, n, v) => `已接入 ${t.toLocaleString()} 站 · ${a} 站有积雪（最深 ${n} ${v}cm）`,
    amedasSnowNone: (t) => `已接入 ${t.toLocaleString()} 站 · 当前各站积雪均为 0cm`,
    amedasStationsCount: (t) => `已接入 ${t.toLocaleString()} 个观测站`,
    stationTypeA: '气象台观测所',
    stationTypeB: 'AMeDAS 观测站',
    altitude: (m) => ` · 海拔 ${m}m`,
    closeStationDetailAria: '关闭站点详情',
    tempLabel: '气温：',
    rain1hLabel: '1h 降水：',
    windLabel: '风况：',
    snowLabel: '积雪：',
    humidityLabel: '湿度：',
    amedasCardFooter: '点击地图上其他观测点可切换 · 数据源 JMA AMeDAS',
    diffNormal: '常年同期',
    diffSame: '与常年持平',
    diffEarlier: (d) => `比常年早 ${d} 天`,
    diffLater: (d) => `比常年晚 ${d} 天`,
    sakuraLoading: '正在同步 JMC 当季樱花实况…',
    koyoLoading: '正在同步 JMC 当季红叶实况…',
    fallbackNormals: '（当前回退常年值）',
    sakuraStatus: (y, c, d) => `${y} JMC 樱花实况 · 已接入 ${c} 站（${d}）`,
    koyoStatus: (y, u, c, d) => `${y} JMC 红叶实况（更新 ${u}）· ${c} 站（平均${d}）`,
    closeSakuraAria: '关闭城市花期',
    closeKoyoAria: '关闭城市红叶',
    bloomLabel: '开花：',
    fullBloomLabel: '满开：',
    normalPrefix: (d) => `（平年 ${d}）`,
    sakuraClickHint: (y) => `点击地图上任意樱花观测城市查看 ${y} 实况日期 · 来源：JMC`,
    mapleLabel: '红叶见顷：',
    ginkgoLabel: '银杏见顷：',
    koyoClickHint: (y) => `点击地图上红叶城市查看 ${y} 预计见顷期 · 来源：JMC`,
    amedasSyncing: '正在同步 JMA AMeDAS 实况…',
    amedasFallbackNote: '（当前显示常年均值）',
    amedasSummerLive: ' · 联动 JMA 实时气温场',
    amedasSnowLive: ' · 联动 JMA 实时积雪分布',
    amedasSnowFallback: ' · 当前暂无积雪上报，已回退常年降雪基准',
    retryLiveBtn: '重试实况',
    switchToNormalsBtn: '切换至常年均值',
    fallbackActiveBadge: '已自动回退至 1991-2020 常年均值',
    staleAmedasNotice: '实时刷新失败，当前展示最近一次缓存实况',
  },
  stationExtra: {
    reachOriginCurrent: (n) => `当前可达圈出发起点（${n}）`,
    reachOriginDuration: (n, d) => `距${n}铁路最快：${d}`,
    boundaryActiveTitle: '当前周游券边界 / 补票节点',
    boundaryDefaultTitle: '周游券分界与私铁衔接提示',
    connectingRoutes: (c) => `关联收录路线（${c} 条，点击查看详情）`,
    ekibenTitle: '🍱 名物驿便与站内贴士',
    quickLegs: (c) => `快捷行程区间（${c}）`,
    selectDayAria: '选择加入行程的天数',
    addDayOption: (d) => `加入第 ${d} 天`,
    dirAll: '全部',
    dirFrom: '出发',
    dirTo: '抵达',
    goTrip: '去行程',
    dayBadge: (d) => `第${d}天`,
    noLegsHint: '暂无以此站为端点的预设区间，可在行程面板手动新增自定义路段。',
    openTrip: '打开行程',
  },
  drawerExtra: {
    seasonCalendarTitle: '四季观赏月历',
    seasonSealLabels: { spring: '春樱', summer: '夏绿', autumn: '秋枫', winter: '冬雪' },
    seasonFullLabels: { spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季' },
    verifiedInfo: (d) => `信息核对于 ${d}`,
    opsTitle: '运行规律与购票实操',
    opsRunning: (s) => `${s}正常运行`,
    opsSuspended: (s) => `${s}例行停运 / 非开行季`,
    opsFrequency: '运行频率：',
    opsScenicSeat: '风景佳侧选座：',
    opsOversizedBaggage: '特大行李规则：',
    opsBookingChannel: '订票渠道：',
    opsBookingLink: '入口',
    scenicCorridorTitle: '沿线观景精华段',
    elevationTitle: '沿线海拔剖面',
    stopsTitle: '主要停靠站',
    stopsHint: '点击带图标站点可定位并查看换乘',
    amenitiesTitle: '车内设施与体验',
    trainTypesTitle: '主力车型与编组',
    officialWebsite: '访问官方网站',
    addToTripSection: '一键加入行程算 Pass',
    addedToTrip: '已加入行程',
    viewInTrip: '去行程算价',
    nearbyRailTitle: '周边关联铁道',
    nearbyLegsTitle: '推荐乘车区间',
    liveWeatherTitle: '附近实时气象',
    liveSakuraTitle: '附近樱花实况',
    liveKoyoTitle: '附近红叶实况',
    distanceKm: (km) => `约 ${km} km`,
    switchToImageAria: (index) => `切换到第 ${index} 张图片`,
  },
  tripExtra: {
    sharedNotice: (d, l) => `这是别人分享的行程（${d} 天 · ${l} 段乘车）。导入后会替换你当前的行程，收藏不受影响。`,
    daysLabel: '行程天数',
    dayUnit: '天',
    travellersLabel: '同行人数',
    adultLabel: '成人',
    childLabel: '儿童',
    startDateLabel: '出发日期',
    startDateOptional: '选填 · 联动旺季预警',
    clearDate: '清除',
    syncSeasonBtn: '联动地图季候',
    quickTemplatesTitle: '快速套用经典路线',
    applyTemplate: '一键套用',
    passCompareTitle: 'JR Pass 回本对比',
    passCompareEmpty: '添加乘车区间后自动比对全国与地区周游券',
    totalRegularFare: '单买总票价',
    recommendedPass: '推荐方案',
    savesMoney: (a) => `预计立省 ${a}`,
    notWorthIt: (d) => `单买更划算（差 ${d}）`,
    noPassNeeded: '直接单买车票更省钱',
    addRideBtn: '添加乘车',
    clearAllLegs: '清空行程',
    dayHeader: (d) => `第 ${d} 天`,
    noRidesInDay: '当天暂未安排乘车',
    fitMapBtn: '全览路线',
    keepHighlight: '保持地图高亮',
    shareTripBtn: '分享',
    linkCopied: '已复制链接',
    pickerTitle: (d) => `为第 ${d} 天添加乘车`,
    pickerDone: '完成',
    pickerSearchPlaceholder: '搜索站名或列车名…',
    pickerCustomTitle: '或手动添加自定义路段',
    pickerCustomLabelPlaceholder: '路段名称（如：东京 → 河口湖）',
    pickerCustomFarePlaceholder: '单程票价 (日元)',
    pickerCustomAdd: '添加',
    savedRoutesTitle: '收藏的路线',
    savedAttractionsTitle: '收藏的景点',
    savedEmpty: '还没有收藏任何路线或景点，点击地图上的线路或地标即可收藏。',
    removeBtn: '移除',
    decreaseAria: (label) => `减少${label}`,
    increaseAria: (label) => `增加${label}`,
    fareInputAria: '票价',
    unsaveAria: (title) => `取消收藏 ${title}`,
    legRegions: {
      all: '全部',
      shinkansen: '新干线',
      kanto: '关东·甲信',
      kansai: '关西·北陆',
      hokkaido_tohoku: '北海道·东北',
      kyushu_shikoku: '九州·四国·中国',
    },
  },
  exploreExtra: {
    liveSubtitle: (hm) => `${hm} JST · 依公开时刻表估算`,
    bands: {
      b1: '≤1h',
      b2: '1–2h',
      b3: '2–3h',
      b4: '3–4h',
      b5: '4h+',
    },
  },
  exportExtra: {
    docTitle: '日本铁道行程单 · 四季の旅',
    summaryLine: (d, a, c) => `${d} 天 · 成人 ${a} 人${c > 0 ? ` · 儿童 ${c} 人` : ''}`,
    departureDate: '出发日期',
    estimatedTotal: '预估单买总票价',
    recommendedPlan: 'JR Pass 推荐',
    dayHeading: (d) => `第 ${d} 天`,
    savedPlacesHeading: '收藏景点备忘',
    emptyPreview: '暂无行程内容',
    cardMapLegend: (c) => `高亮 ${c} 条行程线路`,
    cardMoreLegs: (c) => `…其余 ${c} 天乘车详见完整行程单`,
    cardNoRides: '暂未添加乘车区间',
    cardDailySummaryTitle: '每日关键乘车摘要',
  },
};

const ZH_TW: ExtraMessages = {
  errors: {
    amedasFetch: '無法連線 JMA AMeDAS 實況介面，請稍後再試',
    sakuraFetch: '無法連線 JMC 櫻花實況介面',
    koyoFetch: '無法連線 JMC 紅葉實況介面',
  },
  controlExtra: {
    onlySeasonActive: (c, s) => `已過濾 ${c} 條非${s}季運行或冬季停駛列車`,
    onlySeasonIdle: (c) => `可隱藏冬季/非應季停駛列車（共 ${c} 條受季別影響）`,
    verifiedAt: (d) => `核對於 ${d}`,
    sourceSecondary: ' · 第三方資料，購票前請以官網為準',
    sourceOfficial: ' · 來源：官網',
    refreshAmedasAria: '重新整理即時氣象',
    legendTemp: '即時氣溫 (°C)',
    legendRain1h: '1小時降水量 (mm)',
    legendSnow: '即時積雪深度 (cm)',
    amedasHint: '地圖圓點為全國 AMeDAS 觀測站（縮放 < 8 顯示 56 座氣象台及有降水站點，放大後顯示全部測站），點擊可檢視詳情 · 來源：JMA',
    amedasNoSnow: '目前暫無積雪深度上報（冬春降雪期啟用）',
    amedasRainActive: (t, a, n, v) => `已接入 ${t.toLocaleString()} 站 · ${a} 站有降水（最高 ${n} ${v}mm）`,
    amedasRainNone: (t) => `已接入 ${t.toLocaleString()} 站 · 日本全境目前無降水 (0mm)`,
    amedasSnowActive: (t, a, n, v) => `已接入 ${t.toLocaleString()} 站 · ${a} 站有積雪（最深 ${n} ${v}cm）`,
    amedasSnowNone: (t) => `已接入 ${t.toLocaleString()} 站 · 目前各站積雪均為 0cm`,
    amedasStationsCount: (t) => `已接入 ${t.toLocaleString()} 個觀測站`,
    stationTypeA: '氣象台觀測所',
    stationTypeB: 'AMeDAS 觀測站',
    altitude: (m) => ` · 海拔 ${m}m`,
    closeStationDetailAria: '關閉站點詳情',
    tempLabel: '氣溫：',
    rain1hLabel: '1h 降水：',
    windLabel: '風況：',
    snowLabel: '積雪：',
    humidityLabel: '濕度：',
    amedasCardFooter: '點擊地圖上其他觀測點可切換 · 資料源 JMA AMeDAS',
    diffNormal: '常年同期',
    diffSame: '與常年持平',
    diffEarlier: (d) => `比常年早 ${d} 天`,
    diffLater: (d) => `比常年晚 ${d} 天`,
    sakuraLoading: '正在同步 JMC 當季櫻花實況…',
    koyoLoading: '正在同步 JMC 當季紅葉實況…',
    fallbackNormals: '（目前回退常年值）',
    sakuraStatus: (y, c, d) => `${y} JMC 櫻花實況 · 已接入 ${c} 站（${d}）`,
    koyoStatus: (y, u, c, d) => `${y} JMC 紅葉實況（更新 ${u}）· ${c} 站（平均${d}）`,
    closeSakuraAria: '關閉城市花期',
    closeKoyoAria: '關閉城市紅葉',
    bloomLabel: '開花：',
    fullBloomLabel: '滿開：',
    normalPrefix: (d) => `（平年 ${d}）`,
    sakuraClickHint: (y) => `點擊地圖上任意櫻花觀測城市檢視 ${y} 實況日期 · 來源：JMC`,
    mapleLabel: '紅葉見頃：',
    ginkgoLabel: '銀杏見頃：',
    koyoClickHint: (y) => `點擊地圖上紅葉城市檢視 ${y} 預計見頃期 · 來源：JMC`,
    amedasSyncing: '正在同步 JMA AMeDAS 實況…',
    amedasFallbackNote: '（目前顯示常年均值）',
    amedasSummerLive: ' · 連動 JMA 即時氣溫場',
    amedasSnowLive: ' · 連動 JMA 即時積雪分布',
    amedasSnowFallback: ' · 目前暫無積雪上報，已回退常年降雪基準',
    retryLiveBtn: '重試實況',
    switchToNormalsBtn: '切換至常年均值',
    fallbackActiveBadge: '已自動回退至 1991-2020 常年均值',
    staleAmedasNotice: '即時更新失敗，目前顯示最近一次快取實況',
  },
  stationExtra: {
    reachOriginCurrent: (n) => `目前可達圈出發起點（${n}）`,
    reachOriginDuration: (n, d) => `距${n}鐵路最快：${d}`,
    boundaryActiveTitle: '目前周遊券邊界 / 補票節點',
    boundaryDefaultTitle: '周遊券分界與私鐵銜接提示',
    connectingRoutes: (c) => `關聯收錄路線（${c} 條，點擊檢視詳情）`,
    ekibenTitle: '🍱 名物驛便與站內貼士',
    quickLegs: (c) => `快捷行程區間（${c}）`,
    selectDayAria: '選擇加入行程的天數',
    addDayOption: (d) => `加入第 ${d} 天`,
    dirAll: '全部',
    dirFrom: '出發',
    dirTo: '抵達',
    goTrip: '前往行程',
    dayBadge: (d) => `第${d}天`,
    noLegsHint: '暫無以此站為端點的預設區間，可在行程面板手動新增自訂路段。',
    openTrip: '開啟行程',
  },
  drawerExtra: {
    seasonCalendarTitle: '四季觀賞月曆',
    seasonSealLabels: { spring: '春櫻', summer: '夏綠', autumn: '秋楓', winter: '冬雪' },
    seasonFullLabels: { spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季' },
    verifiedInfo: (d) => `資訊核對於 ${d}`,
    opsTitle: '運行規律與購票實操',
    opsRunning: (s) => `${s}正常運行`,
    opsSuspended: (s) => `${s}例行停駛 / 非開行季`,
    opsFrequency: '運行頻率：',
    opsScenicSeat: '風景佳側選座：',
    opsOversizedBaggage: '特大行李規則：',
    opsBookingChannel: '訂票管道：',
    opsBookingLink: '入口',
    scenicCorridorTitle: '沿線觀景精華段',
    elevationTitle: '沿線海拔剖面',
    stopsTitle: '主要停靠站',
    stopsHint: '點擊帶圖示站點可定位並檢視轉乘',
    amenitiesTitle: '車內設施與體驗',
    trainTypesTitle: '主力車型與編組',
    officialWebsite: '造訪官方網站',
    addToTripSection: '一鍵加入行程算 Pass',
    addedToTrip: '已加入行程',
    viewInTrip: '去行程試算',
    nearbyRailTitle: '周邊關聯鐵道',
    nearbyLegsTitle: '推薦乘車區間',
    liveWeatherTitle: '附近即時氣象',
    liveSakuraTitle: '附近櫻花實況',
    liveKoyoTitle: '附近紅葉實況',
    distanceKm: (km) => `約 ${km} km`,
    switchToImageAria: (index) => `切換到第 ${index} 張圖片`,
  },
  tripExtra: {
    sharedNotice: (d, l) => `這是別人分享的行程（${d} 天 · ${l} 段乘車）。匯入後會取代你目前的行程，收藏不受影響。`,
    daysLabel: '行程天數',
    dayUnit: '天',
    travellersLabel: '同行人數',
    adultLabel: '成人',
    childLabel: '兒童',
    startDateLabel: '出發日期',
    startDateOptional: '選填 · 連動旺季預警',
    clearDate: '清除',
    syncSeasonBtn: '連動地圖季候',
    quickTemplatesTitle: '快速套用經典路線',
    applyTemplate: '一鍵套用',
    passCompareTitle: 'JR Pass 回本對比',
    passCompareEmpty: '新增乘車區間後自動比對全國與地區周遊券',
    totalRegularFare: '單買總票價',
    recommendedPass: '推薦方案',
    savesMoney: (a) => `預計現省 ${a}`,
    notWorthIt: (d) => `單買更划算（差 ${d}）`,
    noPassNeeded: '直接單買車票更省錢',
    addRideBtn: '新增乘車',
    clearAllLegs: '清空行程',
    dayHeader: (d) => `第 ${d} 天`,
    noRidesInDay: '當天暫未安排乘車',
    fitMapBtn: '全覽路線',
    keepHighlight: '保持地圖高亮',
    shareTripBtn: '分享',
    linkCopied: '已複製連結',
    pickerTitle: (d) => `為第 ${d} 天新增乘車`,
    pickerDone: '完成',
    pickerSearchPlaceholder: '搜尋站名或列車名…',
    pickerCustomTitle: '或手動新增自訂路段',
    pickerCustomLabelPlaceholder: '路段名稱（如：東京 → 河口湖）',
    pickerCustomFarePlaceholder: '單程票價 (日圓)',
    pickerCustomAdd: '新增',
    savedRoutesTitle: '收藏的路線',
    savedAttractionsTitle: '收藏的景點',
    savedEmpty: '還沒有收藏任何路線或景點，點擊地圖上的路線或地標即可收藏。',
    removeBtn: '移除',
    decreaseAria: (label) => `減少${label}`,
    increaseAria: (label) => `增加${label}`,
    fareInputAria: '票價',
    unsaveAria: (title) => `取消收藏 ${title}`,
    legRegions: {
      all: '全部',
      shinkansen: '新幹線',
      kanto: '關東·甲信',
      kansai: '關西·北陸',
      hokkaido_tohoku: '北海道·東北',
      kyushu_shikoku: '九州·四國·中國',
    },
  },
  exploreExtra: {
    liveSubtitle: (hm) => `${hm} JST · 依公開時刻表估算`,
    bands: {
      b1: '≤1h',
      b2: '1–2h',
      b3: '2–3h',
      b4: '3–4h',
      b5: '4h+',
    },
  },
  exportExtra: {
    docTitle: '日本鐵道行程單 · 四季の旅',
    summaryLine: (d, a, c) => `${d} 天 · 成人 ${a} 人${c > 0 ? ` · 兒童 ${c} 人` : ''}`,
    departureDate: '出發日期',
    estimatedTotal: '預估單買總票價',
    recommendedPlan: 'JR Pass 推薦',
    dayHeading: (d) => `第 ${d} 天`,
    savedPlacesHeading: '收藏景點備忘',
    emptyPreview: '暫無行程內容',
    cardMapLegend: (c) => `高亮 ${c} 條行程路線`,
    cardMoreLegs: (c) => `…其餘 ${c} 天乘車詳見完整行程單`,
    cardNoRides: '尚未新增乘車區間',
    cardDailySummaryTitle: '每日關鍵乘車摘要',
  },
};

const JA: ExtraMessages = {
  errors: {
    amedasFetch: 'JMA アメダス実況 API に接続できませんでした。しばらくしてから再試行してください',
    sakuraFetch: 'JMC 桜実況データに接続できませんでした',
    koyoFetch: 'JMC 紅葉実況データに接続できませんでした',
  },
  controlExtra: {
    onlySeasonActive: (c, s) => `${s}季以外に運休する ${c} 路線を非表示中`,
    onlySeasonIdle: (c) => `冬季運休・季節外路線を非表示（対象 ${c} 路線）`,
    verifiedAt: (d) => `確認日: ${d}`,
    sourceSecondary: ' ・外部資料（購入前に公式サイトをご確認ください）',
    sourceOfficial: ' ・出典: 公式サイト',
    refreshAmedasAria: '気象実況を更新',
    legendTemp: '現在気温 (°C)',
    legendRain1h: '1時間降水量 (mm)',
    legendSnow: '現在積雪深 (cm)',
    amedasHint: '全国のアメダス観測所を表示（広域では気象台と降水地点のみ、拡大で全地点表示）・出典: 気象庁',
    amedasNoSnow: '現在、積雪深の観測報告はありません（冬春期に有効）',
    amedasRainActive: (t, a, n, v) => `${t.toLocaleString()} 地点接続中・${a} 地点で降水（最大 ${n} ${v}mm）`,
    amedasRainNone: (t) => `${t.toLocaleString()} 地点接続中・現在全国で降水なし (0mm)`,
    amedasSnowActive: (t, a, n, v) => `${t.toLocaleString()} 地点接続中・${a} 地点で積雪（最深 ${n} ${v}cm）`,
    amedasSnowNone: (t) => `${t.toLocaleString()} 地点接続中・現在積雪 0cm`,
    amedasStationsCount: (t) => `${t.toLocaleString()} 観測所に接続中`,
    stationTypeA: '気象台・測候所',
    stationTypeB: 'アメダス観測所',
    altitude: (m) => `・標高 ${m}m`,
    closeStationDetailAria: '観測所詳細を閉じる',
    tempLabel: '気温：',
    rain1hLabel: '1h 降水：',
    windLabel: '風向風速：',
    snowLabel: '積雪：',
    humidityLabel: '湿度：',
    amedasCardFooter: '地図上の他地点をクリックして切替・出典 気象庁 AMeDAS',
    diffNormal: '平年並み',
    diffSame: '平年と同じ',
    diffEarlier: (d) => `平年より ${d} 日早い`,
    diffLater: (d) => `平年より ${d} 日遅い`,
    sakuraLoading: 'JMC 桜実況データを取得中…',
    koyoLoading: 'JMC 紅葉実況データを取得中…',
    fallbackNormals: '（平年値で代替表示中）',
    sakuraStatus: (y, c, d) => `${y}年 JMC 桜実況・${c} 地点（${d}）`,
    koyoStatus: (y, u, c, d) => `${y}年 JMC 紅葉実況（${u}更新）・${c} 地点（平均${d}）`,
    closeSakuraAria: '桜詳細を閉じる',
    closeKoyoAria: '紅葉詳細を閉じる',
    bloomLabel: '開花：',
    fullBloomLabel: '満開：',
    normalPrefix: (d) => `（平年 ${d}）`,
    sakuraClickHint: (y) => `地図上の桜観測都市をクリックして ${y}年実況を表示・出典: JMC`,
    mapleLabel: '紅葉見頃：',
    ginkgoLabel: 'イチョウ見頃：',
    koyoClickHint: (y) => `地図上の紅葉都市をクリックして ${y}年見頃予想を表示・出典: JMC`,
    amedasSyncing: '気象庁アメダス実況を同期中…',
    amedasFallbackNote: '（平年値を表示中）',
    amedasSummerLive: '・気象庁リアルタイム気温に連動',
    amedasSnowLive: '・気象庁リアルタイム積雪に連動',
    amedasSnowFallback: '・現在積雪報告なしのため平年値で表示',
    retryLiveBtn: '再取得',
    switchToNormalsBtn: '平年値に切替',
    fallbackActiveBadge: '1991-2020 平年値へ自動フォールバック中',
    staleAmedasNotice: '更新失敗・直前のキャッシュを表示中',
  },
  stationExtra: {
    reachOriginCurrent: (n) => `現在の到達圏起点（${n}）`,
    reachOriginDuration: (n, d) => `${n}から最短：${d}`,
    boundaryActiveTitle: '選択パスの境界・精算駅',
    boundaryDefaultTitle: 'パス境界・私鉄連絡の注意',
    connectingRoutes: (c) => `収録接続路線（${c} 路線・クリックで詳細）`,
    ekibenTitle: '🍱 名物駅弁と駅ナカ情報',
    quickLegs: (c) => `クイック乗車区間（${c}）`,
    selectDayAria: '追加する日程を選択',
    addDayOption: (d) => `${d}日目に追加`,
    dirAll: 'すべて',
    dirFrom: '発',
    dirTo: '着',
    goTrip: '旅程へ',
    dayBadge: (d) => `${d}日目`,
    noLegsHint: 'この駅発着の登録区間はありません。旅程パネルから自由入力で追加できます。',
    openTrip: '旅程を開く',
  },
  drawerExtra: {
    seasonCalendarTitle: '四季の見頃カレンダー',
    seasonSealLabels: { spring: '春桜', summer: '夏緑', autumn: '秋楓', winter: '冬雪' },
    seasonFullLabels: { spring: '春', summer: '夏', autumn: '秋', winter: '冬' },
    verifiedInfo: (d) => `情報確認日: ${d}`,
    opsTitle: '運行傾向と予約ガイド',
    opsRunning: (s) => `${s}季通常運行`,
    opsSuspended: (s) => `${s}季運休・対象外`,
    opsFrequency: '運行頻度：',
    opsScenicSeat: 'おすすめ眺望座席：',
    opsOversizedBaggage: '特大荷物ルール：',
    opsBookingChannel: '予約サイト：',
    opsBookingLink: '開く',
    scenicCorridorTitle: '車窓ハイライト区間',
    elevationTitle: '沿線標高プロファイル',
    stopsTitle: '主な停車駅',
    stopsHint: 'アイコン付き駅をクリックすると地図上で確認できます',
    amenitiesTitle: '車内設備・特徴',
    trainTypesTitle: '主な使用車両',
    officialWebsite: '公式サイトを見る',
    addToTripSection: '旅程に追加してパス試算',
    addedToTrip: '追加済み',
    viewInTrip: '試算を見る',
    nearbyRailTitle: '周辺の収録鉄道路線',
    nearbyLegsTitle: 'おすすめの乗車区間',
    liveWeatherTitle: '周辺の気象実況',
    liveSakuraTitle: '周辺の桜実況',
    liveKoyoTitle: '周辺の紅葉実況',
    distanceKm: (km) => `約 ${km} km`,
    switchToImageAria: (index) => `${index} 枚目の写真に切り替え`,
  },
  tripExtra: {
    sharedNotice: (d, l) => `共有された旅程（${d}日間・${l}区間）です。読み込むと現在の旅程が上書きされます（保存済みは維持）。`,
    daysLabel: '旅行日数',
    dayUnit: '日間',
    travellersLabel: '人数',
    adultLabel: 'おとな',
    childLabel: 'こども',
    startDateLabel: '出発日',
    startDateOptional: '任意・繁忙期チェック連動',
    clearDate: 'クリア',
    syncSeasonBtn: '季節マップに反映',
    quickTemplatesTitle: '定番モデルコースを適用',
    applyTemplate: '適用',
    passCompareTitle: 'JR パスお得度比較',
    passCompareEmpty: '乗車区間を追加すると全国・エリアパスを自動比較します',
    totalRegularFare: '通常運賃合計',
    recommendedPass: 'おすすめ',
    savesMoney: (a) => `約 ${a} お得`,
    notWorthIt: (d) => `都度購入がお得（差額 ${d}）`,
    noPassNeeded: '通常きっぷの都度購入がお得です',
    addRideBtn: '区間を追加',
    clearAllLegs: '旅程をクリア',
    dayHeader: (d) => `${d}日目`,
    noRidesInDay: 'この日の乗車予定はありません',
    fitMapBtn: '全体表示',
    keepHighlight: '地図ハイライト維持',
    shareTripBtn: '共有',
    linkCopied: 'リンクをコピーしました',
    pickerTitle: (d) => `${d}日目の乗車区間を追加`,
    pickerDone: '完了',
    pickerSearchPlaceholder: '駅名・列車名で検索…',
    pickerCustomTitle: 'または任意区間を手入力',
    pickerCustomLabelPlaceholder: '区間名（例: 東京 → 河口湖）',
    pickerCustomFarePlaceholder: '片道運賃 (円)',
    pickerCustomAdd: '追加',
    savedRoutesTitle: '保存した路線',
    savedAttractionsTitle: '保存したスポット',
    savedEmpty: '保存した路線やスポットはまだありません。地図から気になる項目を保存できます。',
    removeBtn: '削除',
    decreaseAria: (label) => `${label}を減らす`,
    increaseAria: (label) => `${label}を増やす`,
    fareInputAria: '運賃',
    unsaveAria: (title) => `${title}の保存を解除`,
    legRegions: {
      all: 'すべて',
      shinkansen: '新幹線',
      kanto: '関東・甲信',
      kansai: '関西・北陸',
      hokkaido_tohoku: '北海道・東北',
      kyushu_shikoku: '九州・四国・中国',
    },
  },
  exploreExtra: {
    liveSubtitle: (hm) => `${hm} JST・公開時刻表による推計`,
    bands: {
      b1: '≤1h',
      b2: '1–2h',
      b3: '2–3h',
      b4: '3–4h',
      b5: '4h+',
    },
  },
  exportExtra: {
    docTitle: '日本鉄道旅程表・四季の旅',
    summaryLine: (d, a, c) => `${d}日間・おとな ${a}名${c > 0 ? `・こども ${c}名` : ''}`,
    departureDate: '出発日',
    estimatedTotal: '通常運賃合計目安',
    recommendedPlan: 'おすすめ JR パス',
    dayHeading: (d) => `${d}日目`,
    savedPlacesHeading: '保存スポットメモ',
    emptyPreview: '旅程データがありません',
    cardMapLegend: (c) => `対象 ${c} 路線をハイライト`,
    cardMoreLegs: (c) => `…ほか ${c} 日分は詳細旅程表へ`,
    cardNoRides: '乗車区間はまだありません',
    cardDailySummaryTitle: '日別の主な移動',
  },
};

const KO: ExtraMessages = {
  errors: {
    amedasFetch: 'JMA AMeDAS 실황 API에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요',
    sakuraFetch: 'JMC 벚꽃 실황 API에 연결할 수 없습니다',
    koyoFetch: 'JMC 단풍 실황 API에 연결할 수 없습니다',
  },
  controlExtra: {
    onlySeasonActive: (c, s) => `${s}철 외 운휴 노선 ${c}개 숨김`,
    onlySeasonIdle: (c) => `동계·비성수기 운휴 노선 숨기기 (대상 ${c}개)`,
    verifiedAt: (d) => `확인일: ${d}`,
    sourceSecondary: ' · 외부 자료 (구매 전 공식 사이트 확인 권장)',
    sourceOfficial: ' · 출처: 공식 사이트',
    refreshAmedasAria: '실시간 기상 새로고침',
    legendTemp: '실시간 기온 (°C)',
    legendRain1h: '1시간 강수량 (mm)',
    legendSnow: '실시간 적설 깊이 (cm)',
    amedasHint: '전국 AMeDAS 관측소 표시(축소 시 주요 기상대·강수 지점, 확대 시 전체 표시) · 출처: JMA',
    amedasNoSnow: '현재 보고된 적설 깊이가 없습니다(동·춘계 강설기 활성화)',
    amedasRainActive: (t, a, n, v) => `${t.toLocaleString()}개소 연결 · ${a}개소 강수(최대 ${n} ${v}mm)`,
    amedasRainNone: (t) => `${t.toLocaleString()}개소 연결 · 현재 일본 전역 무강수 (0mm)`,
    amedasSnowActive: (t, a, n, v) => `${t.toLocaleString()}개소 연결 · ${a}개소 적설(최심 ${n} ${v}cm)`,
    amedasSnowNone: (t) => `${t.toLocaleString()}개소 연결 · 현재 적설량 0cm`,
    amedasStationsCount: (t) => `${t.toLocaleString()}개 관측소 연결됨`,
    stationTypeA: '기상대 관측소',
    stationTypeB: 'AMeDAS 관측소',
    altitude: (m) => ` · 해발 ${m}m`,
    closeStationDetailAria: '관측소 상세 닫기',
    tempLabel: '기온: ',
    rain1hLabel: '1h 강수: ',
    windLabel: '바람: ',
    snowLabel: '적설: ',
    humidityLabel: '습도: ',
    amedasCardFooter: '지도에서 다른 관측소를 클릭해 전환 · 출처 JMA AMeDAS',
    diffNormal: '평년 수준',
    diffSame: '평년과 동일',
    diffEarlier: (d) => `평년보다 ${d}일 빠름`,
    diffLater: (d) => `평년보다 ${d}일 늦음`,
    sakuraLoading: 'JMC 벚꽃 실황 동기화 중…',
    koyoLoading: 'JMC 단풍 실황 동기화 중…',
    fallbackNormals: ' (평년값 대체 표시)',
    sakuraStatus: (y, c, d) => `${y} JMC 벚꽃 실황 · ${c}개 도시 (${d})`,
    koyoStatus: (y, u, c, d) => `${y} JMC 단풍 실황 (${u} 업데이트) · ${c}개 도시 (평균 ${d})`,
    closeSakuraAria: '도시 벚꽃 정보 닫기',
    closeKoyoAria: '도시 단풍 정보 닫기',
    bloomLabel: '개화: ',
    fullBloomLabel: '만개: ',
    normalPrefix: (d) => ` (평년 ${d})`,
    sakuraClickHint: (y) => `지도에서 벚꽃 관측 도시를 클릭해 ${y}년 실황 확인 · 출처: JMC`,
    mapleLabel: '단풍 절정: ',
    ginkgoLabel: '은행 절정: ',
    koyoClickHint: (y) => `지도에서 단풍 도시를 클릭해 ${y}년 예상 절정기 확인 · 출처: JMC`,
    amedasSyncing: 'JMA AMeDAS 실황 동기화 중…',
    amedasFallbackNote: ' (평년 평균 표시 중)',
    amedasSummerLive: ' · JMA 실시간 기온장 연동',
    amedasSnowLive: ' · JMA 실시간 적설 분포 연동',
    amedasSnowFallback: ' · 현재 적설 보고 없음 (평년 적설 기준 표시)',
    retryLiveBtn: '실황 재시도',
    switchToNormalsBtn: '평년값으로 전환',
    fallbackActiveBadge: '1991-2020 평년값으로 자동 전환됨',
    staleAmedasNotice: '실황 갱신 실패 · 최근 캐시 표시 중',
  },
  stationExtra: {
    reachOriginCurrent: (n) => `현재 도달권 출발역 (${n})`,
    reachOriginDuration: (n, d) => `${n} 출발 최단: ${d}`,
    boundaryActiveTitle: '선택 패스 경계 / 추가 정산역',
    boundaryDefaultTitle: '패스 경계 및 사철 환승 안내',
    connectingRoutes: (c) => `연계 수록 노선 (${c}개 · 클릭해 상세 보기)`,
    ekibenTitle: '🍱 명물 에키벤 및 역내 팁',
    quickLegs: (c) => `빠른 일정 구간 (${c})`,
    selectDayAria: '추가할 일정 일차 선택',
    addDayOption: (d) => `${d}일차 추가`,
    dirAll: '전체',
    dirFrom: '출발',
    dirTo: '도착',
    goTrip: '일정 보기',
    dayBadge: (d) => `${d}일차`,
    noLegsHint: '이 역 기준의 추천 구간이 없습니다. 일정 패널에서 직접 구간을 추가할 수 있습니다.',
    openTrip: '일정 열기',
  },
  drawerExtra: {
    seasonCalendarTitle: '사계절 추천 월력',
    seasonSealLabels: { spring: '봄벚꽃', summer: '여름녹음', autumn: '가을단풍', winter: '겨울설경' },
    seasonFullLabels: { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' },
    verifiedInfo: (d) => `정보 확인일: ${d}`,
    opsTitle: '운행 패턴 및 예매 팁',
    opsRunning: (s) => `${s}철 정상 운행`,
    opsSuspended: (s) => `${s}철 정기 운휴 / 비운행 시즌`,
    opsFrequency: '운행 빈도: ',
    opsScenicSeat: '전망 좋은 좌석: ',
    opsOversizedBaggage: '특대 수하물 규정: ',
    opsBookingChannel: '예매 채널: ',
    opsBookingLink: '바로가기',
    scenicCorridorTitle: '노선 대표 절경 구간',
    elevationTitle: '노선 고도 프로파일',
    stopsTitle: '주요 정차역',
    stopsHint: '아이콘이 있는 역을 클릭하면 지도에서 위치를 확인할 수 있습니다',
    amenitiesTitle: '차내 시설 및 즐길거리',
    trainTypesTitle: '주요 운행 차량',
    officialWebsite: '공식 웹사이트 방문',
    addToTripSection: '일정에 추가해 패스 계산',
    addedToTrip: '일정에 추가됨',
    viewInTrip: '패스 계산 보기',
    nearbyRailTitle: '주변 연계 철도 노선',
    nearbyLegsTitle: '추천 탑승 구간',
    liveWeatherTitle: '인근 실시간 기상',
    liveSakuraTitle: '인근 벚꽃 실황',
    liveKoyoTitle: '인근 단풍 실황',
    distanceKm: (km) => `약 ${km} km`,
    switchToImageAria: (index) => `${index}번째 사진으로 전환`,
  },
  tripExtra: {
    sharedNotice: (d, l) => `공유된 일정(${d}일 · ${l}개 구간)입니다. 가져오면 현재 일정이 대체됩니다(저장 목록 유지).`,
    daysLabel: '여행 일수',
    dayUnit: '일',
    travellersLabel: '인원',
    adultLabel: '성인',
    childLabel: '어린이',
    startDateLabel: '출발일',
    startDateOptional: '선택 · 성수기 알림 연동',
    clearDate: '지우기',
    syncSeasonBtn: '지도 계절 연동',
    quickTemplatesTitle: '추천 코스 빠르게 적용',
    applyTemplate: '적용',
    passCompareTitle: 'JR 패스 본전 비교',
    passCompareEmpty: '탑승 구간을 추가하면 전국 및 지역 패스를 자동 비교합니다',
    totalRegularFare: '개별 발권 총액',
    recommendedPass: '추천 패스',
    savesMoney: (a) => `약 ${a} 절약`,
    notWorthIt: (d) => `개별 발권 유리 (차액 ${d})`,
    noPassNeeded: '개별 승차권 구매가 더 저렴합니다',
    addRideBtn: '구간 추가',
    clearAllLegs: '일정 비우기',
    dayHeader: (d) => `${d}일차`,
    noRidesInDay: '예정된 탑승 구간이 없습니다',
    fitMapBtn: '전체 보기',
    keepHighlight: '지도 강조 유지',
    shareTripBtn: '공유',
    linkCopied: '링크 복사됨',
    pickerTitle: (d) => `${d}일차 탑승 구간 추가`,
    pickerDone: '완료',
    pickerSearchPlaceholder: '역 이름 또는 열차명 검색…',
    pickerCustomTitle: '또는 직접 구간 입력',
    pickerCustomLabelPlaceholder: '구간명 (예: 도쿄 → 가와구치코)',
    pickerCustomFarePlaceholder: '편도 운임 (엔)',
    pickerCustomAdd: '추가',
    savedRoutesTitle: '저장한 노선',
    savedAttractionsTitle: '저장한 명소',
    savedEmpty: '저장한 노선이나 명소가 아직 없습니다. 지도에서 원하는 항목을 저장해 보세요.',
    removeBtn: '삭제',
    decreaseAria: (label) => `${label} 줄이기`,
    increaseAria: (label) => `${label} 늘리기`,
    fareInputAria: '운임',
    unsaveAria: (title) => `${title} 저장 취소`,
    legRegions: {
      all: '전체',
      shinkansen: '신칸센',
      kanto: '간토·고신',
      kansai: '간사이·호쿠리쿠',
      hokkaido_tohoku: '홋카이도·도호쿠',
      kyushu_shikoku: '규슈·시코쿠·주고쿠',
    },
  },
  exploreExtra: {
    liveSubtitle: (hm) => `${hm} JST · 공개 시간표 기준 추정`,
    bands: {
      b1: '≤1h',
      b2: '1–2h',
      b3: '2–3h',
      b4: '3–4h',
      b5: '4h+',
    },
  },
  exportExtra: {
    docTitle: '일본 철도 일정표 · 四季の旅',
    summaryLine: (d, a, c) => `${d}일 · 성인 ${a}명${c > 0 ? ` · 어린이 ${c}명` : ''}`,
    departureDate: '출발일',
    estimatedTotal: '예상 개별 발권 총액',
    recommendedPlan: 'JR 패스 추천',
    dayHeading: (d) => `${d}일차`,
    savedPlacesHeading: '저장된 명소 메모',
    emptyPreview: '일정 내용이 없습니다',
    cardMapLegend: (c) => `일정 노선 ${c}개 강조`,
    cardMoreLegs: (c) => `…외 ${c}일 일정은 전체 표에서 확인`,
    cardNoRides: '등록된 탑승 구간이 없습니다',
    cardDailySummaryTitle: '일별 주요 이동 요약',
  },
};

const EN: ExtraMessages = {
  errors: {
    amedasFetch: 'Unable to reach JMA AMeDAS live API. Please retry later.',
    sakuraFetch: 'Unable to reach JMC sakura forecast API.',
    koyoFetch: 'Unable to reach JMC autumn foliage API.',
  },
  controlExtra: {
    onlySeasonActive: (c, s) => `Filtered ${c} lines not running in ${s}`,
    onlySeasonIdle: (c) => `Hide winter/off-season suspended trains (${c} seasonal lines)`,
    verifiedAt: (d) => `Verified ${d}`,
    sourceSecondary: ' · Third-party reference; check official site before purchase',
    sourceOfficial: ' · Source: Official',
    refreshAmedasAria: 'Refresh live weather',
    legendTemp: 'Live Temp (°C)',
    legendRain1h: '1h Precipitation (mm)',
    legendSnow: 'Live Snow Depth (cm)',
    amedasHint: 'Dots show JMA AMeDAS stations (major offices & rain at wide zoom; all stations zoomed in). Click any dot for details.',
    amedasNoSnow: 'No snow depth reports currently (active during winter–spring).',
    amedasRainActive: (t, a, n, v) => `${t.toLocaleString()} stations · ${a} with rain (max ${n} ${v}mm)`,
    amedasRainNone: (t) => `${t.toLocaleString()} stations · No precipitation nationwide (0mm)`,
    amedasSnowActive: (t, a, n, v) => `${t.toLocaleString()} stations · ${a} with snow (max ${n} ${v}cm)`,
    amedasSnowNone: (t) => `${t.toLocaleString()} stations · Snow depth 0cm across stations`,
    amedasStationsCount: (t) => `${t.toLocaleString()} weather stations connected`,
    stationTypeA: 'Meteorological Observatory',
    stationTypeB: 'AMeDAS Station',
    altitude: (m) => ` · Elev. ${m}m`,
    closeStationDetailAria: 'Close station details',
    tempLabel: 'Temp: ',
    rain1hLabel: '1h Rain: ',
    windLabel: 'Wind: ',
    snowLabel: 'Snow: ',
    humidityLabel: 'Humidity: ',
    amedasCardFooter: 'Click another dot on the map to switch · Source: JMA AMeDAS',
    diffNormal: 'Near normal',
    diffSame: 'Same as normal',
    diffEarlier: (d) => `${d}d earlier than normal`,
    diffLater: (d) => `${d}d later than normal`,
    sakuraLoading: 'Syncing JMC live sakura data…',
    koyoLoading: 'Syncing JMC live foliage data…',
    fallbackNormals: ' (falling back to 30-yr normals)',
    sakuraStatus: (y, c, d) => `${y} JMC Sakura Live · ${c} cities (${d})`,
    koyoStatus: (y, u, c, d) => `${y} JMC Foliage Live (updated ${u}) · ${c} cities (avg ${d})`,
    closeSakuraAria: 'Close city bloom card',
    closeKoyoAria: 'Close city foliage card',
    bloomLabel: 'Opening: ',
    fullBloomLabel: 'Full Bloom: ',
    normalPrefix: (d) => ` (normal ${d})`,
    sakuraClickHint: (y) => `Click any sakura city on the map for ${y} live dates · Source: JMC`,
    mapleLabel: 'Maple Peak: ',
    ginkgoLabel: 'Ginkgo Peak: ',
    koyoClickHint: (y) => `Click any foliage city on the map for ${y} peak forecast · Source: JMC`,
    amedasSyncing: 'Syncing JMA AMeDAS live feed…',
    amedasFallbackNote: ' (showing 30-yr normals)',
    amedasSummerLive: ' · Linked to JMA live temperatures',
    amedasSnowLive: ' · Linked to JMA live snow depth',
    amedasSnowFallback: ' · No live snow reported; showing annual snowfall normals',
    retryLiveBtn: 'Retry live',
    switchToNormalsBtn: 'Switch to normals',
    fallbackActiveBadge: 'Auto-fallback to 1991-2020 normals',
    staleAmedasNotice: 'Refresh failed — showing last cached reading',
  },
  stationExtra: {
    reachOriginCurrent: (n) => `Active isochrone origin (${n})`,
    reachOriginDuration: (n, d) => `Fastest rail from ${n}: ${d}`,
    boundaryActiveTitle: 'Active Pass Boundary / Fare Adjustment',
    boundaryDefaultTitle: 'JR Pass Boundary & Private Rail Note',
    connectingRoutes: (c) => `Connected Featured Lines (${c} — click for details)`,
    ekibenTitle: '🍱 Local Ekiben & Station Tips',
    quickLegs: (c) => `Quick Trip Legs (${c})`,
    selectDayAria: 'Select day to add leg',
    addDayOption: (d) => `Add to Day ${d}`,
    dirAll: 'All',
    dirFrom: 'From',
    dirTo: 'To',
    goTrip: 'View Trip',
    dayBadge: (d) => `Day ${d}`,
    noLegsHint: 'No preset fare legs for this station. You can add custom legs in the Trip panel.',
    openTrip: 'Open Trip',
  },
  drawerExtra: {
    seasonCalendarTitle: 'Seasonal Best-Time Calendar',
    seasonSealLabels: { spring: 'Sakura', summer: 'Summer', autumn: 'Autumn', winter: 'Snow' },
    seasonFullLabels: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
    verifiedInfo: (d) => `Verified ${d}`,
    opsTitle: 'Operations & Booking Guide',
    opsRunning: (s) => `Operating in ${s}`,
    opsSuspended: (s) => `Suspended / Off-season in ${s}`,
    opsFrequency: 'Frequency: ',
    opsScenicSeat: 'Best Scenic Side: ',
    opsOversizedBaggage: 'Oversized Baggage: ',
    opsBookingChannel: 'Booking: ',
    opsBookingLink: 'Open',
    scenicCorridorTitle: 'Scenic Highlights Along Route',
    elevationTitle: 'Elevation Profile',
    stopsTitle: 'Major Stops',
    stopsHint: 'Click station chips to locate and inspect transfers',
    amenitiesTitle: 'Onboard Amenities & Experience',
    trainTypesTitle: 'Rolling Stock & Train Types',
    officialWebsite: 'Visit Official Website',
    addToTripSection: 'Add to Trip & Pass Calc',
    addedToTrip: 'Added to Trip',
    viewInTrip: 'Check Pass Calc',
    nearbyRailTitle: 'Nearby Featured Rail Lines',
    nearbyLegsTitle: 'Suggested Rail Legs',
    liveWeatherTitle: 'Nearby Live Weather',
    liveSakuraTitle: 'Nearby Sakura Forecast',
    liveKoyoTitle: 'Nearby Foliage Forecast',
    distanceKm: (km) => `~${km} km`,
    switchToImageAria: (index) => `Switch to photo ${index}`,
  },
  tripExtra: {
    sharedNotice: (d, l) => `Shared itinerary (${d} days · ${l} legs). Importing replaces your current itinerary while keeping saved items.`,
    daysLabel: 'Trip Length',
    dayUnit: 'days',
    travellersLabel: 'Travellers',
    adultLabel: 'Adults',
    childLabel: 'Children',
    startDateLabel: 'Start Date',
    startDateOptional: 'Optional · Peak-season alerts',
    clearDate: 'Clear',
    syncSeasonBtn: 'Sync Season Map',
    quickTemplatesTitle: 'Quick Starter Itineraries',
    applyTemplate: 'Apply',
    passCompareTitle: 'JR Pass Value Comparison',
    passCompareEmpty: 'Add train legs to automatically compare nationwide & regional JR Passes',
    totalRegularFare: 'Regular Tickets Total',
    recommendedPass: 'Recommended',
    savesMoney: (a) => `Save ~${a}`,
    notWorthIt: (d) => `Single tickets cheaper (${d} diff)`,
    noPassNeeded: 'Buying individual tickets is cheaper',
    addRideBtn: 'Add Ride',
    clearAllLegs: 'Clear Trip',
    dayHeader: (d) => `Day ${d}`,
    noRidesInDay: 'No rides planned for this day',
    fitMapBtn: 'Fit Map',
    keepHighlight: 'Keep Map Highlight',
    shareTripBtn: 'Share',
    linkCopied: 'Link Copied',
    pickerTitle: (d) => `Add Ride for Day ${d}`,
    pickerDone: 'Done',
    pickerSearchPlaceholder: 'Search station or train…',
    pickerCustomTitle: 'Or add a custom leg',
    pickerCustomLabelPlaceholder: 'Leg name (e.g. Tokyo → Kawaguchiko)',
    pickerCustomFarePlaceholder: 'One-way fare (JPY)',
    pickerCustomAdd: 'Add',
    savedRoutesTitle: 'Saved Routes',
    savedAttractionsTitle: 'Saved Places',
    savedEmpty: 'No saved routes or places yet. Click any line or landmark on the map to save.',
    removeBtn: 'Remove',
    decreaseAria: (label) => `Decrease ${label}`,
    increaseAria: (label) => `Increase ${label}`,
    fareInputAria: 'Fare',
    unsaveAria: (title) => `Remove ${title} from saved`,
    legRegions: {
      all: 'All',
      shinkansen: 'Shinkansen',
      kanto: 'Kanto & Koshin',
      kansai: 'Kansai & Hokuriku',
      hokkaido_tohoku: 'Hokkaido & Tohoku',
      kyushu_shikoku: 'Kyushu, Shikoku & Chugoku',
    },
  },
  exploreExtra: {
    liveSubtitle: (hm) => `${hm} JST · Timetable estimate`,
    bands: {
      b1: '≤1h',
      b2: '1–2h',
      b3: '2–3h',
      b4: '3–4h',
      b5: '4h+',
    },
  },
  exportExtra: {
    docTitle: 'Japan Rail Itinerary · 四季の旅',
    summaryLine: (d, a, c) => `${d} days · ${a} adult${a > 1 ? 's' : ''}${c > 0 ? ` · ${c} child${c > 1 ? 'ren' : ''}` : ''}`,
    departureDate: 'Start Date',
    estimatedTotal: 'Est. Regular Fare Total',
    recommendedPlan: 'JR Pass Recommendation',
    dayHeading: (d) => `Day ${d}`,
    savedPlacesHeading: 'Saved Places',
    emptyPreview: 'No itinerary items yet',
    cardMapLegend: (c) => `${c} route${c === 1 ? "" : "s"} highlighted`,
    cardMoreLegs: (c) => `+ ${c} more day${c === 1 ? "" : "s"} in full itinerary`,
    cardNoRides: 'No train legs added yet',
    cardDailySummaryTitle: 'Daily Rail Summary',
  },
};

export const EXTRA_MESSAGES: Record<Locale, ExtraMessages> = {
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  ja: JA,
  ko: KO,
  en: EN,
};

export function useExtraMessages(): ExtraMessages {
  return EXTRA_MESSAGES[useLocale()];
}
