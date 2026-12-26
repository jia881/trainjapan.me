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

  /** Replaces the itinerary (not the saved list) with a shared one */
  importItinerary: (shared: SharedItinerary) =>
    setState((s) => {
      const next = sanitize({ ...s, ...shared, legs: shared.legs.map((l) => ({ ...l, uid: newUid() })) });
      return {
        ...next,
        savedRoutes: s.savedRoutes,
        savedAttractions: s.savedAttractions,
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

// ---- Share links: #trip=<base64url JSON> and #tripz=<base64url deflate-raw JSON> ----

const MAX_DECOMPRESSED_BYTES = 256 * 1024;
const COMPRESS_THRESHOLD_LEN = 120;

export type SharedItinerary = Pick<TripState, 'days' | 'adults' | 'children' | 'startDate'> & {
  legs: Omit<TripLeg, 'uid'>[];
};

type Packed = { d: number; a: number; c: number; s?: string; l: [string, number, (number | null)?, string[]?][] };

function packItinerary(s: TripState): Packed {
  return {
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
}

function unpackItinerary(packed: Packed): SharedItinerary | null {
  if (!packed || typeof packed !== 'object' || !Array.isArray(packed.l)) return null;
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
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(code: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(code)) {
    throw new Error('Invalid base64url characters');
  }
  const normalized = code.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function compressDeflateRaw(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  let writePromise: Promise<void> | null = null;
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    const copy = new Uint8Array(bytes);
    writePromise = writer.write(copy).then(() => writer.close());
    writePromise.catch(() => undefined);
    const reader = cs.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
    }
    await writePromise;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  } catch {
    if (writePromise) await writePromise.catch(() => undefined);
    return null;
  }
}

async function decompressDeflateRaw(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  let writePromise: Promise<void> | null = null;
  try {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(bytes);
    writePromise = writer.write(copy).then(() => writer.close());
    writePromise.catch(() => undefined);
    const reader = ds.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_DECOMPRESSED_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    await writePromise;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  } catch {
    if (writePromise) await writePromise.catch(() => undefined);
    return null;
  }
}

export function encodeItinerary(s: TripState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(packItinerary(s)));
  return bytesToBase64Url(bytes);
}

export function decodeItinerary(code: string): SharedItinerary | null {
  if (!code || code.length > MAX_SHARE_CODE_LEN) return null;
  try {
    const bytes = base64UrlToBytes(code);
    const packed = JSON.parse(new TextDecoder().decode(bytes)) as Packed;
    return unpackItinerary(packed);
  } catch {
    return null;
  }
}

export async function encodeItineraryCompressed(s: TripState): Promise<string | null> {
  const bytes = new TextEncoder().encode(JSON.stringify(packItinerary(s)));
  const compressed = await compressDeflateRaw(bytes);
  if (!compressed) return null;
  return bytesToBase64Url(compressed);
}

export async function encodeItineraryShareHash(s: TripState): Promise<string> {
  const plain = encodeItinerary(s);
  const plainHash = `#trip=${plain}`;
  if (plain.length < COMPRESS_THRESHOLD_LEN) {
    return plainHash;
  }
  const compressed = await encodeItineraryCompressed(s);
  if (!compressed) return plainHash;
  const zHash = `#tripz=${compressed}`;
  return zHash.length < plainHash.length ? zHash : plainHash;
}

export async function decodeItineraryFromHash(hash: string): Promise<SharedItinerary | null> {
  if (!hash) return null;
  const match = hash.match(/^#?(tripz|trip)=([\w-]+)$/);
  if (!match) return null;
  const [, prefix, code] = match;
  if (!code || code.length > MAX_SHARE_CODE_LEN) return null;
  if (prefix === 'trip') {
    return decodeItinerary(code);
  }
  try {
    const compressedBytes = base64UrlToBytes(code);
    const rawBytes = await decompressDeflateRaw(compressedBytes);
    if (!rawBytes) return null;
    const packed = JSON.parse(new TextDecoder().decode(rawBytes)) as Packed;
    return unpackItinerary(packed);
  } catch {
    return null;
  }
}

