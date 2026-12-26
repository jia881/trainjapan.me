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
import { ALL_PASS_IDS, getPassPageData } from '@/lib/seo/data';
import { buildBreadcrumbJsonLd, buildPassJsonLd } from '@/lib/seo/jsonLd';

const LABELS: Record<
  SeoLang,
  {
    titleSuffix: string;
    issuer: string;
    duration: string;
    priceVariants: string;
    dayUnit: string;
    adult: string;
    child: string;
    rules: string;
    coveredRoutes: string;
    coveredLegs: string;
    partialLegs: string;
    extraPay: string;
    verifiedAt: string;
    summary: (name: string, duration: string, minPrice: number, routeCount: number) => string;
  }
> = {
  zh: {
    titleSuffix: '价格、适用线路与回本区间指南',
    issuer: '发行方',
    duration: '可选有效期',
    priceVariants: '票价档位（日元）',
    dayUnit: '天',
    adult: '成人',
    child: '儿童（半价）',
    rules: '使用规则与私铁补票说明',
    coveredRoutes: '覆盖主要铁道路线',
    coveredLegs: '全额覆盖的常见高价区间',
    partialLegs: '部分覆盖区间（需另付私铁/越界段）',
    extraPay: '需另付',
    verifiedAt: '票价核对日期',
    summary: (name, duration, minPrice, count) =>
      `${name}（${duration}，成人 ¥${minPrice.toLocaleString('en-US')} 起）覆盖 ${count} 条图鉴铁道路线。查看各天数售价、私铁补票规则与回本区间测算。`,
  },
  'zh-tw': {
    titleSuffix: '價格、適用路線與回本區間指南',
    issuer: '發行方',
    duration: '可選有效期',
    priceVariants: '票價級距（日圓）',
    dayUnit: '天',
    adult: '成人',
    child: '兒童（半價）',
    rules: '使用規則與私鐵補票說明',
    coveredRoutes: '涵蓋主要鐵道路線',
    coveredLegs: '全額涵蓋的常見高價區間',
    partialLegs: '部分涵蓋區間（需另付私鐵/越界段）',
    extraPay: '需另付',
    verifiedAt: '票價核對日期',
    summary: (name, duration, minPrice, count) =>
      `${name}（${duration}，成人 ¥${minPrice.toLocaleString('en-US')} 起）涵蓋 ${count} 條圖鑑鐵道路線。檢視各天數售價、私鐵補票規則與回本區間試算。`,
  },
  ja: {
    titleSuffix: '料金・利用可能路線・元が取れる区間ガイド',
    issuer: '発売元',
    duration: '有効期間',
    priceVariants: '発売料金（円）',
    dayUnit: '日間',
    adult: '大人',
    child: 'こども（半額）',
    rules: '利用条件・追加運賃の注意点',
    coveredRoutes: '利用可能な主要路線',
    coveredLegs: '全額カバーされる主な区間',
    partialLegs: '一部カバー区間（別途追加運賃が必要）',
    extraPay: '追加負担',
    verifiedAt: '料金確認日',
    summary: (name, duration, minPrice, count) =>
      `${name}（${duration}・大人 ¥${minPrice.toLocaleString('en-US')}〜）は${count}路線に対応。日数別料金、対象路線、注意点・追加運賃をまとめて確認できます。`,
  },
  ko: {
    titleSuffix: '가격·적용 노선·본전 구간 가이드',
    issuer: '발행사',
    duration: '유효 기간',
    priceVariants: '패스 가격(엔)',
    dayUnit: '일',
    adult: '성인',
    child: '어린이(반값)',
    rules: '이용 규정 및 사철 추가 요금 안내',
    coveredRoutes: '이용 가능한 주요 노선',
    coveredLegs: '전액 포함되는 대표 구간',
    partialLegs: '일부 포함 구간(별도 추가 운임 필요)',
    extraPay: '추가 지불',
    verifiedAt: '가격 확인일',
    summary: (name, duration, minPrice, count) =>
      `${name}(${duration}, 성인 ¥${minPrice.toLocaleString('en-US')}부터)는 ${count}개의 주요 철도 노선을 지원합니다. 일수별 가격과 사철 추가 운임 규정을 확인하세요.`,
  },
  en: {
    titleSuffix: 'Prices, Covered Routes & Value Guide',
    issuer: 'Issuer',
    duration: 'Validity Options',
    priceVariants: 'Pass Pricing (JPY)',
    dayUnit: ' Days',
    adult: 'Adult',
    child: 'Child (Half)',
    rules: 'Rules, Exclusions & Private-Line Supplements',
    coveredRoutes: 'Covered Rail Routes',
    coveredLegs: 'Fully Covered High-Value Legs',
    partialLegs: 'Partially Covered Legs (Extra Supplement)',
    extraPay: 'Extra',
    verifiedAt: 'Prices verified',
    summary: (name, duration, minPrice, count) =>
      `${name} (${duration}, from JPY ${minPrice.toLocaleString('en-US')}) covers ${count} featured railway lines in Japan. Compare pass tiers, covered routes, and supplement rules.`,
  },
};

