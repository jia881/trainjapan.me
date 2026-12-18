import { useSyncExternalStore } from 'react';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

type NavigatorWithConnection = Navigator & {
  connection?: NetworkInformationLike;
};

const COMPACT_MEDIA_QUERY = '(max-width: 639px)';
const getServerSnapshot = () => false;

function getNetworkConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as NavigatorWithConnection).connection;
}

/**
 * Returns true when the browser reports Save-Data mode or a 2G/slow-2G connection.
 * Safe to call during SSR (returns false when `navigator.connection` is unavailable).
 */
export function isConstrainedNetwork(): boolean {
  const conn = getNetworkConnection();
  if (!conn) return false;
  return (
    conn.saveData === true ||
    conn.effectiveType === '2g' ||
    conn.effectiveType === 'slow-2g'
  );
}

function subscribeConstrainedNetwork(onStoreChange: () => void): () => void {
  const conn = getNetworkConnection();
  if (!conn?.addEventListener) return () => {};
  conn.addEventListener('change', onStoreChange);
  return () => conn.removeEventListener?.('change', onStoreChange);
}

/**
 * Reactive hook subscribing to `navigator.connection` changes for constrained-network detection.
 */
export function useIsConstrainedNetwork(): boolean {
  return useSyncExternalStore(
    subscribeConstrainedNetwork,
    isConstrainedNetwork,
    getServerSnapshot
  );
}

/**
 * Returns true on compact mobile viewports (`max-width: 639px`).
 * Safe to call during SSR (returns false when `window.matchMedia` is unavailable).
 */
export function isCompactViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(COMPACT_MEDIA_QUERY).matches;
}
