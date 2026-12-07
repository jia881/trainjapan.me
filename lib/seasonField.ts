import type { Season } from '@/hooks/useMapState';
import { amedasScale, seasonScale, type AmedasMetric, type PaletteStop } from '@/lib/seasonPaint';
import normals from '@/data/jma_phenology_normals.json';

/**
 * Continuous season layer: station values interpolated onto a grid (inverse-distance
 * weighting), masked to Japan's prefectures and coloured through the season palette.
 * The grid is painted into a canvas that Mapbox drapes over the map; its rows are linear
 * in Web Mercator so the image lines up with the basemap.
 */
export const FIELD_BOUNDS = { west: 122.5, east: 146.5, south: 23.5, north: 46.0 };
const WIDTH = 480;

const RAD = Math.PI / 180;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const latFromMercY = (y: number) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;
const Y_TOP = mercY(FIELD_BOUNDS.north);
const Y_SPAN = Y_TOP - mercY(FIELD_BOUNDS.south);
const X_SPAN = FIELD_BOUNDS.east - FIELD_BOUNDS.west;
export const FIELD_SIZE = { width: WIDTH, height: Math.round((WIDTH * Y_SPAN) / (X_SPAN * RAD)) };

export const FIELD_CORNERS: [[number, number], [number, number], [number, number], [number, number]] = [
  [FIELD_BOUNDS.west, FIELD_BOUNDS.north],
  [FIELD_BOUNDS.east, FIELD_BOUNDS.north],
  [FIELD_BOUNDS.east, FIELD_BOUNDS.south],
  [FIELD_BOUNDS.west, FIELD_BOUNDS.south],
];

const toPixel = (lon: number, lat: number): [number, number] => [
  ((lon - FIELD_BOUNDS.west) / X_SPAN) * FIELD_SIZE.width,
  ((Y_TOP - mercY(lat)) / Y_SPAN) * FIELD_SIZE.height,
];

export interface GridPoint { lon: number; lat: number; value: number }

// IDW over the K nearest points. Beyond maxKm from any point there is no value, so e.g.
// Okinawa gets no maple colour borrowed from Kyushu, 600 km away. Prefecture centroids are
// sparser (one for all of Hokkaido), so they reach further.
const K = 8;
const STATION_MAX_KM = 320;
const CENTROID_MAX_KM = 500;
const AMEDAS_MAX_KM = 180;
const SMOOTH_KM2 = 900; // (30 km)² added to d² so continuous fields don't spike at each station
const LOCAL_SMOOTH_KM2 = 80; // (~9 km)² so isolated rain/snow showers aren't washed out by dry neighbors

export interface Field {
  values: Float32Array; // NaN = no data
  land: Uint32Array; // indices of pixels inside Japan; the only ones ever painted
}

/** Indices of the pixels inside the mask */
export function landIndices(mask: Uint8Array): Uint32Array {
  const out: number[] = [];
  for (let i = 0; i < mask.length; i++) if (mask[i]) out.push(i);
  return Uint32Array.from(out);
}

/** Japan land mask from the prefecture polygons, dilated a little; the water layers clip the coast */
export function rasterizeMask(zones: GeoJSON.FeatureCollection): Uint8Array {
  const { width, height } = FIELD_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = ctx.strokeStyle = '#000';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  for (const f of zones.features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const path = new Path2D();
    for (const poly of polys) {
      for (const ring of poly) {
        ring.forEach(([lon, lat], i) => {
          const [x, y] = toPixel(lon, lat);
          if (i === 0) path.moveTo(x, y); else path.lineTo(x, y);
        });
        path.closePath();
      }
    }
    ctx.fill(path, 'evenodd');
    ctx.stroke(path);
  }
  const alpha = ctx.getImageData(0, 0, width, height).data;
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i++) mask[i] = alpha[i * 4 + 3] > 0 ? 1 : 0;
  return mask;
}

function interpolate(points: GridPoint[], land: Uint32Array, maxKm: number, smoothKm2 = SMOOTH_KM2): Float32Array {
  const { width, height } = FIELD_SIZE;
  const values = new Float32Array(width * height).fill(NaN);
  const rowLat = new Float64Array(height);
  const rowKx = new Float64Array(height);
  for (let py = 0; py < height; py++) {
    const lat = latFromMercY(Y_TOP - ((py + 0.5) / height) * Y_SPAN);
    rowLat[py] = lat;
    rowKx[py] = Math.cos(lat * RAD) * 111;
  }
  const colLon = new Float64Array(width);
  for (let px = 0; px < width; px++) {
    colLon[px] = FIELD_BOUNDS.west + ((px + 0.5) / width) * X_SPAN;
  }
  // K nearest kept by insertion into a small sorted buffer: no full sort per pixel
  const bestD = new Float64Array(K);
  const bestV = new Float64Array(K);
  for (const idx of land) {
    const py = Math.floor(idx / width);
    const px = idx - py * width;
    const lat = rowLat[py];
    const kx = rowKx[py];
    const lon = colLon[px];
    let n = 0;
    for (const p of points) {
      const dy = (p.lat - lat) * 111;
      const dy2 = dy * dy;
      if (n === K && dy2 >= bestD[K - 1]) continue;
      const dx = (p.lon - lon) * kx;
      const d = dx * dx + dy2;
      if (n === K && d >= bestD[K - 1]) continue;
      let j = n < K ? n++ : K - 1;
      while (j > 0 && bestD[j - 1] > d) { bestD[j] = bestD[j - 1]; bestV[j] = bestV[j - 1]; j--; }
      bestD[j] = d;
      bestV[j] = p.value;
    }
    if (n === 0 || bestD[0] > maxKm * maxKm) continue;
    let wSum = 0;
    let acc = 0;
    for (let k = 0; k < n; k++) {
      const w = 1 / (bestD[k] + smoothKm2);
      acc += w * bestV[k];
      wSum += w;
    }
    values[idx] = acc / wSum;
  }
  return values;
}

