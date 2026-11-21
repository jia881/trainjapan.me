import rawStations from '@/data/rail_stations.json';
import { FARE_LEGS, type FareLeg } from '@/data/fare_legs';
import type { StationReachability } from '@/data/chronotrains';

export type StationTier = 'hub' | 'major' | 'local';

export interface RailStation {
  id: string;
  name: string;
  ja: string;
  lng: number;
  lat: number;
  tier: StationTier;
  routes: string[];
  isShinkansen: boolean;
  aliases?: string[];
  boundaryNote?: string;
  boundaryPassIds?: string[];
}

interface RawStationsFile {
  source: string;
  generatedAt: string;
  count: number;
  stations: RailStation[];
}

const parsed = rawStations as RawStationsFile;

export const RAIL_STATIONS: RailStation[] = parsed.stations;

export const STATION_BY_ID: Record<string, RailStation> = {};
export const STATION_BY_NAME: Record<string, RailStation> = {};

for (const st of RAIL_STATIONS) {
  STATION_BY_ID[st.id] = st;
  STATION_BY_NAME[st.name] = st;
  STATION_BY_NAME[st.ja] = st;
  if (st.aliases) {
    for (const alias of st.aliases) {
      STATION_BY_NAME[alias] = st;
    }
  }
}

export function findStationByName(name: string): RailStation | null {
  return STATION_BY_NAME[name] ?? null;
}

export function getStationFareLegs(station: RailStation): FareLeg[] {
  const departures: FareLeg[] = [];
  const arrivals: FareLeg[] = [];
  for (const leg of FARE_LEGS) {
    const fromSt = findStationByName(leg.from);
    const toSt = findStationByName(leg.to);
    if (fromSt?.id === station.id) {
      departures.push(leg);
    } else if (toSt?.id === station.id) {
      arrivals.push(leg);
    }
  }
  return [...departures, ...arrivals];
}

const LEGS_COUNT_BY_STATION_ID = new globalThis.Map<string, number>();
for (const leg of FARE_LEGS) {
  const fromSt = findStationByName(leg.from);
  const toSt = findStationByName(leg.to);
  if (fromSt) {
    LEGS_COUNT_BY_STATION_ID.set(fromSt.id, (LEGS_COUNT_BY_STATION_ID.get(fromSt.id) ?? 0) + 1);
  }
  if (toSt) {
    LEGS_COUNT_BY_STATION_ID.set(toSt.id, (LEGS_COUNT_BY_STATION_ID.get(toSt.id) ?? 0) + 1);
  }
}

function approxKm(lng1: number, lat1: number, lng2: number, lat2: number): number {
  const rad = Math.PI / 180;
  const kx = Math.cos(((lat1 + lat2) * 0.5) * rad) * 111.32;
  const ky = 111.32;
  return Math.hypot((lng2 - lng1) * kx, (lat2 - lat1) * ky);
}

export function findNearestRailStation(
  lng: number,
  lat: number,
  maxKm = 40
): { station: RailStation; distanceKm: number } | null {
  let best: { station: RailStation; distanceKm: number } | null = null;
  for (const st of RAIL_STATIONS) {
    const d = approxKm(lng, lat, st.lng, st.lat);
    if (d <= maxKm && (!best || d < best.distanceKm)) {
      best = { station: st, distanceKm: d };
    }
  }
  return best;
}

/**
 * Finds common fare_legs useful for visiting an attraction, prioritizing legs
 * touching the nearest station or connecting via the closest railway routes.
 */
export function findLegsForAttraction(
  lng: number,
  lat: number,
  nearbyRouteIds: string[],
  limit = 4
): { nearestStation: { station: RailStation; distanceKm: number } | null; legs: FareLeg[] } {
  const nearestStation = findNearestRailStation(lng, lat, 45);
  const routeSet = new Set(nearbyRouteIds);
  const scored: { leg: FareLeg; score: number }[] = [];

  for (const leg of FARE_LEGS) {
    const fromSt = findStationByName(leg.from);
    const toSt = findStationByName(leg.to);
    const touchesNearest =
      !!nearestStation &&
      (fromSt?.id === nearestStation.station.id || toSt?.id === nearestStation.station.id);
    const matchesRoute = leg.routeIds.some((r) => routeSet.has(r));
    if (!touchesNearest && !matchesRoute) continue;

    // Closer endpoint to the attraction breaks ties
    const minEndpointKm = Math.min(
      fromSt ? approxKm(lng, lat, fromSt.lng, fromSt.lat) : 999,
      toSt ? approxKm(lng, lat, toSt.lng, toSt.lat) : 999
    );
    const score = (touchesNearest ? 0 : 100) + minEndpointKm;
    scored.push({ leg, score });
  }

  scored.sort((a, b) => a.score - b.score);
  return {
    nearestStation,
    legs: scored.slice(0, limit).map((x) => x.leg),
  };
}

