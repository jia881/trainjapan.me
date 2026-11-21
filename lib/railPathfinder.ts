import rawDetails from '@/data/route_details.json';
import { VERIFIED_RAIL_EDGES } from '@/data/chronotrains';
import { FARE_LEGS, type FareLeg } from '@/data/fare_legs';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { STATION_BY_ID, STATION_BY_NAME, type RailStation } from '@/lib/stationsData';
import { SHINKANSEN_IDS } from '@/lib/routeStyle';

export interface RailPathLeg {
  fromStation: RailStation;
  toStation: RailStation;
  routeId: string | null;
  trainName: string;
  minutes: number;
  estimatedFare: number;
  fareLegId?: string;
  fareLeg?: FareLeg;
  viaStops: string[];
}

export interface RailPathResult {
  from: RailStation;
  to: RailStation;
  legs: RailPathLeg[];
  totalMinutes: number;
  totalFare: number;
  transfers: number;
  routeIds: string[];
  stationIds: string[];
}

interface RawRouteDetailEntry {
  name?: string;
  stops?: string[];
}

interface MultigraphEdge {
  to: string;
  minutes: number;
  routeId: string;
}

const CRUISE_EXCLUDE = new Set(['shiki-shima', 'seven-stars', 'twilight-mizukaze']);
const SHINKANSEN_SET = new Set(SHINKANSEN_IDS);
const TRANSFER_PENALTY_MIN = 14;
const LOCAL_BRIDGE_MAX_KM = 75;

function approxKm(a: RailStation, b: RailStation): number {
  const rad = Math.PI / 180;
  const kx = Math.cos(((a.lat + b.lat) * 0.5) * rad) * 111.32;
  const ky = 111.32;
  return Math.hypot((b.lng - a.lng) * kx, (b.lat - a.lat) * ky);
}

function shortRouteTitle(routeId: string | null): string {
  if (!routeId) return 'JR 在来线 / 快速';
  const t = ROUTE_TRANSLATIONS[routeId]?.zh;
  if (!t) return routeId;
  return t.replace(/\s*[(（][^()（）]*[)）]\s*$/, '');
}

let cachedGraph: Map<string, MultigraphEdge[]> | null = null;
let cachedPairEdgeMin: Map<string, number> | null = null;

function buildPathfinderGraph() {
  if (cachedGraph && cachedPairEdgeMin) {
    return { graph: cachedGraph, pairEdgeMin: cachedPairEdgeMin };
  }

  const pairEdgeMin = new Map<string, number>();
  for (const [a, b, min] of VERIFIED_RAIL_EDGES) {
    const k1 = `${a}|${b}`;
    const k2 = `${b}|${a}`;
    const prev = pairEdgeMin.get(k1);
    if (prev === undefined || min < prev) {
      pairEdgeMin.set(k1, min);
      pairEdgeMin.set(k2, min);
    }
  }

  const graph = new Map<string, MultigraphEdge[]>();
  const addBi = (u: string, v: string, minutes: number, routeId: string) => {
    if (u === v || !STATION_BY_ID[u] || !STATION_BY_ID[v]) return;
    if (!graph.has(u)) graph.set(u, []);
    if (!graph.has(v)) graph.set(v, []);
    graph.get(u)!.push({ to: v, minutes, routeId });
    graph.get(v)!.push({ to: u, minutes, routeId });
  };

  // 1. Add stop-to-stop spans for every operational route in route_details.json
  const details = rawDetails as Record<string, RawRouteDetailEntry>;
  for (const [routeId, entry] of Object.entries(details)) {
    if (CRUISE_EXCLUDE.has(routeId) || !Array.isArray(entry.stops)) continue;
    const stopStations = entry.stops
      .map((s) => STATION_BY_NAME[s])
      .filter((st): st is RailStation => !!st);

    const speedKmPerH = SHINKANSEN_SET.has(routeId)
      ? 215
      : routeId === 'yamanote' || routeId === 'minatomirai' || routeId === 'yurikamome' || routeId === 'yui-rail' || routeId === 'enoden'
        ? 34
        : 76;

    for (let i = 0; i < stopStations.length - 1; i++) {
      const a = stopStations[i];
      const b = stopStations[i + 1];
      const km = approxKm(a, b);
      if (km > 320 && !SHINKANSEN_SET.has(routeId)) continue;
      const verified = pairEdgeMin.get(`${a.id}|${b.id}`);
      const est = verified ?? Math.max(4, Math.round((km / speedKmPerH) * 60) + 2);
      addBi(a.id, b.id, est, routeId);
    }
  }

  // 2. Add short JR/metro transfer bridges from VERIFIED_RAIL_EDGES so nearby hubs never fail to join
  for (const [aId, bId, min] of VERIFIED_RAIL_EDGES) {
    const a = STATION_BY_ID[aId];
    const b = STATION_BY_ID[bId];
    if (!a || !b) continue;
    const km = approxKm(a, b);
    if (km > LOCAL_BRIDGE_MAX_KM) continue;
    // Also tag shared shinkansen shortcuts accurately when both share one shinkansen route
    const sharedRoute = a.routes.find((r) => b.routes.includes(r) && !CRUISE_EXCLUDE.has(r));
    addBi(aId, bId, min, sharedRoute ?? '__local__');
  }

  cachedGraph = graph;
  cachedPairEdgeMin = pairEdgeMin;
  return { graph, pairEdgeMin };
}

