import type { Season } from "@/hooks/useMapState";

export interface SplashTheme {
  id: string;
  season: Season;
  trainLabel: { zh: string; ja: string; en: string };
  locationLabel: { zh: string; ja: string; en: string };
  /** Accent stroke color for the center-left SVG railway contour & progress track */
  accentColor: string;
  /** Seasonal floating particle palette */
  particleKind: "sakura" | "breeze" | "maple" | "snow";
  poster: string;
  posterMobile: string;
  video: string;
  videoMobile: string;
  /** Seconds from start to begin the 460ms fade-out while the train is still gliding */
  exitAt?: number;
  /** Earlier fade-out start (seconds) for <640px portrait viewports where left-moving trains exit crop sooner */
  exitAtMobile?: number;
  /** Optional mobile object-position class when the train nose sits further left */
  mobileFocusClass?: string;
}

export const SPLASH_THEMES: readonly SplashTheme[] = [
  // ── Spring (春 · 3) ───────────────────────────────────────────────────────
  {
    id: "spring-n700s",
    season: "spring",
    trainLabel: { zh: "N700S 东海道新干线", ja: "N700S 東海道新幹線", en: "N700S Tokaido Shinkansen" },
    locationLabel: { zh: "富士山 · 春樱高架", ja: "富士山・桜の高架橋", en: "Mt. Fuji · Sakura Viaduct" },
    accentColor: "#c4623f",
    particleKind: "sakura",
    poster: "/splash/spring-n700s.webp",
    posterMobile: "/splash/spring-n700s-mobile.webp",
    video: "/splash/spring-n700s.mp4",
    videoMobile: "/splash/spring-n700s-mobile.mp4",
    exitAt: 2.30,
    exitAtMobile: 1.50,
  },
  {
    id: "spring-enoden",
    season: "spring",
    trainLabel: { zh: "江之电 300 型", ja: "江ノ電 300形", en: "Enoden 300 Series" },
    locationLabel: { zh: "镰仓 · 湘南海岸", ja: "鎌倉・湘南海岸", en: "Kamakura · Shonan Coast" },
    accentColor: "#c4623f",
    particleKind: "sakura",
    poster: "/splash/spring-enoden.webp",
    posterMobile: "/splash/spring-enoden-mobile.webp",
    video: "/splash/spring-enoden.mp4",
    videoMobile: "/splash/spring-enoden-mobile.mp4",
    exitAt: 2.35,
    exitAtMobile: 1.85,
  },
  {
    id: "spring-e5",
    season: "spring",
    trainLabel: { zh: "E5 系隼号新干线", ja: "E5系 はやぶさ", en: "E5 Series Hayabusa" },
    locationLabel: { zh: "白石川堤 · 一目千本樱", ja: "白石川堤・一目千本桜", en: "Shiroishi River · Senbonzakura" },
    accentColor: "#c4623f",
    particleKind: "sakura",
    poster: "/splash/spring-e5.webp",
    posterMobile: "/splash/spring-e5-mobile.webp",
    video: "/splash/spring-e5.mp4",
    videoMobile: "/splash/spring-e5-mobile.mp4",
    exitAt: 2.48,
    exitAtMobile: 2.38,
  },

  // ── Summer (夏 · 3) ───────────────────────────────────────────────────────
  {
    id: "summer-yufuin",
    season: "summer",
    trainLabel: { zh: "由布院之森（キハ71）", ja: "特急 ゆふいんの森", en: "Yufuin no Mori" },
    locationLabel: { zh: "九州 · 由布岳杉林", ja: "九州・由布岳の渓谷", en: "Kyushu · Mt. Yufu Valley" },
    accentColor: "#3d6b52",
    particleKind: "breeze",
    poster: "/splash/summer-yufuin.webp",
    posterMobile: "/splash/summer-yufuin-mobile.webp",
    video: "/splash/summer-yufuin.mp4",
    videoMobile: "/splash/summer-yufuin-mobile.mp4",
    exitAt: 2.60,
    exitAtMobile: 2.50,
  },
  {
    id: "summer-iyonada",
    season: "summer",
    trainLabel: { zh: "伊予滩物语", ja: "伊予灘ものがたり", en: "Iyonada Monogatari" },
    locationLabel: { zh: "爱媛 · 下滩濑户内海", ja: "愛媛・下灘の瀬戸内海", en: "Ehime · Seto Inland Sea" },
    accentColor: "#2b7a8b",
    particleKind: "breeze",
    poster: "/splash/summer-iyonada.webp",
    posterMobile: "/splash/summer-iyonada-mobile.webp",
    video: "/splash/summer-iyonada.mp4",
    videoMobile: "/splash/summer-iyonada-mobile.mp4",
    exitAt: 2.55,
    exitAtMobile: 2.25,
  },
  {
    id: "summer-asoboy",
    season: "summer",
    trainLabel: { zh: "阿苏男孩！（キハ183）", ja: "特急 あそぼーい！", en: "Aso Boy! Express" },
    locationLabel: { zh: "熊本 · 阿苏火山草原", ja: "熊本・阿蘇草千里", en: "Kumamoto · Mt. Aso Caldera" },
    accentColor: "#5a7d3a",
    particleKind: "breeze",
    poster: "/splash/summer-asoboy.webp",
    posterMobile: "/splash/summer-asoboy-mobile.webp",
    video: "/splash/summer-asoboy.mp4",
    videoMobile: "/splash/summer-asoboy-mobile.mp4",
    exitAt: 2.50,
    exitAtMobile: 2.45,
    mobileFocusClass: "object-[66%_50%]",
  },

  // ── Autumn (秋 · 3) ───────────────────────────────────────────────────────
  {
    id: "autumn-sagano",
    season: "autumn",
    trainLabel: { zh: "嵯峨野观光小火车", ja: "嵯峨野トロッコ列車", en: "Sagano Romantic Train" },
    locationLabel: { zh: "京都 · 岚山保津峡", ja: "京都・嵐山保津峡", en: "Kyoto · Hozugawa Gorge" },
    accentColor: "#b5422e",
    particleKind: "maple",
    poster: "/splash/autumn-sagano.webp",
    posterMobile: "/splash/autumn-sagano-mobile.webp",
    video: "/splash/autumn-sagano.mp4",
    videoMobile: "/splash/autumn-sagano-mobile.mp4",
    exitAt: 2.60,
    exitAtMobile: 2.55,
    mobileFocusClass: "object-[66%_50%]",
  },
  {
    id: "autumn-e7",
    season: "autumn",
    trainLabel: { zh: "E7/W7 北陆新干线", ja: "E7/W7系 北陸新幹線", en: "E7/W7 Hokuriku Shinkansen" },
    locationLabel: { zh: "富山 · 立山连峰", ja: "富山・立山連峰", en: "Toyama · Tateyama Alps" },
    accentColor: "#b86b2b",
    particleKind: "maple",
    poster: "/splash/autumn-e7.webp",
    posterMobile: "/splash/autumn-e7-mobile.webp",
    video: "/splash/autumn-e7.mp4",
    videoMobile: "/splash/autumn-e7-mobile.mp4",
    exitAt: 2.40,
    exitAtMobile: 2.10,
    mobileFocusClass: "object-[66%_50%]",
  },
  {
    id: "autumn-shirakami",
    season: "autumn",
    trainLabel: { zh: "Resort 白神号（青池）", ja: "リゾートしらかみ 青池", en: "Resort Shirakami Aoike" },
    locationLabel: { zh: "青森 · 五能线千叠敷", ja: "青森・五能線千畳敷", en: "Aomori · Senjojiki Coast" },
    accentColor: "#b85432",
    particleKind: "maple",
    poster: "/splash/autumn-shirakami.webp",
    posterMobile: "/splash/autumn-shirakami-mobile.webp",
    video: "/splash/autumn-shirakami.mp4",
    videoMobile: "/splash/autumn-shirakami-mobile.mp4",
    exitAt: 2.45,
    exitAtMobile: 2.15,
  },

  // ── Winter (冬 · 3) ───────────────────────────────────────────────────────
  {
    id: "winter-sl-shitsugen",
    season: "winter",
    trainLabel: { zh: "SL 冬季湿原号（C11）", ja: "SL冬の湿原号 (C11)", en: "SL Fuyu-no-Shitsugen" },
    locationLabel: { zh: "北海道 · 钏路湿原", ja: "北海道・釧路湿原", en: "Hokkaido · Kushiro Marsh" },
    accentColor: "#4e657a",
    particleKind: "snow",
    poster: "/splash/winter-sl-shitsugen.webp",
    posterMobile: "/splash/winter-sl-shitsugen-mobile.webp",
    video: "/splash/winter-sl-shitsugen.mp4",
    videoMobile: "/splash/winter-sl-shitsugen-mobile.mp4",
    exitAt: 2.60,
    exitAtMobile: 2.50,
  },
  {
    id: "winter-e6",
    season: "winter",
    trainLabel: { zh: "E6 系小町号新干线", ja: "E6系 こまち", en: "E6 Series Komachi" },
    locationLabel: { zh: "秋田 · 角馆雪杉", ja: "秋田・角館の雪杉", en: "Akita · Kakunodate Snow" },
    accentColor: "#8f3a42",
    particleKind: "snow",
    poster: "/splash/winter-e6.webp",
    posterMobile: "/splash/winter-e6-mobile.webp",
    video: "/splash/winter-e6.mp4",
    videoMobile: "/splash/winter-e6-mobile.mp4",
    exitAt: 2.10,
    exitAtMobile: 1.95,
  },
  {
    id: "winter-tadami",
    season: "winter",
    trainLabel: { zh: "只见线（キハE120）", ja: "只見線 (キハE120)", en: "Tadami Line KiHa E120" },
    locationLabel: { zh: "福岛 · 第一只见川桥梁", ja: "福島・第一只見川橋梁", en: "Fukushima · First Tadami Bridge" },
    accentColor: "#4a6e82",
    particleKind: "snow",
    poster: "/splash/winter-tadami.webp",
    posterMobile: "/splash/winter-tadami-mobile.webp",
    video: "/splash/winter-tadami.mp4",
    videoMobile: "/splash/winter-tadami-mobile.mp4",
    exitAt: 2.55,
    exitAtMobile: 2.45,
  },
] as const;

