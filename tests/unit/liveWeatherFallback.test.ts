import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  extractLiveKoyoPoints,
  extractLiveSakuraPoints,
  fetchLiveKoyoWithFallback,
  fetchLiveSakuraWithFallback,
  resetLiveSeasonsCache,
} from '@/lib/liveSeasons';
import { fetchAmedasWithFallback, resetAmedasCache } from '@/lib/amedas';

describe('live weather and phenology fallback resilience', () => {
  beforeEach(() => {
    resetLiveSeasonsCache();
    resetAmedasCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('falls back to 1991-2020 normals when sakura request times out or rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('AbortError: timeout')));

    const res = await fetchLiveSakuraWithFallback();
    expect(res.usedFallback).toBe(true);
    expect(res.error).toContain('timeout');
    expect(res.snapshot.isFallback).toBe(true);
    expect(res.snapshot.avgDiffDays).toBe(0);
    expect(res.snapshot.cities.length).toBeGreaterThan(40);
    expect(extractLiveSakuraPoints(res.snapshot).length).toBeGreaterThan(40);
  });

  it('falls back to normals on sakura HTTP 503 and empty regions payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Service Unavailable', { status: 503 }))
    );
    const errRes = await fetchLiveSakuraWithFallback(true);
    expect(errRes.usedFallback).toBe(true);
    expect(errRes.snapshot.isFallback).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ regions: [] }), { status: 200 }))
    );
    const emptyRes = await fetchLiveSakuraWithFallback(true);
    expect(emptyRes.usedFallback).toBe(true);
    expect(emptyRes.snapshot.isFallback).toBe(true);
  });

  it('recovers from sakura fallback when forced retry succeeds', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const fb = await fetchLiveSakuraWithFallback();
    expect(fb.usedFallback).toBe(true);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            source: 'Mock JMC',
            regions: [
              {
                cities: [
                  {
                    stationCode: '47662',
                    cityName: 'Tokyo',
                    bloom: { normal: '3/24', forecast: '2026-03-21' },
                    fullBloom: { normal: '3/31', forecast: '2026-03-28' },
                    status: 'forecast',
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        )
      )
    );
    const recovered = await fetchLiveSakuraWithFallback(true);
    expect(recovered.usedFallback).toBe(false);
    expect(recovered.error).toBeNull();
    expect(recovered.snapshot.isFallback).toBeUndefined();
    expect(recovered.snapshot.cities).toHaveLength(1);
    expect(recovered.snapshot.cities[0].diffDays).toBe(-3);
  });

  it('falls back to 1991-2020 normals when koyo API fails with HTTP 500 or timeout', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Internal Error', { status: 500 }))
    );

    const res = await fetchLiveKoyoWithFallback();
    expect(res.usedFallback).toBe(true);
    expect(res.error).toContain('500');
    expect(res.snapshot.isFallback).toBe(true);
    expect(res.snapshot.cities.length).toBeGreaterThan(30);
    expect(extractLiveKoyoPoints(res.snapshot).length).toBeGreaterThan(30);
  });

  it('returns null snapshot on cold AMeDAS failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Service Unavailable', { status: 503 }))
    );

    const res = await fetchAmedasWithFallback();
    expect(res.snapshot).toBeNull();
    expect(res.usedStaleCache).toBe(false);
    expect(res.error).toBeTruthy();
  });

  it('preserves stale AMeDAS snapshot when subsequent forced refresh fails', async () => {
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('amedastable.json')) {
        return new Response(
          JSON.stringify({
            '44132': {
              type: 'A',
              elems: '11111111',
              lat: [35, 41.5],
              lon: [139, 45.0],
              alt: 25,
              kjName: '東京',
              enName: 'Tokyo',
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes('latest_time.txt')) {
        return new Response('2026-11-13T17:30:00+09:00', { status: 200 });
      }
      if (url.includes('/data/map/20261113173000.json')) {
        return new Response(
          JSON.stringify({
            '44132': { temp: [18.4, 0], humidity: [52, 0], wind: [3.2, 0], windDirection: [5, 0] },
          }),
          { status: 200 }
        );
      }
      return new Response('Not found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const initial = await fetchAmedasWithFallback();
    expect(initial.usedStaleCache).toBe(false);
    expect(initial.error).toBeNull();
    expect(initial.snapshot?.stations).toHaveLength(1);
    expect(initial.snapshot?.stations[0].temp).toBe(18.4);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network timeout')));
    const stale = await fetchAmedasWithFallback(true);
    expect(stale.usedStaleCache).toBe(true);
    expect(stale.error).toContain('timeout');
    expect(stale.snapshot?.isStale).toBe(true);
    expect(stale.snapshot?.stations[0].name).toBe('東京');
    expect(stale.snapshot?.stations[0].temp).toBe(18.4);
  });
});
