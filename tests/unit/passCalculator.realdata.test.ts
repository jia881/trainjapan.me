import { describe, expect, it } from 'vitest';
import { comparePasses } from '@/lib/passCalculator';
import { FARE_LEGS } from '@/data/fare_legs';
import { JR_PASSES } from '@/data/jr_passes';
import type { TripState } from '@/hooks/useTrip';

describe('real fare & pass data', () => {
  const passIds = new Set(JR_PASSES.map((p) => p.id));

  it('fare legs only reference existing passes and have positive fares', () => {
    for (const leg of FARE_LEGS) {
      expect(leg.fare, leg.id).toBeGreaterThan(0);
      for (const id of leg.covered) expect(passIds.has(id), `${leg.id} covered ${id}`).toBe(true);
      for (const [id, extra] of Object.entries(leg.partial ?? {})) {
        expect(passIds.has(id), `${leg.id} partial ${id}`).toBe(true);
        expect(extra, `${leg.id} partial ${id}`).toBeLessThan(leg.fare);
        expect(leg.covered.includes(id), `${leg.id} both covered and partial for ${id}`).toBe(false);
      }
    }
  });

  it('fare leg ids are unique', () => {
    const ids = FARE_LEGS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('pass variants are sorted with positive prices', () => {
    for (const p of JR_PASSES) {
      expect(p.variants.length, p.id).toBeGreaterThan(0);
      for (let i = 0; i < p.variants.length; i++) {
        expect(p.variants[i].adult, p.id).toBeGreaterThan(0);
        if (i > 0) expect(p.variants[i].days, p.id).toBeGreaterThan(p.variants[i - 1].days);
      }
    }
  });

  it('a full trip of every leg yields consistent plans', () => {
    const s: TripState = {
      days: 14,
      adults: 2,
      children: 1,
      legs: FARE_LEGS.slice(0, 30).map((l, i) => ({ uid: `u${i}`, legId: l.id, day: (i % 14) + 1 })),
      savedRoutes: [],
      savedAttractions: [],
    };
    const r = comparePasses(s);
    expect(r.baseline).toBeGreaterThan(0);
    expect(r.plans.at(-1)!.total).toBe(r.baseline);
    for (const p of r.plans) {
      expect(p.total).toBeLessThanOrEqual(r.baseline);
      const legSum = p.legs.reduce((a, l) => a + l.cost, 0) + p.windows.reduce((a, w) => a + w.price, 0);
      expect(legSum).toBe(p.total);
    }
  });
});
