import { buildAbsoluteUrl, buildSeoPath, SEO_LANG_META, type SeoLang } from './config';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.path),
    })),
  };
}

export function buildRouteJsonLd({
  lang,
  id,
  name,
  description,
  operator,
  stops,
  image,
  website,
}: {
  lang: SeoLang;
  id: string;
  name: string;
  description: string;
  operator?: string;
  stops: string[];
  image: string;
  website?: string;
}) {
  const url = buildAbsoluteUrl(buildSeoPath(lang, `route/${id}`));
  return {
    '@context': 'https://schema.org',
    '@type': 'TrainTrip',
    name,
    description,
    url,
    image: buildAbsoluteUrl(image),
    inLanguage: SEO_LANG_META[lang].htmlLang,
    ...(operator ? { provider: { '@type': 'Organization', name: operator } } : {}),
    ...(stops.length >= 2
      ? {
          departureStation: { '@type': 'TrainStation', name: stops[0] },
          arrivalStation: { '@type': 'TrainStation', name: stops[stops.length - 1] },
        }
      : {}),
    ...(website ? { sameAs: website } : {}),
  };
}

export function buildStationJsonLd({
  lang,
  id,
  name,
  jaName,
  lat,
  lng,
  image,
}: {
  lang: SeoLang;
  id: string;
  name: string;
  jaName: string;
  lat: number;
  lng: number;
  image: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TrainStation',
    name,
    alternateName: jaName,
    url: buildAbsoluteUrl(buildSeoPath(lang, `station/${id}`)),
    image: buildAbsoluteUrl(image),
    geo: {
      '@type': 'GeoCoordinates',
      latitude: lat,
      longitude: lng,
    },
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'JP',
    },
  };
}

export function buildPassJsonLd({
  lang,
  id,
  name,
  description,
  issuer,
  variants,
  image,
}: {
  lang: SeoLang;
  id: string;
  name: string;
  description: string;
  issuer: string;
  variants: { days: number; adult: number }[];
  image: string;
}) {
  const prices = variants.map((v) => v.adult);
  const lowPrice = Math.min(...prices);
  const highPrice = Math.max(...prices);
  const url = buildAbsoluteUrl(buildSeoPath(lang, `pass/${id}`));
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description,
    url,
    image: buildAbsoluteUrl(image),
    brand: {
      '@type': 'Organization',
      name: issuer,
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'JPY',
      lowPrice,
      highPrice,
      offerCount: variants.length,
      url,
    },
  };
}

export function buildAttractionJsonLd({
  lang,
  id,
  name,
  description,
  lat,
  lng,
  image,
}: {
  lang: SeoLang;
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  image: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name,
    description,
    url: buildAbsoluteUrl(buildSeoPath(lang, `attraction/${id}`)),
    image: buildAbsoluteUrl(image),
    geo: {
      '@type': 'GeoCoordinates',
      latitude: lat,
      longitude: lng,
    },
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'JP',
    },
  };
}

export function buildItineraryJsonLd({
  lang,
  id,
  name,
  description,
  image,
  stops,
}: {
  lang: SeoLang;
  id: string;
  name: string;
  description: string;
  image: string;
  stops: string[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name,
    description,
    url: buildAbsoluteUrl(buildSeoPath(lang, `itinerary/${id}`)),
    image: buildAbsoluteUrl(image),
    inLanguage: SEO_LANG_META[lang].htmlLang,
    itinerary: {
      '@type': 'ItemList',
      numberOfItems: stops.length,
      itemListElement: stops.map((s, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: s,
      })),
    },
  };
}
