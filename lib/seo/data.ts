import rawRouteDetails from '@/data/route_details.json';
import rawAttractions from '@/data/attractions.json';
import zhTwBundle from '@/data/i18n/zh-TW.json';
import jaBundle from '@/data/i18n/ja.json';
import koBundle from '@/data/i18n/ko.json';
import enBundle from '@/data/i18n/en.json';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { JR_PASSES, PASS_BY_ID, type JrPass } from '@/data/jr_passes';
import { FARE_LEGS, FARE_LEG_BY_ID, FARES_VERIFIED_AT, type FareLeg } from '@/data/fare_legs';
import { ROUTE_OPERATIONS } from '@/data/rail_calendar';
import { SCENIC_CORRIDORS } from '@/data/scenic_corridors';
import { STATION_GUIDES } from '@/data/station_ekiben';
import { TRIP_TEMPLATES, type TripTemplate } from '@/data/trip_templates';
import {
  RAIL_STATIONS,
  STATION_BY_ID,
  findLegsForAttraction,
  findStationByName,
  getStationFareLegs,
  type RailStation,
} from '@/lib/stationsData';
import type { LocalizedDataBundle } from '@/lib/i18n/dataTypes';
import type { SeoLang } from './config';

export interface RawRouteDetail {
  id: string;
  name: string;
  duration: string;
  stops: string[];
  trainTypes: { name: string; desc: string }[];
  description: string;
  images: string[];
  operator?: string;
  fare?: string;
  frequency?: string;
  reservation?: string;
  passCoverage?: string;
  amenities?: string[];
  website?: string;
  verifiedAt?: string;
}

export interface RawAttraction {
  id: string;
  name: string;
  lng: number;
  lat: number;
  image: string;
  images?: string[];
  description: string;
  season_tags: ('spring' | 'summer' | 'autumn' | 'winter')[];
  category: string;
  minZoom?: number;
}

const ROUTE_DETAILS = rawRouteDetails as Record<string, RawRouteDetail>;
const ATTRACTIONS = rawAttractions as RawAttraction[];
const ATTRACTION_BY_ID: Record<string, RawAttraction> = Object.fromEntries(
  ATTRACTIONS.map((a) => [a.id, a])
);

const BUNDLES: Record<SeoLang, LocalizedDataBundle | null> = {
  zh: null,
  'zh-tw': zhTwBundle as LocalizedDataBundle,
  ja: jaBundle as LocalizedDataBundle,
  ko: koBundle as LocalizedDataBundle,
  en: enBundle as LocalizedDataBundle,
};

export function getBundle(lang: SeoLang): LocalizedDataBundle | null {
  return BUNDLES[lang];
}

function splitTitle(raw: string): { title: string; subtitle: string | null } {
  const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!m) return { title: raw.trim(), subtitle: null };
  return { title: m[1].trim(), subtitle: m[2].trim() };
}

export function getSeoRouteName(routeId: string, lang: SeoLang): string {
  const tr = ROUTE_TRANSLATIONS[routeId];
  if (tr) {
    if (lang === 'zh-tw') return splitTitle(tr.zhHant || tr.zh).title;
    if (lang === 'ja') return tr.ja;
    if (lang === 'ko') return tr.ko || tr.en;
    if (lang === 'en') return tr.en;
    return splitTitle(tr.zh).title;
  }
  const detail = ROUTE_DETAILS[routeId];
  return detail ? splitTitle(detail.name).title : routeId;
}

export function getSeoStationName(station: RailStation, lang: SeoLang): string {
  const bundle = getBundle(lang);
  if (bundle?.stations?.[station.id]) return bundle.stations[station.id];
  if (lang === 'ja') return station.ja;
  if (lang === 'en' || lang === 'ko') {
    return station.id
      .split('-')
      .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ''))
      .join(' ');
  }
  return station.name;
}

export function getSeoAttractionName(attr: RawAttraction, lang: SeoLang): string {
  const bundle = getBundle(lang);
  if (bundle?.attractions?.[attr.id]?.name) return bundle.attractions[attr.id].name!;
  const parsed = splitTitle(attr.name);
  if (lang === 'en' && parsed.subtitle) return parsed.subtitle;
  return parsed.title;
}

export function getSeoPassName(pass: JrPass, lang: SeoLang): string {
  const bundle = getBundle(lang);
  if (bundle?.jrPasses?.[pass.id]?.name) return bundle.jrPasses[pass.id].name!;
  if (lang === 'en') return pass.nameEn;
  return pass.name;
}

