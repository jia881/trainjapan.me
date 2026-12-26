import type { MetadataRoute } from 'next';
import { buildAbsoluteUrl, buildSeoPath, SEO_LANGS } from '@/lib/seo/config';
import {
  ALL_ATTRACTION_IDS,
  ALL_INDEXED_STATION_IDS,
  ALL_ITINERARY_IDS,
  ALL_PASS_IDS,
  ALL_ROUTE_IDS,
} from '@/lib/seo/data';

export const dynamic = 'force-static';

function buildEntry(
  subpath: string,
  priority: number,
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
): MetadataRoute.Sitemap {
  const languages = {
    'zh-CN': buildAbsoluteUrl(buildSeoPath('zh', subpath)),
    'zh-TW': buildAbsoluteUrl(buildSeoPath('zh-tw', subpath)),
    ja: buildAbsoluteUrl(buildSeoPath('ja', subpath)),
    ko: buildAbsoluteUrl(buildSeoPath('ko', subpath)),
    en: buildAbsoluteUrl(buildSeoPath('en', subpath)),
    'x-default': buildAbsoluteUrl(buildSeoPath('en', subpath)),
  };

  return SEO_LANGS.map((lang) => ({
    url: buildAbsoluteUrl(buildSeoPath(lang, subpath)),
    lastModified: new Date(),
    changeFrequency,
    priority,
    alternates: { languages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [
    {
      url: buildAbsoluteUrl('/'),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
      alternates: {
        languages: {
          'zh-CN': buildAbsoluteUrl('/zh/'),
          'zh-TW': buildAbsoluteUrl('/zh-tw/'),
          ja: buildAbsoluteUrl('/ja/'),
          ko: buildAbsoluteUrl('/ko/'),
          en: buildAbsoluteUrl('/en/'),
          'x-default': buildAbsoluteUrl('/'),
        },
      },
    },
    ...buildEntry('', 0.9, 'weekly'),
  ];

  for (const id of ALL_ROUTE_IDS) {
    entries.push(...buildEntry(`route/${id}`, 0.85, 'monthly'));
  }
  for (const id of ALL_PASS_IDS) {
    entries.push(...buildEntry(`pass/${id}`, 0.85, 'monthly'));
  }
  for (const id of ALL_ITINERARY_IDS) {
    entries.push(...buildEntry(`itinerary/${id}`, 0.8, 'monthly'));
  }
  for (const id of ALL_ATTRACTION_IDS) {
    entries.push(...buildEntry(`attraction/${id}`, 0.75, 'monthly'));
  }
  for (const id of ALL_INDEXED_STATION_IDS) {
    entries.push(...buildEntry(`station/${id}`, 0.7, 'monthly'));
  }

  return entries;
}
