import type { Metadata } from 'next';

export const SITE_URL = 'https://trainjapan.me';

export const SEO_LANGS = ['zh', 'ja', 'en'] as const;
export type SeoLang = (typeof SEO_LANGS)[number];

export interface SeoLangMeta {
  slug: SeoLang;
  htmlLang: 'zh-CN' | 'ja' | 'en';
  hreflang: 'zh-CN' | 'ja' | 'en';
  appLocaleParam: 'zh-CN' | 'ja' | 'en';
  label: string;
  siteName: string;
  brandTitle: string;
  brandSubtitle: string;
  openMapCta: string;
  backToDirectory: string;
  homeLabel: string;
  sections: {
    routes: string;
    stations: string;
    passes: string;
    attractions: string;
    itineraries: string;
  };
}

export const SEO_LANG_META: Record<SeoLang, SeoLangMeta> = {
  zh: {
    slug: 'zh',
    htmlLang: 'zh-CN',
    hreflang: 'zh-CN',
    appLocaleParam: 'zh-CN',
    label: '简体中文',
    siteName: '四季の旅 · TrainJapan.me',
    brandTitle: '四季の旅',
    brandSubtitle: '日本铁道与四季风物图鉴',
    openMapCta: '在交互地图中查看',
    backToDirectory: '全站目录',
    homeLabel: '交互地图首页',
    sections: {
      routes: '铁道路线',
      stations: '核心车站',
      passes: 'JR Pass 周游券',
      attractions: '四季景点',
      itineraries: '精选行程',
    },
  },
  ja: {
    slug: 'ja',
    htmlLang: 'ja',
    hreflang: 'ja',
    appLocaleParam: 'ja',
    label: '日本語',
    siteName: '四季の旅 · TrainJapan.me',
    brandTitle: '四季の旅',
    brandSubtitle: '日本鉄道・四季ガイドマップ',
    openMapCta: 'インタラクティブ地図で開く',
    backToDirectory: 'ガイド一覧',
    homeLabel: 'マップトップ',
    sections: {
      routes: '鉄道路線',
      stations: '主要駅',
      passes: 'JRパス・周遊券',
      attractions: '四季の名所',
      itineraries: 'モデルコース',
    },
  },
  en: {
    slug: 'en',
    htmlLang: 'en',
    hreflang: 'en',
    appLocaleParam: 'en',
    label: 'English',
    siteName: 'Shiki no Tabi · TrainJapan.me',
    brandTitle: 'Shiki no Tabi',
    brandSubtitle: 'Japan Railway & Seasonal Atlas',
    openMapCta: 'Open on Interactive Map',
    backToDirectory: 'All Guides',
    homeLabel: 'Interactive Map',
    sections: {
      routes: 'Rail Routes',
      stations: 'Major Stations',
      passes: 'JR Rail Passes',
      attractions: 'Seasonal Attractions',
      itineraries: 'Sample Itineraries',
    },
  },
};

export function isSeoLang(value: string): value is SeoLang {
  return value === 'zh' || value === 'ja' || value === 'en';
}

export function resolveSeoLang(value: string): SeoLang {
  return isSeoLang(value) ? value : 'zh';
}

/** Builds a trailing-slash canonical path like `/ja/route/tokaido-shinkansen/`. */
export function buildSeoPath(lang: SeoLang, subpath = ''): string {
  const clean = subpath.replace(/^\/+|\/+$/g, '');
  return clean ? `/${lang}/${clean}/` : `/${lang}/`;
}

export function buildAbsoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export function buildAlternates(lang: SeoLang, subpath = ''): NonNullable<Metadata['alternates']> {
  return {
    canonical: buildSeoPath(lang, subpath),
    languages: {
      'zh-CN': buildSeoPath('zh', subpath),
      ja: buildSeoPath('ja', subpath),
      en: buildSeoPath('en', subpath),
      'x-default': buildSeoPath('en', subpath),
    },
  };
}

export function buildMapDeepLink(
  lang: SeoLang,
  params: Record<string, string | undefined>,
  hash?: string
): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) qs.set(k, v);
  }
  if (lang !== 'zh') {
    qs.set('lang', SEO_LANG_META[lang].appLocaleParam);
  }
  const query = qs.toString();
  const base = query ? `/?${query}` : '/';
  return hash ? `${base}#${hash}` : base;
}

export function buildSocialMeta({
  lang,
  subpath,
  title,
  description,
  ogImage,
  ogAlt,
}: {
  lang: SeoLang;
  subpath: string;
  title: string;
  description: string;
  ogImage: string;
  ogAlt: string;
}): Metadata {
  const meta = SEO_LANG_META[lang];
  const canonicalPath = buildSeoPath(lang, subpath);
  const fullUrl = buildAbsoluteUrl(canonicalPath);
  const fullTitle = `${title} | ${meta.siteName}`;
  const ogLocale = lang === 'ja' ? 'ja_JP' : lang === 'en' ? 'en_US' : 'zh_CN';

  return {
    title: fullTitle,
    description,
    alternates: buildAlternates(lang, subpath),
    openGraph: {
      type: 'article',
      url: fullUrl,
      siteName: meta.siteName,
      locale: ogLocale,
      title: fullTitle,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [ogImage],
    },
  };
}
