import type { Metadata } from 'next';
import SeoLink from '@/components/seo/SeoLink';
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
import { getDirectoryPageData } from '@/lib/seo/data';
import { buildBreadcrumbJsonLd } from '@/lib/seo/jsonLd';

const COPY: Record<
  SeoLang,
  {
    title: string;
    description: string;
    heroLead: string;
    passFrom: string;
    daysSuffix: string;
  }
> = {
  zh: {
    title: '日本铁道、JR Pass 与四季景点全站目录',
    description:
      '涵盖 73 条日本新干线/特急/观光列车路线、18 种 JR Pass 周游券、126 座核心车站、51 处四季名胜与 12 套经典铁路行程。',
    heroLead:
      '按路线、车站、JR Pass 周游券、四季景点与经典行程索引日本全域铁道指南，每页均支持一键在交互地图中定位查看。',
    passFrom: '起',
    daysSuffix: '日',
  },
  'zh-tw': {
    title: '日本鐵道、JR Pass 與四季景點全站目錄',
    description:
      '涵蓋 73 條日本新幹線/特急/觀光列車路線、18 種 JR Pass 周遊券、126 座核心車站、51 處四季名勝與 12 套經典鐵路行程。',
    heroLead:
      '依路線、車站、JR Pass 周遊券、四季景點與經典行程索引日本全域鐵道指南，每頁皆支援一鍵在互動地圖中定位檢視。',
    passFrom: '起',
    daysSuffix: '日',
  },
  ja: {
    title: '日本鉄道路線・JRパス・四季名所ガイド一覧',
    description:
      '新幹線・特急・観光列車73路線、JRパス18種、主要126駅、四季の名所51選、モデルコース12本を網羅した鉄道ガイド一覧。',
    heroLead:
      '路線・主要駅・JRパス・四季の観光スポット・モデルコースから日本全国の鉄道ガイドを探せます。各ページからインタラクティブ地図へ直接ジャンプできます。',
    passFrom: '〜',
    daysSuffix: '日間',
  },
  ko: {
    title: '일본 철도 노선·JR 패스·사계절 명소 전체 가이드',
    description:
      '신칸센·특급·관광열차 73개 노선, JR 패스 18종, 주요 126개 역, 사계절 명소 51곳, 추천 일정 12코스를 총망라한 일본 철도 가이드.',
    heroLead:
      '노선·주요 역·JR 패스·사계절 명소·추천 일정별로 일본 전역 철도 가이드를 살펴보고, 각 페이지에서 바로 인터랙티브 지도로 이동할 수 있습니다.',
    passFrom: '부터',
    daysSuffix: '일',
  },
  en: {
    title: 'Japan Rail Routes, JR Passes & Seasonal Attractions Directory',
    description:
      'Complete guide to 73 Japanese Shinkansen, limited express & scenic train routes, 18 JR Passes, 126 major stations, 51 seasonal attractions, and 12 curated itineraries.',
    heroLead:
      'Browse every Japanese railway line, major station, JR Pass, seasonal landmark, and multi-day itinerary. Jump directly into the interactive map from any guide.',
    passFrom: 'from',
    daysSuffix: ' days',
  },
};

export function generateStaticParams() {
  return SEO_LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  const lang = resolveSeoLang(rawLang);
  const copy = COPY[lang];
  return buildSocialMeta({
    lang,
    subpath: '',
    title: copy.title,
    description: copy.description,
    ogImage: '/og-preview.jpg',
    ogAlt: copy.title,
  });
}

