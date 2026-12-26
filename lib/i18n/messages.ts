import type { Locale } from './types';

export interface Messages {
  brand: {
    title: string;
    subtitle: string;
    sealChar: string;
  };
  nav: {
    tripShort: string;
    tripCalcSuffix: string;
    tripAria: string;
    tripTitle: string;
    hideUi: string;
    showUi: string;
    hideUiTitle: string;
    showUiTitle: string;
    githubAria: string;
    githubTitle: string;
    languageAria: string;
    languageTitle: string;
    toolbarAria: string;
  };
  search: {
    ariaLabel: string;
    placeholder: string;
    clearAria: string;
    listboxAria: string;
    emptyPrefix: string;
    emptySuffix: string;
    badgePath: string;
    badgeRoute: string;
    badgeStation: string;
    badgePoi: string;
    pathTitlePrefix: string;
    pathDesc: string;
    stationSuffix: string;
    shinkansenPrefix: string;
    mlitStationFallback: string;
  };
  regions: {
    navAria: string;
    all: string;
    kanto: string;
    kansai: string;
    hokuriku: string;
    tohoku: string;
    shikoku: string;
    kyushu: string;
    hokkaido: string;
    okinawa: string;
  };
  control: {
    panelTitle: string;
    seasonSection: string;
    closed: string;
    liveJmc: string;
    liveJma: string;
    normalsSuffix: string;
    summaryHidden: string;
    summaryLivePrefix: string;
    climateMasterActiveAmedas: string;
    climateMasterActiveSeason: string;
    climateMasterIdle: string;
    climateMasterActiveSub: string;
    climateMasterIdleSub: string;
    modeSeason: string;
    modeAmedas: string;
    modeAria: string;
    seasonSpring: string;
    seasonSummer: string;
    seasonAutumn: string;
    seasonWinter: string;
    themeSpring: string;
    themeSummer: string;
    themeAutumn: string;
    themeWinter: string;
    baselineNormals: string;
    baselineLive: string;
    baselineAria: string;
    timelineSpring: string;
    timelineAutumn: string;
    play: string;
    pause: string;
    today: string;
    legendSakura: string;
    legendSakuraTicks: [string, string, string];
    legendMomiji: string;
    legendMomijiTicks: [string, string, string];
    legendSummerLive: string;
    legendSummerNormals: string;
    legendWinterLive: string;
    legendWinterNormals: string;
    amedasTemp: string;
    amedasRain: string;
    amedasSnow: string;
    amedasMetricAria: string;
    amedasLoading: string;
    layersSection: string;
    layerBaseTitle: string;
    layerBaseSub: string;
    layerTransitTitle: string;
    layerTransitSub: string;
    railAll: string;
    railShinkansen: string;
    railScenic: string;
    railLimited: string;
    railPrivate: string;
    onlyOperatingPrefix: string;
    onlyOperatingSuffix: string;
    jrPassLabel: string;
    jrPassPlaceholder: (count: number) => string;
    clear: string;
    adult: string;
    child: string;
  };
  explore: {
    sectionAria: string;
    title: string;
    subtitle: string;
    reachTitle: string;
    reachActiveSub: (origin: string) => string;
    reachIdleSub: string;
    customOriginLabel: (origin: string) => string;
    customOriginHint: string;
    filterLabel: string;
    budgetAll: string;
    reachFootnote: string;
    liveTitle: string;
    liveIdleSub: string;
    livePlayAria: string;
    livePauseAria: string;
    liveSpeedAria: string;
    liveSliderAria: string;
    presetNow: string;
    presetDay: string;
    presetNight: string;
    liveFootnote: string;
    hubs: Record<string, string>;
  };
  pathfinder: {
    sectionAria: string;
    unsetOrigin: string;
    unsetDest: string;
    swapAria: string;
    closeAria: string;
    direct: string;
    transfers: (n: number) => string;
    approxFare: string;
    minUnit: string;
    fareNote: string;
    selectDayAria: string;
    dayOption: (d: number) => string;
    viewPassBtn: string;
    addDayBtn: (d: number) => string;
    sameStationErr: string;
    noPathErr: string;
    needDestHint: (origin: string) => string;
    needOriginHint: (dest: string) => string;
  };
  station: {
    ariaSuffix: string;
    shinkansenBadge: string;
    hubBadge: string;
    mlitTag: string;
    share: string;
    copied: string;
    shareAria: string;
    closeAria: string;
    pathfinderLabel: string;
    setOrigin: string;
    originSet: string;
    setDest: string;
    destSet: string;
    setReachOrigin: string;
    reachHintIdle: string;
  };
  drawer: {
    save: string;
    saved: string;
    share: string;
    copied: string;
    shareRouteAria: string;
    closeRouteAria: string;
    closeAttractionAria: string;
    focusMap: string;
    prevImage: string;
    nextImage: string;
    expandRoute: string;
    collapseRoute: string;
    expandAttraction: string;
    collapseAttraction: string;
    durationLabel: string;
    fareLabel: string;
    operatorLabel: string;
    frequencyLabel: string;
    reservationLabel: string;
    passCoverageLabel: string;
    stopsLabel: string;
    amenitiesLabel: string;
    websiteLabel: string;
  };
  trip: {
    ariaLabel: string;
    title: string;
    exportBtn: string;
    closeAria: string;
    tablistAria: string;
    tabTrip: string;
    tabSaved: string;
    importBtn: string;
    ignoreBtn: string;
  };
  exportDialog: {
    title: string;
    subtitle: string;
    closeAria: string;
    formatAria: string;
    markdown: string;
    plainText: string;
    cardTab: string;
    copied: string;
    copyPrefix: string;
    downloadMd: string;
    downloadIcs: string;
    downloadPng: string;
    sharePng: string;
    printPdf: string;
    cardGenerating: string;
    cardError: string;
    cardSubtitle: string;
    cardAlt: string;
  };
  map: {
    loading: string;
    depLabel: string;
    arrLabel: string;
  };
}

