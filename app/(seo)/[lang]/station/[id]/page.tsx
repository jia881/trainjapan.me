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
import { ALL_INDEXED_STATION_IDS, getStationPageData } from '@/lib/seo/data';
import { buildBreadcrumbJsonLd, buildStationJsonLd } from '@/lib/seo/jsonLd';

const LABELS: Record<
  SeoLang,
  {
    stationSuffix: string;
    titleSuffix: string;
    shinkansen: string;
    hub: string;
    coords: string;
    routes: string;
    boundary: string;
    ekiben: string;
    facilities: string;
    fares: string;
    summary: (name: string, routeCount: number, isShinkansen: boolean) => string;
  }
> = {
  zh: {
    stationSuffix: '站',
    titleSuffix: '铁道换乘、列车路线与 JR Pass 指南',
    shinkansen: '新干线停靠站',
    hub: '核心交通枢纽',
    coords: '车站坐标',
    routes: '经停主要路线',
    boundary: 'JR Pass 边界与私铁补票提示',
    ekiben: '站内特色便当与设施',
    facilities: '站内服务',
    fares: '从本站出发/抵达的常见区间票价',
    summary: (name, count, isS) =>
      `${name}站是日本${isS ? '新干线及干线' : '重要铁道'}节点，接入 ${count} 条图鉴线路。查看经停列车、参考票价、站内便当与 JR Pass 适用规则。`,
  },
  'zh-tw': {
    stationSuffix: '站',
    titleSuffix: '鐵道轉乘、列車路線與 JR Pass 指南',
    shinkansen: '新幹線停靠站',
    hub: '核心交通樞紐',
    coords: '車站座標',
    routes: '經停主要路線',
    boundary: 'JR Pass 邊界與私鐵補票提示',
    ekiben: '站內特色便當與設施',
    facilities: '站內服務',
    fares: '從本站出發/抵達的常見區間票價',
    summary: (name, count, isS) =>
      `${name}站是日本${isS ? '新幹線及幹線' : '重要鐵道'}節點，接入 ${count} 條圖鑑路線。檢視經停列車、參考票價、站內便當與 JR Pass 適用規則。`,
  },
  ja: {
    stationSuffix: '駅',
    titleSuffix: '乗り入れ路線・運賃・駅弁・JRパスガイド',
    shinkansen: '新幹線停車駅',
    hub: '主要ターミナル駅',
    coords: '座標',
    routes: '乗り入れ路線',
    boundary: 'JRパス境界・私鉄追加運賃の注意点',
    ekiben: 'おすすめ駅弁・駅設備',
    facilities: '駅設備',
    fares: '主な発着区間の参考運賃',
    summary: (name, count, isS) =>
      `${name}駅（${isS ? '新幹線停車駅' : '主要駅'}）の乗り入れ${count}路線、主な区間の参考運賃、駅弁情報、JRパス適用条件をまとめています。`,
  },
  ko: {
    stationSuffix: '역',
    titleSuffix: '환승 노선·운임·에키벤·JR 패스 가이드',
    shinkansen: '신칸센 정차역',
    hub: '주요 환승 거점',
    coords: '역 좌표',
    routes: '연계 주요 노선',
    boundary: 'JR 패스 경계 및 사철 추가 운임 안내',
    ekiben: '추천 에키벤 및 역내 시설',
    facilities: '역내 편의시설',
    fares: '주요 출발·도착 구간 참고 운임',
    summary: (name, count, isS) =>
      `${name}역(${isS ? '신칸센 정차역' : '주요 역'})은 ${count}개의 주요 철도 노선이 연결된 거점입니다. 정차 열차, 참고 운임, 에키벤 및 JR 패스 적용 조건을 확인하세요.`,
  },
  en: {
    stationSuffix: ' Station',
    titleSuffix: 'Rail Lines, Fares, Ekiben & JR Pass Guide',
    shinkansen: 'Shinkansen Stop',
    hub: 'Major Rail Hub',
    coords: 'Coordinates',
    routes: 'Connecting Rail Routes',
    boundary: 'JR Pass Boundary & Private Segment Note',
    ekiben: 'Local Ekiben & Station Facilities',
    facilities: 'Facilities',
    fares: 'Common Point-to-Point Fares',
    summary: (name, count, isS) =>
      `${name} Station${isS ? ' (Shinkansen stop)' : ''} connects ${count} featured rail lines in Japan. View connecting trains, sample fares, ekiben tips, and JR Pass rules.`,
  },
};

