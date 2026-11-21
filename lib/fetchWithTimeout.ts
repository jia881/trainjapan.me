/**
 * Wraps `fetch` with a request timeout signal when `AbortSignal.timeout` is supported,
 * preventing hung third-party meteorological/phenology endpoints from spinning forever.
 */
export function fetchWithTimeout(
  input: string | URL | Request,
  init: RequestInit = {},
  timeoutMs = 12_000,
): Promise<Response> {
  if (
    init.signal ||
    typeof AbortSignal === 'undefined' ||
    typeof AbortSignal.timeout !== 'function'
  ) {
    return fetch(input, init);
  }
  return fetch(input, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}