const ZH_CN: Messages = {
  brand: {
    title: '四季の旅',
    subtitle: '日本铁道与四季风物',
    sealChar: '旅',
  },
  nav: {
    tripShort: '行程',
    tripCalcSuffix: ' · Pass 计算',
    tripAria: '我的行程',
    tripTitle: '我的行程与 JR Pass 计算',
    hideUi: '隐藏面板',
    showUi: '显示面板',
    hideUiTitle: '隐藏面板，只看地图',
    showUiTitle: '显示面板',
    githubAria: 'GitHub 开源仓库',
    githubTitle: '查看 GitHub 开源仓库',
    languageAria: '切换界面语言',
    languageTitle: '切换语言',
    toolbarAria: '视图与语言',
  },
  search: {
    ariaLabel: '搜索日本铁道路线、车站或四季景点',
    placeholder: '搜索线路、车站或景点',
    clearAria: '清空搜索词',
    listboxAria: '搜索结果',
    emptyPrefix: '没有找到与「',
    emptySuffix: '」相关的线路、车站或景点',
    badgePath: '寻路',
    badgeRoute: '线路',
    badgeStation: '车站',
    badgePoi: '景点',
    pathTitlePrefix: '🧭 铁道寻路：',
    pathDesc: '自动规划最快换乘路径 · 支持一键加入行程单',
    stationSuffix: '站',
    shinkansenPrefix: '新干线 · ',
    mlitStationFallback: 'MLIT 官方铁道站位',
  },
  regions: {
    navAria: '区域漫游',
    all: '全国',
    kanto: '关东',
    kansai: '关西',
    hokuriku: '北陆',
    tohoku: '东北',
    shikoku: '四国',
    kyushu: '九州',
    hokkaido: '北海道',
    okinawa: '冲绳',
  },
  control: {
    panelTitle: '图层与季节',
    seasonSection: '季节与气象',
    closed: '已关闭',
    liveJmc: 'JMC 实况联动',
    liveJma: 'JMA 实况联动',
    normalsSuffix: '常年',
    summaryHidden: '底图 · 气象已隐藏',
    summaryLivePrefix: '实况',
    climateMasterActiveAmedas: '实时气象叠加',
    climateMasterActiveSeason: '四季前线叠加',
    climateMasterIdle: '四季与气象叠加',
    climateMasterActiveSub: '樱花 / 红叶 / AMeDAS 实况开启中',
    climateMasterIdleSub: '已关闭，仅看和纸底图与铁道',
    modeSeason: '四季实况',
    modeAmedas: '实时气象',
    modeAria: '气象展示模式',
    seasonSpring: '春',
    seasonSummer: '夏',
    seasonAutumn: '秋',
    seasonWinter: '冬',
    themeSpring: '樱花前线',
    themeSummer: '避暑气温',
    themeAutumn: '红叶前线',
    themeWinter: '雪国积雪',
    baselineNormals: '常年基准',
    baselineLive: '当年实况联动',
    baselineAria: '季节数据基准',
    timelineSpring: '樱花开花推移',
    timelineAutumn: '红叶见顷推移',
    play: '播放推移',
    pause: '暂停',
    today: '今日',
    legendSakura: '花期',
    legendSakuraTicks: ['初绽', '满开', '樱吹雪'],
    legendMomiji: '叶色',
    legendMomijiTicks: ['黄叶', '见顷', '落叶'],
    legendSummerLive: '实时气温 (°C)',
    legendSummerNormals: '8月常年平均气温',
    legendWinterLive: '实时积雪深度 (cm)',
    legendWinterNormals: '年累计降雪量 (cm)',
    amedasTemp: '实时气温',
    amedasRain: '1h 降水',
    amedasSnow: '积雪深',
    amedasMetricAria: '实时气象指标',
    amedasLoading: '正在获取 JMA AMeDAS 实况…',
    layersSection: '地图图层',
    layerBaseTitle: '四季风物诗',
    layerBaseSub: '名胜、祭典与时令风景',
    layerTransitTitle: '特急与新干线',
    layerTransitSub: '新干线、观光列车与私铁',
    railAll: '全部',
    railShinkansen: '新干线',
    railScenic: '观光·寝台',
    railLimited: 'JR特急',
    railPrivate: '私铁·都市',
    onlyOperatingPrefix: '仅显示',
    onlyOperatingSuffix: '季运行路线',
    jrPassLabel: 'JR Pass 适用范围',
    jrPassPlaceholder: (count) => `选择周游券 (${count} 种)`,
    clear: '清除',
    adult: '成人',
    child: '儿童',
  },
  explore: {
    sectionAria: '铁道可达圈与时刻表模拟',
    title: '铁道探索',
    subtitle: '可达圈 · 时刻推演',
    reachTitle: '城市出发可达圈',
    reachActiveSub: (origin) => `以 ${origin} 为起点着色全网耗时`,
    reachIdleSub: 'Chronotrains 式铁路最短耗时着色',
    customOriginLabel: (origin) => `当前地图选定起点：${origin}站`,
    customOriginHint: '也可切换下方代表城市',
    filterLabel: '筛选:',
    budgetAll: '全部',
    reachFootnote: '依 JR 与私铁公开最短车程计算；冲绳无跨海铁路直连。',
    liveTitle: '动态列车时刻模拟',
    liveIdleSub: '默认关闭 · 新干线、观光列车与夜行寝台',
    livePlayAria: '播放列车推演',
    livePauseAria: '暂停列车推演',
    liveSpeedAria: '推演倍速',
    liveSliderAria: '调整日本标准时间时刻',
    presetNow: '此时东京',
    presetDay: '10:00 日间高峰',
    presetNight: '22:30 寝台夜行',
    liveFootnote: '依公开时刻表沿 MLIT 轨道推演位置，非实时 GPS；悬停或点击列车可查看详情。',
    hubs: {
      sapporo: '札幌',
      sendai: '仙台',
      niigata: '新潟',
      kanazawa: '金泽',
      nagano: '长野',
      tokyo: '东京',
      nagoya: '名古屋',
      kyoto: '京都',
      osaka: '大阪',
      takamatsu: '高松',
      hiroshima: '广岛',
      hakata: '博多',
    },
  },
  pathfinder: {
    sectionAria: '双站智能铁道寻路',
    unsetOrigin: '未设起点',
    unsetDest: '未设终点（点地图车站选定）',
    swapAria: '对调起点与终点',
    closeAria: '关闭铁道寻路',
    direct: '直达免换乘',
    transfers: (n) => `换乘 ${n} 次`,
    approxFare: '约 ',
    minUnit: '分',
    fareNote: '参考耗时与通常期票价（含预留换乘）',
    selectDayAria: '选择加入行程第几天',
    dayOption: (d) => `第${d}天`,
    viewPassBtn: '去查看 Pass 算价',
    addDayBtn: (d) => `加入第${d}天行程`,
    sameStationErr: '起点与终点相同，请选择不同的目的地车站。',
    noPathErr: '两站之间暂无铁路直连路径（例如跨海冲绳需搭机接驳）。',
    needDestHint: (origin) => `已设起点 ${origin}站 — 点击地图另一座车站（或搜索）设为终点，即可自动规划换乘。`,
    needOriginHint: (dest) => `已设终点 ${dest}站 — 再选定起点站即可计算最优换乘。`,
  },
  station: {
    ariaSuffix: '车站信息',
    shinkansenBadge: '新干线',
    hubBadge: '换乘枢纽',
    mlitTag: 'MLIT 官方站位',
    share: '分享',
    copied: '已复制',
    shareAria: '分享车站链接',
    closeAria: '关闭车站卡片',
    pathfinderLabel: '铁道寻路',
    setOrigin: '设为寻路起点',
    originSet: '✓ 已设起点',
    setDest: '设为寻路终点',
    destSet: '✓ 已设终点',
    setReachOrigin: '设为可达起点',
    reachHintIdle: '可从此站测算全网铁路可达圈',
  },
  drawer: {
    save: '收藏',
    saved: '已收藏',
    share: '分享',
    copied: '已复制',
    shareRouteAria: '分享线路直达链接',
    closeRouteAria: '关闭详情',
    closeAttractionAria: '关闭景点详情',
    focusMap: '地图定位',
    prevImage: '上一张图片',
    nextImage: '下一张图片',
    expandRoute: '上拉/点击展开完整攻略',
    collapseRoute: '点击收起看地图',
    expandAttraction: '上拉/点击展开完整详情',
    collapseAttraction: '点击收起看地图',
    durationLabel: '全程耗时',
    fareLabel: '参考票价',
    operatorLabel: '运营公司',
    frequencyLabel: '发车频次',
    reservationLabel: '座位与预订',
    passCoverageLabel: 'JR Pass 适用',
    stopsLabel: '主要停靠站',
    amenitiesLabel: '车内设施与看点',
    websiteLabel: '官方网站',
  },
  trip: {
    ariaLabel: '我的行程',
    title: '我的行程',
    exportBtn: '导出',
    closeAria: '关闭行程',
    tablistAria: '行程面板视图',
    tabTrip: '行程 · Pass',
    tabSaved: '收藏',
    importBtn: '导入行程',
    ignoreBtn: '忽略',
  },
  exportDialog: {
    title: '导出行程单与备忘',
    subtitle: '支持 Markdown 文本、纯文本备忘，或直接排版打印 / 存储为 PDF',
    closeAria: '关闭导出弹窗',
    formatAria: '导出文本格式',
    markdown: 'Markdown',
    plainText: '纯文本',
    cardTab: '路线卡片',
    copied: '已复制',
    copyPrefix: '复制',
    downloadMd: '下载 .md',
    downloadIcs: '下载 .ics 日历',
    downloadPng: '导出 PNG 卡片',
    sharePng: '分享图片',
    printPdf: '打印 / PDF',
    cardGenerating: '正在绘制行程路线海报卡片…',
    cardError: '路线卡片生成失败，请重试',
    cardSubtitle: '纯前端 Canvas 高清渲染日本简化路网与 Pass 推荐摘要',
    cardAlt: '日本铁道行程路线海报卡片预览',
  },
  map: {
    loading: '正在展开地图…',
    depLabel: '发',
    arrLabel: '着',
  },
};

