export type Locale = 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'en';

export interface LocaleOption {
  code: Locale;
  label: string;
  short: string;
  htmlLang: string;
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: 'zh-CN', label: '简体中文', short: '简', htmlLang: 'zh-CN' },
  { code: 'zh-TW', label: '繁體中文', short: '繁', htmlLang: 'zh-TW' },
  { code: 'ja', label: '日本語', short: '日', htmlLang: 'ja' },
  { code: 'ko', label: '한국어', short: '한', htmlLang: 'ko' },
  { code: 'en', label: 'English', short: 'EN', htmlLang: 'en' },
] as const;

export const DEFAULT_LOCALE: Locale = 'zh-CN';

export function isValidLocale(value: unknown): value is Locale {
  return (
    value === 'zh-CN' ||
    value === 'zh-TW' ||
    value === 'ja' ||
    value === 'ko' ||
    value === 'en'
  );
}
