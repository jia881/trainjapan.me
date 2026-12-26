import type { Metadata } from 'next';
import SeoLink from '@/components/seo/SeoLink';
import { notFound } from 'next/navigation';
import SeoShell from '@/components/seo/SeoShell';
import {
  buildMapDeepLink,
  buildSeoPath,
  buildSocialMeta,
  resolveSeoLang,
  SEO_LANG_META,
  SEO_LANGS,
  type SeoLang,
} from '@/lib/seo/config';
import { ALL_ATTRACTION_IDS, getAttractionPageData } from '@/lib/seo/data';
import { buildAttractionJsonLd, buildBreadcrumbJsonLd } from '@/lib/seo/jsonLd';

const SEASON_LABELS: Record<SeoLang, Record<'spring' | 'summer' | 'autumn' | 'winter', string>> = {
  zh: { spring: '春 · 赏樱', summer: '夏 · 避暑', autumn: '秋 · 红叶', winter: '冬 · 雪景' },
  'zh-tw': { spring: '春 · 賞櫻', summer: '夏 · 避暑', autumn: '秋 · 紅葉', winter: '冬 · 雪景' },
  ja: { spring: '春・桜', summer: '夏・新緑', autumn: '秋・紅葉', winter: '冬・雪景色' },
  ko: { spring: '봄 · 벚꽃', summer: '여름 · 녹음', autumn: '가을 · 단풍', winter: '겨울 · 설경' },
  en: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
};

const LABELS: Record<
  SeoLang,
  {
    titleSuffix: string;
    bestSeasons: string;
    nearestStation: string;
    distanceSuffix: string;
    nearbyRoutes: string;
    accessFares: string;
  }
> = {
  zh: {
    titleSuffix: '铁道交通接驳与四季观赏指南',
    bestSeasons: '推荐季节',
    nearestStation: '最近核心车站',
    distanceSuffix: ' km',
    nearbyRoutes: '周边关联铁道路线',
    accessFares: '常见铁道接驳区间与参考票价',
  },
  'zh-tw': {
    titleSuffix: '鐵道交通接駁與四季觀賞指南',
    bestSeasons: '推薦季節',
    nearestStation: '最近核心車站',
    distanceSuffix: ' km',
    nearbyRoutes: '周邊關聯鐵道路線',
    accessFares: '常見鐵道接駁區間與參考票價',
  },
  ja: {
    titleSuffix: '鉄道アクセス・見頃シーズンガイド',
    bestSeasons: 'おすすめシーズン',
    nearestStation: '最寄りの主要駅',
    distanceSuffix: ' km',
    nearbyRoutes: '周辺の鉄道路線',
    accessFares: 'アクセスに便利な区間・参考運賃',
  },
  ko: {
    titleSuffix: '철도 교통 접근 & 사계절 관람 가이드',
    bestSeasons: '추천 계절',
    nearestStation: '가장 가까운 주요 역',
    distanceSuffix: ' km',
    nearbyRoutes: '주변 연계 철도 노선',
    accessFares: '추천 철도 접근 구간 및 참고 운임',
  },
  en: {
    titleSuffix: 'Rail Access, Best Seasons & Travel Guide',
    bestSeasons: 'Best Seasons',
    nearestStation: 'Nearest Major Station',
    distanceSuffix: ' km',
    nearbyRoutes: 'Nearby Rail Routes',
    accessFares: 'Useful Train Legs & Reference Fares',
  },
};

