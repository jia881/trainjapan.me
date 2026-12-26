import { getRouteKey, type RouteCollection, type RouteFeature } from '@/hooks/useMapState';
import { SHINKANSEN_IDS } from '@/lib/routeStyle';
import { BINARY_DECODER_WORKER_SOURCE, decodeRoutesBinary } from '@/lib/routesBinary';

let pending: Promise<RouteCollection> | null = null;
let fullCache: RouteCollection | null = null;
let lowPending: Promise<RouteCollection> | null = null;
const SHINKANSEN_SET = new Set(SHINKANSEN_IDS);

function parseJsonInWorker<T>(rawText: string): Promise<T> {
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return Promise.resolve(JSON.parse(rawText) as T);
  }
  return new Promise<T>((resolve, reject) => {
    const workerCode = 'self.onmessage=function(e){try{self.postMessage({ok:true,data:JSON.parse(e.data)})}catch(err){self.postMessage({ok:false,err:String(err)})}};';
    let workerUrl = '';
    let worker: Worker | null = null;
    try {
      workerUrl = URL.createObjectURL(new Blob([workerCode], { type: 'application/javascript' }));
      worker = new Worker(workerUrl);
      const cleanup = () => {
        worker?.terminate();
        if (workerUrl) URL.revokeObjectURL(workerUrl);
      };
      worker.onmessage = (evt: MessageEvent<{ ok: boolean; data?: T; err?: string }>) => {
        cleanup();
        if (evt.data.ok) resolve(evt.data.data as T);
        else reject(new Error(evt.data.err || 'JSON worker parse failed'));
      };
      worker.onerror = () => {
        cleanup();
        try {
          resolve(JSON.parse(rawText) as T);
        } catch (err) {
          reject(err);
        }
      };
      worker.postMessage(rawText);
    } catch {
      worker?.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      try {
        resolve(JSON.parse(rawText) as T);
      } catch (err) {
        reject(err);
      }
    }
  });
}

function decodeBinaryInWorker(buffer: ArrayBuffer): Promise<RouteCollection> {
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return Promise.resolve(decodeRoutesBinary(buffer));
  }
  return new Promise<RouteCollection>((resolve, reject) => {
    let workerUrl = '';
    let worker: Worker | null = null;
    try {
      workerUrl = URL.createObjectURL(
        new Blob([BINARY_DECODER_WORKER_SOURCE], { type: 'application/javascript' })
      );
      worker = new Worker(workerUrl);
      const cleanup = () => {
        worker?.terminate();
        if (workerUrl) URL.revokeObjectURL(workerUrl);
      };
      worker.onmessage = (evt: MessageEvent<{ ok: boolean; data?: RouteCollection; err?: string }>) => {
        cleanup();
        if (evt.data.ok && evt.data.data) resolve(evt.data.data);
        else reject(new Error(evt.data.err || 'Binary worker decode failed'));
      };
      worker.onerror = () => {
        cleanup();
        reject(new Error('Binary worker error'));
      };
      worker.postMessage(buffer, [buffer]);
    } catch {
      worker?.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      try {
        resolve(decodeRoutesBinary(buffer));
      } catch (err) {
        reject(err);
      }
    }
  });
}

function loadRoutesJsonFallback(): Promise<RouteCollection> {
  return fetch('/routes.json')
    .then((r) => {
      if (!r.ok) throw new Error(`routes.json: ${r.status}`);
      return r.text();
    })
    .then((text) => parseJsonInWorker<RouteCollection>(text));
}

/**
 * Fetches full-resolution routes once — prefers compact binary /routes.bin (~80% smaller
 * than JSON, decoded off the main thread in a Web Worker) and falls back to /routes.json.
 */
export function loadRoutes(): Promise<RouteCollection> {
  if (!pending) {
    pending = fetch('/routes.bin')
      .then((r) => {
        if (!r.ok) throw new Error(`routes.bin: ${r.status}`);
        return r.arrayBuffer();
      })
      .then((buf) => decodeBinaryInWorker(buf))
      .catch(() => loadRoutesJsonFallback())
      .then((data) => {
        fullCache = data;
        return data;
      })
      .catch((err) => {
        pending = null;
        throw err;
      });
  }
  return pending;
}

