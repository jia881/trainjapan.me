import type { Metadata } from 'next';

export const SITE_URL = 'https://trainjapan.me';

export const SEO_LANGS = ['zh', 'zh-tw', 'ja', 'ko', 'en'] as const;
export type SeoLang = (typeof SEO_LANGS)[number];

export interface SeoLangMeta {
  slug: SeoLang;
  htmlLang: 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'en';
  hreflang: 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'en';
  appLocaleParam: 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'en';
  ogLocale: 'zh_CN' | 'zh_TW' | 'ja_JP' | 'ko_KR' | 'en_US';
  shortLabel: string;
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
    ogLocale: 'zh_CN',
    shortLabel: '简',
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
  'zh-tw': {
    slug: 'zh-tw',
    htmlLang: 'zh-TW',
    hreflang: 'zh-TW',
    appLocaleParam: 'zh-TW',
    ogLocale: 'zh_TW',
    shortLabel: '繁',
    label: '繁體中文',
    siteName: '四季の旅 · TrainJapan.me',
    brandTitle: '四季の旅',
    brandSubtitle: '日本鐵道與四季風物圖鑑',
    openMapCta: '在互動地圖中檢視',
    backToDirectory: '全站目錄',
    homeLabel: '互動地圖首頁',
    sections: {
      routes: '鐵道路線',
      stations: '核心車站',
      passes: 'JR Pass 周遊券',
      attractions: '四季景點',
      itineraries: '精選行程',
    },
  },
  ja: {
    slug: 'ja',
    htmlLang: 'ja',
    hreflang: 'ja',
    appLocaleParam: 'ja',
    ogLocale: 'ja_JP',
    shortLabel: '日',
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
  ko: {
    slug: 'ko',
    htmlLang: 'ko',
    hreflang: 'ko',
    appLocaleParam: 'ko',
    ogLocale: 'ko_KR',
    shortLabel: '한',
    label: '한국어',
    siteName: '四季の旅 · TrainJapan.me',
    brandTitle: '四季の旅',
    brandSubtitle: '일본 철도 & 사계절 여행 도감',
    openMapCta: '인터랙티브 지도에서 보기',
    backToDirectory: '전체 가이드',
    homeLabel: '인터랙티브 지도 홈',
    sections: {
      routes: '철도 노선',
      stations: '주요 역',
      passes: 'JR 패스·주유권',
      attractions: '사계절 명소',
      itineraries: '추천 일정',
    },
  },
  en: {
    slug: 'en',
    htmlLang: 'en',
    hreflang: 'en',
    appLocaleParam: 'en',
    ogLocale: 'en_US',
    shortLabel: 'EN',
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
  return (SEO_LANGS as readonly string[]).includes(value);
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
      'zh-TW': buildSeoPath('zh-tw', subpath),
      ja: buildSeoPath('ja', subpath),
      ko: buildSeoPath('ko', subpath),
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

  return {
    title: fullTitle,
    description,
    alternates: buildAlternates(lang, subpath),
    openGraph: {
      type: 'article',
      url: fullUrl,
      siteName: meta.siteName,
      locale: meta.ogLocale,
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
