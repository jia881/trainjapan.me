// Generates 1200x630 Open Graph JPEG cards for routes, attractions, JR passes,
// and itinerary templates at build time using sharp + projected GeoJSON SVG overlays.
// Incremental by mtime so repeated builds complete in <300ms; outputs live in public/og/ (gitignored).
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'og');
const SCRIPT_MTIME = statSync(fileURLToPath(import.meta.url)).mtimeMs;

const OG_W = 1200;
const OG_H = 630;
const CONCURRENCY = 8;

const SEASON_COLORS = {
  spring: '#d9738c',
  summer: '#3a8c6e',
  autumn: '#c4623f',
  winter: '#4c7ea8',
};

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Keep SVG text strictly ASCII/Latin so Linux CI (librsvg without CJK fonts) never renders tofu boxes.
function asciiLabel(str, fallback = 'Japan Rail') {
  const cleaned = String(str ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

function truncate(str, max) {
  return str.length > max ? `${str.slice(0, max - 1).trim()}...` : str;
}

function wrapLines(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (`${cur} ${w}`.length <= maxChars) {
      cur = `${cur} ${w}`;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines) {
    const joined = lines.join(' ');
    if (joined.length < text.length) {
      lines[maxLines - 1] = truncate(lines[maxLines - 1], maxChars);
    }
  }
  return lines;
}

function getRouteKey(props = {}) {
  if (props.isPassSegment && props.parentRoute) return props.parentRoute;
  return props.laneSegmentOf || props.id || '';
}

function extractLinesFromFeature(feature) {
  const geom = feature?.geometry;
  if (!geom) return [];
  if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
    return [geom.coordinates];
  }
  if (geom.type === 'MultiLineString' && Array.isArray(geom.coordinates)) {
    return geom.coordinates;
  }
  return [];
}

function sampleRing(ring, maxPts = 120) {
  if (ring.length <= maxPts) return ring;
  const step = (ring.length - 1) / (maxPts - 1);
  const out = [];
  for (let i = 0; i < maxPts; i++) {
    out.push(ring[Math.round(i * step)]);
  }
  return out;
}

function computeBounds(rings) {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const ring of rings) {
    for (const pt of ring) {
      const lng = pt[0];
      const lat = pt[1];
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
      if (lng < minLng) minLng = lng;
      if (lat < minLat) minLat = lat;
      if (lng > maxLng) maxLng = lng;
      if (lat > maxLat) maxLat = lat;
    }
  }
  if (!Number.isFinite(minLng)) return null;
  return { minLng, minLat, maxLng, maxLat };
}

