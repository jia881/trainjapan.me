import normals from '@/data/jma_phenology_normals.json';
import { fetchWithTimeout } from '@/lib/fetchWithTimeout';
import { findNearestByCoords } from '@/lib/geo';
import type { GridPoint } from '@/lib/seasonField';

const SEASONS_API_BASE = 'https://seasons.kooexperience.com/api';
const CACHE_TTL_MS = 15 * 60 * 1000;

interface NormalStation {
  name: string;
  lat: number;
  lon: number;
  alt: number | null;
  sakura_kaika: number | null;
  sakura_mankai: number | null;
  ichou_koyo: number | null;
  kaede_koyo: number | null;
}

const NORMAL_STATIONS = normals.stations as Record<string, NormalStation>;
const NORMAL_BY_NAME = new Map<string, { id: string; station: NormalStation }>(
  Object.entries(NORMAL_STATIONS).map(([id, station]) => [station.name, { id, station }])
);

/** Converts a YYYY-MM-DD (or ISO datetime) string into 1-based Day of Year */
export function isoToDoy(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const utc = Date.UTC(year, month - 1, day);
  const start = Date.UTC(year, 0, 0);
  return Math.round((utc - start) / 86_400_000);
}

/** Converts 1-based Day of Year to YYYY-MM-DD string in the target year */
export function doyToIso(doy: number | null | undefined, year: number): string | null {
  if (doy == null || !Number.isFinite(doy)) return null;
  const dt = new Date(Date.UTC(year, 0, doy));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Converts 1-based Day of Year to "M/D" string in the target year */
export function doyToMonthDay(doy: number | null | undefined, year: number): string | null {
  if (doy == null || !Number.isFinite(doy)) return null;
  const dt = new Date(Date.UTC(year, 0, doy));
  return `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`;
}

/** Parses JMC "M/D" normal string into Day of Year using the target year */
function monthDayToDoy(md: string | null | undefined, year: number): number | null {
  if (!md) return null;
  const m = md.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const utc = Date.UTC(year, Number(m[1]) - 1, Number(m[2]));
  const start = Date.UTC(year, 0, 0);
  return Math.round((utc - start) / 86_400_000);
}

/** Formats ISO date ("2026-04-24T...") to compact "4月24日" */
export function formatCnMonthDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return `${Number(m[2])}月${Number(m[3])}日`;
}

export function getTodayDoy(now = new Date()): number {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = Date.UTC(now.getFullYear(), 0, 0);
  return Math.round((today - start) / 86_400_000);
}

export interface LiveSakuraCity {
  id: string;
  stationCode: string;
  name: string;
  enName: string;
  lat: number;
  lon: number;
  bloomNormal: string | null;
  bloomDate: string | null;
  fullBloomNormal: string | null;
  fullBloomDate: string | null;
  fullBloomDoy: number;
  /** Forecast/observed full bloom minus normal (negative = earlier than normal) */
  diffDays: number | null;
  status: string;
}

export interface LiveSakuraSnapshot {
  source: string;
  year: number;
  cities: LiveSakuraCity[];
  avgDiffDays: number;
  isFallback?: boolean;
}

export interface LiveKoyoCity {
  id: string;
  code: string;
  name: string;
  enName: string;
  lat: number;
  lon: number;
  mapleDate: string | null;
  mapleDoy: number | null;
  mapleDiffDays: number | null;
  mapleSpecies: string | null;
  ginkgoDate: string | null;
  ginkgoDiffDays: number | null;
}

export interface LiveKoyoSnapshot {
  source: string;
  year: number;
  lastUpdatedLabel: string;
  forecastComment: string | null;
  cities: LiveKoyoCity[];
  avgDiffDays: number;
  isFallback?: boolean;
}

export interface LiveSeasonFallbackResult<T> {
  snapshot: T;
  usedFallback: boolean;
  error: string | null;
}

interface RawSakuraCity {
  stationCode: string;
  cityName: string;
  bloom?: { normal?: string | null; forecast?: string | null; observation?: string | null };
  fullBloom?: { normal?: string | null; forecast?: string | null; observation?: string | null };
  status?: string;
}

