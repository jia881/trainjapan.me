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
import { ALL_ROUTE_IDS, getRoutePageData } from '@/lib/seo/data';
import { buildBreadcrumbJsonLd, buildRouteJsonLd } from '@/lib/seo/jsonLd';

const LABELS: Record<
  SeoLang,
  {
    titleSuffix: string;
    operator: string;
    duration: string;
    fare: string;
    frequency: string;
    reservation: string;
    passCoverage: string;
    stops: string;
    trainTypes: string;
    scenicTips: string;
    amenities: string;
    passes: string;
    stations: string;
    fareLegs: string;
    officialSite: string;
    bookingSite: string;
    verifiedAt: string;
  }
> = {
  zh: {
    titleSuffix: '路线时刻、票价与 JR Pass 攻略',
    operator: '运营公司',
    duration: '参考耗时',
    fare: '参考票价',
    frequency: '发车频率',
    reservation: '座席与预约',
    passCoverage: '周游券适用',
    stops: '主要停靠站',
    trainTypes: '运行车次与列车等级',
    scenicTips: '绝景区间与选座建议',
    amenities: '车厢设施与特色',
    passes: '适用 JR Pass 周游券',
    stations: '沿线核心车站指南',
    fareLegs: '常见区间参考票价',
    officialSite: '查看官方线路介绍',
    bookingSite: '官方在线预约',
    verifiedAt: '信息核对日期',
  },
  'zh-tw': {
    titleSuffix: '路線時刻、票價與 JR Pass 攻略',
    operator: '營運公司',
    duration: '參考耗時',
    fare: '參考票價',
    frequency: '發車頻率',
    reservation: '座席與預約',
    passCoverage: '周遊券適用',
    stops: '主要停靠站',
    trainTypes: '運行車次與列車等級',
    scenicTips: '絕景區間與選座建議',
    amenities: '車廂設施與特色',
    passes: '適用 JR Pass 周遊券',
    stations: '沿線核心車站指南',
    fareLegs: '常見區間參考票價',
    officialSite: '檢視官方路線介紹',
    bookingSite: '官方線上預約',
    verifiedAt: '資訊核對日期',
  },
  ja: {
    titleSuffix: '路線ガイド・停車駅・料金・JRパス対応',
    operator: '運行会社',
    duration: '所要時間',
    fare: '参考運賃',
    frequency: '運行本数',
    reservation: '座席・予約',
    passCoverage: 'JRパス適用',
    stops: '主な停車駅',
    trainTypes: '列車種別・編成',
    scenicTips: '車窓ハイライト・おすすめ座席',
    amenities: '車内設備・特徴',
    passes: '利用可能な JRパス',
    stations: '沿線の主要駅ガイド',
    fareLegs: '主な区間の参考運賃',
    officialSite: '公式サイトを見る',
    bookingSite: '公式オンライン予約',
    verifiedAt: '情報確認日',
  },
  ko: {
    titleSuffix: '노선도·정차역·운임·JR 패스 가이드',
    operator: '운영사',
    duration: '소요 시간',
    fare: '참고 운임',
    frequency: '운행 간격',
    reservation: '좌석 및 예약',
    passCoverage: 'JR 패스 적용',
    stops: '주요 정차역',
    trainTypes: '운행 열차 및 등급',
    scenicTips: '절경 구간 및 좌석 추천',
    amenities: '차내 시설 및 특징',
    passes: '적용 가능한 JR 패스',
    stations: '연선 주요 역 가이드',
    fareLegs: '주요 구간 참고 운임',
    officialSite: '공식 노선 페이지',
    bookingSite: '공식 온라인 예약',
    verifiedAt: '정보 확인일',
  },
  en: {
    titleSuffix: 'Route Map, Stops, Fares & JR Pass Guide',
    operator: 'Operator',
    duration: 'Typical Duration',
    fare: 'Reference Fare',
    frequency: 'Frequency',
    reservation: 'Seating & Reservation',
    passCoverage: 'Rail Pass Coverage',
    stops: 'Major Stops',
    trainTypes: 'Train Services & Types',
    scenicTips: 'Scenic Highlights & Seat Tips',
    amenities: 'Onboard Amenities',
    passes: 'Compatible JR Passes',
    stations: 'Major Stations on This Line',
    fareLegs: 'Popular Point-to-Point Fares',
    officialSite: 'Official Operator Page',
    bookingSite: 'Official Reservation Portal',
    verifiedAt: 'Data verified',
  },
};