function projectRingsToSvgPaths(rings, bounds, box) {
  if (!bounds || rings.length === 0) return { paths: [], endpoints: [] };
  const midLatRad = (((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.35, Math.cos(midLatRad));
  const spanX = Math.max((bounds.maxLng - bounds.minLng) * cosLat, 0.08);
  const spanY = Math.max(bounds.maxLat - bounds.minLat, 0.08);
  const innerW = box.w - box.pad * 2;
  const innerH = box.h - box.pad * 2;
  const scale = Math.min(innerW / spanX, innerH / spanY);
  const offsetX = box.x + (box.w - spanX * scale) / 2;
  const offsetY = box.y + (box.h - spanY * scale) / 2;

  const project = ([lng, lat]) => [
    offsetX + (lng - bounds.minLng) * cosLat * scale,
    offsetY + (bounds.maxLat - lat) * scale,
  ];

  const paths = [];
  let firstPt = null;
  let lastPt = null;
  for (const ring of rings) {
    const sampled = sampleRing(ring, 90);
    if (sampled.length < 2) continue;
    const coords = sampled.map(project);
    if (!firstPt) firstPt = coords[0];
    lastPt = coords[coords.length - 1];
    const d = coords
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
      .join(' ');
    paths.push(d);
  }
  const endpoints = firstPt && lastPt ? [firstPt, lastPt] : [];
  return { paths, endpoints };
}

function parseRouteTranslations() {
  const src = readFileSync(join(ROOT, 'data', 'routeTranslations.ts'), 'utf8');
  const map = {};
  const re = /"([^"]+)":\s*\{[^}]*en:\s*"([^"]+)"/g;
  for (const m of src.matchAll(re)) {
    map[m[1]] = m[2];
  }
  return map;
}

function parseJrPasses() {
  const src = readFileSync(join(ROOT, 'data', 'jr_passes.ts'), 'utf8');
  const passes = [];
  const blockRe = /\{\s*id:\s*'([^']+)'[\s\S]*?nameEn:\s*'([^']+)'[\s\S]*?adult:\s*(\d+)[\s\S]*?color:\s*'([^']+)'[\s\S]*?coveredRouteIds:\s*\[([\s\S]*?)\]/g;
  for (const m of src.matchAll(blockRe)) {
    const coveredRouteIds = [...m[5].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    passes.push({
      id: m[1],
      nameEn: m[2],
      adultPrice: Number(m[3]),
      color: m[4],
      coveredRouteIds,
    });
  }
  return passes;
}

function parseTripTemplates() {
  const src = readFileSync(join(ROOT, 'data', 'trip_templates.ts'), 'utf8');
  const enI18n = JSON.parse(readFileSync(join(ROOT, 'data', 'i18n', 'en.json'), 'utf8'));
  const fareLegsSrc = readFileSync(join(ROOT, 'data', 'fare_legs.ts'), 'utf8');
  const legRoutes = {};
  const legRe = /\{\s*id:\s*'([^']+)'[\s\S]*?routeIds:\s*\[([^\]]*)\]/g;
  for (const m of fareLegsSrc.matchAll(legRe)) {
    legRoutes[m[1]] = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  }

  const templates = [];
  const tplRe = /\{\s*id:\s*'([^']+)'[\s\S]*?days:\s*(\d+)[\s\S]*?legs:\s*validateLegs\(\[([\s\S]*?)\]\)/g;
  for (const m of src.matchAll(tplRe)) {
    const id = m[1];
    const days = Number(m[2]);
    const legIds = [...m[3].matchAll(/legId:\s*'([^']+)'/g)].map((x) => x[1]);
    const routeSet = new Set();
    for (const lid of legIds) {
      for (const rid of legRoutes[lid] || []) routeSet.add(rid);
    }
    const enMeta = enI18n.tripTemplates?.[id] || {};
    templates.push({
      id,
      days,
      legCount: legIds.length,
      titleEn: asciiLabel(enMeta.name, id.replace(/-/g, ' ').toUpperCase()),
      subtitleEn: asciiLabel(enMeta.subtitle, `${days}-Day Japan Rail Itinerary`),
      routeIds: Array.from(routeSet),
    });
  }
  return templates;
}