interface RawSakuraResponse {
  source?: string;
  regions?: { cities?: RawSakuraCity[] }[];
}

interface RawKoyoCity {
  code: string;
  name: string;
  nameEn: string;
  maple?: {
    forecast?: string | null;
    normalDiffDays?: number | null;
    species?: string | null;
  } | null;
  ginkgo?: {
    forecast?: string | null;
    normalDiffDays?: number | null;
  } | null;
}

interface RawKoyoResponse {
  source?: string;
  lastUpdated?: string;
  forecastComment?: string | null;
  regions?: { cities?: RawKoyoCity[] }[];
}

let cachedSakura: { fetchedAt: number; data: LiveSakuraSnapshot } | null = null;
let cachedKoyo: { fetchedAt: number; data: LiveKoyoSnapshot } | null = null;
let inflightSakura: Promise<LiveSakuraSnapshot> | null = null;
let inflightKoyo: Promise<LiveKoyoSnapshot> | null = null;

/** Clears cached and inflight live season snapshots (primarily for unit tests). */
export function resetLiveSeasonsCache(): void {
  cachedSakura = null;
  cachedKoyo = null;
  inflightSakura = null;
  inflightKoyo = null;
}

/** Builds a sakura snapshot directly from 1991-2020 JMA phenology normals as an offline/error fallback. */
export function buildSakuraNormalsFallback(year = new Date().getFullYear()): LiveSakuraSnapshot {
  const cities: LiveSakuraCity[] = [];
  for (const [id, s] of Object.entries(NORMAL_STATIONS)) {
    if (s.sakura_mankai == null) continue;
    cities.push({
      id,
      stationCode: `47${id}`,
      name: s.name,
      enName: '',
      lat: s.lat,
      lon: s.lon,
      bloomNormal: doyToMonthDay(s.sakura_kaika, year),
      bloomDate: doyToIso(s.sakura_kaika, year),
      fullBloomNormal: doyToMonthDay(s.sakura_mankai, year),
      fullBloomDate: doyToIso(s.sakura_mankai, year),
      fullBloomDoy: s.sakura_mankai,
      diffDays: 0,
      status: 'normals',
    });
  }
  return {
    source: normals.source,
    year,
    cities,
    avgDiffDays: 0,
    isFallback: true,
  };
}

/** Builds a koyo snapshot directly from 1991-2020 JMA phenology normals as an offline/error fallback. */
export function buildKoyoNormalsFallback(year = new Date().getFullYear()): LiveKoyoSnapshot {
  const cities: LiveKoyoCity[] = [];
  for (const [id, s] of Object.entries(NORMAL_STATIONS)) {
    if (s.kaede_koyo == null && s.ichou_koyo == null) continue;
    cities.push({
      id,
      code: `47${id}`,
      name: s.name,
      enName: '',
      lat: s.lat,
      lon: s.lon,
      mapleDate: doyToIso(s.kaede_koyo, year),
      mapleDoy: s.kaede_koyo,
      mapleDiffDays: 0,
      mapleSpecies: null,
      ginkgoDate: doyToIso(s.ichou_koyo, year),
      ginkgoDiffDays: 0,
    });
  }
  return {
    source: normals.source,
    year,
    lastUpdatedLabel: '1991-2020',
    forecastComment: null,
    cities,
    avgDiffDays: 0,
    isFallback: true,
  };
}

