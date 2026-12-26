import { describe, expect, it } from 'vitest';
import { computeCardViewportBounds, type GeoBounds } from '@/lib/itineraryCard';

const JAPAN_BOUNDS: GeoBounds = {
  minLng: 129.0,
  minLat: 30.8,
  maxLng: 145.8,
  maxLat: 45.6,
};

describe('computeCardViewportBounds', () => {
  it('falls back to full Japan bounds when there are no trip geometries or stations', () => {
    expect(computeCardViewportBounds([], [], JAPAN_BOUNDS)).toEqual(JAPAN_BOUNDS);
  });

  it('pads tight regional trips to at least the minimum context span', () => {
    const bounds = computeCardViewportBounds(
      [[[135.75, 34.98], [135.5, 34.73]]],
      [[135.75, 34.98], [135.5, 34.73]],
      JAPAN_BOUNDS
    );
    expect(bounds.maxLng - bounds.minLng).toBeGreaterThanOrEqual(3.19);
    expect(bounds.maxLat - bounds.minLat).toBeGreaterThanOrEqual(3.19);
    expect(bounds.minLng).toBeGreaterThanOrEqual(JAPAN_BOUNDS.minLng);
    expect(bounds.maxLng).toBeLessThanOrEqual(JAPAN_BOUNDS.maxLng);
    expect(bounds.minLat).toBeGreaterThanOrEqual(JAPAN_BOUNDS.minLat);
    expect(bounds.maxLat).toBeLessThanOrEqual(JAPAN_BOUNDS.maxLat);
  });

  it('clamps bounds within Japan when trip reaches northern or southern edges', () => {
    const bounds = computeCardViewportBounds(
      [[[141.35, 43.06], [144.38, 42.98]]],
      [[141.35, 43.06], [144.38, 42.98]],
      JAPAN_BOUNDS
    );
    expect(bounds.maxLng).toBeLessThanOrEqual(JAPAN_BOUNDS.maxLng);
    expect(bounds.minLng).toBeGreaterThanOrEqual(JAPAN_BOUNDS.minLng);
    expect(bounds.maxLat).toBeLessThanOrEqual(JAPAN_BOUNDS.maxLat);
    expect(bounds.minLat).toBeGreaterThanOrEqual(JAPAN_BOUNDS.minLat);
  });
});