const ZH_TW: Messages = {
  brand: {
    title: '四季の旅',
    subtitle: '日本鐵道與四季風物',
    sealChar: '旅',
  },
  nav: {
    tripShort: '行程',
    tripCalcSuffix: ' · Pass 試算',
    tripAria: '我的行程',
    tripTitle: '我的行程與 JR Pass 試算',
    hideUi: '隱藏面板',
    showUi: '顯示面板',
    hideUiTitle: '隱藏面板，僅看地圖',
    showUiTitle: '顯示面板',
    githubAria: 'GitHub 開源儲存庫',
    githubTitle: '查看 GitHub 開源儲存庫',
    languageAria: '切換介面語言',
    languageTitle: '切換語言',
    toolbarAria: '檢視與語言',
  },
  search: {
    ariaLabel: '搜尋日本鐵道路線、車站或四季景點',
    placeholder: '搜尋路線、車站或景點',
    clearAria: '清除搜尋關鍵字',
    listboxAria: '搜尋結果',
    emptyPrefix: '找不到與「',
    emptySuffix: '」相關的路線、車站或景點',
    badgePath: '尋路',
    badgeRoute: '路線',
    badgeStation: '車站',
    badgePoi: '景點',
    pathTitlePrefix: '🧭 鐵道尋路：',
    pathDesc: '自動規劃最快轉乘路徑 · 支援一鍵加入行程單',
    stationSuffix: '站',
    shinkansenPrefix: '新幹線 · ',
    mlitStationFallback: 'MLIT 官方鐵道站位',
  },
  regions: {
    navAria: '區域漫遊',
    all: '全國',
    kanto: '關東',
    kansai: '關西',
    hokuriku: '北陸',
    tohoku: '東北',
    shikoku: '四國',
    kyushu: '九州',
    hokkaido: '北海道',
    okinawa: '沖繩',
  },
  control: {
    panelTitle: '圖層與季節',
    seasonSection: '季節與氣象',
    closed: '已關閉',
    liveJmc: 'JMC 實況連動',
    liveJma: 'JMA 實況連動',
    normalsSuffix: '常年',
    summaryHidden: '底圖 · 氣象已隱藏',
    summaryLivePrefix: '實況',
    climateMasterActiveAmedas: '即時氣象疊加',
    climateMasterActiveSeason: '四季前線疊加',
    climateMasterIdle: '四季與氣象疊加',
    climateMasterActiveSub: '櫻花 / 紅葉 / AMeDAS 實況開啟中',
    climateMasterIdleSub: '已關閉，僅看和紙底圖與鐵道',
    modeSeason: '四季實況',
    modeAmedas: '即時氣象',
    modeAria: '氣象顯示模式',
    seasonSpring: '春',
    seasonSummer: '夏',
    seasonAutumn: '秋',
    seasonWinter: '冬',
    themeSpring: '櫻花前線',
    themeSummer: '避暑氣溫',
    themeAutumn: '紅葉前線',
    themeWinter: '雪國積雪',
    baselineNormals: '常年基準',
    baselineLive: '當年實況連動',
    baselineAria: '季節資料基準',
    timelineSpring: '櫻花開花推移',
    timelineAutumn: '紅葉見頃推移',
    play: '播放推移',
    pause: '暫停',
    today: '今日',
    legendSakura: '花期',
    legendSakuraTicks: ['初綻', '滿開', '櫻吹雪'],
    legendMomiji: '葉色',
    legendMomijiTicks: ['黃葉', '見頃', '落葉'],
    legendSummerLive: '即時氣溫 (°C)',
    legendSummerNormals: '8月常年平均氣溫',
    legendWinterLive: '即時積雪深度 (cm)',
    legendWinterNormals: '年累計降雪量 (cm)',
    amedasTemp: '即時氣溫',
    amedasRain: '1h 降水',
    amedasSnow: '積雪深',
    amedasMetricAria: '即時氣象指標',
    amedasLoading: '正在取得 JMA AMeDAS 實況…',
    layersSection: '地圖圖層',
    layerBaseTitle: '四季風物詩',
    layerBaseSub: '名勝、祭典與時令風景',
    layerTransitTitle: '特急與新幹線',
    layerTransitSub: '新幹線、觀光列車與私鐵',
    railAll: '全部',
    railShinkansen: '新幹線',
    railScenic: '觀光·寢台',
    railLimited: 'JR特急',
    railPrivate: '私鐵·都市',
    onlyOperatingPrefix: '僅顯示',
    onlyOperatingSuffix: '季運行路線',
    jrPassLabel: 'JR Pass 適用範圍',
    jrPassPlaceholder: (count) => `選擇周遊券 (${count} 種)`,
    clear: '清除',
    adult: '成人',
    child: '兒童',
  },
  explore: {
    sectionAria: '鐵道可達圈與時刻表模擬',
    title: '鐵道探索',
    subtitle: '可達圈 · 時刻推演',
    reachTitle: '城市出發可達圈',
    reachActiveSub: (origin) => `以 ${origin} 為起點著色全網耗時`,
    reachIdleSub: 'Chronotrains 式鐵路最短耗時著色',
    customOriginLabel: (origin) => `目前地圖選定起點：${origin}站`,
    customOriginHint: '亦可切換下方代表城市',
    filterLabel: '篩選:',
    budgetAll: '全部',
    reachFootnote: '依 JR 與私鐵公開最短車程計算；沖繩無跨海鐵路直連。',
    liveTitle: '動態列車時刻模擬',
    liveIdleSub: '預設關閉 · 新幹線、觀光列車與夜行寢台',
    livePlayAria: '播放列車推演',
    livePauseAria: '暫停列車推演',
    liveSpeedAria: '推演倍速',
    liveSliderAria: '調整日本標準時間時刻',
    presetNow: '此時東京',
    presetDay: '10:00 日間尖峰',
    presetNight: '22:30 寢台夜行',
    liveFootnote: '依公開時刻表沿 MLIT 軌道推演位置，非即時 GPS；懸停或點擊列車可檢視詳情。',
    hubs: {
      sapporo: '札幌',
      sendai: '仙台',
      niigata: '新潟',
      kanazawa: '金澤',
      nagano: '長野',
      tokyo: '東京',
      nagoya: '名古屋',
      kyoto: '京都',
      osaka: '大阪',
      takamatsu: '高松',
      hiroshima: '廣島',
      hakata: '博多',
    },
  },
  pathfinder: {
    sectionAria: '雙站智慧鐵道尋路',
    unsetOrigin: '未設起點',
    unsetDest: '未設終點（點擊地圖車站選定）',
    swapAria: '對調起點與終點',
    closeAria: '關閉鐵道尋路',
    direct: '直達免轉乘',
    transfers: (n) => `轉乘 ${n} 次`,
    approxFare: '約 ',
    minUnit: '分',
    fareNote: '參考耗時與通常期票價（含預留轉乘）',
    selectDayAria: '選擇加入行程第幾天',
    dayOption: (d) => `第${d}天`,
    viewPassBtn: '前往查看 Pass 試算',
    addDayBtn: (d) => `加入第${d}天行程`,
    sameStationErr: '起點與終點相同，請選擇不同的目的地車站。',
    noPathErr: '兩站之間暫無鐵路直連路徑（例如跨海沖繩需搭機接駁）。',
    needDestHint: (origin) => `已設起點 ${origin}站 — 點擊地圖另一座車站（或搜尋）設為終點，即可自動規劃轉乘。`,
    needOriginHint: (dest) => `已設終點 ${dest}站 — 再選定起點站即可計算最佳轉乘。`,
  },
  station: {
    ariaSuffix: '車站資訊',
    shinkansenBadge: '新幹線',
    hubBadge: '轉乘樞紐',
    mlitTag: 'MLIT 官方站位',
    share: '分享',
    copied: '已複製',
    shareAria: '分享車站連結',
    closeAria: '關閉車站卡片',
    pathfinderLabel: '鐵道尋路',
    setOrigin: '設為尋路起點',
    originSet: '✓ 已設起點',
    setDest: '設為尋路終點',
    destSet: '✓ 已設終點',
    setReachOrigin: '設為可達起點',
    reachHintIdle: '可從此站測算全網鐵路可達圈',
  },
  drawer: {
    save: '收藏',
    saved: '已收藏',
    share: '分享',
    copied: '已複製',
    shareRouteAria: '分享路線直達連結',
    closeRouteAria: '關閉詳情',
    closeAttractionAria: '關閉景點詳情',
    focusMap: '地圖定位',
    prevImage: '上一張圖片',
    nextImage: '下一張圖片',
    expandRoute: '上拉/點擊展開完整攻略',
    collapseRoute: '點擊收合看地圖',
    expandAttraction: '上拉/點擊展開完整詳情',
    collapseAttraction: '點擊收合看地圖',
    durationLabel: '全程耗時',
    fareLabel: '參考票價',
    operatorLabel: '營運公司',
    frequencyLabel: '發車班距',
    reservationLabel: '座位與預訂',
    passCoverageLabel: 'JR Pass 適用',
    stopsLabel: '主要停靠站',
    amenitiesLabel: '車內設施與看點',
    websiteLabel: '官方網站',
  },
  trip: {
    ariaLabel: '我的行程',
    title: '我的行程',
    exportBtn: '匯出',
    closeAria: '關閉行程',
    tablistAria: '行程面板檢視',
    tabTrip: '行程 · Pass',
    tabSaved: '收藏',
    importBtn: '匯入行程',
    ignoreBtn: '略過',
  },
  exportDialog: {
    title: '匯出行程單與備忘',
    subtitle: '支援 Markdown 文字、純文字備忘，或直接排版列印 / 儲存為 PDF',
    closeAria: '關閉匯出視窗',
    formatAria: '匯出文字格式',
    markdown: 'Markdown',
    plainText: '純文字',
    cardTab: '路線卡片',
    copied: '已複製',
    copyPrefix: '複製',
    downloadMd: '下載 .md',
    downloadIcs: '下載 .ics 行事曆',
    downloadPng: '匯出 PNG 卡片',
    sharePng: '分享圖片',
    printPdf: '列印 / PDF',
    cardGenerating: '正在繪製行程路線海報卡片…',
    cardError: '路線卡片產生失敗，請重試',
    cardSubtitle: '純前端 Canvas 高解析度繪製日本簡化路網與 Pass 推薦摘要',
    cardAlt: '日本鐵道行程路線海報卡片預覽',
  },
  map: {
    loading: '正在展開地圖…',
    depLabel: '發',
    arrLabel: '抵',
  },
};