export async function fetchLiveSakura(force = false): Promise<LiveSakuraSnapshot> {
  if (!force && cachedSakura && Date.now() - cachedSakura.fetchedAt < CACHE_TTL_MS) {
    return cachedSakura.data;
  }
  if (!force && inflightSakura) return inflightSakura;

  const task = (async () => {
    const res = await fetchWithTimeout(`${SEASONS_API_BASE}/sakura/forecast`);
    if (!res.ok) throw new Error(`JMC 樱花实况请求失败 (${res.status})`);
    const raw = (await res.json()) as RawSakuraResponse;

    const cities: LiveSakuraCity[] = [];
    let year = new Date().getFullYear();
    let diffSum = 0;
    let diffCount = 0;

    for (const reg of raw.regions ?? []) {
      for (const c of reg.cities ?? []) {
        const shortId = c.stationCode.replace(/^47/, '');
        const station = NORMAL_STATIONS[shortId];
        if (!station) continue;
        const fullDate = c.fullBloom?.observation ?? c.fullBloom?.forecast ?? null;
        const fullDoy = isoToDoy(fullDate);
        if (fullDoy == null) continue;
        if (fullDate) {
          const y = Number(fullDate.slice(0, 4));
          if (Number.isFinite(y)) year = y;
        }
        const normalDoy = monthDayToDoy(c.fullBloom?.normal, year) ?? station.sakura_mankai;
        const diffDays = normalDoy != null ? fullDoy - normalDoy : null;
        if (diffDays != null) {
          diffSum += diffDays;
          diffCount++;
        }
        cities.push({
          id: shortId,
          stationCode: c.stationCode,
          name: station.name,
          enName: c.cityName,
          lat: station.lat,
          lon: station.lon,
          bloomNormal: c.bloom?.normal ?? null,
          bloomDate: c.bloom?.observation ?? c.bloom?.forecast ?? null,
          fullBloomNormal: c.fullBloom?.normal ?? null,
          fullBloomDate: fullDate,
          fullBloomDoy: fullDoy,
          diffDays,
          status: c.status ?? '',
        });
      }
    }

    if (cities.length === 0) {
      throw new Error('JMC 樱花实况返回为空');
    }

    const data: LiveSakuraSnapshot = {
      source: raw.source ?? 'Japan Meteorological Corporation',
      year,
      cities,
      avgDiffDays: diffCount > 0 ? Math.round(diffSum / diffCount) : 0,
    };
    cachedSakura = { fetchedAt: Date.now(), data };
    return data;
  })();

  inflightSakura = task;
  try {
    return await task;
  } finally {
    if (inflightSakura === task) inflightSakura = null;
  }
}

export async function fetchLiveKoyo(force = false): Promise<LiveKoyoSnapshot> {
  if (!force && cachedKoyo && Date.now() - cachedKoyo.fetchedAt < CACHE_TTL_MS) {
    return cachedKoyo.data;
  }
  if (!force && inflightKoyo) return inflightKoyo;

  const task = (async () => {
    const res = await fetchWithTimeout(`${SEASONS_API_BASE}/koyo/forecast`);
    if (!res.ok) throw new Error(`JMC 红叶实况请求失败 (${res.status})`);
    const raw = (await res.json()) as RawKoyoResponse;

    const cities: LiveKoyoCity[] = [];
    let year = new Date().getFullYear();
    let diffSum = 0;
    let diffCount = 0;

    for (const reg of raw.regions ?? []) {
      for (const c of reg.cities ?? []) {
        const matched = NORMAL_BY_NAME.get(c.name);
        if (!matched) continue;
        const mapleDate = c.maple?.forecast ?? null;
        const mapleDoy = isoToDoy(mapleDate);
        if (mapleDate) {
          const y = Number(mapleDate.slice(0, 4));
          if (Number.isFinite(y)) year = y;
        }
        const mapleDiff = typeof c.maple?.normalDiffDays === 'number' ? c.maple.normalDiffDays : null;
        if (mapleDiff != null) {
          diffSum += mapleDiff;
          diffCount++;
        }
        cities.push({
          id: matched.id,
          code: c.code,
          name: c.name,
          enName: c.nameEn,
          lat: matched.station.lat,
          lon: matched.station.lon,
          mapleDate,
          mapleDoy,
          mapleDiffDays: mapleDiff,
          mapleSpecies: c.maple?.species ?? null,
          ginkgoDate: c.ginkgo?.forecast ?? null,
          ginkgoDiffDays: typeof c.ginkgo?.normalDiffDays === 'number' ? c.ginkgo.normalDiffDays : null,
        });
      }
    }

    if (cities.length === 0) {
      throw new Error('JMC 红叶实况返回为空');
    }

    const lastUpdatedLabel = formatCnMonthDay(raw.lastUpdated) ?? `${year}`;
    const data: LiveKoyoSnapshot = {
      source: raw.source ?? 'Japan Meteorological Corporation',
      year,
      lastUpdatedLabel,
      forecastComment: raw.forecastComment ?? null,
      cities,
      avgDiffDays: diffCount > 0 ? Math.round(diffSum / diffCount) : 0,
    };
    cachedKoyo = { fetchedAt: Date.now(), data };
    return data;
  })();

  inflightKoyo = task;
  try {
    return await task;
  } finally {
    if (inflightKoyo === task) inflightKoyo = null;
  }
}