async function runPool(items, worker) {
  let next = 0;
  const runners = Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

function buildRouteOverlaySvg({ title, badge, meta, color, paths, endpoints }) {
  const lines = wrapLines(title, 22, 2);
  const titleY = lines.length === 2 ? 448 : 492;
  const titleTspans = lines
    .map(
      (line, idx) =>
        `<tspan x="60" dy="${idx === 0 ? 0 : 58}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const mapPaths = paths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${d}" fill="none" stroke="${escapeXml(color)}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');

  const mapDots = endpoints
    .map(
      ([cx, cy]) =>
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7" fill="#faf9f5" stroke="${escapeXml(color)}" stroke-width="3.5"/>`
    )
    .join('');

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">
  <defs>
    <linearGradient id="scrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#141312" stop-opacity="0.84"/>
      <stop offset="56%" stop-color="#141312" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="#141312" stop-opacity="0.22"/>
    </linearGradient>
    <linearGradient id="bottomScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="45%" stop-color="#141312" stop-opacity="0"/>
      <stop offset="100%" stop-color="#141312" stop-opacity="0.88"/>
    </linearGradient>
  </defs>
  <rect width="${OG_W}" height="${OG_H}" fill="url(#scrim)"/>
  <rect width="${OG_W}" height="${OG_H}" fill="url(#bottomScrim)"/>
  <rect x="60" y="54" width="12" height="44" rx="6" fill="${escapeXml(color)}"/>
  <text x="86" y="72" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" letter-spacing="3" fill="#f7ebe4">TRAINJAPAN.ME</text>
  <text x="86" y="96" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="15" font-weight="600" letter-spacing="1.5" fill="#d8d3c9">${escapeXml(badge.toUpperCase())}</text>

  <text x="60" y="${titleY}" font-family="DejaVu Serif, Georgia, serif" font-size="50" font-weight="700" fill="#faf9f5">${titleTspans}</text>
  <text x="60" y="562" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="22" fill="#e5e0d6">${escapeXml(truncate(meta, 54))}</text>

  <rect x="812" y="72" width="332" height="486" rx="28" fill="#181715" fill-opacity="0.68" stroke="#ffffff" stroke-opacity="0.24" stroke-width="1.5"/>
  <text x="840" y="112" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="13" font-weight="700" letter-spacing="2.4" fill="#d8d3c9">ROUTE GEOMETRY</text>
  ${mapPaths}
  ${mapDots}
</svg>`);
}

function buildAttractionOverlaySvg({ title, coords, seasons }) {
  const lines = wrapLines(title, 26, 2);
  const titleY = lines.length === 2 ? 454 : 500;
  const titleTspans = lines
    .map(
      (line, idx) =>
        `<tspan x="64" dy="${idx === 0 ? 0 : 58}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const seasonPills = seasons
    .slice(0, 4)
    .map((s, idx) => {
      const col = SEASON_COLORS[s] || '#c4623f';
      const x = 64 + idx * 124;
      return (
        `<rect x="${x}" y="544" width="112" height="32" rx="16" fill="#141312" fill-opacity="0.65" stroke="${col}" stroke-width="1.5"/>` +
        `<circle cx="${x + 18}" cy="560" r="5" fill="${col}"/>` +
        `<text x="${x + 32}" y="565" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="13" font-weight="700" letter-spacing="1" fill="#faf9f5">${escapeXml(s.toUpperCase())}</text>`
      );
    })
    .join('');

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">
  <defs>
    <linearGradient id="attScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="25%" stop-color="#141312" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#141312" stop-opacity="0.88"/>
    </linearGradient>
  </defs>
  <rect width="${OG_W}" height="${OG_H}" fill="url(#attScrim)"/>
  <rect x="64" y="54" width="224" height="38" rx="19" fill="#141312" fill-opacity="0.62" stroke="#ffffff" stroke-opacity="0.25"/>
  <text x="84" y="79" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="15" font-weight="700" letter-spacing="2.5" fill="#faf9f5">TRAINJAPAN.ME</text>
  <text x="1136" y="79" text-anchor="end" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="15" font-weight="600" fill="#f3f1eb">${escapeXml(coords)}</text>
  <text x="64" y="${titleY}" font-family="DejaVu Serif, Georgia, serif" font-size="52" font-weight="700" fill="#faf9f5">${titleTspans}</text>
  ${seasonPills}
</svg>`);
}

function buildNetworkCardSvg({ eyebrow, title, subtitle, stat, accentColor, bgPaths, fgPaths }) {
  const lines = wrapLines(title, 20, 2);
  const titleY = lines.length === 2 ? 255 : 292;
  const titleTspans = lines
    .map(
      (line, idx) =>
        `<tspan x="68" dy="${idx === 0 ? 0 : 60}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const bgPathSvg = bgPaths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="#d9d4c9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');
  const fgPathSvg = fgPaths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${escapeXml(accentColor)}" stroke-opacity="0.22" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${d}" fill="none" stroke="${escapeXml(accentColor)}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">
  <rect width="${OG_W}" height="${OG_H}" fill="#faf9f5"/>
  <rect x="0" y="0" width="16" height="${OG_H}" fill="${escapeXml(accentColor)}"/>
  <rect x="636" y="42" width="522" height="546" rx="28" fill="#f3f1eb" stroke="#e4dfd4" stroke-width="2"/>
  ${bgPathSvg}
  ${fgPathSvg}
  <text x="68" y="96" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" letter-spacing="3" fill="${escapeXml(accentColor)}">TRAINJAPAN.ME</text>
  <text x="68" y="138" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="16" font-weight="700" letter-spacing="2" fill="#75716a">${escapeXml(eyebrow.toUpperCase())}</text>
  <text x="68" y="${titleY}" font-family="DejaVu Serif, Georgia, serif" font-size="50" font-weight="700" fill="#1f1e1d">${titleTspans}</text>
  <text x="68" y="426" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="24" font-weight="600" fill="#3d3a35">${escapeXml(truncate(subtitle, 38))}</text>
  <rect x="68" y="476" width="490" height="72" rx="18" fill="#1f1e1d"/>
  <text x="96" y="520" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="22" font-weight="700" fill="#faf9f5">${escapeXml(truncate(stat, 38))}</text>
</svg>`);
}

async function main() {
  const t0 = Date.now();
  mkdirSync(OUT_DIR, { recursive: true });

  const routesPath = join(ROOT, 'data', 'routes.json');
  const routeDetailsPath = join(ROOT, 'data', 'route_details.json');
  const attractionsPath = join(ROOT, 'data', 'attractions.json');
  const jrPassesPath = join(ROOT, 'data', 'jr_passes.ts');
  const templatesPath = join(ROOT, 'data', 'trip_templates.ts');

  const routesFc = JSON.parse(readFileSync(routesPath, 'utf8'));
  const routeDetails = JSON.parse(readFileSync(routeDetailsPath, 'utf8'));
  const attractions = JSON.parse(readFileSync(attractionsPath, 'utf8'));
  const enI18n = JSON.parse(readFileSync(join(ROOT, 'data', 'i18n', 'en.json'), 'utf8'));
  const routeTranslations = parseRouteTranslations();
  const jrPasses = parseJrPasses();
  const tripTemplates = parseTripTemplates();

  const enI18nPath = join(ROOT, 'data', 'i18n', 'en.json');
  const enI18nMtime = statSync(enI18nPath).mtimeMs;
  const routesMtime = Math.max(
    SCRIPT_MTIME,
    enI18nMtime,
    statSync(routesPath).mtimeMs,
    statSync(routeDetailsPath).mtimeMs
  );
  const attrMtime = Math.max(SCRIPT_MTIME, enI18nMtime, statSync(attractionsPath).mtimeMs);
  const passMtime = Math.max(SCRIPT_MTIME, enI18nMtime, statSync(routesPath).mtimeMs, statSync(jrPassesPath).mtimeMs);
  const tplMtime = Math.max(SCRIPT_MTIME, enI18nMtime, statSync(routesPath).mtimeMs, statSync(templatesPath).mtimeMs);

  // Index route geometries and colors by canonical route key + segment id
  const ringsByKey = new Map();
  const ringsByRawId = new Map();
  const colorByKey = new Map();
  const typeByKey = new Map();
  const allJapanRings = [];

  for (const feature of routesFc.features || []) {
    const props = feature.properties || {};
    const key = getRouteKey(props);
    const rawId = props.id || key;
    const lines = extractLinesFromFeature(feature);
    if (!ringsByKey.has(key)) ringsByKey.set(key, []);
    if (!ringsByRawId.has(rawId)) ringsByRawId.set(rawId, []);
    for (const line of lines) {
      ringsByKey.get(key).push(line);
      ringsByRawId.get(rawId).push(line);
      allJapanRings.push(line);
    }
    if (!colorByKey.has(key) && props.color) colorByKey.set(key, props.color);
    if (!typeByKey.has(key) && props.type) typeByKey.set(key, props.type);
  }

  const japanBounds = computeBounds(allJapanRings);
  const networkMapBox = { x: 648, y: 54, w: 498, h: 522, pad: 24 };
  const bgJapanProjection = projectRingsToSvgPaths(allJapanRings, japanBounds, networkMapBox);

  const expectedFiles = new Set();
  const tasks = [];

  const needsBuild = (dstPath, srcMtime) => {
    if (!existsSync(dstPath)) return true;
    return statSync(dstPath).mtimeMs < srcMtime;
  };

  // 1. Route OG cards (73)
  for (const [routeId, detail] of Object.entries(routeDetails)) {
    const fileName = `route-${routeId}.jpg`;
    expectedFiles.add(fileName);
    const dstPath = join(OUT_DIR, fileName);
    const firstImgRel = (detail.images?.[0] || '').replace(/^\/+/, '');
    const photoPath = firstImgRel ? join(ROOT, 'public', firstImgRel) : null;
    const photoMtime = photoPath && existsSync(photoPath) ? statSync(photoPath).mtimeMs : 0;
    if (!needsBuild(dstPath, Math.max(routesMtime, photoMtime))) continue;

    tasks.push(async () => {
      const rings = ringsByKey.get(routeId) || [];
      const bounds = computeBounds(rings);
      const { paths, endpoints } = projectRingsToSvgPaths(rings, bounds, {
        x: 828,
        y: 132,
        w: 300,
        h: 404,
        pad: 22,
      });
      const color = colorByKey.get(routeId) || '#c4623f';
      const rawType = typeByKey.get(routeId) || 'transit';
      const badge =
        rawType === 'joyful-train'
          ? 'Scenic & Joyful Train'
          : rawType === 'limited-express'
            ? 'Limited Express'
            : routeId.includes('shinkansen')
              ? 'Shinkansen High-Speed'
              : 'Japan Railway';
      const enTitle = asciiLabel(routeTranslations[routeId] || detail.name, routeId.replace(/-/g, ' '));
      const enDetail = enI18n.routeDetails?.[routeId] || {};
      const meta = asciiLabel(
        [enDetail.operator, enDetail.duration].filter(Boolean).join('  |  '),
        'Interactive Japan Railway Guide'
      );

      const overlay = buildRouteOverlaySvg({
        title: enTitle,
        badge,
        meta,
        color,
        paths,
        endpoints,
      });

      const base =
        photoPath && existsSync(photoPath)
          ? sharp(photoPath).rotate().resize(OG_W, OG_H, { fit: 'cover', position: 'centre' })
          : sharp({
              create: { width: OG_W, height: OG_H, channels: 3, background: '#1f1e1d' },
            });

      await base
        .composite([{ input: overlay, top: 0, left: 0 }])
        .jpeg({ quality: 82, progressive: true, mozjpeg: true })
        .toFile(dstPath);
    });
  }

  // 2. Attraction OG cards (51)
  for (const attr of attractions) {
    const fileName = `attraction-${attr.id}.jpg`;
    expectedFiles.add(fileName);
    const dstPath = join(OUT_DIR, fileName);
    const imgRel = (attr.image || attr.images?.[0] || '').replace(/^\/+/, '');
    const photoPath = imgRel ? join(ROOT, 'public', imgRel) : null;
    const photoMtime = photoPath && existsSync(photoPath) ? statSync(photoPath).mtimeMs : 0;
    if (!needsBuild(dstPath, Math.max(attrMtime, photoMtime))) continue;

    tasks.push(async () => {
      const enName = asciiLabel(
        enI18n.attractions?.[attr.id]?.name || attr.name.match(/\(([^)]+)\)/)?.[1] || attr.id.replace(/-/g, ' '),
        attr.id
      );
      const coords = `${Number(attr.lat).toFixed(2)}N, ${Number(attr.lng).toFixed(2)}E`;
      const overlay = buildAttractionOverlaySvg({
        title: enName,
        coords,
        seasons: Array.isArray(attr.season_tags) ? attr.season_tags : [],
      });

      const base =
        photoPath && existsSync(photoPath)
          ? sharp(photoPath).rotate().resize(OG_W, OG_H, { fit: 'cover', position: 'centre' })
          : sharp({
              create: { width: OG_W, height: OG_H, channels: 3, background: '#2a2826' },
            });

      await base
        .composite([{ input: overlay, top: 0, left: 0 }])
        .jpeg({ quality: 82, progressive: true, mozjpeg: true })
        .toFile(dstPath);
    });
  }

  // 3. JR Pass OG cards (18)
  for (const pass of jrPasses) {
    const fileName = `pass-${pass.id}.jpg`;
    expectedFiles.add(fileName);
    const dstPath = join(OUT_DIR, fileName);
    if (!needsBuild(dstPath, passMtime)) continue;

    tasks.push(async () => {
      const fgRings = [];
      for (const rid of pass.coveredRouteIds) {
        const list = ringsByRawId.get(rid) || ringsByKey.get(rid) || [];
        for (const r of list) fgRings.push(r);
      }
      const fgProj = projectRingsToSvgPaths(fgRings, japanBounds, networkMapBox);
      const enPass = enI18n.jrPasses?.[pass.id] || {};
      const svg = buildNetworkCardSvg({
        eyebrow: 'JR Pass Coverage & Value',
        title: asciiLabel(enPass.name || pass.nameEn, pass.nameEn),
        subtitle: asciiLabel(enPass.duration, 'Multi-Day Rail Pass'),
        stat: `From JPY ${pass.adultPrice.toLocaleString('en-US')}  |  ${pass.coveredRouteIds.length} Rail Segments`,
        accentColor: pass.color || '#c4623f',
        bgPaths: bgJapanProjection.paths,
        fgPaths: fgProj.paths,
      });

      await sharp(svg)
        .jpeg({ quality: 84, progressive: true, mozjpeg: true })
        .toFile(dstPath);
    });
  }

  // 4. Trip Template OG cards (6)
  for (const tpl of tripTemplates) {
    const fileName = `itinerary-${tpl.id}.jpg`;
    expectedFiles.add(fileName);
    const dstPath = join(OUT_DIR, fileName);
    if (!needsBuild(dstPath, tplMtime)) continue;

    tasks.push(async () => {
      const fgRings = [];
      for (const rid of tpl.routeIds) {
        const list = ringsByKey.get(rid) || [];
        for (const r of list) fgRings.push(r);
      }
      const fgBounds = computeBounds(fgRings) || japanBounds;
      const fgProj = projectRingsToSvgPaths(fgRings, fgBounds, networkMapBox);
      const bgLocalProj = projectRingsToSvgPaths(allJapanRings, fgBounds, networkMapBox);
      const svg = buildNetworkCardSvg({
        eyebrow: `Rail Itinerary  |  ${tpl.days} Days`,
        title: tpl.titleEn,
        subtitle: tpl.subtitleEn,
        stat: `${tpl.days} Days  |  ${tpl.legCount} Train Legs  |  JR Pass Compare`,
        accentColor: '#c4623f',
        bgPaths: bgLocalProj.paths,
        fgPaths: fgProj.paths,
      });

      await sharp(svg)
        .jpeg({ quality: 84, progressive: true, mozjpeg: true })
        .toFile(dstPath);
    });
  }

  // Prune stale OG images
  let pruned = 0;
  for (const existing of readdirSync(OUT_DIR)) {
    if (!expectedFiles.has(existing)) {
      unlinkSync(join(OUT_DIR, existing));
      pruned++;
    }
  }

  await runPool(tasks, (fn) => fn());

  let totalBytes = 0;
  for (const fn of expectedFiles) {
    const full = join(OUT_DIR, fn);
    if (existsSync(full)) totalBytes += statSync(full).size;
  }

  const ms = Date.now() - t0;
  console.log(
    `[build_og_images] done in ${ms}ms — generated=${tasks.length}, cached=${
      expectedFiles.size - tasks.length
    }, pruned=${pruned} | total=${expectedFiles.size} JPEGs (${(totalBytes / 1048576).toFixed(2)} MB)`
  );
}

main().catch((err) => {
  console.error('[build_og_images] failed:', err);
  process.exit(1);
});