export const SPLASH_THEME_BY_ID: Record<string, SplashTheme> = Object.fromEntries(
  SPLASH_THEMES.map((t) => [t.id, t])
);

const ROTATION_STORAGE_KEY = "japan_map_splash_rot_v1";
let resolvedInitialSplash: SplashTheme | null = null;

/**
 * Pick a splash theme for the given season (or an explicit `?splash=<id>` query override).
 * Rotates deterministically across the 3 themes within each season across refreshes so
 * returning visitors see a fresh train & landscape each time.
 * Result is memoized per page load so preloading and mounting share the exact same theme.
 */
export function pickSplashTheme(season: Season, explicitId?: string | null): SplashTheme {
  if (explicitId && SPLASH_THEME_BY_ID[explicitId]) {
    resolvedInitialSplash = SPLASH_THEME_BY_ID[explicitId];
    return resolvedInitialSplash;
  }
  if (resolvedInitialSplash && resolvedInitialSplash.season === season) {
    return resolvedInitialSplash;
  }
  const pool = SPLASH_THEMES.filter((t) => t.season === season);
  if (pool.length === 0) return SPLASH_THEMES[0];

  if (typeof window === "undefined") {
    return pool[0];
  }

  try {
    const raw = window.sessionStorage.getItem(ROTATION_STORAGE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    const prev = typeof map[season] === "number" ? map[season] : -1;
    const next = (prev + 1) % pool.length;
    map[season] = next;
    window.sessionStorage.setItem(ROTATION_STORAGE_KEY, JSON.stringify(map));
    resolvedInitialSplash = pool[next];
    return resolvedInitialSplash;
  } catch {
    resolvedInitialSplash = pool[0];
    return pool[0];
  }
}
