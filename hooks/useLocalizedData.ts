'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/hooks/useLocale';
import type { Locale } from '@/lib/i18n/types';
import type { LocalizedDataBundle } from '@/lib/i18n/dataTypes';

const cache = new Map<Locale, LocalizedDataBundle>();
const inflight = new Map<Locale, Promise<LocalizedDataBundle>>();

export function getCachedLocalizedData(locale: Locale): LocalizedDataBundle | undefined {
  return cache.get(locale);
}

async function loadLocaleBundle(locale: Locale): Promise<LocalizedDataBundle> {
  const existing = cache.get(locale);
  if (existing) return existing;
  const pending = inflight.get(locale);
  if (pending) return pending;

  let loader: Promise<{ default: LocalizedDataBundle }>;
  switch (locale) {
    case 'zh-TW':
      loader = import('@/data/i18n/zh-TW.json') as Promise<{ default: LocalizedDataBundle }>;
      break;
    case 'ja':
      loader = import('@/data/i18n/ja.json') as Promise<{ default: LocalizedDataBundle }>;
      break;
    case 'ko':
      loader = import('@/data/i18n/ko.json') as Promise<{ default: LocalizedDataBundle }>;
      break;
    case 'en':
      loader = import('@/data/i18n/en.json') as Promise<{ default: LocalizedDataBundle }>;
      break;
    default:
      return {};
  }

  const promise = loader
    .then((mod) => {
      const data = mod.default ?? {};
      cache.set(locale, data);
      inflight.delete(locale);
      return data;
    })
    .catch((err) => {
      inflight.delete(locale);
      console.error(`[i18n] Failed to load data bundle for ${locale}:`, err);
      return {};
    });

  inflight.set(locale, promise);
  return promise;
}

/** Lazily loads localized business data overrides for non-zh-CN locales (0 KB on initial zh-CN load). */
export function useLocalizedData(): LocalizedDataBundle | null {
  const locale = useLocale();
  const [loaded, setLoaded] = useState<{ locale: Locale; data: LocalizedDataBundle } | null>(() => {
    if (locale === 'zh-CN') return null;
    const hit = cache.get(locale);
    return hit ? { locale, data: hit } : null;
  });

  useEffect(() => {
    if (locale === 'zh-CN') return;
    const hit = cache.get(locale);
    if (hit) {
      return;
    }
    let cancelled = false;
    loadLocaleBundle(locale).then((data) => {
      if (!cancelled) {
        setLoaded({ locale, data });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  if (locale === 'zh-CN') return null;
  const cached = cache.get(locale);
  if (cached) return cached;
  return loaded?.locale === locale ? loaded.data : null;
}
