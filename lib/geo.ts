const KM_PER_DEG_LAT = 111.32;
const RAD = Math.PI / 180;

/** Squared approximate Euclidean distance in km² between two [lng, lat] points. */
export function approxDistSq(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const kx = Math.cos(((lat1 + lat2) * 0.5) * RAD) * KM_PER_DEG_LAT;
  const dx = (lng2 - lng1) * kx;
  const dy = (lat2 - lat1) * KM_PER_DEG_LAT;
  return dx * dx + dy * dy;
}

/** Approximate geodesic distance in km between two [lng, lat] points. */
export function approxKm(lng1: number, lat1: number, lng2: number, lat2: number): number {
  return Math.sqrt(approxDistSq(lng1, lat1, lng2, lat2));
}

/** Finds the closest item with `{ lat, lon }` within `maxKm` of `(lng, lat)`. */
export function findNearestByCoords<T extends { lat: number; lon: number }>(
  items: readonly T[],
  lng: number,
  lat: number,
  maxKm: number
): T | null {
  const kx = Math.cos(lat * RAD) * 111;
  let best: T | null = null;
  let bestD2 = maxKm * maxKm;
  for (const item of items) {
    const dx = (item.lon - lng) * kx;
    const dy = (item.lat - lat) * 111;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = item;
    }
  }
  return best;
}