export default async function SeoDirectoryPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = resolveSeoLang(rawLang);
  const meta = SEO_LANG_META[lang];
  const copy = COPY[lang];
  const data = getDirectoryPageData(lang);

  const breadcrumbs = [
    { name: meta.homeLabel, path: '/' },
    { name: meta.backToDirectory, path: buildSeoPath(lang) },
  ];

  return (
    <SeoShell
      lang={lang}
      subpath=""
      mapHref={buildMapDeepLink(lang, {})}
      breadcrumbs={breadcrumbs}
      jsonLd={[buildBreadcrumbJsonLd(breadcrumbs)]}
    >
      <section className="pb-8 border-b border-line">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          {copy.title}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2 max-w-3xl">
          {copy.heroLead}
        </p>
        <div className="mt-5 flex flex-wrap gap-2 text-[13px]">
          <a href="#routes" className="px-3.5 py-1.5 rounded-full bg-wash hover:bg-clay-soft text-ink-2 hover:text-clay transition-colors">
            {meta.sections.routes} ({data.routes.length})
          </a>
          <a href="#passes" className="px-3.5 py-1.5 rounded-full bg-wash hover:bg-clay-soft text-ink-2 hover:text-clay transition-colors">
            {meta.sections.passes} ({data.passes.length})
          </a>
          <a href="#itineraries" className="px-3.5 py-1.5 rounded-full bg-wash hover:bg-clay-soft text-ink-2 hover:text-clay transition-colors">
            {meta.sections.itineraries} ({data.itineraries.length})
          </a>
          <a href="#attractions" className="px-3.5 py-1.5 rounded-full bg-wash hover:bg-clay-soft text-ink-2 hover:text-clay transition-colors">
            {meta.sections.attractions} ({data.attractions.length})
          </a>
          <a href="#stations" className="px-3.5 py-1.5 rounded-full bg-wash hover:bg-clay-soft text-ink-2 hover:text-clay transition-colors">
            {meta.sections.stations} ({data.stations.length})
          </a>
        </div>
      </section>

      <section id="routes" className="py-8 border-b border-line scroll-mt-20">
        <h2 className="font-serif text-2xl font-bold text-ink mb-4">
          {meta.sections.routes} ({data.routes.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {data.routes.map((r) => (
            <SeoLink
              key={r.id}
              href={buildSeoPath(lang, `route/${r.id}`)}
              className="rounded-xl border border-line bg-white/75 hover:border-clay/50 px-3.5 py-2.5 transition-colors flex flex-col gap-0.5"
            >
              <span className="font-medium text-[14px] text-ink">{r.name}</span>
              {r.operator && <span className="text-[12px] text-muted">{r.operator}</span>}
            </SeoLink>
          ))}
        </div>
      </section>

      <section id="passes" className="py-8 border-b border-line scroll-mt-20">
        <h2 className="font-serif text-2xl font-bold text-ink mb-4">
          {meta.sections.passes} ({data.passes.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.passes.map((p) => (
            <SeoLink
              key={p.id}
              href={buildSeoPath(lang, `pass/${p.id}`)}
              className="rounded-xl border border-line bg-white/75 hover:border-clay/50 px-4 py-3 transition-colors flex flex-col gap-1"
            >
              <span className="font-medium text-[14.5px] text-ink">{p.name}</span>
              <span className="text-[12.5px] text-muted">
                {p.duration} · ¥{p.adultPrice.toLocaleString('en-US')} {copy.passFrom}
              </span>
            </SeoLink>
          ))}
        </div>
      </section>

      <section id="itineraries" className="py-8 border-b border-line scroll-mt-20">
        <h2 className="font-serif text-2xl font-bold text-ink mb-4">
          {meta.sections.itineraries} ({data.itineraries.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.itineraries.map((tpl) => (
            <SeoLink
              key={tpl.id}
              href={buildSeoPath(lang, `itinerary/${tpl.id}`)}
              className="rounded-xl border border-line bg-white/75 hover:border-clay/50 p-4 transition-colors flex flex-col gap-1"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-[15px] text-ink">{tpl.title}</span>
                <span className="text-[12px] text-clay font-semibold shrink-0">
                  {tpl.days}
                  {copy.daysSuffix}
                </span>
              </div>
              <span className="text-[12.5px] text-muted">{tpl.subtitle}</span>
            </SeoLink>
          ))}
        </div>
      </section>

      <section id="attractions" className="py-8 border-b border-line scroll-mt-20">
        <h2 className="font-serif text-2xl font-bold text-ink mb-4">
          {meta.sections.attractions} ({data.attractions.length})
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {data.attractions.map((a) => (
            <SeoLink
              key={a.id}
              href={buildSeoPath(lang, `attraction/${a.id}`)}
              className="rounded-xl border border-line bg-white/75 hover:border-clay/50 px-3.5 py-2.5 text-[13.5px] font-medium text-ink transition-colors"
            >
              {a.name}
            </SeoLink>
          ))}
        </div>
      </section>

      <section id="stations" className="py-8 scroll-mt-20">
        <h2 className="font-serif text-2xl font-bold text-ink mb-4">
          {meta.sections.stations} ({data.stations.length})
        </h2>
        <div className="flex flex-wrap gap-2">
          {data.stations.map((s) => (
            <SeoLink
              key={s.id}
              href={buildSeoPath(lang, `station/${s.id}`)}
              className="px-3 py-1.5 rounded-lg border border-line bg-white/75 hover:border-clay/50 text-[13px] text-ink transition-colors"
            >
              {s.name}
              {s.isShinkansen ? ' · S' : ''}
            </SeoLink>
          ))}
        </div>
      </section>
    </SeoShell>
  );
}
