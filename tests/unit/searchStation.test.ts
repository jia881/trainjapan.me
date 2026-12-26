import { describe, expect, it } from 'vitest';
import zhTwBundle from '@/data/i18n/zh-TW.json';
import jaBundle from '@/data/i18n/ja.json';
import koBundle from '@/data/i18n/ko.json';
import enBundle from '@/data/i18n/en.json';
import {
  findBestStationMatch,
  matchStations,
  normalizeCompact,
  normalizeStationToken,
  parseTwoStationQuery,
} from '@/lib/searchStation';

describe('searchStation normalization', () => {
  it('strips localized station suffixes and compacts separators', () => {
    expect(normalizeStationToken('東京駅')).toBe('東京');
    expect(normalizeStationToken('金澤站')).toBe('金澤');
    expect(normalizeStationToken('도쿄역')).toBe('도쿄');
    expect(normalizeStationToken('Shin-Osaka Station')).toBe('shin-osaka');
    expect(normalizeStationToken('Kyoto Stn.')).toBe('kyoto');
    expect(normalizeCompact('Shin-Osaka')).toBe('shinosaka');
    expect(normalizeCompact('shin osaka')).toBe('shinosaka');
  });
});

describe('findBestStationMatch', () => {
  it('matches zh-TW, ja, ko, and en localized station names', () => {
    expect(findBestStationMatch('金澤', zhTwBundle.stations)?.id).toBe('kanazawa');
    expect(findBestStationMatch('金沢', jaBundle.stations)?.id).toBe('kanazawa');
    expect(findBestStationMatch('도쿄', koBundle.stations)?.id).toBe('tokyo');
    expect(findBestStationMatch('교토', koBundle.stations)?.id).toBe('kyoto');
    expect(findBestStationMatch('Shin-Osaka', enBundle.stations)?.id).toBe('shin-osaka');
  });

  it('matches compact romanization without hyphens or spaces', () => {
    expect(findBestStationMatch('shinosaka')?.id).toBe('shin-osaka');
    expect(findBestStationMatch('shinosaka', enBundle.stations)?.id).toBe('shin-osaka');
  });
});

describe('parseTwoStationQuery', () => {
  it('parses directional queries across all supported locales', () => {
    expect(parseTwoStationQuery('東京 -> 金澤', zhTwBundle.stations)).toMatchObject({
      from: { id: 'tokyo' },
      to: { id: 'kanazawa' },
    });
    expect(parseTwoStationQuery('도쿄 -> 교토', koBundle.stations)).toMatchObject({
      from: { id: 'tokyo' },
      to: { id: 'kyoto' },
    });
    expect(parseTwoStationQuery('shin-osaka -> tokyo', enBundle.stations)).toMatchObject({
      from: { id: 'shin-osaka' },
      to: { id: 'tokyo' },
    });
    expect(parseTwoStationQuery('shinosaka to kyoto', enBundle.stations)).toMatchObject({
      from: { id: 'shin-osaka' },
      to: { id: 'kyoto' },
    });
    expect(parseTwoStationQuery('东京 到 大阪')).toMatchObject({
      from: { id: 'tokyo' },
      to: { id: 'osaka' },
    });
    expect(parseTwoStationQuery('tokyo-kyoto', enBundle.stations)).toMatchObject({
      from: { id: 'tokyo' },
      to: { id: 'kyoto' },
    });
  });

  it('does not split a single hyphenated station name into a path query', () => {
    expect(parseTwoStationQuery('shin-osaka', enBundle.stations)).toBeNull();
    expect(parseTwoStationQuery('Shin-Osaka')).toBeNull();
  });
});

describe('matchStations', () => {
  it('finds stations by compact romanization and localized names', () => {
    expect(matchStations('shinosaka', enBundle.stations).map((s) => s.id)).toContain('shin-osaka');
    expect(matchStations('金澤', zhTwBundle.stations)[0]?.id).toBe('kanazawa');
    expect(matchStations('가나자와', koBundle.stations)[0]?.id).toBe('kanazawa');
  });
});
