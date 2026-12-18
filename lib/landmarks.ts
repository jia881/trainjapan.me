import type { Attraction, ClimateMode, Season } from '@/hooks/useMapState';

export interface SplitName {
  title: string;
  subtitle: string | null;
}

/** Returns ordered photo URLs for an attraction, falling back cleanly to `image`. */
export function getAttractionGallery(poi: Pick<Attraction, 'image' | 'images'>): string[] {
  if (poi.images && poi.images.length > 0) return poi.images;
  return poi.image ? [poi.image] : [];
}

/** Returns the primary photo URL used in galleries/drawers. */
export function getAttractionCover(poi: Pick<Attraction, 'image' | 'images'>): string {
  return getAttractionGallery(poi)[0] ?? '';
}

/** Returns the lightweight 128x128 WebP thumbnail URL used on map pins and search rows. */
export function getAttractionThumb(poi: Pick<Attraction, 'id' | 'image' | 'images'>): string {
  return poi.id ? `/images/thumbs/attractions/${poi.id}.webp` : getAttractionCover(poi);
}

/** Splits `"富士山 (Mount Fuji)"` into clean title and optional subtitle. */
export function splitLandmarkName(name: string): SplitName {
  const match = name.match(/^(.*?)\s*[(（]([^()（）]+)[)）]\s*$/);
  if (!match) {
    return { title: name.trim(), subtitle: null };
  }
  return {
    title: match[1].trim(),
    subtitle: match[2].trim(),
  };
}

export interface SeasonThemeConfig {
  accent: string;
  deep: string;
  soft: string;
  sealChar: string;
  sealLabel: string;
  kigo: string;
}

export const SEASON_THEME_CONFIG: Record<Season, SeasonThemeConfig> = {
  spring: {
    accent: '#b54965',
    deep: '#8e324a',
    soft: '#fcf0f3',
    sealChar: '春',
    sealLabel: '春樱',
    kigo: '花の便り',
  },
  summer: {
    accent: '#2a7b78',
    deep: '#1d5a58',
    soft: '#edf7f6',
    sealChar: '夏',
    sealLabel: '夏绿',
    kigo: '清風新緑',
  },
  autumn: {
    accent: '#c2492e',
    deep: '#9a351e',
    soft: '#fcf1ed',
    sealChar: '秋',
    sealLabel: '秋枫',
    kigo: '紅葉狩り',
  },
  winter: {
    accent: '#3a688c',
    deep: '#284b68',
    soft: '#eef4f9',
    sealChar: '冬',
    sealLabel: '冬雪',
    kigo: '雪化粧',
  },
};

export const AMEDAS_THEME_CONFIG: Omit<SeasonThemeConfig, 'sealChar' | 'sealLabel'> = {
  accent: '#466173',
  deep: '#2f4554',
  soft: '#eff3f6',
  kigo: '気象実況',
};

export const NEUTRAL_THEME_CONFIG: Omit<SeasonThemeConfig, 'sealChar' | 'sealLabel'> = {
  accent: '#c4623f',
  deep: '#a44e30',
  soft: '#f7ebe4',
  kigo: '',
};

/** Returns the seasonal accent palette & kigo driven by climateVisible + climateMode + active season. */
export function getActiveThemeTokens(
  season: Season,
  climateMode: ClimateMode,
  climateVisible = true
) {
  if (!climateVisible) {
    return NEUTRAL_THEME_CONFIG;
  }
  if (climateMode === 'amedas') {
    return AMEDAS_THEME_CONFIG;
  }
  return SEASON_THEME_CONFIG[season];
}

/** Resolves a landmark's signature season badge matching the currently active map season when applicable. */
export function getLandmarkBadgeSeason(tags: string[], activeSeason: Season): Season {
  if (tags.includes(activeSeason)) return activeSeason;
  const first = tags[0];
  if (first === 'spring' || first === 'summer' || first === 'autumn' || first === 'winter') {
    return first;
  }
  return activeSeason;
}

export const CALENDAR_MONTH_SEASONS: Array<{ month: number; season: Season }> = [
  { month: 1, season: 'winter' },
  { month: 2, season: 'winter' },
  { month: 3, season: 'spring' },
  { month: 4, season: 'spring' },
  { month: 5, season: 'spring' },
  { month: 6, season: 'summer' },
  { month: 7, season: 'summer' },
  { month: 8, season: 'summer' },
  { month: 9, season: 'autumn' },
  { month: 10, season: 'autumn' },
  { month: 11, season: 'autumn' },
  { month: 12, season: 'winter' },
];