export function getSeoTemplateMeta(tpl: TripTemplate, lang: SeoLang): { title: string; subtitle: string } {
  const bundle = getBundle(lang);
  const loc = bundle?.tripTemplates?.[tpl.id];
  return {
    title: loc?.name || tpl.title,
    subtitle: loc?.subtitle || tpl.highlight,
  };
}

export function getSeoFareLeg(leg: FareLeg, lang: SeoLang) {
  const loc = getBundle(lang)?.fareLegs?.[leg.id];
  return {
    ...leg,
    from: loc?.from || leg.from,
    to: loc?.to || leg.to,
    train: loc?.train || leg.train,
    duration: loc?.duration || leg.duration,
    note: loc?.note ?? leg.note,
  };
}

// ---- Entity inventories for static generation ----

export const ALL_ROUTE_IDS: string[] = Object.keys(ROUTE_DETAILS);
export const ALL_PASS_IDS: string[] = JR_PASSES.map((p) => p.id);
export const ALL_ATTRACTION_IDS: string[] = ATTRACTIONS.map((a) => a.id);
export const ALL_ITINERARY_IDS: string[] = TRIP_TEMPLATES.map((t) => t.id);

const FARE_LEG_STATION_IDS = new Set<string>();
for (const leg of FARE_LEGS) {
  const f = findStationByName(leg.from);
  const t = findStationByName(leg.to);
  if (f) FARE_LEG_STATION_IDS.add(f.id);
  if (t) FARE_LEG_STATION_IDS.add(t.id);
}

/**
 * Curated high-information stations (hubs, stations with ekiben/facility guides,
 * JR Pass boundary notes, or fare-leg endpoints) to avoid thin-content dilution.
 */
export const INDEXED_STATIONS: RailStation[] = RAIL_STATIONS.filter(
  (st) =>
    st.tier === 'hub' ||
    Boolean(STATION_GUIDES[st.id]) ||
    Boolean(st.boundaryNote) ||
    FARE_LEG_STATION_IDS.has(st.id)
);

export const INDEXED_STATION_ID_SET = new Set(INDEXED_STATIONS.map((s) => s.id));
export const ALL_INDEXED_STATION_IDS: string[] = INDEXED_STATIONS.map((s) => s.id);

// ---- View models for each SEO page ----

export function getRoutePageData(routeId: string, lang: SeoLang) {
  const raw = ROUTE_DETAILS[routeId];
  if (!raw) return null;

  const bundle = getBundle(lang);
  const loc = bundle?.routeDetails?.[routeId];
  const ops = ROUTE_OPERATIONS[routeId];
  const locOp = bundle?.railOps?.[routeId];
  const title = getSeoRouteName(routeId, lang);
  const tr = ROUTE_TRANSLATIONS[routeId];

  const coveringPasses = JR_PASSES.filter((p) =>
    p.coveredRouteIds.some((cid) => cid === routeId || cid.startsWith(`${routeId}-`))
  ).map((p) => ({
    id: p.id,
    name: getSeoPassName(p, lang),
    adultPrice: p.price.adult,
    duration: bundle?.jrPasses?.[p.id]?.duration || p.duration,
    color: p.color,
  }));

  const relatedStations = INDEXED_STATIONS.filter((st) => st.routes.includes(routeId)).map((st) => ({
    id: st.id,
    name: getSeoStationName(st, lang),
    ja: st.ja,
    isShinkansen: st.isShinkansen,
  }));

  const relatedLegs = FARE_LEGS.filter((l) => l.routeIds.includes(routeId)).map((l) =>
    getSeoFareLeg(l, lang)
  );

  const scenic = SCENIC_CORRIDORS.filter((c) => c.routeId === routeId).map((c) => {
    const locSc = bundle?.scenicCorridors?.[c.id];
    return {
      id: c.id,
      title: locSc?.title || c.title,
      description: locSc?.description || c.description,
      seatSide: locSc?.seatSide || c.seatSide,
    };
  });

  return {
    id: routeId,
    title,
    names: tr,
    duration: loc?.duration || raw.duration,
    fare: loc?.fare || raw.fare,
    operator: loc?.operator || raw.operator,
    frequency: loc?.frequency || raw.frequency,
    reservation: loc?.reservation || raw.reservation,
    passCoverage: loc?.passCoverage || raw.passCoverage,
    description: loc?.description || raw.description,
    stops: loc?.stops || raw.stops,
    trainTypes: loc?.trainTypes || raw.trainTypes,
    amenities: loc?.amenities || raw.amenities || [],
    images: raw.images,
    website: raw.website,
    verifiedAt: raw.verifiedAt || FARES_VERIFIED_AT,
    ogImage: `/og/route-${routeId}.jpg`,
    ops: ops
      ? {
          seasons: ops.seasons,
          scheduleSummary: locOp?.scheduleSummary || ops.scheduleSummary,
          seasonalNote: locOp?.seasonalNote || ops.seasonalNote,
          scenicSeatTip: locOp?.scenicSeatTip || ops.scenicSeatTip,
          bookingUrl: ops.booking?.url,
          bookingName: locOp?.bookingName || ops.booking?.name,
        }
      : null,
    coveringPasses,
    relatedStations,
    relatedLegs,
    scenic,
  };
}

