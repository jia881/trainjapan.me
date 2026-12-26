'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useLocale } from '@/hooks/useLocale';
import type { Locale } from '@/lib/i18n/types';
import type { LocalizedDataBundle } from '@/lib/i18n/dataTypes';

export type LocalizedDataTier = 'core' | 'detail';

const coreCache = new Map<Locale, LocalizedDataBundle>();
const detailCache = new Map<Locale, LocalizedDataBundle>();
const mergedCache = new Map<Locale, LocalizedDataBundle>();
const inflightCore = new Map<Locale, Promise<LocalizedDataBundle>>();
const inflightDetail = new Map<Locale, Promise<LocalizedDataBundle>>();
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): LocalizedDataBundle | null {
  return null;
}

function updateMerged(locale: Locale) {
  const core = coreCache.get(locale);
  const detail = detailCache.get(locale);
  if (core && detail) {
    mergedCache.set(locale, { ...core, ...detail });
  }
}

export function getCachedLocalizedData(locale: Locale): LocalizedDataBundle | undefined {
  return mergedCache.get(locale) ?? coreCache.get(locale);
}

export function resetLocalizedDataCache() {
  coreCache.clear();
  detailCache.clear();
  mergedCache.clear();
  inflightCore.clear();
  inflightDetail.clear();
  notifyListeners();
}

async function fetchJsonBundle(url: string): Promise<LocalizedDataBundle> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading ${url}`);
  }
  return (await res.json()) as LocalizedDataBundle;
}

function loadCoreTier(locale: Locale): Promise<LocalizedDataBundle> {
  if (locale === 'zh-CN') return Promise.resolve({});
  const existing = coreCache.get(locale);
  if (existing) return Promise.resolve(existing);
  const pending = inflightCore.get(locale);
  if (pending) return pending;

  const promise = fetchJsonBundle(`/i18n/${locale}.core.json`)
    .then((data) => {
      coreCache.set(locale, data);
      updateMerged(locale);
      inflightCore.delete(locale);
      notifyListeners();
      return data;
    })
    .catch((err) => {
      inflightCore.delete(locale);
      console.error(`[i18n] Failed to load core bundle for ${locale}:`, err);
      return {};
    });

  inflightCore.set(locale, promise);
  return promise;
}

function loadDetailTier(locale: Locale): Promise<LocalizedDataBundle> {
  if (locale === 'zh-CN') return Promise.resolve({});
  const existing = mergedCache.get(locale);
  if (existing) return Promise.resolve(existing);
  const pending = inflightDetail.get(locale);
  if (pending) return pending;

  const coreTask = loadCoreTier(locale);
  const detailTask = detailCache.has(locale)
    ? Promise.resolve(detailCache.get(locale)!)
    : fetchJsonBundle(`/i18n/${locale}.detail.json`).then((data) => {
        detailCache.set(locale, data);
        return data;
      });

  const promise = Promise.all([coreTask, detailTask])
    .then(([core, detail]) => {
      const merged = { ...core, ...detail };
      mergedCache.set(locale, merged);
      inflightDetail.delete(locale);
      notifyListeners();
      return merged;
    })
    .catch((err) => {
      inflightDetail.delete(locale);
      console.error(`[i18n] Failed to load detail bundle for ${locale}:`, err);
      return coreCache.get(locale) ?? {};
    });

  inflightDetail.set(locale, promise);
  return promise;
}

/**
 * Lazily loads tiered localized business data overrides for non-zh-CN locales (0 KB on zh-CN).
 * - 'core': compact search/label bundle (<35 KB)
 * - 'detail': full drawer/panel bundle fetched on demand and merged with core
 */
export function useLocalizedData(tier: LocalizedDataTier = 'core'): LocalizedDataBundle | null {
  const locale = useLocale();

  useEffect(() => {
    if (locale === 'zh-CN') return;
    if (tier === 'detail') {
      if (!mergedCache.has(locale)) {
        void loadDetailTier(locale);
      }
    } else if (!coreCache.has(locale)) {
      void loadCoreTier(locale);
    }
  }, [locale, tier]);

  return useSyncExternalStore(
    subscribe,
    () => (locale === 'zh-CN' ? null : (mergedCache.get(locale) ?? coreCache.get(locale) ?? null)),
    getServerSnapshot
  );
}