export function generateStaticParams() {
  return SEO_LANGS.flatMap((lang) => ALL_ATTRACTION_IDS.map((id) => ({ lang, id })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getAttractionPageData(id, lang);
  if (!data) return {};

  const l = LABELS[lang];
  const title = `${data.name} — ${l.titleSuffix}`;
  return buildSocialMeta({
    lang,
    subpath: `attraction/${id}`,
    title,
    description: data.description.slice(0, 180),
    ogImage: data.ogImage,
    ogAlt: data.name,
  });
}

export default async function AttractionSeoPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getAttractionPageData(id, lang);
  if (!data) notFound();

  const meta = SEO_LANG_META[lang];
  const l = LABELS[lang];
  const subpath = `attraction/${id}`;

  const breadcrumbs = [
    { name: meta.homeLabel, path: '/' },
    { name: meta.backToDirectory, path: buildSeoPath(lang) },
    { name: meta.sections.attractions, path: `${buildSeoPath(lang)}#attractions` },
    { name: data.name, path: buildSeoPath(lang, subpath) },
  ];

  const jsonLd = [
    buildBreadcrumbJsonLd(breadcrumbs),
    buildAttractionJsonLd({
      lang,
      id,
      name: data.name,
      description: data.description,
      lat: data.attraction.lat,
      lng: data.attraction.lng,
      image: data.ogImage,
    }),
  ];

  return (
    <SeoShell
      lang={lang}
      subpath={subpath}
      mapHref={buildMapDeepLink(lang, { poi: id })}
      breadcrumbs={breadcrumbs}
      jsonLd={jsonLd}
    >
      <article className="space-y-8">
        <header className="space-y-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {data.name}
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              {data.attraction.lat.toFixed(4)}°N, {data.attraction.lng.toFixed(4)}°E
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-muted">{l.bestSeasons}:</span>
            {data.attraction.season_tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-wash border border-line text-[12.5px] font-medium text-ink"
              >
                {SEASON_LABELS[lang][tag]}
              </span>
            ))}
          </div>

          <p className="text-[15.5px] leading-relaxed text-ink-2 max-w-3xl">
            {data.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {data.images.slice(0, 3).map((src, idx) => (
              <div
                key={src}
                className={`overflow-hidden rounded-2xl border border-line bg-wash ${
                  idx === 0 ? 'sm:col-span-2 aspect-[16/10]' : 'aspect-[16/10]'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${data.name} ${idx + 1}`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </header>

        {data.nearestStation && (
          <section className="rounded-2xl border border-line bg-white/80 p-5 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="text-[12px] text-muted">{l.nearestStation}</div>
              <div className="font-serif text-lg font-bold text-ink mt-0.5">
                {data.nearestStation.name}
                <span className="ml-2 text-[13px] font-normal text-muted">
                  (~{data.nearestStation.distanceKm.toFixed(1)}
                  {l.distanceSuffix})
                </span>
              </div>
            </div>
            <SeoLink
              href={buildSeoPath(lang, `station/${data.nearestStation.id}`)}
              className="px-4 py-2 rounded-full border border-line bg-wash hover:border-clay/50 text-[13px] font-medium text-ink hover:text-clay transition-colors"
            >
              {data.nearestStation.name} →
            </SeoLink>
          </section>
        )}

        {data.nearbyRoutes.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.nearbyRoutes}</h2>
            <div className="flex flex-wrap gap-2">
              {data.nearbyRoutes.map((r) => (
                <SeoLink
                  key={r.id}
                  href={buildSeoPath(lang, `route/${r.id}`)}
                  className="px-3.5 py-2 rounded-xl border border-line bg-white/80 hover:border-clay/50 text-[13.5px] font-medium text-ink transition-colors"
                >
                  {r.name}
                </SeoLink>
              ))}
            </div>
          </section>
        )}

        {data.legs.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.accessFares}</h2>
            <div className="overflow-x-auto rounded-xl border border-line bg-white/80">
              <table className="w-full text-left text-[13.5px]">
                <tbody className="divide-y divide-line">
                  {data.legs.map((leg) => (
                    <tr key={leg.id}>
                      <td className="px-4 py-2.5 font-medium text-ink whitespace-nowrap">
                        {leg.from} → {leg.to}
                      </td>
                      <td className="px-4 py-2.5 text-muted">{leg.train}</td>
                      <td className="px-4 py-2.5 text-muted whitespace-nowrap">{leg.duration}</td>
                      <td className="px-4 py-2.5 font-semibold text-ink tabular-nums text-right whitespace-nowrap">
                        ¥{leg.fare.toLocaleString('en-US')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </article>
    </SeoShell>
  );
}