type StationKey = 'sakura_mankai' | 'kaede_koyo';
const STATION_KEY: Partial<Record<Season, StationKey>> = { spring: 'sakura_mankai', autumn: 'kaede_koyo' };

// Summer temperature and snowfall only exist per prefecture, so their points sit at the
// centre of each prefecture's largest polygon
function prefecturePoints(zones: GeoJSON.FeatureCollection, prop: string): GridPoint[] {
  const points: GridPoint[] = [];
  for (const f of zones.features) {
    const value = f.properties?.[prop];
    if (typeof value !== 'number') continue;
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    let best: GeoJSON.Position[] = [];
    for (const poly of polys) if (poly[0].length > best.length) best = poly[0];
    if (!best.length) continue;
    const lon = best.reduce((s, p) => s + p[0], 0) / best.length;
    const lat = best.reduce((s, p) => s + p[1], 0) / best.length;
    points.push({ lon, lat, value });
  }
  return points;
}

export function buildPointsField(
  points: GridPoint[],
  land: Uint32Array,
  maxKm = AMEDAS_MAX_KM,
  localized = false
): Field {
  return { values: interpolate(points, land, maxKm, localized ? LOCAL_SMOOTH_KM2 : SMOOTH_KM2), land };
}

export function buildField(season: Season, zones: GeoJSON.FeatureCollection, land: Uint32Array): Field {
  const key = STATION_KEY[season];
  const points = key
    ? Object.values(normals.stations).flatMap((s) => (s[key] != null ? [{ lon: s.lon, lat: s.lat, value: s[key]! }] : []))
    : prefecturePoints(zones, seasonScale(season).prop);
  return buildPointsField(points, land, key ? STATION_MAX_KM : CENTROID_MAX_KM);
}

// Palette → 256-entry RGBA lookup over the stops' domain
function buildLut(stops: PaletteStop[]): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 4);
  const min = stops[0].at;
  const span = stops[stops.length - 1].at - min;
  const rgb = stops.map((s) => [1, 3, 5].map((o) => parseInt(s.color.slice(o, o + 2), 16)));
  for (let i = 0; i < 256; i++) {
    const x = min + (i / 255) * span;
    let j = 0;
    while (j < stops.length - 2 && x > stops[j + 1].at) j++;
    const t = Math.min(1, Math.max(0, (x - stops[j].at) / (stops[j + 1].at - stops[j].at)));
    for (let c = 0; c < 3; c++) lut[i * 4 + c] = rgb[j][c] + (rgb[j + 1][c] - rgb[j][c]) * t;
    lut[i * 4 + 3] = 255 * (stops[j].opacity + (stops[j + 1].opacity - stops[j].opacity) * t);
  }
  return lut;
}

const LUTS = new Map<string, Uint8ClampedArray>();

function paintWithStops(field: Field, stops: PaletteStop[], lutKey: string, out: ImageData, offsetDoy: number | null) {
  let lut = LUTS.get(lutKey);
  if (!lut) LUTS.set(lutKey, (lut = buildLut(stops)));
  const min = stops[0].at;
  const scale = 255 / (stops[stops.length - 1].at - min);
  const px = out.data;
  const { values, land } = field;
  for (const i of land) {
    const v = values[i];
    const o = i * 4;
    if (Number.isNaN(v)) { px[o + 3] = 0; continue; }
    const x = offsetDoy != null ? offsetDoy - v : v;
    const li = Math.min(255, Math.max(0, Math.round((x - min) * scale))) * 4;
    px[o] = lut[li]; px[o + 1] = lut[li + 1]; px[o + 2] = lut[li + 2]; px[o + 3] = lut[li + 3];
  }
}

/**
 * Colour the field for a season/day into an ImageData of FIELD_SIZE. Only land pixels are
 * written; everything else stays at the buffer's initial transparent zero.
 */
export function paintField(field: Field, season: Season, doy: number, out: ImageData) {
  const { stops, input } = seasonScale(season);
  paintWithStops(field, stops, `season:${season}`, out, input === 'relative-doy' ? doy : null);
}

/** Colour an interpolated live AMeDAS metric field using its dedicated palette stops */
export function paintMetricField(field: Field, metric: AmedasMetric, out: ImageData) {
  const { stops } = amedasScale(metric);
  paintWithStops(field, stops, `amedas:${metric}`, out, null);
}
