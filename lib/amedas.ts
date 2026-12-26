import { fetchWithTimeout } from '@/lib/fetchWithTimeout';
import { findNearestByCoords } from '@/lib/geo';
import type { AmedasMetric } from '@/lib/seasonPaint';
import type { GridPoint } from '@/lib/seasonField';

const AMEDAS_BASE = 'https://www.jma.go.jp/bosai/amedas';
const CACHE_TTL_MS = 3 * 60 * 1000;

interface RawStationMeta {
  type: string;
  elems: string;
  lat: [number, number];
  lon: [number, number];
  alt?: number;
  kjName: string;
  knName?: string;
  enName?: string;
}

type RawObsValue = [number | null, number];

interface RawObsEntry {
  temp?: RawObsValue;
  humidity?: RawObsValue;
  precipitation1h?: RawObsValue;
  precipitation24h?: RawObsValue;
  snow?: RawObsValue;
  wind?: RawObsValue;
  windDirection?: RawObsValue;
  sun1h?: RawObsValue;
}

export interface AmedasStationReading {
  id: string;
  type: string;
  name: string;
  enName: string;
  lat: number;
  lon: number;
  alt: number | null;
  temp: number | null;
  precipitation1h: number | null;
  precipitation24h: number | null;
  snow: number | null;
  wind: number | null;
  windDirection: string | null;
  humidity: number | null;
}

export interface AmedasSnapshot {
  /** Raw ISO timestamp from JMA latest_time.txt (e.g. 2026-11-13T17:30:00+09:00) */
  observedAtIso: string;
  /** Compact JST timestamp string for display (e.g. 11/13 17:30 JST) */
  observedLabel: string;
  stations: AmedasStationReading[];
  isStale?: boolean;
}

export interface AmedasFallbackResult {
  snapshot: AmedasSnapshot | null;
  usedStaleCache: boolean;
  error: string | null;
}

const WIND_DIRS = [
  '静稳', '北北东', '东北', '东东北', '东', '东东南', '东南', '南南东',
  '南', '南南西', '西南', '西西南', '西', '西西北', '西北', '北北西', '北',
] as const;

let cachedStationsPromise: Promise<Record<string, RawStationMeta>> | null = null;
let cachedSnapshot: { fetchedAt: number; data: AmedasSnapshot } | null = null;
let inflightSnapshotPromise: Promise<AmedasSnapshot> | null = null;

/** Clears cached and inflight AMeDAS state (primarily for unit tests). */
export function resetAmedasCache(): void {
  cachedStationsPromise = null;
  cachedSnapshot = null;
  inflightSnapshotPromise = null;
}

function readQcValue(pair?: RawObsValue): number | null {
  if (!pair || pair[1] !== 0 || typeof pair[0] !== 'number' || Number.isNaN(pair[0])) {
    return null;
  }
  return pair[0];
}

function formatJstLabel(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return iso;
  return `${Number(m[2])}/${Number(m[3])} ${m[4]}:${m[5]} JST`;
}

