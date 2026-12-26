import { describe, expect, it } from 'vitest';
import {
  addDaysToPlainDate,
  formatClockHm,
  formatPlainDateCn,
  formatPlainDateISO,
  parsePlainDate,
  plainDateToDoy,
  seasonFromMonth,
} from '@/lib/plainDate';

describe('parsePlainDate', () => {
  it('parses valid ISO dates and trims whitespace', () => {
    expect(parsePlainDate('2026-02-28')).toEqual({ year: 2026, month: 2, day: 28 });
    expect(parsePlainDate(' 2026-01-05 ')).toEqual({ year: 2026, month: 1, day: 5 });
  });

  it('handles leap years', () => {
    expect(parsePlainDate('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });
    expect(parsePlainDate('2027-02-29')).toBeNull();
  });

  it('rejects impossible, out-of-range and malformed input', () => {
    for (const bad of ['2026-02-30', '2026-13-01', '2026-00-10', '1999-01-01', '2101-01-01', '2026-1-5', '20260105', 'abc', '']) {
      expect(parsePlainDate(bad), bad).toBeNull();
    }
    expect(parsePlainDate(null)).toBeNull();
    expect(parsePlainDate(undefined)).toBeNull();
  });
});

describe('formatting and arithmetic', () => {
  it('formats with zero padding', () => {
    expect(formatPlainDateISO({ year: 2026, month: 3, day: 7 })).toBe('2026-03-07');
  });

  it('adds days across month, year and leap boundaries', () => {
    expect(addDaysToPlainDate('2026-12-31', 1)).toEqual({ year: 2027, month: 1, day: 1 });
    expect(addDaysToPlainDate('2028-03-01', -1)).toEqual({ year: 2028, month: 2, day: 29 });
    expect(addDaysToPlainDate('2026-01-31', 0)).toEqual({ year: 2026, month: 1, day: 31 });
    expect(addDaysToPlainDate('not-a-date', 1)).toBeNull();
  });

  it('formats Chinese weekday labels', () => {
    expect(formatPlainDateCn({ year: 2026, month: 12, day: 26 })).toBe('12/26 周六');
    expect(formatPlainDateCn({ year: 2026, month: 1, day: 1 })).toBe('1/1 周四');
  });

  it('computes day of year', () => {
    expect(plainDateToDoy({ year: 2026, month: 1, day: 1 })).toBe(1);
    expect(plainDateToDoy({ year: 2026, month: 12, day: 31 })).toBe(365);
    expect(plainDateToDoy({ year: 2028, month: 12, day: 31 })).toBe(366);
  });
});

describe('seasonFromMonth', () => {
  it('maps meteorological season boundaries', () => {
    expect([1, 2, 3, 5, 6, 8, 9, 11, 12].map(seasonFromMonth)).toEqual([
      'winter', 'winter', 'spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter',
    ]);
  });
});

describe('formatClockHm', () => {
  it('wraps minutes into a 24h clock', () => {
    expect(formatClockHm(0)).toBe('00:00');
    expect(formatClockHm(1439)).toBe('23:59');
    expect(formatClockHm(1440)).toBe('00:00');
    expect(formatClockHm(-1)).toBe('23:59');
    expect(formatClockHm(90.9)).toBe('01:30');
  });
});