function matchFareLeg(fromName: string, toName: string, routeId: string | null): FareLeg | undefined {
  const candidates = FARE_LEGS.filter(
    (l) =>
      (l.from === fromName && l.to === toName) ||
      (l.from === toName && l.to === fromName)
  );
  if (candidates.length === 0) return undefined;
  if (routeId) {
    const exact = candidates.find((c) => c.routeIds.includes(routeId));
    if (exact) return exact;
  }
  return candidates[0];
}

function estimateSegmentFare(from: RailStation, to: RailStation, routeId: string | null): number {
  const km = approxKm(from, to);
  const trackKm = Math.max(2, km * 1.18);
  if (routeId && SHINKANSEN_SET.has(routeId)) {
    return Math.round(Math.max(1800, trackKm * 29 + 1400) / 10) * 10;
  }
  if (!routeId || routeId === '__local__' || routeId === 'yamanote' || routeId === 'minatomirai' || routeId === 'enoden') {
    return Math.round(Math.max(180, trackKm * 18) / 10) * 10;
  }
  return Math.round(Math.max(950, trackKm * 25 + 850) / 10) * 10;
}

/**
 * Finds the fastest low-transfer rail journey between two station IDs across
 * the 327-station MLIT network.
 */
export function findRailPath(fromStationId: string, toStationId: string): RailPathResult | null {
  if (!fromStationId || !toStationId || fromStationId === toStationId) return null;
  const fromSt = STATION_BY_ID[fromStationId];
  const toSt = STATION_BY_ID[toStationId];
  if (!fromSt || !toSt) return null;

  const { graph, pairEdgeMin } = buildPathfinderGraph();

  // State-space Dijkstra keyed by `${stationId}|${lastRouteId}` to enforce real transfer penalty
  type StateNode = {
    key: string;
    stationId: string;
    routeId: string;
    cost: number;
    rawMinutes: number;
    prevKey: string | null;
  };

  const nodes = new Map<string, StateNode>();
  const visited = new Set<string>();
  const startKey = `${fromStationId}|`;
  nodes.set(startKey, {
    key: startKey,
    stationId: fromStationId,
    routeId: '',
    cost: 0,
    rawMinutes: 0,
    prevKey: null,
  });

  let bestTarget: StateNode | null = null;

  while (true) {
    let cur: StateNode | null = null;
    for (const [k, node] of nodes) {
      if (!visited.has(k) && (!cur || node.cost < cur.cost)) {
        cur = node;
      }
    }
    if (!cur) break;
    if (bestTarget && cur.cost >= bestTarget.cost) break;

    visited.add(cur.key);
    if (cur.stationId === toStationId) {
      if (!bestTarget || cur.cost < bestTarget.cost) bestTarget = cur;
      continue;
    }

    const edges = graph.get(cur.stationId);
    if (!edges) continue;

    for (const edge of edges) {
      const nextKey = `${edge.to}|${edge.routeId}`;
      if (visited.has(nextKey)) continue;
      const isTransfer = cur.routeId !== '' && cur.routeId !== edge.routeId;
      const nextCost = cur.cost + edge.minutes + (isTransfer ? TRANSFER_PENALTY_MIN : 0);
      const nextRaw = cur.rawMinutes + edge.minutes;
      const prev = nodes.get(nextKey);
      if (!prev || nextCost < prev.cost) {
        nodes.set(nextKey, {
          key: nextKey,
          stationId: edge.to,
          routeId: edge.routeId,
          cost: nextCost,
          rawMinutes: nextRaw,
          prevKey: cur.key,
        });
      }
    }
  }

  if (!bestTarget) return null;

  // Reconstruct hop list
  const chain: { fromId: string; toId: string; routeId: string; minutes: number }[] = [];
  let walk: StateNode | null = bestTarget;
  while (walk && walk.prevKey) {
    const prev = nodes.get(walk.prevKey);
    if (!prev) break;
    chain.push({
      fromId: prev.stationId,
      toId: walk.stationId,
      routeId: walk.routeId,
      minutes: walk.rawMinutes - prev.rawMinutes,
    });
    walk = prev;
  }
  chain.reverse();
  if (chain.length === 0) return null;

  // Coalesce consecutive hops with the same routeId into clean ride legs
  const legs: RailPathLeg[] = [];
  let i = 0;
  while (i < chain.length) {
    const first = chain[i];
    let j = i;
    let segMin = first.minutes;
    const viaStops: string[] = [STATION_BY_ID[first.fromId].name, STATION_BY_ID[first.toId].name];
    while (j + 1 < chain.length && chain[j + 1].routeId === first.routeId) {
      j++;
      segMin += chain[j].minutes;
      viaStops.push(STATION_BY_ID[chain[j].toId].name);
    }

    const segFrom = STATION_BY_ID[first.fromId];
    const segTo = STATION_BY_ID[chain[j].toId];
    const canonicalRouteId = first.routeId === '__local__' ? null : first.routeId;

    // Prefer exact verified multi-stop direct runtime when present (e.g. Tokyo -> Sendai = 90m)
    const directMin = pairEdgeMin.get(`${segFrom.id}|${segTo.id}`);
    const effectiveMin = directMin ?? segMin;

    const matchedFare = matchFareLeg(segFrom.name, segTo.name, canonicalRouteId);
    const estimatedFare = matchedFare?.fare ?? estimateSegmentFare(segFrom, segTo, canonicalRouteId);

    legs.push({
      fromStation: segFrom,
      toStation: segTo,
      routeId: canonicalRouteId,
      trainName: matchedFare?.train ?? shortRouteTitle(canonicalRouteId),
      minutes: effectiveMin,
      estimatedFare,
      fareLegId: matchedFare?.id,
      fareLeg: matchedFare,
      viaStops,
    });

    i = j + 1;
  }

  const transfers = Math.max(0, legs.length - 1);
  const legTimeSum = legs.reduce((s, l) => s + l.minutes, 0);
  const totalMinutes = legTimeSum + transfers * TRANSFER_PENALTY_MIN;
  const totalFare = legs.reduce((s, l) => s + l.estimatedFare, 0);

  const routeSet = new Set<string>();
  const stationSet = new Set<string>();
  for (const l of legs) {
    if (l.routeId) routeSet.add(l.routeId);
    stationSet.add(l.fromStation.id);
    stationSet.add(l.toStation.id);
  }

  return {
    from: fromSt,
    to: toSt,
    legs,
    totalMinutes,
    totalFare,
    transfers,
    routeIds: Array.from(routeSet),
    stationIds: Array.from(stationSet),
  };
}