const JA: Messages = {
  brand: {
    title: '四季の旅',
    subtitle: '日本鉄道と四季の風景',
    sealChar: '旅',
  },
  nav: {
    tripShort: '旅程',
    tripCalcSuffix: '・パス試算',
    tripAria: '旅程・JRパス試算',
    tripTitle: '旅程管理と JR パス試算',
    hideUi: 'パネルを隠す',
    showUi: 'パネルを表示',
    hideUiTitle: 'パネルを隠して地図のみ表示',
    showUiTitle: 'パネルを表示',
    githubAria: 'GitHub リポジトリ',
    githubTitle: 'GitHub オープンソースを見る',
    languageAria: '表示言語を切り替え',
    languageTitle: '言語切り替え',
    toolbarAria: '表示と言語',
  },
  search: {
    ariaLabel: '日本の鉄道路線・駅・四季のスポットを検索',
    placeholder: '路線・駅・スポットを検索',
    clearAria: '検索語をクリア',
    listboxAria: '検索結果',
    emptyPrefix: '「',
    emptySuffix: '」に一致する路線・駅・スポットがありません',
    badgePath: '経路',
    badgeRoute: '路線',
    badgeStation: '駅',
    badgePoi: '名所',
    pathTitlePrefix: '🧭 鉄道経路検索：',
    pathDesc: '最短乗換ルートを自動検索・旅程へ一括追加',
    stationSuffix: '駅',
    shinkansenPrefix: '新幹線・',
    mlitStationFallback: '国土交通省 鉄道駅データ',
  },
  regions: {
    navAria: 'エリア移動',
    all: '全国',
    kanto: '関東',
    kansai: '関西',
    hokuriku: '北陸',
    tohoku: '東北',
    shikoku: '四国',
    kyushu: '九州',
    hokkaido: '北海道',
    okinawa: '沖縄',
  },
  control: {
    panelTitle: 'レイヤーと季節',
    seasonSection: '季節と気象',
    closed: '非表示',
    liveJmc: 'JMC 実況連動',
    liveJma: 'JMA 実況連動',
    normalsSuffix: '平年値',
    summaryHidden: '地図のみ・気象非表示',
    summaryLivePrefix: '実況',
    climateMasterActiveAmedas: 'リアルタイム気象表示',
    climateMasterActiveSeason: '季節前線オーバーレイ',
    climateMasterIdle: '季節・気象オーバーレイ',
    climateMasterActiveSub: '桜・紅葉・アメダス実況を表示中',
    climateMasterIdleSub: 'オフ（和紙地図と鉄道路線のみ）',
    modeSeason: '季節前線',
    modeAmedas: 'リアルタイム気象',
    modeAria: '気象表示モード',
    seasonSpring: '春',
    seasonSummer: '夏',
    seasonAutumn: '秋',
    seasonWinter: '冬',
    themeSpring: '桜前線',
    themeSummer: '夏の気温',
    themeAutumn: '紅葉前線',
    themeWinter: '雪国の積雪',
    baselineNormals: '平年値基準',
    baselineLive: '今年の実況連動',
    baselineAria: '季節データ基準',
    timelineSpring: '桜の開花推移',
    timelineAutumn: '紅葉の見頃推移',
    play: '再生',
    pause: '一時停止',
    today: '今日',
    legendSakura: '開花状況',
    legendSakuraTicks: ['咲き始め', '満開', '桜吹雪'],
    legendMomiji: '紅葉状況',
    legendMomijiTicks: ['色づき', '見頃', '落葉'],
    legendSummerLive: '現在気温 (°C)',
    legendSummerNormals: '8月平年平均気温',
    legendWinterLive: '現在積雪深 (cm)',
    legendWinterNormals: '年累計降雪量 (cm)',
    amedasTemp: '現在気温',
    amedasRain: '1h 降水',
    amedasSnow: '積雪深',
    amedasMetricAria: '気象観測指標',
    amedasLoading: 'JMA アメダス実況を取得中…',
    layersSection: '地図レイヤー',
    layerBaseTitle: '四季の風物詩',
    layerBaseSub: '名所・祭り・季節の見どころ',
    layerTransitTitle: '特急・新幹線',
    layerTransitSub: '新幹線・観光列車・私鉄',
    railAll: 'すべて',
    railShinkansen: '新幹線',
    railScenic: '観光・寝台',
    railLimited: 'JR特急',
    railPrivate: '私鉄・都市',
    onlyOperatingPrefix: '',
    onlyOperatingSuffix: '季運行の路線のみ表示',
    jrPassLabel: 'JR パス対象範囲',
    jrPassPlaceholder: (count) => `周遊パスを選択 (${count} 種)`,
    clear: '解除',
    adult: 'おとな',
    child: 'こども',
  },
  explore: {
    sectionAria: '鉄道到達圏とダイヤ運行シミュレーション',
    title: '鉄道探索',
    subtitle: '到達圏・ダイヤ推計',
    reachTitle: '都市発 鉄道到達圏',
    reachActiveSub: (origin) => `${origin}発の最短所要時間を色分け表示`,
    reachIdleSub: 'Chronotrains 風の最短所要時間マップ',
    customOriginLabel: (origin) => `選択中の出発駅：${origin}駅`,
    customOriginHint: '下の主要都市からも切替可',
    filterLabel: '絞込:',
    budgetAll: 'すべて',
    reachFootnote: 'JR・私鉄の公開最短所要時間に基づく推計（沖縄は鉄道接続なし）。',
    liveTitle: '列車ダイヤ運行シミュレーション',
    liveIdleSub: '初期オフ・新幹線・観光列車・寝台特急',
    livePlayAria: 'シミュレーション再生',
    livePauseAria: 'シミュレーション一時停止',
    liveSpeedAria: '再生速度',
    liveSliderAria: '日本標準時の時刻を調整',
    presetNow: '現在時刻',
    presetDay: '10:00 日中ピーク',
    presetNight: '22:30 寝台夜行',
    liveFootnote: '公開時刻表から線路上の位置を推計（GPS実況ではありません）。',
    hubs: {
      sapporo: '札幌',
      sendai: '仙台',
      niigata: '新潟',
      kanazawa: '金沢',
      nagano: '長野',
      tokyo: '東京',
      nagoya: '名古屋',
      kyoto: '京都',
      osaka: '大阪',
      takamatsu: '高松',
      hiroshima: '広島',
      hakata: '博多',
    },
  },
  pathfinder: {
    sectionAria: '2駅間の鉄道経路検索',
    unsetOrigin: '出発駅未設定',
    unsetDest: '到着駅未設定（地図上の駅をクリック）',
    swapAria: '出発駅と到着駅を入れ替え',
    closeAria: '経路検索を閉じる',
    direct: '直通（乗換なし）',
    transfers: (n) => `乗換 ${n} 回`,
    approxFare: '目安 ',
    minUnit: '分',
    fareNote: '標準所要時間と通常期運賃の目安（乗換余裕含む）',
    selectDayAria: '追加する日程を選択',
    dayOption: (d) => `${d}日目`,
    viewPassBtn: 'パス試算を見る',
    addDayBtn: (d) => `${d}日目の旅程に追加`,
    sameStationErr: '出発駅と到着駅が同じです。別の駅を選択してください。',
    noPathErr: '鉄道での直通経路が見つかりません（沖縄などは空路移動が必要です）。',
    needDestHint: (origin) => `出発駅：${origin}駅 — 地図上の別の駅をクリックして到着駅を指定してください。`,
    needOriginHint: (dest) => `到着駅：${dest}駅 — 出発駅を指定すると最短経路を計算します。`,
  },
  station: {
    ariaSuffix: '駅情報',
    shinkansenBadge: '新幹線',
    hubBadge: '主要乗換駅',
    mlitTag: '国土交通省 駅座標',
    share: '共有',
    copied: 'コピー済',
    shareAria: '駅リンクを共有',
    closeAria: '駅カードを閉じる',
    pathfinderLabel: '経路検索',
    setOrigin: '出発駅にする',
    originSet: '✓ 出発駅',
    setDest: '到着駅にする',
    destSet: '✓ 到着駅',
    setReachOrigin: '到達圏の起点に',
    reachHintIdle: 'この駅から全国の鉄道到達圏を表示できます',
  },
  drawer: {
    save: '保存',
    saved: '保存済',
    share: '共有',
    copied: 'コピー済',
    shareRouteAria: '路線リンクを共有',
    closeRouteAria: '詳細を閉じる',
    closeAttractionAria: 'スポット詳細を閉じる',
    focusMap: '地図で表示',
    prevImage: '前の写真',
    nextImage: '次の写真',
    expandRoute: '上にスワイプ・タップで全詳細を表示',
    collapseRoute: 'タップして地図を見る',
    expandAttraction: '上にスワイプ・タップで全詳細を表示',
    collapseAttraction: 'タップして地図を見る',
    durationLabel: '所要時間',
    fareLabel: '参考運賃',
    operatorLabel: '運行会社',
    frequencyLabel: '運行頻度',
    reservationLabel: '座席・予約',
    passCoverageLabel: 'JRパス対象',
    stopsLabel: '主な停車駅',
    amenitiesLabel: '車内設備・見どころ',
    websiteLabel: '公式サイト',
  },
  trip: {
    ariaLabel: '旅程・JRパス',
    title: '旅程管理',
    exportBtn: '書き出し',
    closeAria: '旅程を閉じる',
    tablistAria: '旅程パネル切替',
    tabTrip: '旅程・パス',
    tabSaved: '保存済み',
    importBtn: '旅程を読み込む',
    ignoreBtn: '無視する',
  },
  exportDialog: {
    title: '旅程のエクスポート',
    subtitle: 'Markdown・テキスト形式、または印刷 / PDF 保存に対応',
    closeAria: 'エクスポートを閉じる',
    formatAria: '出力形式',
    markdown: 'Markdown',
    plainText: 'テキスト',
    cardTab: 'ルートカード',
    copied: 'コピー済',
    copyPrefix: 'コピー: ',
    downloadMd: '.md を保存',
    downloadIcs: '.ics カレンダー',
    downloadPng: 'PNG カード保存',
    sharePng: '画像を共有',
    printPdf: '印刷 / PDF',
    cardGenerating: 'ルートカード画像を生成中…',
    cardError: 'カードの生成に失敗しました',
    cardSubtitle: 'ブラウザ内で日本簡略路線図とパス比較カードを PNG 描画',
    cardAlt: '日本鉄道旅程ルートカードプレビュー',
  },
  map: {
    loading: '地図を読み込み中…',
    depLabel: '発',
    arrLabel: '着',
  },
};

