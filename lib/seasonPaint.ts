import type { Season } from '@/hooks/useMapState';

/**
 * Season overlay palettes, drawn from Japanese traditional colours
 * (桜色 / 今様色, 山吹 / 紅葉 / 朽葉, 浅葱 / 萱草, 白 / 白群).
 * Stops are shared by the map paint expressions and the panel legends
 * so the two can never drift apart.
 */
export interface PaletteStop {
  at: number;
  color: string;
  opacity: number;
}

// x = days relative to the prefecture's peak bloom; transparent outside the window (no "green" phase)
export const SAKURA_STOPS: PaletteStop[] = [
  { at: -14, color: '#fdeff2', opacity: 0 },
  { at: -8, color: '#fbe0e6', opacity: 0.35 }, // 桜色 — 初绽
  { at: -3, color: '#f2a7b8', opacity: 0.55 }, // 薄紅
  { at: 0, color: '#d9667f', opacity: 0.68 }, // 今様色 — 满开
  { at: 5, color: '#efb3c1', opacity: 0.5 }, // 樱吹雪
  { at: 10, color: '#f8dfe5', opacity: 0.25 },
  { at: 15, color: '#fdeff2', opacity: 0 },
];

// x = days relative to peak foliage
export const MOMIJI_STOPS: PaletteStop[] = [
  { at: -24, color: '#f3d27a', opacity: 0 },
  { at: -14, color: '#f0c24b', opacity: 0.35 }, // 山吹 — 黄叶
  { at: -6, color: '#e2843a', opacity: 0.5 }, // 柿色
  { at: 0, color: '#b8352c', opacity: 0.66 }, // 紅葉 — 见顷
  { at: 10, color: '#9b4a35', opacity: 0.5 },
  { at: 20, color: '#8f7148', opacity: 0.32 }, // 朽葉 — 落叶
  { at: 35, color: '#8f7148', opacity: 0 },
];

// x = August mean temperature (°C)
export const SUMMER_STOPS: PaletteStop[] = [
  { at: 19, color: '#3e9fb0', opacity: 0.58 }, // 浅葱 — 避暑
  { at: 22, color: '#86c3c4', opacity: 0.5 }, // 水浅葱
  { at: 25, color: '#e8dfb4', opacity: 0.42 },
  { at: 27, color: '#f2b766', opacity: 0.52 }, // 萱草
  { at: 29, color: '#df7b45', opacity: 0.6 }, // 赤橙 — 酷暑
];

// x = annual snowfall (cm)
export const SNOW_STOPS: PaletteStop[] = [
  { at: 0, color: '#f4f8fa', opacity: 0 },
  { at: 15, color: '#eaf2f6', opacity: 0.3 }, // 白
  { at: 60, color: '#cfe4ec', opacity: 0.45 },
  { at: 150, color: '#a5d0dc', opacity: 0.56 }, // 白群
  { at: 300, color: '#7fb6cc', opacity: 0.64 },
  { at: 600, color: '#5b93b5', opacity: 0.72 }, // 深雪
];

export type AmedasMetric = 'temp' | 'precipitation1h' | 'snow';

// x = live AMeDAS temperature (°C)
export const AMEDAS_TEMP_STOPS: PaletteStop[] = [
  { at: -5, color: '#3a6b9c', opacity: 0.68 },
  { at: 2, color: '#6fa3c7', opacity: 0.58 },
  { at: 10, color: '#a8d0d6', opacity: 0.48 },
  { at: 18, color: '#dfe3b4', opacity: 0.42 },
  { at: 24, color: '#f0b865', opacity: 0.52 },
  { at: 30, color: '#df7444', opacity: 0.62 },
  { at: 35, color: '#b8352c', opacity: 0.70 },
];

// x = live AMeDAS 1h precipitation (mm)
export const AMEDAS_RAIN_STOPS: PaletteStop[] = [
  { at: 0, color: '#eef6fa', opacity: 0 },
  { at: 0.2, color: '#89c4e1', opacity: 0.46 },
  { at: 3, color: '#4a89bd', opacity: 0.60 },
  { at: 10, color: '#295b9c', opacity: 0.68 },
  { at: 30, color: '#7a3b7e', opacity: 0.72 },
];

// x = live AMeDAS snow depth (cm)
export const AMEDAS_SNOW_STOPS: PaletteStop[] = [
  { at: 0, color: '#f4f8fa', opacity: 0 },
  { at: 5, color: '#d7eaf2', opacity: 0.44 },
  { at: 30, color: '#a5d0dc', opacity: 0.56 },
  { at: 100, color: '#5b93b5', opacity: 0.66 },
  { at: 250, color: '#396b8f', opacity: 0.72 },
];

/** Which value drives each season, and the palette it maps through */
export function seasonScale(season: Season): { stops: PaletteStop[]; input: 'relative-doy' | 'value'; prop: string } {
  switch (season) {
    case 'spring': return { stops: SAKURA_STOPS, input: 'relative-doy', prop: 'sakura_peak_doy' };
    case 'autumn': return { stops: MOMIJI_STOPS, input: 'relative-doy', prop: 'momiji_peak_doy' };
    case 'summer': return { stops: SUMMER_STOPS, input: 'value', prop: 'summer_temp' };
    case 'winter': return { stops: SNOW_STOPS, input: 'value', prop: 'snowfall_cm' };
  }
}

/** Scale and palette metadata for live JMA AMeDAS weather layers */
export function amedasScale(metric: AmedasMetric): { stops: PaletteStop[]; unit: string; label: string } {
  switch (metric) {
    case 'temp': return { stops: AMEDAS_TEMP_STOPS, unit: '°C', label: '实时气温' };
    case 'precipitation1h': return { stops: AMEDAS_RAIN_STOPS, unit: 'mm', label: '1小时降水量' };
    case 'snow': return { stops: AMEDAS_SNOW_STOPS, unit: 'cm', label: '实时积雪深' };
  }
}

/** CSS gradient for a legend bar (opacity folded into the colour) */
export function legendGradient(stops: PaletteStop[]): string {
  const min = stops[0].at;
  const span = stops[stops.length - 1].at - min;
  const parts = stops.map((s) => {
    const pct = ((s.at - min) / span) * 100;
    // Floor the alpha so fully transparent ends still read against the panel, and clamp <= 100% for CSS color-mix
    const a = Math.max(s.opacity, 0.14);
    const mixPct = Math.min(100, Math.round((a * 100) / 0.72));
    return `color-mix(in srgb, ${s.color} ${mixPct}%, transparent) ${pct.toFixed(1)}%`;
  });
  return `linear-gradient(to right, ${parts.join(', ')})`;
}