/**
 * Fetches lightweight simplified /routes.low.json (<280 KB) for instant zoom-5
 * first paint; automatically reuses full-resolution data if already cached.
 */
export function loadLowResRoutes(): Promise<RouteCollection> {
  if (fullCache) return Promise.resolve(fullCache);
  if (!lowPending) {
    lowPending = fetch('/routes.low.json')
      .then((r) => {
        if (!r.ok) throw new Error(`routes.low.json: ${r.status}`);
        return r.json() as Promise<RouteCollection>;
      })
      .catch(() => {
        lowPending = null;
        return loadRoutes();
      });
  }
  return lowPending;
}

function forEachCoordinate(
  coords: unknown,
  visit: (lng: number, lat: number) => void
) {
  if (!Array.isArray(coords) || coords.length === 0) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    visit(coords[0], coords[1]);
    return;
  }
  for (const item of coords) {
    forEachCoordinate(item, visit);
  }
}

/** Computes [[minLng, minLat], [maxLng, maxLat]] bounding box across one or more route features. */
export function getRouteBounds(
  features: RouteFeature[]
): [[number, number], [number, number]] | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (const f of features) {
    forEachCoordinate(f.geometry?.coordinates, (lng, lat) => {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    });
  }

  return Number.isFinite(minLng)
    ? [[minLng, minLat], [maxLng, maxLat]]
    : null;
}

/** Minimum squared distance in km^2 from point (px, py) to polyline points. */
function minDistSqToLineString(
  coords: number[][],
  lng: number,
  lat: number,
  kx: number
): number {
  let best = Infinity;
  for (let i = 0; i < coords.length; i++) {
    const ax = (coords[i][0] - lng) * kx;
    const ay = (coords[i][1] - lat) * 111;
    const dVertex = ax * ax + ay * ay;
    if (dVertex < best) best = dVertex;

    if (i + 1 < coords.length) {
      const bx = (coords[i + 1][0] - lng) * kx;
      const by = (coords[i + 1][1] - lat) * 111;
      const vx = bx - ax;
      const vy = by - ay;
      const lenSq = vx * vx + vy * vy;
      if (lenSq > 0) {
        const t = Math.max(0, Math.min(1, -(ax * vx + ay * vy) / lenSq));
        const px = ax + t * vx;
        const py = ay + t * vy;
        const dSeg = px * px + py * py;
        if (dSeg < best) best = dSeg;
      }
    }
  }
  return best;
}

export interface NearbyRouteHit {
  id: string;
  color: string;
  distanceKm: number;
  isShinkansen: boolean;
}

/** Finds nearest railway lines within `maxKm` of `(lng, lat)`, deduplicated by parent route key. */
export function findNearbyRoutes(
  features: RouteFeature[],
  lng: number,
  lat: number,
  maxKm = 40,
  limit = 5
): NearbyRouteHit[] {
  const kx = Math.cos((lat * Math.PI) / 180) * 111;
  const maxD2 = maxKm * maxKm;
  const byId = new Map<string, NearbyRouteHit>();

  for (const f of features) {
    const geom = f.geometry as { type?: string; coordinates?: unknown } | undefined;
    if (!geom?.coordinates) continue;

    let d2 = Infinity;
    if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
      d2 = minDistSqToLineString(geom.coordinates as number[][], lng, lat, kx);
    } else if (geom.type === 'MultiLineString' && Array.isArray(geom.coordinates)) {
      for (const ring of geom.coordinates as number[][][]) {
        const rd2 = minDistSqToLineString(ring, lng, lat, kx);
        if (rd2 < d2) d2 = rd2;
      }
    }

    if (d2 > maxD2) continue;

    const id = getRouteKey(f.properties);
    const distanceKm = Math.round(Math.sqrt(d2) * 10) / 10;
    const prev = byId.get(id);
    if (!prev || distanceKm < prev.distanceKm) {
      byId.set(id, {
        id,
        color: typeof f.properties?.color === 'string' ? f.properties.color : '#5c5852',
        distanceKm,
        isShinkansen: SHINKANSEN_SET.has(id),
      });
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}
