"use client";

import { useSyncExternalStore } from 'react';
import { FARE_LEG_BY_ID } from '@/data/fare_legs';
import { parsePlainDate } from '@/lib/plainDate';

/** One ride in the trip: a known leg from FARE_LEGS, or a custom/pathfinder leg */
export interface TripLeg {
  uid: string;
  day: number;
  legId?: string;
  /** Custom legs only */
  label?: string;
  /** User-entered fare; overrides the reference fare of a known leg */
  fare?: number;
  /** Optional map route IDs highlighted for custom/pathfinder legs */
  routeIds?: string[];
}

export interface TripState {
  days: number;
  adults: number;
  children: number;
  /** Optional departure calendar date (ISO YYYY-MM-DD, location-agnostic) */
  startDate?: string;
  legs: TripLeg[];
  savedRoutes: string[];
  savedAttractions: string[];
  /** Personal Eki-Stamp check-ins persisted locally (never overwritten by share links) */
  riddenRoutes: string[];
  visitedAttractions: string[];
}

export const MAX_DAYS = 30;
const MAX_LEGS = 120;
const MAX_SAVED_IDS = 300;
const MAX_SHARE_CODE_LEN = 16_384;
const STORAGE_KEY = 'japan-map:trip:v1';

const EMPTY: TripState = {
  days: 7,
  adults: 1,
  children: 0,
  legs: [],
  savedRoutes: [],
  savedAttractions: [],
  riddenRoutes: [],
  visitedAttractions: [],
};

let state: TripState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function clampInt(n: unknown, min: number, max: number, fallback: number) {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

/** Drops anything malformed (old versions, hand-edited storage, bad share links) */
function sanitize(raw: Partial<TripState> | null | undefined): TripState {
  if (!raw || typeof raw !== 'object') return EMPTY;
  const days = clampInt(raw.days, 1, MAX_DAYS, EMPTY.days);
  const legs = (Array.isArray(raw.legs) ? raw.legs.slice(0, MAX_LEGS) : [])
    .filter((l): l is TripLeg => !!l && (typeof l.legId === 'string' ? !!FARE_LEG_BY_ID[l.legId] : typeof l.label === 'string'))
    .map((l) => ({
      uid: typeof l.uid === 'string' ? l.uid : newUid(),
      day: clampInt(l.day, 1, days, 1),
      ...(l.legId ? { legId: l.legId } : { label: String(l.label).slice(0, 40) }),
      ...(l.fare != null && Number.isFinite(Number(l.fare)) ? { fare: clampInt(l.fare, 0, 1_000_000, 0) } : {}),
      ...(Array.isArray(l.routeIds)
        ? { routeIds: l.routeIds.filter((r): r is string => typeof r === 'string' && r.length > 0).slice(0, 6) }
        : {}),
    }));
  const strings = (a: unknown) =>
    Array.from(new Set(Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : [])).slice(0, MAX_SAVED_IDS);
  const startDate = typeof raw.startDate === 'string' && parsePlainDate(raw.startDate) ? raw.startDate : undefined;
  let adults = clampInt(raw.adults, 0, 9, 1);
  const children = clampInt(raw.children, 0, 9, 0);
  if (adults + children === 0) adults = 1;
  return {
    days,
    adults,
    children,
    ...(startDate ? { startDate } : {}),
    legs,
    savedRoutes: strings(raw.savedRoutes),
    savedAttractions: strings(raw.savedAttractions),
    riddenRoutes: strings(raw.riddenRoutes),
    visitedAttractions: strings(raw.visitedAttractions),
  };
}

function ensureLoaded() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = sanitize(JSON.parse(raw));
  } catch {
    // storage blocked or corrupt: start empty
  }
}

function setState(update: (s: TripState) => TripState) {
  ensureLoaded();
  state = update(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked: keep the in-memory trip
  }
  listeners.forEach((l) => l());
}

const onGlobalStorage = (e: StorageEvent) => {
  if (e.key !== STORAGE_KEY) return;
  try {
    state = sanitize(e.newValue ? JSON.parse(e.newValue) : null);
  } catch {
    return;
  }
  listeners.forEach((l) => l());
};

function subscribe(listener: () => void) {
  if (listeners.size === 0 && typeof window !== 'undefined') {
    window.addEventListener('storage', onGlobalStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('storage', onGlobalStorage);
    }
  };
}

function getSnapshot() {
  ensureLoaded();
  return state;
}