export function generateStaticParams() {
  return SEO_LANGS.flatMap((lang) => ALL_PASS_IDS.map((id) => ({ lang, id })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getPassPageData(id, lang);
  if (!data) return {};

  const l = LABELS[lang];
  const title = `${data.name} — ${l.titleSuffix}`;
  const description = l.summary(
    data.name,
    data.duration,
    data.pass.price.adult,
    data.coveredRoutes.length
  );

  return buildSocialMeta({
    lang,
    subpath: `pass/${id}`,
    title,
    description,
    ogImage: data.ogImage,
    ogAlt: data.name,
  });
}

export default async function PassSeoPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getPassPageData(id, lang);
  if (!data) notFound();

  const meta = SEO_LANG_META[lang];
  const l = LABELS[lang];
  const subpath = `pass/${id}`;

  const breadcrumbs = [
    { name: meta.homeLabel, path: '/' },
    { name: meta.backToDirectory, path: buildSeoPath(lang) },
    { name: meta.sections.passes, path: `${buildSeoPath(lang)}#passes` },
    { name: data.name, path: buildSeoPath(lang, subpath) },
  ];

  const description = l.summary(
    data.name,
    data.duration,
    data.pass.price.adult,
    data.coveredRoutes.length
  );

  const jsonLd = [
    buildBreadcrumbJsonLd(breadcrumbs),
    buildPassJsonLd({
      lang,
      id,
      name: data.name,
      description,
      issuer: data.pass.issuer,
      variants: data.pass.variants,
      image: data.ogImage,
    }),
  ];

  return (
    <SeoShell
      lang={lang}
      subpath={subpath}
      mapHref={buildMapDeepLink(lang, { pass: id })}
      breadcrumbs={breadcrumbs}
      jsonLd={jsonLd}
    >
      <article className="space-y-8">
        <header className="space-y-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-3.5 h-9 rounded-full shrink-0"
              style={{ backgroundColor: data.pass.color }}
            />
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
                {data.name}
              </h1>
              {data.pass.nameEn !== data.name && (
                <p className="text-[14px] text-muted mt-0.5">{data.pass.nameEn}</p>
              )}
            </div>
          </div>

          <p className="text-[15px] leading-relaxed text-ink-2 max-w-3xl">{description}</p>

          <div className="overflow-hidden rounded-2xl border border-line bg-wash aspect-[1200/630] max-w-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.ogImage}
              alt={data.name}
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover"
            />
          </div>
        </header>

        <section className="rounded-2xl border border-line bg-white/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-6 text-[14px]">
            <div>
              <div className="text-[12px] text-muted">{l.issuer}</div>
              <div className="font-medium text-ink mt-0.5">{data.pass.issuer}</div>
            </div>
            <div>
              <div className="text-[12px] text-muted">{l.duration}</div>
              <div className="font-medium text-ink mt-0.5">{data.duration}</div>
            </div>
          </div>

          <div>
            <h2 className="font-serif text-lg font-bold text-ink mb-2.5">{l.priceVariants}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {data.pass.variants.map((v) => (
                <div
                  key={v.days}
                  className="rounded-xl border border-line bg-wash/70 px-4 py-3 flex flex-col gap-1"
                >
                  <span className="text-[13px] font-semibold text-clay">
                    {v.days}
                    {l.dayUnit}
                  </span>
                  <span className="text-[18px] font-bold text-ink tabular-nums">
                    {l.adult} ¥{v.adult.toLocaleString('en-US')}
                  </span>
                  <span className="text-[12.5px] text-muted tabular-nums">
                    {l.child} ¥{Math.round(v.adult / 2).toLocaleString('en-US')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {data.note && (
            <div className="pt-2 border-t border-line">
              <h2 className="font-serif text-lg font-bold text-ink mb-1.5">{l.rules}</h2>
              <p className="text-[14px] text-ink-2 leading-relaxed">{data.note}</p>
            </div>
          )}
        </section>

        {data.coveredRoutes.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">
              {l.coveredRoutes} ({data.coveredRoutes.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {data.coveredRoutes.map((r) => (
                <SeoLink
                  key={r.id}
                  href={buildSeoPath(lang, `route/${r.id}`)}
                  className="rounded-xl border border-line bg-white/80 hover:border-clay/50 px-3.5 py-2.5 transition-colors flex flex-col gap-0.5"
                >
                  <span className="font-medium text-[14px] text-ink">{r.name}</span>
                  {r.operator && <span className="text-[12px] text-muted">{r.operator}</span>}
                </SeoLink>
              ))}
            </div>
          </section>
        )}

        {data.coveredLegs.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.coveredLegs}</h2>
            <div className="overflow-x-auto rounded-xl border border-line bg-white/80">
              <table className="w-full text-left text-[13.5px]">
                <tbody className="divide-y divide-line">
                  {data.coveredLegs.slice(0, 16).map((leg) => (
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

        {data.partialLegs.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.partialLegs}</h2>
            <div className="overflow-x-auto rounded-xl border border-line bg-white/80">
              <table className="w-full text-left text-[13.5px]">
                <tbody className="divide-y divide-line">
                  {data.partialLegs.map((leg) => (
                    <tr key={leg.id}>
                      <td className="px-4 py-2.5 font-medium text-ink whitespace-nowrap">
                        {leg.from} → {leg.to}
                      </td>
                      <td className="px-4 py-2.5 text-muted">{leg.note || leg.train}</td>
                      <td className="px-4 py-2.5 font-semibold text-clay tabular-nums text-right whitespace-nowrap">
                        {l.extraPay} ¥{leg.extraYen.toLocaleString('en-US')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <p className="text-[12px] text-faint">
          {l.verifiedAt}: {data.pass.verifiedAt}
        </p>
      </article>
    </SeoShell>
  );
}
