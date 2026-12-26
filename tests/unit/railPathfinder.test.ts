import { describe, expect, it } from 'vitest';
import { findRailPath, type RailPathResult } from '@/lib/railPathfinder';

const TRANSFER_PENALTY_MIN = 14;
const CRUISE = ['shiki-shima', 'seven-stars', 'twilight-mizukaze'];

function expectWellFormed(r: RailPathResult | null, from: string, to: string): RailPathResult {
  expect(r, `${from} -> ${to}`).not.toBeNull();
  const res = r!;
  expect(res.from.id).toBe(from);
  expect(res.to.id).toBe(to);
  expect(res.legs.length).toBeGreaterThan(0);
  expect(res.legs[0].fromStation.id).toBe(from);
  expect(res.legs.at(-1)!.toStation.id).toBe(to);
  for (let i = 1; i < res.legs.length; i++) {
    expect(res.legs[i].fromStation.id).toBe(res.legs[i - 1].toStation.id);
  }
  expect(res.transfers).toBe(res.legs.length - 1);
  const sum = res.legs.reduce((a, l) => a + l.minutes, 0);
  expect(res.totalMinutes).toBe(sum + res.transfers * TRANSFER_PENALTY_MIN);
  expect(res.totalFare).toBe(res.legs.reduce((a, l) => a + l.estimatedFare, 0));
  for (const l of res.legs) {
    expect(l.minutes).toBeGreaterThan(0);
    expect(l.estimatedFare).toBeGreaterThan(0);
    expect(l.estimatedFare % 10).toBe(0);
    expect(CRUISE).not.toContain(l.routeId);
  }
  return res;
}

describe('findRailPath', () => {
  it('returns null for empty, identical or unknown stations', () => {
    expect(findRailPath('', 'tokyo')).toBeNull();
    expect(findRailPath('tokyo', 'tokyo')).toBeNull();
    expect(findRailPath('tokyo', 'no-such-station')).toBeNull();
  });

  it('routes Tokyo -> Sendai directly on the shinkansen', () => {
    const r = expectWellFormed(findRailPath('tokyo', 'sendai'), 'tokyo', 'sendai');
    expect(r.transfers).toBe(0);
    expect(r.totalMinutes).toBeGreaterThanOrEqual(80);
    expect(r.totalMinutes).toBeLessThanOrEqual(150);
  });

  it('routes long trunk journeys with plausible time', () => {
    const r = expectWellFormed(findRailPath('tokyo', 'hakata'), 'tokyo', 'hakata');
    expect(r.totalMinutes).toBeGreaterThanOrEqual(270);
    expect(r.totalMinutes).toBeLessThanOrEqual(480);
    expect(r.transfers).toBeLessThanOrEqual(2);
  });

  it('is symmetric in total cost for a reversed trip', () => {
    const a = expectWellFormed(findRailPath('kyoto', 'kanazawa'), 'kyoto', 'kanazawa');
    const b = expectWellFormed(findRailPath('kanazawa', 'kyoto'), 'kanazawa', 'kyoto');
    expect(Math.abs(a.totalMinutes - b.totalMinutes)).toBeLessThanOrEqual(30);
  });

  it('does not connect Okinawa to the mainland network', () => {
    expect(findRailPath('naha-airport', 'tokyo')).toBeNull();
  });
});