async function getStationTable(): Promise<Record<string, RawStationMeta>> {
  if (!cachedStationsPromise) {
    cachedStationsPromise = fetchWithTimeout(`${AMEDAS_BASE}/const/amedastable.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`AMeDAS 测站表请求失败 (${res.status})`);
        return res.json() as Promise<Record<string, RawStationMeta>>;
      })
      .catch((err) => {
        cachedStationsPromise = null;
        throw err;
      });
  }
  return cachedStationsPromise;
}

/**
 * Fetches live JMA AMeDAS station observations merged with station metadata.
 * Results are cached in memory for 3 minutes unless `force` is true.
 */
export async function fetchAmedasSnapshot(force = false): Promise<AmedasSnapshot> {
  if (!force && cachedSnapshot && Date.now() - cachedSnapshot.fetchedAt < CACHE_TTL_MS) {
    return cachedSnapshot.data;
  }
  if (!force && inflightSnapshotPromise) return inflightSnapshotPromise;

  const task = (async () => {
    const [stationTable, latestRes] = await Promise.all([
      getStationTable(),
      fetchWithTimeout(`${AMEDAS_BASE}/data/latest_time.txt`, { cache: 'no-store' }),
    ]);

    if (!latestRes.ok) {
      throw new Error(`AMeDAS 时间戳请求失败 (${latestRes.status})`);
    }

    const observedAtIso = (await latestRes.text()).trim();
    const ts = observedAtIso.slice(0, 19).replace(/[-T:]/g, '');
    if (!/^\d{14}$/.test(ts)) {
      throw new Error(`AMeDAS 时间格式异常: ${observedAtIso}`);
    }

    const obsRes = await fetchWithTimeout(`${AMEDAS_BASE}/data/map/${ts}.json`);
    if (!obsRes.ok) {
      throw new Error(`AMeDAS 实况数据请求失败 (${obsRes.status})`);
    }
    const obsMap = (await obsRes.json()) as Record<string, RawObsEntry>;

    const stations: AmedasStationReading[] = [];
    for (const [id, meta] of Object.entries(stationTable)) {
      const obs = obsMap[id];
      if (!obs || !Array.isArray(meta.lat) || meta.lat.length < 2 || !Array.isArray(meta.lon) || meta.lon.length < 2) {
        continue;
      }
      const lat = meta.lat[0] + meta.lat[1] / 60;
      const lon = meta.lon[0] + meta.lon[1] / 60;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const dirCode = readQcValue(obs.windDirection);
      stations.push({
        id,
        type: meta.type,
        name: meta.kjName,
        enName: meta.enName ?? '',
        lat,
        lon,
        alt: typeof meta.alt === 'number' ? meta.alt : null,
        temp: readQcValue(obs.temp),
        precipitation1h: readQcValue(obs.precipitation1h),
        precipitation24h: readQcValue(obs.precipitation24h),
        snow: readQcValue(obs.snow),
        wind: readQcValue(obs.wind),
        windDirection: dirCode != null && dirCode >= 0 && dirCode < WIND_DIRS.length ? WIND_DIRS[dirCode] : null,
        humidity: readQcValue(obs.humidity),
      });
    }

    if (stations.length === 0) {
      throw new Error('AMeDAS 实况返回测站为空');
    }

    const snapshot: AmedasSnapshot = {
      observedAtIso,
      observedLabel: formatJstLabel(observedAtIso),
      stations,
    };
    cachedSnapshot = { fetchedAt: Date.now(), data: snapshot };
    return snapshot;
  })();

  inflightSnapshotPromise = task;
  try {
    return await task;
  } finally {
    if (inflightSnapshotPromise === task) inflightSnapshotPromise = null;
  }
}

/** Fetches live AMeDAS observations, preserving stale cached data if refresh fails. */
export async function fetchAmedasWithFallback(force = false): Promise<AmedasFallbackResult> {
  try {
    const snapshot = await fetchAmedasSnapshot(force);
    return { snapshot, usedStaleCache: false, error: null };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    if (cachedSnapshot) {
      return {
        snapshot: { ...cachedSnapshot.data, isStale: true },
        usedStaleCache: true,
        error,
      };
    }
    return { snapshot: null, usedStaleCache: false, error };
  }
}

/** Extracts valid IDW interpolation points for the active AMeDAS metric */
export function extractMetricPoints(snapshot: AmedasSnapshot, metric: AmedasMetric): GridPoint[] {
  const points: GridPoint[] = [];
  for (const s of snapshot.stations) {
    const value = s[metric];
    if (value != null) {
      points.push({ lon: s.lon, lat: s.lat, value });
    }
  }
  return points;
}

/** Formats station GeoJSON for GPU symbol/circle rendering on Mapbox */
export function toStationsGeoJSON(snapshot: AmedasSnapshot, metric: AmedasMetric): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const s of snapshot.stations) {
    const val = s[metric];
    if (val == null) continue;
    const label =
      metric === 'temp'
        ? `${s.name} ${val.toFixed(1)}°`
        : metric === 'precipitation1h'
          ? `${s.name} ${val > 0 ? val.toFixed(1) : '0'}mm`
          : `${s.name} ${Math.round(val)}cm`;
    const isActiveEvent = metric !== 'temp' && val > 0;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
      properties: {
        id: s.id,
        type: s.type,
        isPrimary: s.type === 'A',
        isActiveEvent,
        name: s.name,
        label,
        value: val,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

/** Finds the closest station reading within `maxKm` of `(lng, lat)` */
export function findNearestStation(
  snapshot: AmedasSnapshot,
  lng: number,
  lat: number,
  maxKm = 65
): AmedasStationReading | null {
  return findNearestByCoords(snapshot.stations, lng, lat, maxKm);
}