export function generateStaticParams() {
  return SEO_LANGS.flatMap((lang) => ALL_ROUTE_IDS.map((id) => ({ lang, id })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getRoutePageData(id, lang);
  if (!data) return {};
  const l = LABELS[lang];
  const title = `${data.title} — ${l.titleSuffix}`;
  const description = `${data.description} ${data.duration ? `${l.duration}: ${data.duration}. ` : ''}${
    data.passCoverage ? `${l.passCoverage}: ${data.passCoverage}.` : ''
  }`.slice(0, 180);

  return buildSocialMeta({
    lang,
    subpath: `route/${id}`,
    title,
    description,
    ogImage: data.ogImage,
    ogAlt: data.title,
  });
}

export default async function RouteSeoPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getRoutePageData(id, lang);
  if (!data) notFound();

  const meta = SEO_LANG_META[lang];
  const l = LABELS[lang];
  const subpath = `route/${id}`;
  const breadcrumbs = [
    { name: meta.homeLabel, path: '/' },
    { name: meta.backToDirectory, path: buildSeoPath(lang) },
    { name: meta.sections.routes, path: `${buildSeoPath(lang)}#routes` },
    { name: data.title, path: buildSeoPath(lang, subpath) },
  ];

  const jsonLd = [
    buildBreadcrumbJsonLd(breadcrumbs),
    buildRouteJsonLd({
      lang,
      id,
      name: data.title,
      description: data.description,
      operator: data.operator,
      stops: data.stops,
      image: data.ogImage,
      website: data.website,
    }),
  ];

  const facts: [string, string | undefined][] = [
    [l.operator, data.operator],
    [l.duration, data.duration],
    [l.fare, data.fare],
    [l.frequency, data.frequency],
    [l.reservation, data.reservation],
    [l.passCoverage, data.passCoverage],
  ];

  return (
    <SeoShell
      lang={lang}
      subpath={subpath}
      mapHref={buildMapDeepLink(lang, { route: id })}
      breadcrumbs={breadcrumbs}
      jsonLd={jsonLd}
    >
      <article className="space-y-8">
        <header className="space-y-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {data.title}
            </h1>
            {data.names && (
              <p className="mt-1.5 text-[14px] text-muted">
                {[data.names.ja, data.names.en].filter((x) => x && x !== data.title).join(' · ')}
              </p>
            )}
          </div>

          <p className="text-[15.5px] leading-relaxed text-ink-2 max-w-3xl">
            {data.description}
          </p>

          {data.images.length > 0 && (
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
                    alt={`${data.title} ${idx + 1}`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </header>

        <section className="rounded-2xl border border-line bg-white/80 p-5 sm:p-6">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {facts.map(([label, val]) =>
              val ? (
                <div key={label}>
                  <dt className="text-[12px] text-muted">{label}</dt>
                  <dd className="text-[14.5px] text-ink font-medium mt-0.5 leading-relaxed">
                    {val}
                  </dd>
                </div>
              ) : null
            )}
          </dl>

          {(data.website || data.ops?.bookingUrl) && (
            <div className="mt-5 pt-4 border-t border-line flex flex-wrap gap-3 text-[13px]">
              {data.website && (
                <a
                  href={data.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-line bg-wash hover:border-clay/50 text-ink hover:text-clay transition-colors"
                >
                  {l.officialSite} ↗
                </a>
              )}
              {data.ops?.bookingUrl && (
                <a
                  href={data.ops.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-clay/30 bg-clay-soft text-clay hover:bg-clay hover:text-white transition-colors"
                >
                  {data.ops.bookingName || l.bookingSite} ↗
                </a>
              )}
            </div>
          )}
        </section>

        {data.stops.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.stops}</h2>
            <ol className="flex flex-wrap items-center gap-2">
              {data.stops.map((stop, idx) => (
                <li
                  key={`${stop}-${idx}`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-line bg-white/80 text-[13.5px] text-ink"
                >
                  <span className="text-[11px] font-semibold text-clay tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{stop}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {data.trainTypes.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.trainTypes}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.trainTypes.map((tt) => (
                <div
                  key={tt.name}
                  className="rounded-xl border border-line bg-white/80 p-4 space-y-1"
                >
                  <h3 className="font-semibold text-[14.5px] text-ink">{tt.name}</h3>
                  <p className="text-[13.5px] text-ink-2 leading-relaxed">{tt.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {(data.scenic.length > 0 || data.ops?.scenicSeatTip) && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.scenicTips}</h2>
            {data.ops?.scenicSeatTip && (
              <p className="rounded-xl border border-clay/25 bg-clay-soft/60 px-4 py-3 text-[14px] text-ink leading-relaxed">
                {data.ops.scenicSeatTip}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data.scenic.map((sc) => (
                <div key={sc.id} className="rounded-xl border border-line bg-white/80 p-4 space-y-1">
                  <h3 className="font-semibold text-[14.5px] text-ink">{sc.title}</h3>
                  <p className="text-[13.5px] text-ink-2 leading-relaxed">{sc.description}</p>
                  {sc.seatSide && (
                    <p className="text-[12px] text-clay font-medium pt-1">{sc.seatSide}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {data.amenities.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.amenities}</h2>
            <div className="flex flex-wrap gap-2">
              {data.amenities.map((a) => (
                <span
                  key={a}
                  className="px-3 py-1 rounded-full bg-wash border border-line text-[13px] text-ink-2"
                >
                  {a}
                </span>
              ))}
            </div>
          </section>
        )}

        {data.coveringPasses.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.passes}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.coveringPasses.map((p) => (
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

        {data.relatedLegs.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.fareLegs}</h2>
            <div className="overflow-x-auto rounded-xl border border-line bg-white/80">
              <table className="w-full text-left text-[13.5px]">
                <tbody className="divide-y divide-line">
                  {data.relatedLegs.map((leg) => (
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

        {data.relatedStations.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.stations}</h2>
            <div className="flex flex-wrap gap-2">
              {data.relatedStations.map((st) => (
                <SeoLink
                  key={st.id}
                  href={buildSeoPath(lang, `station/${st.id}`)}
                  className="px-3 py-1.5 rounded-lg border border-line bg-white/80 hover:border-clay/50 text-[13px] text-ink transition-colors"
                >
                  {st.name}
                </SeoLink>
              ))}
            </div>
          </section>
        )}

        <p className="text-[12px] text-faint">
          {l.verifiedAt}: {data.verifiedAt}
        </p>
      </article>
    </SeoShell>
  );
}
