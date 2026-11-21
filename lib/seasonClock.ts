import { useSyncExternalStore } from 'react';

/**
 * Day of year driving the season layer (fractional during playback). Kept outside React
 * state so playback and slider drags repaint the map canvas directly instead of
 * re-rendering the page; only the timeline readout subscribes.
 */
let doy = 60;
const listeners = new Set<() => void>();

export const seasonClock = {
  get: () => doy,
  set(next: number) {
    if (next === doy) return;
    doy = next;
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};

export function useSeasonDoy() {
  return useSyncExternalStore(seasonClock.subscribe, seasonClock.get, seasonClock.get);
}
