'use client';

import { useSyncExternalStore } from 'react';
import { DEFAULT_LOCALE, isValidLocale, type Locale } from '@/lib/i18n/types';
import { MESSAGES, type Messages } from '@/lib/i18n/messages';

const STORAGE_KEY = 'japan-map:locale:v1';

let currentLocale: Locale = DEFAULT_LOCALE;
let initialized = false;
const listeners = new Set<() => void>();

function syncHtmlLang(locale: Locale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}

function ensureInitialized() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (isValidLocale(paramLang)) {
      currentLocale = paramLang;
      syncHtmlLang(currentLocale);
      return;
    }
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isValidLocale(stored)) {
      currentLocale = stored;
      syncHtmlLang(currentLocale);
    }
  } catch {
    // Ignore storage/URL access failures
  }
}

const onGlobalStorage = (e: StorageEvent) => {
  if (e.key !== STORAGE_KEY) return;
  if (isValidLocale(e.newValue) && e.newValue !== currentLocale) {
    currentLocale = e.newValue;
    syncHtmlLang(currentLocale);
    listeners.forEach((l) => l());
  }
};

function subscribe(listener: () => void) {
  ensureInitialized();
  if (listeners.size === 0 && typeof window !== 'undefined') {
    window.addEventListener('storage', onGlobalStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('storage', onGlobalStorage);
    }
  };
}

function getSnapshot(): Locale {
  ensureInitialized();
  return currentLocale;
}

export function setLocale(next: Locale) {
  ensureInitialized();
  if (next === currentLocale) return;
  currentLocale = next;
  syncHtmlLang(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage write errors
  }
  listeners.forEach((l) => l());
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_LOCALE);
}

export function useMessages(): Messages {
  const locale = useLocale();
  return MESSAGES[locale];
}