export function getStationPageData(stationId: string, lang: SeoLang) {
  const station = STATION_BY_ID[stationId];
  if (!station || !INDEXED_STATION_ID_SET.has(stationId)) return null;

  const bundle = getBundle(lang);
  const name = getSeoStationName(station, lang);
  const guide = STATION_GUIDES[stationId];
  const locGuide = bundle?.stationGuides?.[stationId];
  const boundaryNote = station.boundaryNote
    ? bundle?.stationBoundaries?.[stationId] || station.boundaryNote
    : null;

  const connectingRoutes = station.routes
    .filter((rid) => Boolean(ROUTE_DETAILS[rid]))
    .map((rid) => ({
      id: rid,
      name: getSeoRouteName(rid, lang),
      operator: bundle?.routeDetails?.[rid]?.operator || ROUTE_DETAILS[rid]?.operator,
      duration: bundle?.routeDetails?.[rid]?.duration || ROUTE_DETAILS[rid]?.duration,
    }));

  const legs = getStationFareLegs(station).map((l) => getSeoFareLeg(l, lang));
  const boundaryPasses = (station.boundaryPassIds || [])
    .map((pid) => PASS_BY_ID[pid])
    .filter((p): p is JrPass => Boolean(p))
    .map((p) => ({ id: p.id, name: getSeoPassName(p, lang) }));

  const primaryRouteId = connectingRoutes[0]?.id;
  const ogImage = primaryRouteId ? `/og/route-${primaryRouteId}.jpg` : '/og-preview.jpg';

  return {
    station,
    name,
    ogImage,
    connectingRoutes,
    legs,
    boundaryNote,
    boundaryPasses,
    guide: guide
      ? {
          ekibenName: locGuide?.ekibenName || guide.ekiben?.name,
          ekibenJa: guide.ekiben?.ja,
          ekibenNote: locGuide?.ekibenNote || guide.ekiben?.note,
          facilities: locGuide?.facilities || guide.facilities || [],
        }
      : null,
  };
}

export function getPassPageData(passId: string, lang: SeoLang) {
  const pass = PASS_BY_ID[passId];
  if (!pass) return null;

  const bundle = getBundle(lang);
  const loc = bundle?.jrPasses?.[passId];

  const canonicalRouteIds = Array.from(
    new Set(
      pass.coveredRouteIds
        .map((cid) => {
          if (ROUTE_DETAILS[cid]) return cid;
          const base = cid.replace(/-(east|west|north|south)$/, '');
          return ROUTE_DETAILS[base] ? base : null;
        })
        .filter((x): x is string => Boolean(x))
    )
  );

  const coveredRoutes = canonicalRouteIds.map((rid) => ({
    id: rid,
    name: getSeoRouteName(rid, lang),
    operator: bundle?.routeDetails?.[rid]?.operator || ROUTE_DETAILS[rid]?.operator,
  }));

  const coveredLegs = FARE_LEGS.filter((l) => l.covered.includes(passId)).map((l) =>
    getSeoFareLeg(l, lang)
  );
  const partialLegs = FARE_LEGS.filter((l) => l.partial && passId in l.partial).map((l) => ({
    ...getSeoFareLeg(l, lang),
    extraYen: l.partial![passId],
  }));

  return {
    pass,
    name: getSeoPassName(pass, lang),
    duration: loc?.duration || pass.duration,
    note: loc?.note || pass.note || '',
    ogImage: `/og/pass-${pass.id}.jpg`,
    coveredRoutes,
    coveredLegs,
    partialLegs,
  };
}

