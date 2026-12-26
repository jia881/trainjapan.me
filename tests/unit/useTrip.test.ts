import { describe, expect, it } from 'vitest';
import { decodeItinerary, encodeItinerary, legFare, type TripState } from '@/hooks/useTrip';

const base: TripState = {
  days: 5,
  adults: 2,
  children: 1,
  startDate: '2027-03-20',
  legs: [
    { uid: 'a', day: 1, legId: 'narita-tokyo' },
    { uid: 'b', day: 2, legId: 'narita-tokyo', fare: 2500 },
    { uid: 'c', day: 3, label: '自定义：京都→奈良', fare: 720, routeIds: ['aoniyoshi'] },
  ],
  savedRoutes: [],
  savedAttractions: [],
};

describe('itinerary share code', () => {
  it('round-trips days, party, date and legs (including CJK labels)', () => {
    const code = encodeItinerary(base);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    const decoded = decodeItinerary(code)!;
    expect(decoded).toMatchObject({ days: 5, adults: 2, children: 1, startDate: '2027-03-20' });
    expect(decoded.legs).toEqual([
      { day: 1, legId: 'narita-tokyo' },
      { day: 2, legId: 'narita-tokyo', fare: 2500 },
      { day: 3, label: '自定义：京都→奈良', fare: 720, routeIds: ['aoniyoshi'] },
    ]);
  });

  it('drops an invalid start date', () => {
    const code = encodeItinerary({ ...base, startDate: '2027-02-30' });
    expect(decodeItinerary(code)!.startDate).toBeUndefined();
  });

  it('rejects garbage and oversized codes', () => {
    expect(decodeItinerary('')).toBeNull();
    expect(decodeItinerary('!!!not-base64!!!')).toBeNull();
    expect(decodeItinerary('A'.repeat(20_000))).toBeNull();
  });
});

describe('legFare', () => {
  it('prefers the user override, then the reference fare, else 0', () => {
    expect(legFare({ uid: 'x', day: 1, legId: 'narita-tokyo', fare: 1 })).toBe(1);
    expect(legFare({ uid: 'x', day: 1, legId: 'narita-tokyo' })).toBeGreaterThan(0);
    expect(legFare({ uid: 'x', day: 1, legId: 'no-such-leg' })).toBe(0);
    expect(legFare({ uid: 'x', day: 1, label: 'custom' })).toBe(0);
  });
});