const KO: Messages = {
  brand: {
    title: '四季の旅',
    subtitle: '일본 철도 & 사계절 여행 지도',
    sealChar: '旅',
  },
  nav: {
    tripShort: '일정',
    tripCalcSuffix: ' · 패스 계산',
    tripAria: '내 일정 및 JR 패스 계산',
    tripTitle: '내 일정 및 JR 패스 계산기',
    hideUi: '패널 숨기기',
    showUi: '패널 표시',
    hideUiTitle: '패널을 숨기고 지도만 보기',
    showUiTitle: '패널 표시',
    githubAria: 'GitHub 저장소',
    githubTitle: 'GitHub 오픈소스 보기',
    languageAria: '언어 전환',
    languageTitle: '언어 선택',
    toolbarAria: '보기 및 언어',
  },
  search: {
    ariaLabel: '일본 철도 노선, 역 또는 사계절 명소 검색',
    placeholder: '노선, 역 또는 명소 검색',
    clearAria: '검색어 지우기',
    listboxAria: '검색 결과',
    emptyPrefix: '「',
    emptySuffix: '」에 해당하는 노선, 역 또는 명소가 없습니다',
    badgePath: '경로',
    badgeRoute: '노선',
    badgeStation: '역',
    badgePoi: '명소',
    pathTitlePrefix: '🧭 철도 경로 탐색: ',
    pathDesc: '최단 환승 경로 자동 탐색 · 일정에 바로 추가',
    stationSuffix: '역',
    shinkansenPrefix: '신칸센 · ',
    mlitStationFallback: 'MLIT 공식 철도역 위치',
  },
  regions: {
    navAria: '지역 이동',
    all: '전국',
    kanto: '간토',
    kansai: '간사이',
    hokuriku: '호쿠리쿠',
    tohoku: '도호쿠',
    shikoku: '시코쿠',
    kyushu: '규슈',
    hokkaido: '홋카이도',
    okinawa: '오키나와',
  },
  control: {
    panelTitle: '레이어 및 계절',
    seasonSection: '계절 및 기상',
    closed: '꺼짐',
    liveJmc: 'JMC 실시간 연동',
    liveJma: 'JMA 실시간 연동',
    normalsSuffix: '평년',
    summaryHidden: '기본 지도 · 기상 숨김',
    summaryLivePrefix: '실황',
    climateMasterActiveAmedas: '실시간 기상 오버레이',
    climateMasterActiveSeason: '계절 전선 오버레이',
    climateMasterIdle: '계절 및 기상 오버레이',
    climateMasterActiveSub: '벚꽃 / 단풍 / AMeDAS 실황 표시 중',
    climateMasterIdleSub: '꺼짐 (기본 지도와 철도 노선만 표시)',
    modeSeason: '계절 전선',
    modeAmedas: '실시간 기상',
    modeAria: '기상 표시 모드',
    seasonSpring: '봄',
    seasonSummer: '여름',
    seasonAutumn: '가을',
    seasonWinter: '겨울',
    themeSpring: '벚꽃 전선',
    themeSummer: '여름 기온',
    themeAutumn: '단풍 전선',
    themeWinter: '설국 적설',
    baselineNormals: '평년 기준',
    baselineLive: '올해 실황 연동',
    baselineAria: '계절 데이터 기준',
    timelineSpring: '벚꽃 개화 추이',
    timelineAutumn: '단풍 절정 추이',
    play: '재생',
    pause: '일시정지',
    today: '오늘',
    legendSakura: '개화 단계',
    legendSakuraTicks: ['개화', '만개', '낙화'],
    legendMomiji: '단풍 단계',
    legendMomijiTicks: ['물듦', '절정', '낙엽'],
    legendSummerLive: '실시간 기온 (°C)',
    legendSummerNormals: '8월 평년 평균 기온',
    legendWinterLive: '실시간 적설 깊이 (cm)',
    legendWinterNormals: '연 누적 강설량 (cm)',
    amedasTemp: '실시간 기온',
    amedasRain: '1h 강수',
    amedasSnow: '적설량',
    amedasMetricAria: '기상 관측 지표',
    amedasLoading: 'JMA AMeDAS 실황 불러오는 중…',
    layersSection: '지도 레이어',
    layerBaseTitle: '사계절 명소',
    layerBaseSub: '명승지, 축제 및 계절 풍경',
    layerTransitTitle: '특급 및 신칸센',
    layerTransitSub: '신칸센, 관광열차 및 사철',
    railAll: '전체',
    railShinkansen: '신칸센',
    railScenic: '관광·침대',
    railLimited: 'JR 특급',
    railPrivate: '사철·도시',
    onlyOperatingPrefix: '',
    onlyOperatingSuffix: '철 운행 노선만 표시',
    jrPassLabel: 'JR 패스 적용 범위',
    jrPassPlaceholder: (count) => `패스 선택 (${count}종)`,
    clear: '해제',
    adult: '성인',
    child: '어린이',
  },
  explore: {
    sectionAria: '철도 도달권 및 시간표 시뮬레이션',
    title: '철도 탐색',
    subtitle: '도달권 · 시간표 추산',
    reachTitle: '도시별 철도 도달권',
    reachActiveSub: (origin) => `${origin} 출발 최단 소요시간 색상 표시`,
    reachIdleSub: 'Chronotrains 스타일 최단 철도 소요시간',
    customOriginLabel: (origin) => `선택된 출발역: ${origin}역`,
    customOriginHint: '아래 대표 도시로 전환 가능',
    filterLabel: '필터:',
    budgetAll: '전체',
    reachFootnote: 'JR·사철 공개 최단 소요시간 기준(오키나와는 철도 미연결).',
    liveTitle: '실시간 열차 운행 시뮬레이션',
    liveIdleSub: '기본 꺼짐 · 신칸센, 관광열차 및 야간 침대열차',
    livePlayAria: '열차 시뮬레이션 재생',
    livePauseAria: '열차 시뮬레이션 일시정지',
    liveSpeedAria: '재생 배속',
    liveSliderAria: '일본 표준시 시각 조절',
    presetNow: '현재 도쿄',
    presetDay: '10:00 주간 피크',
    presetNight: '22:30 야간 침대',
    liveFootnote: '공개 시간표 기반 궤도 위치 추정(실시간 GPS 아님). 열차에 마우스를 올리면 상세 확인.',
    hubs: {
      sapporo: '삿포로',
      sendai: '센다이',
      niigata: '니가타',
      kanazawa: '가나자와',
      nagano: '나가노',
      tokyo: '도쿄',
      nagoya: '나고야',
      kyoto: '교토',
      osaka: '오사카',
      takamatsu: '다카마쓰',
      hiroshima: '히로시마',
      hakata: '하카타',
    },
  },
  pathfinder: {
    sectionAria: '두 역 간 스마트 철도 경로 탐색',
    unsetOrigin: '출발역 미지정',
    unsetDest: '도착역 미지정 (지도에서 역 선택)',
    swapAria: '출발역과 도착역 바꾸기',
    closeAria: '경로 탐색 닫기',
    direct: '직통 (환승 없음)',
    transfers: (n) => `환승 ${n}회`,
    approxFare: '약 ',
    minUnit: '분',
    fareNote: '참고 소요시간 및 통상기 운임(환승 여유 포함)',
    selectDayAria: '추가할 일정 일차 선택',
    dayOption: (d) => `${d}일차`,
    viewPassBtn: '패스 계산 보기',
    addDayBtn: (d) => `${d}일차 일정에 추가`,
    sameStationErr: '출발역과 도착역이 같습니다. 다른 역을 선택해 주세요.',
    noPathErr: '두 역 간 철도 직결 경로가 없습니다(오키나와 등은 항공편 이용).',
    needDestHint: (origin) => `출발역 ${origin}역 설정됨 — 지도에서 다른 역을 클릭해 도착역을 지정하세요.`,
    needOriginHint: (dest) => `도착역 ${dest}역 설정됨 — 출발역을 지정하면 최적 환승 경로를 계산합니다.`,
  },
  station: {
    ariaSuffix: '역 정보',
    shinkansenBadge: '신칸센',
    hubBadge: '환승 거점',
    mlitTag: 'MLIT 공식 역 좌표',
    share: '공유',
    copied: '복사됨',
    shareAria: '역 링크 공유',
    closeAria: '역 카드 닫기',
    pathfinderLabel: '철도 길찾기',
    setOrigin: '출발역 지정',
    originSet: '✓ 출발역',
    setDest: '도착역 지정',
    destSet: '✓ 도착역',
    setReachOrigin: '도달권 기점',
    reachHintIdle: '이 역에서 전국 철도 도달권을 계산할 수 있습니다',
  },
  drawer: {
    save: '저장',
    saved: '저장됨',
    share: '공유',
    copied: '복사됨',
    shareRouteAria: '노선 링크 공유',
    closeRouteAria: '상세 닫기',
    closeAttractionAria: '명소 상세 닫기',
    focusMap: '지도 위치',
    prevImage: '이전 사진',
    nextImage: '다음 사진',
    expandRoute: '위로 밀거나 탭하여 전체 정보 보기',
    collapseRoute: '탭하여 지도 보기',
    expandAttraction: '위로 밀거나 탭하여 전체 정보 보기',
    collapseAttraction: '탭하여 지도 보기',
    durationLabel: '소요 시간',
    fareLabel: '참고 운임',
    operatorLabel: '운영사',
    frequencyLabel: '운행 간격',
    reservationLabel: '좌석 및 예약',
    passCoverageLabel: 'JR 패스 적용',
    stopsLabel: '주요 정차역',
    amenitiesLabel: '차내 시설 및 볼거리',
    websiteLabel: '공식 웹사이트',
  },
  trip: {
    ariaLabel: '내 일정',
    title: '내 일정',
    exportBtn: '내보내기',
    closeAria: '일정 닫기',
    tablistAria: '일정 패널 보기',
    tabTrip: '일정 · 패스',
    tabSaved: '저장됨',
    importBtn: '일정 가져오기',
    ignoreBtn: '무시',
  },
  exportDialog: {
    title: '일정표 및 메모 내보내기',
    subtitle: 'Markdown, 일반 텍스트 또는 인쇄 / PDF 저장 지원',
    closeAria: '내보내기 닫기',
    formatAria: '내보내기 형식',
    markdown: 'Markdown',
    plainText: '일반 텍스트',
    cardTab: '노선 카드',
    copied: '복사됨',
    copyPrefix: '복사: ',
    downloadMd: '.md 다운로드',
    downloadIcs: '.ics 캘린더',
    downloadPng: 'PNG 카드 저장',
    sharePng: '이미지 공유',
    printPdf: '인쇄 / PDF',
    cardGenerating: '노선 포스터 카드를 생성하는 중…',
    cardError: '노선 카드 생성에 실패했습니다',
    cardSubtitle: '브라우저 Canvas로 일본 간략 노선도와 패스 추천 요약 렌더링',
    cardAlt: '일본 철도 일정 노선 카드 미리보기',
  },
  map: {
    loading: '지도를 불러오는 중…',
    depLabel: '출발',
    arrLabel: '도착',
  },
};

