import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { RouteCollection } from '@/hooks/useMapState';
import { decodeRoutesBinary, encodeRoutesBinary } from '@/lib/routesBinary';

describe('routesBinary (JRM1)', () => {
  it('round-trips LineString and MultiLineString with <= 1e-5 deg precision', () => {
    const sample: RouteCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { id: 'line-a', name: 'A线', type: 'shinkansen', color: '#ff0000' },
          geometry: {
            type: 'LineString',
            coordinates: [
              [139.76712, 35.68124],
              [139.76891, 35.68205],
              [135.50012, 34.73348],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { id: 'line-b', name: 'B线', type: 'express', color: '#0066cc' },
          geometry: {
            type: 'MultiLineString',
            coordinates: [
              [
                [141.35078, 43.06866],
                [141.35512, 43.07101],
              ],
              [
                [127.67915, 26.21240],
                [127.68491, 26.21588],
              ],
            ],
          },
        },
      ],
    };

    const encoded = encodeRoutesBinary(sample);
    const decoded = decodeRoutesBinary(encoded);

    expect(decoded.type).toBe('FeatureCollection');
    expect(decoded.features).toHaveLength(2);
    expect(decoded.features[0].properties).toEqual(sample.features[0].properties);
    expect(decoded.features[1].properties).toEqual(sample.features[1].properties);

    const c0 = (decoded.features[0].geometry as { coordinates: number[][] }).coordinates;
    const orig0 = (sample.features[0].geometry as { coordinates: number[][] }).coordinates;
    expect(c0).toHaveLength(orig0.length);
    for (let i = 0; i < orig0.length; i++) {
      expect(Math.abs(c0[i][0] - orig0[i][0])).toBeLessThanOrEqual(1e-5);
      expect(Math.abs(c0[i][1] - orig0[i][1])).toBeLessThanOrEqual(1e-5);
    }

    const c1 = (decoded.features[1].geometry as { coordinates: number[][][] }).coordinates;
    expect(c1).toHaveLength(2);
    expect(c1[1][0][0]).toBeCloseTo(127.67915, 5);
    expect(c1[1][0][1]).toBeCloseTo(26.21240, 5);
  });

  it('rejects corrupt buffers', () => {
    expect(() => decodeRoutesBinary(new Uint8Array([1, 2, 3]))).toThrow();
    expect(() => decodeRoutesBinary(new Uint8Array(16))).toThrow(/magic/i);
  });

  it('round-trips full data/routes.json and shrinks payload by >70%', () => {
    const rawText = readFileSync(join(process.cwd(), 'data/routes.json'), 'utf8');
    const raw = JSON.parse(rawText) as RouteCollection;
    const bin = encodeRoutesBinary(raw);
    expect(bin.byteLength).toBeLessThan(Buffer.byteLength(rawText) * 0.35);

    const decoded = decodeRoutesBinary(bin);
    expect(decoded.features.length).toBe(raw.features.length);

    let maxErr = 0;
    for (let fi = 0; fi < raw.features.length; fi++) {
      const a = raw.features[fi];
      const b = decoded.features[fi];
      expect(b.properties).toEqual(a.properties);
      expect(b.geometry.type).toBe(a.geometry.type);
      const ringsA = a.geometry.type === 'MultiLineString' ? (a.geometry.coordinates as number[][][]) : [a.geometry.coordinates as number[][]];
      const ringsB = b.geometry.type === 'MultiLineString' ? (b.geometry.coordinates as number[][][]) : [b.geometry.coordinates as number[][]];
      expect(ringsB.length).toBe(ringsA.length);
      for (let ri = 0; ri < ringsA.length; ri++) {
        expect(ringsB[ri].length).toBe(ringsA[ri].length);
        for (let pi = 0; pi < ringsA[ri].length; pi++) {
          maxErr = Math.max(maxErr, Math.abs(ringsB[ri][pi][0] - ringsA[ri][pi][0]), Math.abs(ringsB[ri][pi][1] - ringsA[ri][pi][1]));
        }
      }
    }
    expect(maxErr).toBeLessThanOrEqual(1e-5 + 1e-12);
  });
});