/** Fetches live sakura data and automatically falls back to 1991-2020 JMA normals on failure. */
export async function fetchLiveSakuraWithFallback(
  force = false
): Promise<LiveSeasonFallbackResult<LiveSakuraSnapshot>> {
  try {
    const snapshot = await fetchLiveSakura(force);
    return { snapshot, usedFallback: false, error: null };
  } catch (err) {
    return {
      snapshot: buildSakuraNormalsFallback(),
      usedFallback: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Fetches live koyo data and automatically falls back to 1991-2020 JMA normals on failure. */
export async function fetchLiveKoyoWithFallback(
  force = false
): Promise<LiveSeasonFallbackResult<LiveKoyoSnapshot>> {
  try {
    const snapshot = await fetchLiveKoyo(force);
    return { snapshot, usedFallback: false, error: null };
  } catch (err) {
    return {
      snapshot: buildKoyoNormalsFallback(),
      usedFallback: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Merges 48 JMC live sakura cities onto normal baseline stations (keeps Okinawa/remote island coverage) */
export function extractLiveSakuraPoints(snapshot: LiveSakuraSnapshot): GridPoint[] {
  const byId = new Map(snapshot.cities.map((c) => [c.id, c.fullBloomDoy]));
  const points: GridPoint[] = [];
  for (const [id, s] of Object.entries(NORMAL_STATIONS)) {
    const value = byId.get(id) ?? s.sakura_mankai;
    if (value != null) points.push({ lon: s.lon, lat: s.lat, value });
  }
  return points;
}

/** Merges 51 JMC live koyo cities onto normal baseline stations */
export function extractLiveKoyoPoints(snapshot: LiveKoyoSnapshot): GridPoint[] {
  const byId = new Map<string, number>();
  for (const c of snapshot.cities) {
    if (c.mapleDoy != null) byId.set(c.id, c.mapleDoy);
  }
  const points: GridPoint[] = [];
  for (const [id, s] of Object.entries(NORMAL_STATIONS)) {
    const value = byId.get(id) ?? s.kaede_koyo;
    if (value != null) points.push({ lon: s.lon, lat: s.lat, value });
  }
  return points;
}

/** Converts live sakura/koyo cities to GeoJSON for subtle clickable pins on seasonal live maps */
export function toSeasonCitiesGeoJSON(
  season: 'spring' | 'autumn',
  sakura: LiveSakuraSnapshot | null,
  koyo: LiveKoyoSnapshot | null
): GeoJSON.FeatureCollection | null {
  if (season === 'spring' && sakura) {
    return {
      type: 'FeatureCollection',
      features: sakura.cities.map((c) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
        properties: {
          id: c.id,
          name: c.name,
          label: `${c.name} ${formatCnMonthDay(c.fullBloomDate) ?? ''}`.trim(),
          season: 'spring',
        },
      })),
    };
  }
  if (season === 'autumn' && koyo) {
    return {
      type: 'FeatureCollection',
      features: koyo.cities
        .filter((c) => c.mapleDate != null)
        .map((c) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
          properties: {
            id: c.id,
            name: c.name,
            label: `${c.name} ${formatCnMonthDay(c.mapleDate) ?? ''}`.trim(),
            season: 'autumn',
          },
        })),
    };
  }
  return null;
}

/** Finds closest JMC seasonal station within maxKm */
export function findNearestSeasonCity<T extends { id: string; lat: number; lon: number }>(
  cities: T[],
  lng: number,
  lat: number,
  maxKm = 120
): T | null {
  return findNearestByCoords(cities, lng, lat, maxKm);
}
