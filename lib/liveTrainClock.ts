import { useSyncExternalStore } from 'react';

/**
 * Simulated JST minute-of-day driving the live trains layer. Kept outside React page
 * state so 250ms simulation ticks only re-render the live train overlay and clock UI.
 */
let minuteOfDay = 10 * 60;
const listeners = new Set<() => void>();

export const liveTrainClock = {
  get: () => minuteOfDay,
  set(next: number) {
    if (next === minuteOfDay) return;
    minuteOfDay = next;
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};

export function useLiveTrainMinute() {
  return useSyncExternalStore(liveTrainClock.subscribe, liveTrainClock.get, liveTrainClock.get);
}
