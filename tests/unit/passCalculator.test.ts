import { describe, expect, it, vi } from 'vitest';
import type { TripLeg, TripState } from '@/hooks/useTrip';

// Deterministic fixtures so the algorithm is tested independently of real fares.
vi.mock('@/data/jr_passes', () => ({
  JR_PASSES: [
    { id: 'wide', variants: [{ days: 7, adult: 20000 }] },
    { id: 'east', variants: [{ days: 3, adult: 5000 }] },
    { id: 'west', variants: [{ days: 3, adult: 5000 }] },
  ],
}));

vi.mock('@/data/fare_legs', () => {
  const legs = [
    { id: 'e1', fare: 4000, covered: ['east', 'wide'] },
    { id: 'e2', fare: 4000, covered: ['east', 'wide'] },
    { id: 'w1', fare: 4000, covered: ['west', 'wide'] },
    { id: 'w2', fare: 4000, covered: ['west', 'wide'] },
    { id: 'p1', fare: 9000, covered: [], partial: { east: 1000 } },
    { id: 'odd', fare: 3150, covered: [] },
  ];
  return {
    FARE_LEGS: legs,
    FARE_LEG_BY_ID: Object.fromEntries(legs.map((l) => [l.id, l])),
  };
});

const { comparePasses } = await import('@/lib/passCalculator');

function trip(days: number, legs: [string, number][], adults = 1, children = 0): TripState {
  const tripLegs: TripLeg[] = legs.map(([legId, day], i) => ({ uid: `u${i}`, legId, day }));
  return { days, adults, children, legs: tripLegs, savedRoutes: [], savedAttractions: [] };
}

describe('comparePasses', () => {
  it('returns only the no-pass plan when no pass saves money', () => {
    const r = comparePasses(trip(7, [['e1', 1]]));
    expect(r.baseline).toBe(4000);
    expect(r.plans).toHaveLength(1);
    expect(r.plans[0]).toMatchObject({ windows: [], total: 4000, savings: 0 });
  });

  it('applies JR child pricing (half, floored to 10 yen) to fares and pass prices', () => {
    const r = comparePasses(trip(3, [['odd', 1]], 1, 1));
    expect(r.baseline).toBe(3150 + 1570);
    const east = r.perPass.find((p) => p.pass.id === 'east');
    expect(east?.coveredRides).toBe(0);
    const r2 = comparePasses(trip(3, [['e1', 1], ['e2', 2]], 2, 1));
    const eastBest = r2.perPass.find((p) => p.pass.id === 'east')!.best!;
    expect(eastBest.price).toBe(5000 * 2 + 2500);
  });

  it('picks the best single pass window', () => {
    const r = comparePasses(trip(5, [['e1', 2], ['e2', 3]]));
    const best = r.plans[0];
    expect(best.windows).toHaveLength(1);
    expect(best.windows[0].pass.id).toBe('east');
    expect(best.savings).toBe(3000);
    expect(best.total).toBe(r.baseline - 3000);
    expect(best.legs.every((l) => l.passId === 'east' && l.cost === 0)).toBe(true);
    expect(r.plans.at(-1)!.windows).toEqual([]);
  });

  it('combines two disjoint regional passes', () => {
    const r = comparePasses(trip(6, [['e1', 1], ['e2', 2], ['w1', 5], ['w2', 6]]));
    const best = r.plans[0];
    expect(best.windows.map((w) => w.pass.id)).toEqual(['east', 'west']);
    expect(best.savings).toBe(6000);
    // 7-day wide pass would cost 20000 vs 16000 of tickets, so never beneficial here
    expect(r.perPass.find((p) => p.pass.id === 'wide')!.best!.savings).toBeLessThan(0);
  });

  it('finds three disjoint windows via interval DP', () => {
    const r = comparePasses(trip(9, [['e1', 1], ['e2', 2], ['w1', 4], ['w2', 5], ['e1', 7], ['e2', 8]]));
    const best = r.plans[0];
    expect(best.windows).toHaveLength(3);
    expect(best.savings).toBe(9000);
    for (let i = 1; i < best.windows.length; i++) {
      expect(best.windows[i].start).toBeGreaterThan(best.windows[i - 1].end);
    }
  });

  it('marks partially covered rides with the out-of-pocket amount', () => {
    const r = comparePasses(trip(3, [['p1', 1]]));
    const best = r.plans[0];
    expect(best.windows[0].pass.id).toBe('east');
    expect(best.savings).toBe(9000 - 1000 - 5000);
    expect(best.legs[0]).toMatchObject({ cost: 1000, fullCost: 9000, passId: 'east', partial: true });
  });

  it('honours user-entered fare overrides', () => {
    const s = trip(3, [['e1', 1], ['e2', 2]]);
    s.legs[0].fare = 100;
    s.legs[1].fare = 100;
    const r = comparePasses(s);
    expect(r.baseline).toBe(200);
    expect(r.plans).toHaveLength(1);
  });

  it('never proposes a plan that costs more than buying tickets', () => {
    const r = comparePasses(trip(9, [['e1', 1], ['w1', 3], ['p1', 6], ['odd', 9]], 2, 2));
    for (const p of r.plans) expect(p.total).toBeLessThanOrEqual(r.baseline);
  });
});