export function useTrip(): TripState {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

function newUid() {
  return Math.random().toString(36).slice(2, 10);
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export const tripActions = {
  toggleSavedRoute: (id: string) => setState((s) => ({ ...s, savedRoutes: toggle(s.savedRoutes, id) })),
  toggleSavedAttraction: (id: string) => setState((s) => ({ ...s, savedAttractions: toggle(s.savedAttractions, id) })),
  toggleRiddenRoute: (id: string) => setState((s) => ({ ...s, riddenRoutes: toggle(s.riddenRoutes, id) })),
  toggleVisitedAttraction: (id: string) =>
    setState((s) => ({ ...s, visitedAttractions: toggle(s.visitedAttractions, id) })),
  markRoutesRidden: (ids: string[]) =>
    setState((s) => ({ ...s, riddenRoutes: Array.from(new Set([...s.riddenRoutes, ...ids])) })),

  setDays: (days: number) =>
    setState((s) => {
      const d = clampInt(days, 1, MAX_DAYS, s.days);
      // Rides on days that no longer exist move to the new last day
      return { ...s, days: d, legs: s.legs.map((l) => (l.day > d ? { ...l, day: d } : l)) };
    }),
  setTravellers: (adults: number, children: number) =>
    setState((s) => {
      let a = clampInt(adults, 0, 9, s.adults);
      const c = clampInt(children, 0, 9, s.children);
      if (a + c === 0) a = 1;
      return { ...s, adults: a, children: c };
    }),
  setStartDate: (startDate?: string) =>
    setState((s) => {
      const valid = startDate && parsePlainDate(startDate) ? startDate : undefined;
      if (!valid) {
        const rest = { ...s };
        delete rest.startDate;
        return rest;
      }
      return { ...s, startDate: valid };
    }),

  addLeg: (leg: Omit<TripLeg, 'uid'>) =>
    setState((s) => sanitize({ ...s, legs: [...s.legs, { ...leg, uid: newUid() }] })),
  addLegs: (legs: Omit<TripLeg, 'uid'>[]) =>
    setState((s) => sanitize({ ...s, legs: [...s.legs, ...legs.map((l) => ({ ...l, uid: newUid() }))] })),
  updateLeg: (uid: string, patch: Partial<Omit<TripLeg, 'uid'>>) =>
    setState((s) => sanitize({ ...s, legs: s.legs.map((l) => (l.uid === uid ? { ...l, ...patch } : l)) })),
  moveLeg: (uid: string, delta: -1 | 1) =>
    setState((s) => {
      const target = s.legs.find((l) => l.uid === uid);
      if (!target) return s;
      const sameDay = s.legs.filter((l) => l.day === target.day);
      const pos = sameDay.findIndex((l) => l.uid === uid);
      const swapPos = pos + delta;
      if (pos < 0 || swapPos < 0 || swapPos >= sameDay.length) return s;
      const a = sameDay[pos];
      const b = sameDay[swapPos];
      const nextLegs = s.legs.map((l) => (l.uid === a.uid ? b : l.uid === b.uid ? a : l));
      return { ...s, legs: nextLegs };
    }),
  setLegDay: (uid: string, day: number) =>
    setState((s) => {
      const d = clampInt(day, 1, s.days, 1);
      return { ...s, legs: s.legs.map((l) => (l.uid === uid ? { ...l, day: d } : l)) };
    }),
  removeLeg: (uid: string) => setState((s) => ({ ...s, legs: s.legs.filter((l) => l.uid !== uid) })),
  clearLegs: () => setState((s) => ({ ...s, legs: [] })),

  /** Replaces the itinerary (not the saved/stamped progress) with a shared one */
  importItinerary: (shared: SharedItinerary) =>
    setState((s) => {
      const next = sanitize({ ...s, ...shared, legs: shared.legs.map((l) => ({ ...l, uid: newUid() })) });
      return {
        ...next,
        savedRoutes: s.savedRoutes,
        savedAttractions: s.savedAttractions,
        riddenRoutes: s.riddenRoutes,
        visitedAttractions: s.visitedAttractions,
      };
    }),
};

export function legFare(leg: TripLeg): number {
  if (leg.fare != null) return leg.fare;
  return leg.legId ? FARE_LEG_BY_ID[leg.legId]?.fare ?? 0 : 0;
}

export function legTitle(leg: TripLeg): string {
  const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
  return known ? `${known.from} → ${known.to}` : leg.label ?? '';
}

// ---- Share links: #trip=<base64url JSON> ----

export type SharedItinerary = Pick<TripState, 'days' | 'adults' | 'children' | 'startDate'> & {
  legs: Omit<TripLeg, 'uid'>[];
};

type Packed = { d: number; a: number; c: number; s?: string; l: [string, number, (number | null)?, string[]?][] };

export function encodeItinerary(s: TripState): string {
  const packed: Packed = {
    d: s.days,
    a: s.adults,
    c: s.children,
    ...(s.startDate ? { s: s.startDate } : {}),
    // Known legs by id, custom ones prefixed with "~"
    l: s.legs.map((l) => {
      const key = l.legId ?? `~${l.label ?? ''}`;
      if (l.routeIds && l.routeIds.length > 0) {
        return [key, l.day, l.fare ?? null, l.routeIds.slice(0, 6)];
      }
      return l.fare != null ? [key, l.day, l.fare] : [key, l.day];
    }),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(packed));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeItinerary(code: string): SharedItinerary | null {
  if (!code || code.length > MAX_SHARE_CODE_LEN) return null;
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const packed = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as Packed;
    if (!Array.isArray(packed.l)) return null;
    const validStart = typeof packed.s === 'string' && parsePlainDate(packed.s) ? packed.s : undefined;
    return {
      days: packed.d,
      adults: packed.a,
      children: packed.c,
      ...(validStart ? { startDate: validStart } : {}),
      legs: packed.l.slice(0, MAX_LEGS).map(([key, day, fare, routeIds]) => ({
        day,
        ...(String(key).startsWith('~') ? { label: String(key).slice(1) } : { legId: String(key) }),
        ...(fare != null ? { fare } : {}),
        ...(Array.isArray(routeIds) ? { routeIds } : {}),
      })),
    };
  } catch {
    return null;
  }
}
