export const SPLASH_SEEN_KEY = 'japan-map:splash-seen:v1';

export const DEEP_LINK_PARAMS = [
  'route',
  'station',
  'poi',
  'pass',
  'from',
  'to',
] as const;

const TRIP_HASH_RE = /^#tripz?=/;

export function shouldSkipSplash(
  search: string,
  hash: string,
  hasSeenSplash: boolean,
  isReload = false
): boolean {
  const params = new URLSearchParams(search);
  for (const key of DEEP_LINK_PARAMS) {
    const val = params.get(key);
    if (val && val.trim() !== '') {
      return true;
    }
  }
  if (TRIP_HASH_RE.test(hash)) {
    return true;
  }
  if (params.get('splash')?.trim()) {
    return false;
  }
  if (isReload) {
    return false;
  }
  return hasSeenSplash;
}