export interface RailStationsGeoJSONOptions {
  selectedStationId: string | null;
  selectedRouteId: string | null;
  selectedJrPassId: string | null;
  tripEndpointIds?: ReadonlySet<string>;
  hoveredTripEndpointIds?: ReadonlySet<string>;
  visibleRouteIds?: ReadonlySet<string> | null;
  reachabilityMap?: ReadonlyMap<string, StationReachability> | null;
  reachabilityOriginId?: string | null;
  reachabilityMaxMinutes?: number | null;
}

function formatReachMinutes(minutes: number | null): string {
  if (minutes == null || !Number.isFinite(minutes)) return '无直连';
  if (minutes === 0) return '出发';
  if (minutes < 60) return `${minutes}分`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${m}m`;
}

export function toRailStationsGeoJSON(
  opts: RailStationsGeoJSONOptions
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const {
    selectedStationId,
    selectedRouteId,
    selectedJrPassId,
    tripEndpointIds,
    hoveredTripEndpointIds,
    visibleRouteIds,
    reachabilityMap,
    reachabilityOriginId,
    reachabilityMaxMinutes,
  } = opts;

  const filteredStations = visibleRouteIds
    ? RAIL_STATIONS.filter(
        (st) =>
          st.id === selectedStationId ||
          st.id === reachabilityOriginId ||
          reachabilityMap?.get(st.id)?.minutes === 0 ||
          !!tripEndpointIds?.has(st.id) ||
          (!!selectedJrPassId && !!st.boundaryPassIds?.includes(selectedJrPassId)) ||
          st.routes.some((r) => visibleRouteIds.has(r))
      )
    : RAIL_STATIONS;

  return {
    type: 'FeatureCollection',
    features: filteredStations.map((st) => {
      const isSelected = st.id === selectedStationId;
      const isBoundary = !!st.boundaryNote;
      const isBoundaryActive =
        !!selectedJrPassId && !!st.boundaryPassIds?.includes(selectedJrPassId);
      const isOnSelectedRoute = !!selectedRouteId && st.routes.includes(selectedRouteId);
      const isTripEndpoint = !!tripEndpointIds?.has(st.id);
      const isHoveredEndpoint = !!hoveredTripEndpointIds?.has(st.id);
      const isReachOrigin =
        !!reachabilityMap &&
        (st.id === reachabilityOriginId || reachabilityMap.get(st.id)?.minutes === 0);
      const reach = reachabilityMap?.get(st.id);
      const reachMin = reach?.minutes ?? null;
      const reachColor = reach?.bandColor ?? '#9ca3af';
      const reachInBudget = !reachabilityMap
        ? true
        : reachMin !== null &&
          (reachabilityMaxMinutes == null || reachMin <= reachabilityMaxMinutes);

      const isFocus =
        isSelected ||
        isBoundaryActive ||
        isOnSelectedRoute ||
        isTripEndpoint ||
        isHoveredEndpoint ||
        isReachOrigin;

      const labelText =
        isReachOrigin
          ? `◎ ${st.name} · 出发`
          : reachabilityMap && reachInBudget && reachMin !== null
            ? `${st.name} · ${formatReachMinutes(reachMin)}`
            : isBoundaryActive
              ? `${st.name} · 边界`
              : isTripEndpoint
                ? `★ ${st.name}`
                : st.name;

      return {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [st.lng, st.lat],
        },
        properties: {
          id: st.id,
          name: st.name,
          ja: st.ja,
          label: labelText,
          tier: st.tier,
          isShinkansen: st.isShinkansen,
          isBoundary,
          isBoundaryActive,
          isSelected,
          isOnSelectedRoute,
          isTripEndpoint,
          isHoveredEndpoint,
          isReachOrigin,
          reachColor,
          reachInBudget,
          reachLabel: reachabilityMap ? labelText : st.name,
          isFocus,
          routeCount: st.routes.length,
          hasLegs: (LEGS_COUNT_BY_STATION_ID.get(st.id) ?? 0) > 0,
        },
      };
    }),
  };
}