export function generateStaticParams() {
  return SEO_LANGS.flatMap((lang) => ALL_INDEXED_STATION_IDS.map((id) => ({ lang, id })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getStationPageData(id, lang);
  if (!data) return {};

  const l = LABELS[lang];
  const fullName = `${data.name}${l.stationSuffix}`;
  const title = `${fullName} — ${l.titleSuffix}`;
  const description = l.summary(data.name, data.connectingRoutes.length, data.station.isShinkansen);

  return buildSocialMeta({
    lang,
    subpath: `station/${id}`,
    title,
    description,
    ogImage: data.ogImage,
    ogAlt: fullName,
  });
}

export default async function StationSeoPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang: rawLang, id } = await params;
  const lang = resolveSeoLang(rawLang);
  const data = getStationPageData(id, lang);
  if (!data) notFound();

  const meta = SEO_LANG_META[lang];
  const l = LABELS[lang];
  const fullName = `${data.name}${l.stationSuffix}`;
  const subpath = `station/${id}`;

  const breadcrumbs = [
    { name: meta.homeLabel, path: '/' },
    { name: meta.backToDirectory, path: buildSeoPath(lang) },
    { name: meta.sections.stations, path: `${buildSeoPath(lang)}#stations` },
    { name: fullName, path: buildSeoPath(lang, subpath) },
  ];

  const jsonLd = [
    buildBreadcrumbJsonLd(breadcrumbs),
    buildStationJsonLd({
      lang,
      id,
      name: fullName,
      jaName: data.station.ja,
      lat: data.station.lat,
      lng: data.station.lng,
      image: data.ogImage,
    }),
  ];

  return (
    <SeoShell
      lang={lang}
      subpath={subpath}
      mapHref={buildMapDeepLink(lang, { station: id })}
      breadcrumbs={breadcrumbs}
      jsonLd={jsonLd}
    >
      <article className="space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {fullName}
            </h1>
            {data.station.isShinkansen && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-800 border border-emerald-500/25 text-[12px] font-medium">
                {l.shinkansen}
              </span>
            )}
            {data.station.tier === 'hub' && (
              <span className="px-2.5 py-0.5 rounded-full bg-wash border border-line text-[12px] text-muted font-medium">
                {l.hub}
              </span>
            )}
          </div>
          <p className="text-[13.5px] text-muted">
            {data.station.ja} · {l.coords}: {data.station.lat.toFixed(4)}°N, {data.station.lng.toFixed(4)}°E
          </p>
          <p className="text-[15px] leading-relaxed text-ink-2 max-w-3xl">
            {l.summary(data.name, data.connectingRoutes.length, data.station.isShinkansen)}
          </p>
        </header>

        {data.boundaryNote && (
          <section className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 space-y-2.5">
            <h2 className="font-serif text-lg font-bold text-amber-950">{l.boundary}</h2>
            <p className="text-[14px] text-amber-950/90 leading-relaxed">{data.boundaryNote}</p>
            {data.boundaryPasses.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {data.boundaryPasses.map((p) => (
                  <SeoLink
                    key={p.id}
                    href={buildSeoPath(lang, `pass/${p.id}`)}
                    className="px-2.5 py-1 rounded-lg bg-paper border border-amber-500/30 text-[12.5px] text-ink hover:text-clay transition-colors"
                  >
                    {p.name}
                  </SeoLink>
                ))}
              </div>
            )}
          </section>
        )}

        {data.connectingRoutes.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">
              {l.routes} ({data.connectingRoutes.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.connectingRoutes.map((r) => (
                <SeoLink
                  key={r.id}
                  href={buildSeoPath(lang, `route/${r.id}`)}
                  className="rounded-xl border border-line bg-white/80 hover:border-clay/50 p-4 transition-colors flex flex-col gap-1"
                >
                  <span className="font-medium text-[14.5px] text-ink">{r.name}</span>
                  {(r.operator || r.duration) && (
                    <span className="text-[12.5px] text-muted">
                      {[r.operator, r.duration].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </SeoLink>
              ))}
            </div>
          </section>
        )}

        {data.guide && (
          <section className="rounded-2xl border border-line bg-white/80 p-5 sm:p-6 space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.ekiben}</h2>
            {data.guide.ekibenName && (
              <div className="space-y-1">
                <div className="font-semibold text-[15px] text-ink">
                  {data.guide.ekibenName}
                  {data.guide.ekibenJa && data.guide.ekibenJa !== data.guide.ekibenName && (
                    <span className="ml-2 text-[13px] font-normal text-muted">
                      {data.guide.ekibenJa}
                    </span>
                  )}
                </div>
                {data.guide.ekibenNote && (
                  <p className="text-[14px] text-ink-2 leading-relaxed">{data.guide.ekibenNote}</p>
                )}
              </div>
            )}
            {data.guide.facilities.length > 0 && (
              <div className="pt-1">
                <div className="text-[12px] text-muted mb-2">{l.facilities}</div>
                <div className="flex flex-wrap gap-2">
                  {data.guide.facilities.map((fac) => (
                    <span
                      key={fac}
                      className="px-3 py-1 rounded-full bg-wash border border-line text-[13px] text-ink-2"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {data.legs.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-ink">{l.fares}</h2>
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
