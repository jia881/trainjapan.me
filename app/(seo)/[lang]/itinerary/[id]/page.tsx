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
import { ALL_ITINERARY_IDS, getItineraryPageData } from '@/lib/seo/data';
import { buildBreadcrumbJsonLd, buildItineraryJsonLd } from '@/lib/seo/jsonLd';

const LABELS: Record<
  SeoLang,
  {
    titleSuffix: string;
    daysLabel: string;
    totalFare: string;
    importCta: string;
    schedule: string;
    dayLabel: (d: number) => string;
    routes: string;
    passes: string;
  }
> = {
  zh: {
    titleSuffix: '日本铁道行程与 JR Pass 回本测算',
    daysLabel: '行程天数',
    totalFare: '单买参考总票价',
    importCta: '一键导入地图测算 JR Pass',
    schedule: '逐日乘车安排',
    dayLabel: (d) => `第 ${d} 天`,
    routes: '涉及主要铁道路线',
    passes: '可对比的 JR Pass 周游券',
  },
  'zh-tw': {
    titleSuffix: '日本鐵道行程與 JR Pass 回本試算',
    daysLabel: '行程天數',
    totalFare: '單買參考總票價',
    importCta: '一鍵匯入地圖試算 JR Pass',
    schedule: '逐日乘車安排',
    dayLabel: (d) => `第 ${d} 天`,
    routes: '涉及主要鐵道路線',
    passes: '可比較的 JR Pass 周遊券',
  },
  ja: {
    titleSuffix: '日本鉄道モデルコース・JRパス比較',
    daysLabel: '日程',
    totalFare: '通常きっぷ合計目安',
    importCta: '地図に取り込んで JRパスを比較する',
    schedule: '日別ルート・参考運賃',
    dayLabel: (d) => `Day ${d}`,
    routes: '利用する主な鉄道路線',
    passes: '比較対象の JRパス',
  },
  ko: {
    titleSuffix: '일본 철도 일정 & JR 패스 본전 계산',
    daysLabel: '여행 일수',
    totalFare: '개별 발권 참고 총액',
    importCta: '지도로 가져와 JR 패스 비교하기',
    schedule: '일차별 탑승 일정',
    dayLabel: (d) => `${d}일차`,
    routes: '이용 주요 철도 노선',
    passes: '비교 가능한 JR 패스',
  },
  en: {
    titleSuffix: 'Japan Rail Itinerary & JR Pass Breakdown',
    daysLabel: 'Duration',
    totalFare: 'Regular Ticket Total',
    importCta: 'Import into Interactive Map & JR Pass Calculator',
    schedule: 'Day-by-Day Train Legs',
    dayLabel: (d) => `Day ${d}`,
    routes: 'Featured Rail Routes',
    passes: 'JR Passes to Compare',
  },
};

export function generateStaticParams() {
  return SEO_LANGS.flatMap((lang) => ALL_ITINERARY_IDS.map((id) => ({ lang, id })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getItineraryPageData(id, lang);
  if (!data) return {};

  const l = LABELS[lang];
  const title = `${data.title} — ${l.titleSuffix}`;
  return buildSocialMeta({
    lang,
    subpath: `itinerary/${id}`,
    title,
    description: `${data.subtitle} (${data.template.days}D · ¥${data.totalRegularFare.toLocaleString('en-US')})`,
    ogImage: data.ogImage,
    ogAlt: data.title,
  });
}

export default async function ItinerarySeoPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getItineraryPageData(id, lang);
  if (!data) notFound();

  const meta = SEO_LANG_META[lang];
  const l = LABELS[lang];
  const subpath = `itinerary/${id}`;
  const mapImportHref = buildMapDeepLink(lang, {}, data.tripHash);

  const breadcrumbs = [
    { name: meta.homeLabel, path: '/' },
    { name: meta.backToDirectory, path: buildSeoPath(lang) },
    { name: meta.sections.itineraries, path: `${buildSeoPath(lang)}#itineraries` },
    { name: data.title, path: buildSeoPath(lang, subpath) },
  ];

  const jsonLd = [
    buildBreadcrumbJsonLd(breadcrumbs),
    buildItineraryJsonLd({
      lang,
      id,
      name: data.title,
      description: data.subtitle,
      image: data.ogImage,
      stops: data.legs.map((leg) => `${leg.from} → ${leg.to}`),
    }),
  ];

  return (
    <SeoShell
      lang={lang}
      subpath={subpath}
      mapHref={mapImportHref}
      breadcrumbs={breadcrumbs}
      jsonLd={jsonLd}
    >
      <article className="space-y-8">
        <header className="space-y-4">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            {data.title}
          </h1>
          <p className="text-[15.5px] leading-relaxed text-ink-2 max-w-3xl">{data.subtitle}</p>

          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-xl border border-line bg-white/80 px-4 py-2.5">
              <div className="text-[11.5px] text-muted">{l.daysLabel}</div>
              <div className="font-serif text-lg font-bold text-ink tabular-nums">
                {data.template.days}D
              </div>
            </div>
            <div className="rounded-xl border border-line bg-white/80 px-4 py-2.5">
              <div className="text-[11.5px] text-muted">{l.totalFare}</div>
              <div className="font-serif text-lg font-bold text-clay tabular-nums">
                ¥{data.totalRegularFare.toLocaleString('en-US')}
              </div>
            </div>
            <SeoLink
              href={mapImportHref}
              className="inline-flex items-center h-11 px-5 rounded-full bg-clay hover:bg-clay-deep text-white text-[13.5px] font-medium transition-colors"
            >
              {l.importCta} →
            </SeoLink>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-wash aspect-[1200/630] max-w-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.ogImage}
              alt={data.title}
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover"
            />
          </div>
        </header>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-ink">{l.schedule}</h2>
          <div className="overflow-x-auto rounded-xl border border-line bg-white/80">
            <table className="w-full text-left text-[13.5px]">
              <tbody className="divide-y divide-line">
                {data.legs.map((leg, idx) => (
                  <tr key={`${leg.id}-${idx}`}>
                    <td className="px-4 py-3 font-semibold text-clay whitespace-nowrap tabular-nums">
                      {l.dayLabel(leg.day)}
                    </td>
                    <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                      {leg.from} → {leg.to}
                    </td>
                    <td className="px-4 py-3 text-muted">{leg.train}</td>
                    <td className="px-4 py-3 text-muted whitespace-nowrap">{leg.duration}</td>
                    <td className="px-4 py-3 font-semibold text-ink tabular-nums text-right whitespace-nowrap">
                      ¥{leg.fare.toLocaleString('en-US')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {data.routes.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.routes}</h2>
            <div className="flex flex-wrap gap-2">
              {data.routes.map((r) => (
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

        {data.candidatePasses.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.passes}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.candidatePasses.map((p) => (
                <SeoLink
                  key={p.id}
                  href={buildSeoPath(lang, `pass/${p.id}`)}
                  className="rounded-xl border border-line bg-white/80 hover:border-clay/50 p-3.5 transition-colors flex flex-col gap-1"
                >
                  <span className="font-medium text-[14px] text-ink">{p.name}</span>
                  <span className="text-[12.5px] text-muted">
                    {p.duration} · ¥{p.adultPrice.toLocaleString('en-US')}
                  </span>
                </SeoLink>
              ))}
            </div>
          </section>
        )}
      </article>
    </SeoShell>
  );
}
