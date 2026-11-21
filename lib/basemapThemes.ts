import type { Map as MapboxMap, ExpressionSpecification } from 'mapbox-gl';

/**
 * Paper-toned recolourings of Mapbox outdoors-v12, applied at runtime with
 * setPaintProperty so the basemap stays quiet and the railway lines and
 * season overlay carry the colour.
 */
export interface BasemapTheme {
  id: string;
  name: string;
  land: string;
  water: string;
  /** Darkening for deep sea at country zoom (rgba, fades out by z8) */
  waterDeep: string;
  wood: string;
  park: string;
  urban: string;
  hillShadow: string;
  hillHighlight: string;
  contour: string;
  roadMajor: string;
  roadMinor: string;
  roadCase: string;
  rail: string;
  building: string;
  boundary: string;
  label: string;
  labelMuted: string;
  waterLabel: string;
}

export const BASEMAP_THEMES: BasemapTheme[] = [
  {
    id: 'washi', name: '和纸',
    land: '#f3efe6', water: '#dce5e8', waterDeep: 'rgba(120, 148, 160, 0.07)',
    wood: '#e7e5d4', park: '#e5e6d3', urban: '#ece6da',
    hillShadow: 'hsla(35, 22%, 28%, 0.075)', hillHighlight: 'hsla(42, 40%, 98%, 0.20)',
    contour: '#cdc5b6', roadMajor: '#e3d7c3', roadMinor: '#e9e2d5', roadCase: '#dcd3c3',
    rail: '#c4bdb1', building: '#e6dfd2', boundary: '#b6aa98',
    label: '#4a4540', labelMuted: '#8a8277', waterLabel: '#87a0ab',
  },
  {
    id: 'kinari', name: '生成',
    land: '#f1e8d6', water: '#d6e0da', waterDeep: 'rgba(104, 138, 126, 0.07)',
    wood: '#e6ddc4', park: '#e4dcc3', urban: '#ece2cf',
    hillShadow: 'hsla(30, 35%, 24%, 0.098)', hillHighlight: 'hsla(42, 50%, 97%, 0.20)',
    contour: '#cfc1a7', roadMajor: '#e5d0ad', roadMinor: '#eae0cd', roadCase: '#ddd0b7',
    rail: '#c7b9a0', building: '#e6dac4', boundary: '#ad9b7e',
    label: '#4f4334', labelMuted: '#8e7f69', waterLabel: '#7f9b91',
  },
  {
    id: 'sumi', name: '墨绘',
    land: '#f2f1ed', water: '#e0e3e3', waterDeep: 'rgba(110, 116, 120, 0.06)',
    wood: '#e8e7e2', park: '#e8e7e2', urban: '#ebeae6',
    hillShadow: 'hsla(0, 0%, 18%, 0.09)', hillHighlight: 'hsla(0, 0%, 100%, 0.22)',
    contour: '#d0cec8', roadMajor: '#dbd9d3', roadMinor: '#e6e5e0', roadCase: '#d5d3cd',
    rail: '#bebcb6', building: '#e3e2dd', boundary: '#a6a39d',
    label: '#2f2e2c', labelMuted: '#85837e', waterLabel: '#979ca0',
  },
  {
    id: 'aizome', name: '藍染',
    land: '#f6f4ee', water: '#c8d5df', waterDeep: 'rgba(38, 70, 112, 0.08)',
    wood: '#ecebe1', park: '#e9eadf', urban: '#efece5',
    hillShadow: 'hsla(215, 25%, 25%, 0.075)', hillHighlight: 'hsla(0, 0%, 100%, 0.22)',
    contour: '#d1d4d7', roadMajor: '#e2e0d9', roadMinor: '#ebe9e2', roadCase: '#dcd9d1',
    rail: '#bfc3c7', building: '#e6e4de', boundary: '#97a3b2',
    label: '#283a52', labelMuted: '#6f7c8c', waterLabel: '#58748f',
  },
  {
    id: 'kochizu', name: '古地图',
    land: '#ecdfc2', water: '#c7d3c6', waterDeep: 'rgba(84, 116, 96, 0.07)',
    wood: '#e1d3b1', park: '#dfd3b2', urban: '#e6d8bb',
    hillShadow: 'hsla(30, 45%, 20%, 0.128)', hillHighlight: 'hsla(42, 60%, 94%, 0.22)',
    contour: '#c9b590', roadMajor: '#d9c39b', roadMinor: '#e3d4b5', roadCase: '#cdb890',
    rail: '#b9a37c', building: '#ddcdaa', boundary: '#9c8662',
    label: '#4b3a26', labelMuted: '#8a7558', waterLabel: '#6c8876',
  },
  {
    id: 'usuzumi', name: '薄墨',
    land: '#f7f7f5', water: '#e3e9ed', waterDeep: 'rgba(110, 130, 148, 0.06)',
    wood: '#efefeb', park: '#eef0eb', urban: '#f0f0ed',
    hillShadow: 'hsla(210, 15%, 28%, 0.06)', hillHighlight: 'hsla(0, 0%, 100%, 0.2)',
    contour: '#dcdfe2', roadMajor: '#e5e6e6', roadMinor: '#eeeeed', roadCase: '#dfe0e1',
    rail: '#c9ccd0', building: '#ebebea', boundary: '#b1b7be',
    label: '#3a3f45', labelMuted: '#8b9198', waterLabel: '#98aab7',
  },
];

// Colourful outdoors extras that compete with our own markers and lines
const HIDDEN_LAYERS = ['poi-label', 'road-number-shield', 'road-exit-shield', 'golf-hole-label', 'golf-hole-line', 'admin-0-boundary-bg', 'admin-1-boundary-bg'];