const EN: Messages = {
  brand: {
    title: '四季の旅',
    subtitle: 'Japan Rail & Season Atlas',
    sealChar: '旅',
  },
  nav: {
    tripShort: 'Trip',
    tripCalcSuffix: ' · Pass Calc',
    tripAria: 'My Trip & JR Pass Calculator',
    tripTitle: 'My Trip & JR Pass Calculator',
    hideUi: 'Hide Panels',
    showUi: 'Show Panels',
    hideUiTitle: 'Hide panels to view map only',
    showUiTitle: 'Show panels',
    githubAria: 'GitHub Repository',
    githubTitle: 'View GitHub Repository',
    languageAria: 'Switch language',
    languageTitle: 'Language',
    toolbarAria: 'View & Language',
  },
  search: {
    ariaLabel: 'Search Japan rail routes, stations, or seasonal attractions',
    placeholder: 'Search routes, stations, or places',
    clearAria: 'Clear search',
    listboxAria: 'Search results',
    emptyPrefix: 'No routes, stations, or places found for "',
    emptySuffix: '"',
    badgePath: 'Route',
    badgeRoute: 'Line',
    badgeStation: 'Station',
    badgePoi: 'Place',
    pathTitlePrefix: '🧭 Rail Route: ',
    pathDesc: 'Fastest transfer route · One-click add to trip',
    stationSuffix: ' Stn',
    shinkansenPrefix: 'Shinkansen · ',
    mlitStationFallback: 'MLIT Official Rail Station',
  },
  regions: {
    navAria: 'Regions',
    all: 'All Japan',
    kanto: 'Kanto',
    kansai: 'Kansai',
    hokuriku: 'Hokuriku',
    tohoku: 'Tohoku',
    shikoku: 'Shikoku',
    kyushu: 'Kyushu',
    hokkaido: 'Hokkaido',
    okinawa: 'Okinawa',
  },
  control: {
    panelTitle: 'Layers & Seasons',
    seasonSection: 'Seasons & Weather',
    closed: 'Off',
    liveJmc: 'JMC Live',
    liveJma: 'JMA Live',
    normalsSuffix: 'Normals',
    summaryHidden: 'Basemap · Weather hidden',
    summaryLivePrefix: 'Live',
    climateMasterActiveAmedas: 'Live Weather Overlay',
    climateMasterActiveSeason: 'Seasonal Front Overlay',
    climateMasterIdle: 'Season & Weather Overlay',
    climateMasterActiveSub: 'Sakura / Autumn / AMeDAS active',
    climateMasterIdleSub: 'Off — showing basemap & rail only',
    modeSeason: 'Seasonal',
    modeAmedas: 'Live Weather',
    modeAria: 'Weather display mode',
    seasonSpring: 'Spring',
    seasonSummer: 'Summer',
    seasonAutumn: 'Autumn',
    seasonWinter: 'Winter',
    themeSpring: 'Sakura Front',
    themeSummer: 'Summer Temp',
    themeAutumn: 'Autumn Foliage',
    themeWinter: 'Snowfall',
    baselineNormals: '30-Yr Normals',
    baselineLive: 'Live Season',
    baselineAria: 'Season data baseline',
    timelineSpring: 'Sakura Progression',
    timelineAutumn: 'Foliage Progression',
    play: 'Play timeline',
    pause: 'Pause',
    today: 'Today',
    legendSakura: 'Bloom Stage',
    legendSakuraTicks: ['Opening', 'Full Bloom', 'Petals Fall'],
    legendMomiji: 'Foliage Stage',
    legendMomijiTicks: ['Turning', 'Peak', 'Fallen'],
    legendSummerLive: 'Live Temp (°C)',
    legendSummerNormals: 'Aug Avg Temp (°C)',
    legendWinterLive: 'Live Snow Depth (cm)',
    legendWinterNormals: 'Annual Snowfall (cm)',
    amedasTemp: 'Temp',
    amedasRain: '1h Rain',
    amedasSnow: 'Snow',
    amedasMetricAria: 'Live weather metric',
    amedasLoading: 'Fetching JMA AMeDAS live data…',
    layersSection: 'Map Layers',
    layerBaseTitle: 'Seasonal Landmarks',
    layerBaseSub: 'Sights, festivals & seasonal spots',
    layerTransitTitle: 'Rail & Shinkansen',
    layerTransitSub: 'Shinkansen, scenic trains & private lines',
    railAll: 'All',
    railShinkansen: 'Shinkansen',
    railScenic: 'Scenic & Sleeper',
    railLimited: 'JR Express',
    railPrivate: 'Private & Urban',
    onlyOperatingPrefix: 'Only ',
    onlyOperatingSuffix: ' operating lines',
    jrPassLabel: 'JR Pass Coverage',
    jrPassPlaceholder: (count) => `Select JR Pass (${count} options)`,
    clear: 'Clear',
    adult: 'Adult',
    child: 'Child',
  },
  explore: {
    sectionAria: 'Rail reachability and timetable simulation',
    title: 'Rail Explorer',
    subtitle: 'Isochrones · Live Sim',
    reachTitle: 'Rail Travel-Time Map',
    reachActiveSub: (origin) => `Shortest rail times from ${origin}`,
    reachIdleSub: 'Chronotrains-style travel-time coloring',
    customOriginLabel: (origin) => `Selected origin: ${origin} Stn`,
    customOriginHint: 'Or pick a hub below',
    filterLabel: 'Filter:',
    budgetAll: 'All',
    reachFootnote: 'Based on fastest JR & private rail times; Okinawa has no rail link.',
    liveTitle: 'Timetable Train Simulation',
    liveIdleSub: 'Off by default · Shinkansen, scenic & sleeper trains',
    livePlayAria: 'Play train simulation',
    livePauseAria: 'Pause train simulation',
    liveSpeedAria: 'Simulation speed',
    liveSliderAria: 'Adjust Japan Standard Time',
    presetNow: 'Tokyo Now',
    presetDay: '10:00 Daytime Peak',
    presetNight: '22:30 Overnight Sleeper',
    liveFootnote: 'Interpolated along MLIT tracks from public timetables (not live GPS).',
    hubs: {
      sapporo: 'Sapporo',
      sendai: 'Sendai',
      niigata: 'Niigata',
      kanazawa: 'Kanazawa',
      nagano: 'Nagano',
      tokyo: 'Tokyo',
      nagoya: 'Nagoya',
      kyoto: 'Kyoto',
      osaka: 'Osaka',
      takamatsu: 'Takamatsu',
      hiroshima: 'Hiroshima',
      hakata: 'Hakata',
    },
  },
  pathfinder: {
    sectionAria: 'Station-to-station rail pathfinder',
    unsetOrigin: 'Origin not set',
    unsetDest: 'Destination not set (click a station)',
    swapAria: 'Swap origin and destination',
    closeAria: 'Close pathfinder',
    direct: 'Direct',
    transfers: (n) => `${n} transfer${n > 1 ? 's' : ''}`,
    approxFare: '~',
    minUnit: 'min',
    fareNote: 'Estimated duration & regular fare (incl. transfer buffer)',
    selectDayAria: 'Select trip day',
    dayOption: (d) => `Day ${d}`,
    viewPassBtn: 'View Pass Calc',
    addDayBtn: (d) => `Add to Day ${d}`,
    sameStationErr: 'Origin and destination are the same. Pick a different station.',
    noPathErr: 'No direct rail connection found (e.g. Okinawa requires a flight).',
    needDestHint: (origin) => `Origin: ${origin} Stn — click another station on the map to calculate route.`,
    needOriginHint: (dest) => `Destination: ${dest} Stn — select an origin station to calculate route.`,
  },
  station: {
    ariaSuffix: 'Station Info',
    shinkansenBadge: 'Shinkansen',
    hubBadge: 'Major Hub',
    mlitTag: 'MLIT Official Station',
    share: 'Share',
    copied: 'Copied',
    shareAria: 'Share station link',
    closeAria: 'Close station card',
    pathfinderLabel: 'Rail Route',
    setOrigin: 'Set Origin',
    originSet: '✓ Origin',
    setDest: 'Set Dest',
    destSet: '✓ Dest',
    setReachOrigin: 'Set Isochrone Hub',
    reachHintIdle: 'Visualize nationwide rail reachability from here',
  },
  drawer: {
    save: 'Save',
    saved: 'Saved',
    share: 'Share',
    copied: 'Copied',
    shareRouteAria: 'Share route link',
    closeRouteAria: 'Close details',
    closeAttractionAria: 'Close place details',
    focusMap: 'Locate',
    prevImage: 'Previous photo',
    nextImage: 'Next photo',
    expandRoute: 'Swipe or tap for full details',
    collapseRoute: 'Tap to view map',
    expandAttraction: 'Swipe or tap for full details',
    collapseAttraction: 'Tap to view map',
    durationLabel: 'Duration',
    fareLabel: 'Ref. Fare',
    operatorLabel: 'Operator',
    frequencyLabel: 'Frequency',
    reservationLabel: 'Seating & Booking',
    passCoverageLabel: 'JR Pass Coverage',
    stopsLabel: 'Major Stops',
    amenitiesLabel: 'Highlights & Amenities',
    websiteLabel: 'Official Website',
  },
  trip: {
    ariaLabel: 'My Trip',
    title: 'My Trip',
    exportBtn: 'Export',
    closeAria: 'Close trip panel',
    tablistAria: 'Trip panel tabs',
    tabTrip: 'Trip · Pass',
    tabSaved: 'Saved',
    importBtn: 'Import Trip',
    ignoreBtn: 'Dismiss',
  },
  exportDialog: {
    title: 'Export Itinerary & Notes',
    subtitle: 'Export as Markdown, plain text, calendar (.ics), or Print / PDF',
    closeAria: 'Close export dialog',
    formatAria: 'Export text format',
    markdown: 'Markdown',
    plainText: 'Plain Text',
    cardTab: 'Route Card',
    copied: 'Copied',
    copyPrefix: 'Copy ',
    downloadMd: 'Download .md',
    downloadIcs: 'Download .ics',
    downloadPng: 'Export PNG',
    sharePng: 'Share Image',
    printPdf: 'Print / PDF',
    cardGenerating: 'Rendering route poster card…',
    cardError: 'Failed to generate route card. Please retry.',
    cardSubtitle: 'Rendered locally via Canvas with simplified Japan rail map & Pass summary',
    cardAlt: 'Japan rail itinerary poster card preview',
  },
  map: {
    loading: 'Loading map…',
    depLabel: 'Dep',
    arrLabel: 'Arr',
  },
};

export const MESSAGES: Record<Locale, Messages> = {
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  ja: JA,
  ko: KO,
  en: EN,
};
