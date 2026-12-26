import { describe, expect, it } from 'vitest';
import { FARE_LEG_BY_ID } from '@/data/fare_legs';
import { TRIP_TEMPLATES } from '@/data/trip_templates';
import zhTwBundle from '@/data/i18n/zh-TW.json';
import jaBundle from '@/data/i18n/ja.json';
import koBundle from '@/data/i18n/ko.json';
import enBundle from '@/data/i18n/en.json';

const BUNDLES = {
  'zh-TW': zhTwBundle,
  ja: jaBundle,
  ko: koBundle,
  en: enBundle,
};

describe('trip templates integrity and i18n coverage', () => {
  it('contains 12 curated templates with unique ids and valid fare legs', () => {
    expect(TRIP_TEMPLATES.length).toBe(12);
    const ids = new Set<string>();
    for (const tpl of TRIP_TEMPLATES) {
      expect(ids.has(tpl.id)).toBe(false);
      ids.add(tpl.id);
      expect(tpl.days).toBe(tpl.itinerary.days);
      expect(tpl.itinerary.legs.length).toBeGreaterThanOrEqual(4);
      for (const leg of tpl.itinerary.legs) {
        expect(leg.day).toBeGreaterThanOrEqual(1);
        expect(leg.day).toBeLessThanOrEqual(tpl.days);
        expect(FARE_LEG_BY_ID[leg.legId!]).toBeDefined();
      }
    }
  });

  it('has localized names and subtitles in all 4 non-zh-CN i18n bundles with ASCII-safe English OG text', () => {
    for (const [locale, bundle] of Object.entries(BUNDLES)) {
      const map = bundle.tripTemplates as Record<string, { name?: string; subtitle?: string }>;
      for (const tpl of TRIP_TEMPLATES) {
        const entry = map[tpl.id];
        expect(entry, `Missing ${locale}.tripTemplates.${tpl.id}`).toBeDefined();
        expect(entry.name?.trim().length).toBeGreaterThan(0);
        expect(entry.subtitle?.trim().length).toBeGreaterThan(0);
        if (locale === 'en') {
          expect(entry.name).toMatch(/^[\x20-\x7E]+$/);
        }
      }
    }
  });
});