export function getAttractionPageData(attractionId: string, lang: SeoLang) {
  const attr = ATTRACTION_BY_ID[attractionId];
  if (!attr) return null;

  const bundle = getBundle(lang);
  const loc = bundle?.attractions?.[attractionId];
  const name = getSeoAttractionName(attr, lang);
  const description = loc?.description || attr.description;

  const { nearestStation, legs } = findLegsForAttraction(attr.lng, attr.lat, [], 6);
  const nearestIndexed =
    nearestStation && INDEXED_STATION_ID_SET.has(nearestStation.station.id)
      ? {
          id: nearestStation.station.id,
          name: getSeoStationName(nearestStation.station, lang),
          distanceKm: nearestStation.distanceKm,
        }
      : null;

  const nearbyRouteIds = Array.from(
    new Set(
      [
        ...(nearestStation?.station.routes || []),
        ...legs.flatMap((l) => l.routeIds),
      ].filter((rid) => Boolean(ROUTE_DETAILS[rid]))
    )
  ).slice(0, 6);

  const nearbyRoutes = nearbyRouteIds.map((rid) => ({
    id: rid,
    name: getSeoRouteName(rid, lang),
  }));

  return {
    attraction: attr,
    name,
    description,
    images: attr.images && attr.images.length > 0 ? attr.images : [attr.image],
    ogImage: `/og/attraction-${attr.id}.jpg`,
    nearestStation: nearestIndexed,
    nearbyRoutes,
    legs: legs.map((l) => getSeoFareLeg(l, lang)),
  };
}

export function getItineraryPageData(itineraryId: string, lang: SeoLang) {
  const tpl = TRIP_TEMPLATES.find((t) => t.id === itineraryId);
  if (!tpl) return null;

  const { title, subtitle } = getSeoTemplateMeta(tpl, lang);
  const legs = tpl.itinerary.legs
    .map((l) => {
      const known = l.legId ? FARE_LEG_BY_ID[l.legId] : undefined;
      if (!known) return null;
      return { day: l.day, ...getSeoFareLeg(known, lang) };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const totalRegularFare = legs.reduce((sum, l) => sum + l.fare, 0);

  const routeIds = Array.from(
    new Set(legs.flatMap((l) => l.routeIds).filter((rid) => Boolean(ROUTE_DETAILS[rid])))
  );
  const routes = routeIds.map((rid) => ({
    id: rid,
    name: getSeoRouteName(rid, lang),
  }));

  const passIds = Array.from(
    new Set(legs.flatMap((l) => l.covered))
  ).filter((pid) => Boolean(PASS_BY_ID[pid]));
  const candidatePasses = passIds.slice(0, 6).map((pid) => {
    const p = PASS_BY_ID[pid]!;
    return {
      id: p.id,
      name: getSeoPassName(p, lang),
      adultPrice: p.price.adult,
      duration: getBundle(lang)?.jrPasses?.[pid]?.duration || p.duration,
    };
  });

  // Pack the same base64url #trip= payload used by hooks/useTrip.ts so "Open on Map" imports directly
  const packed = {
    d: tpl.itinerary.days,
    a: tpl.itinerary.adults,
    c: tpl.itinerary.children,
    l: tpl.itinerary.legs.map((l) => [l.legId ?? '', l.day]),
  };
  const tripHash = `trip=${Buffer.from(JSON.stringify(packed), 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')}`;

  return {
    template: tpl,
    title,
    subtitle,
    ogImage: `/og/itinerary-${tpl.id}.jpg`,
    legs,
    totalRegularFare,
    routes,
    candidatePasses,
    tripHash,
  };
}

export function getDirectoryPageData(lang: SeoLang) {
  return {
    routes: ALL_ROUTE_IDS.map((id) => ({
      id,
      name: getSeoRouteName(id, lang),
      operator: getBundle(lang)?.routeDetails?.[id]?.operator || ROUTE_DETAILS[id]?.operator,
    })),
    passes: JR_PASSES.map((p) => ({
      id: p.id,
      name: getSeoPassName(p, lang),
      adultPrice: p.price.adult,
      duration: getBundle(lang)?.jrPasses?.[p.id]?.duration || p.duration,
    })),
    stations: INDEXED_STATIONS.map((s) => ({
      id: s.id,
      name: getSeoStationName(s, lang),
      isShinkansen: s.isShinkansen,
      tier: s.tier,
    })),
    attractions: ATTRACTIONS.map((a) => ({
      id: a.id,
      name: getSeoAttractionName(a, lang),
      seasons: a.season_tags,
    })),
    itineraries: TRIP_TEMPLATES.map((t) => {
      const m = getSeoTemplateMeta(t, lang);
      return {
        id: t.id,
        title: m.title,
        subtitle: m.subtitle,
        days: t.days,
      };
    }),
  };
}