const LABEL_LAYERS = ['settlement-subdivision-label', 'settlement-minor-label', 'settlement-major-label', 'state-label', 'country-label', 'continent-label', 'airport-label', 'transit-label'];
const MUTED_LABEL_LAYERS = ['road-label', 'path-pedestrian-label', 'natural-line-label', 'natural-point-label', 'contour-label', 'building-entrance', 'building-number-label', 'block-number-label', 'road-intersection'];
const WATER_LABEL_LAYERS = ['water-line-label', 'water-point-label', 'waterway-label', 'ferry-aerialway-label'];

export function applyBasemapTheme(map: MapboxMap, t: BasemapTheme) {
  const set = (id: string, prop: string, value: unknown) => {
    // A layer missing from a future style revision shouldn't break the rest
    try { map.setPaintProperty(id, prop as never, value as never); } catch { /* ignore */ }
  };

  for (const layer of map.getStyle()?.layers ?? []) {
    const { id, type } = layer;

    if (HIDDEN_LAYERS.includes(id)) { map.setLayoutProperty(id, 'visibility', 'none'); continue; }

    if (type === 'background') { set(id, 'background-color', t.land); continue; }

    if (type === 'symbol') {
      if (LABEL_LAYERS.includes(id)) { set(id, 'text-color', t.label); set(id, 'text-halo-color', t.land); }
      else if (MUTED_LABEL_LAYERS.includes(id)) { set(id, 'text-color', t.labelMuted); set(id, 'text-halo-color', t.land); }
      else if (WATER_LABEL_LAYERS.includes(id)) { set(id, 'text-color', t.waterLabel); set(id, 'text-halo-color', t.water); }
      continue;
    }

    switch (id) {
      case 'landcover':
        set(id, 'fill-color', ['match', ['get', 'class'], 'snow', t.land, ['wood', 'scrub'], t.wood, t.park]);
        continue;
      case 'landuse':
        set(id, 'fill-color', ['match', ['get', 'class'],
          ['residential', 'commercial_area', 'facility', 'industrial', 'school', 'hospital', 'airport'], t.urban,
          ['sand', 'rock', 'glacier'], t.land,
          t.park]);
        continue;
      case 'national-park': set(id, 'fill-color', t.park); continue;
      case 'national-park_tint-band': set(id, 'line-color', t.park); continue;
      case 'water': case 'water-shadow': set(id, 'fill-color', t.water); continue;
      case 'waterway': case 'waterway-shadow': set(id, 'line-color', t.water); continue;
      case 'water-depth':
        set(id, 'fill-color', ['interpolate', ['linear'], ['zoom'],
          6, ['interpolate', ['linear'], ['get', 'min_depth'], 0, 'rgba(0,0,0,0)', 4000, t.waterDeep],
          8, 'rgba(0,0,0,0)']);
        continue;
      case 'wetland': case 'wetland-pattern': set(id, 'fill-color', t.water); continue;
      case 'hillshade':
        set(id, 'fill-color', ['interpolate', ['linear'], ['zoom'],
          14, ['match', ['get', 'class'], 'shadow', t.hillShadow, t.hillHighlight],
          16, 'rgba(0,0,0,0)'] as ExpressionSpecification);
        continue;
      case 'contour-line': set(id, 'line-color', t.contour); continue;
      case 'land-structure-polygon': set(id, 'fill-color', t.land); continue;
      case 'land-structure-line': set(id, 'line-color', t.land); continue;
      case 'aeroway-polygon': set(id, 'fill-color', t.urban); continue;
      case 'aeroway-line': set(id, 'line-color', t.roadCase); continue;
      case 'building': set(id, 'fill-color', t.building); set(id, 'fill-outline-color', t.roadCase); continue;
      case 'road-polygon': case 'road-pedestrian-polygon-fill':
        set(id, 'fill-color', t.roadMinor); set(id, 'fill-outline-color', t.roadCase); continue;
      case 'turning-feature': case 'turning-feature-outline':
        set(id, 'circle-color', t.roadMinor); set(id, 'circle-stroke-color', t.roadCase); continue;
      case 'ferry': case 'ferry-auto': set(id, 'line-color', t.waterLabel); continue;
      case 'aerialway': case 'pitch-outline': case 'gate-fence-hedge': set(id, 'line-color', t.roadCase); continue;
      case 'admin-0-boundary': case 'admin-0-boundary-disputed': set(id, 'line-color', t.boundary); continue;
      case 'admin-1-boundary': set(id, 'line-color', t.boundary); set(id, 'line-opacity', 0.6); continue;
    }

    if (type === 'line' && /^(road|bridge|tunnel)-/.test(id)) {
      const color =
        /rail/.test(id) ? t.rail :
        /-case|-bg/.test(id) ? t.roadCase :
        /motorway-trunk|major-link/.test(id) ? t.roadMajor :
        t.roadMinor;
      set(id, 'line-color', color);
    }
  }
}

export const DEFAULT_BASEMAP_ID = 'kinari';

/**
 * Kinari by default; ?basemap=<id> previews another preset and
 * ?basemap=outdoors shows the stock style (returns null)
 */
export function resolveBasemapTheme(): BasemapTheme | null {
  const id = typeof window === 'undefined'
    ? null
    : new URLSearchParams(window.location.search).get('basemap');
  if (id === 'outdoors') return null;
  return BASEMAP_THEMES.find((t) => t.id === id) ??
    BASEMAP_THEMES.find((t) => t.id === DEFAULT_BASEMAP_ID)!;
}
