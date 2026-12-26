import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const EARTH_RADIUS_KM = 6371;
const toRad = (deg) => (deg * Math.PI) / 180;
function haversineKm(a, b) {
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/** 已知来自 MLIT 原始数据的稀疏顶点或桥接例外 (km)，与 route_audit_gate.js 保持一致 */
const ALLOW_JUMP = {
  'hokkaido-shinkansen': 9.0,
  'hokuriku-shinkansen-west': 7.5,
  'kyushu-shinkansen-south': 3.6,
  'shiki-shima': 9.0,
  'shiki-shima-winter': 4.0,
};

/** 允许保留 MultiLineString 的路线 id (折返单线化路线) */
const ALLOW_MULTI = new Set([
  'sonic',
  'hida',
  'shukura',
  'hashidate',
  'maizuru',
  'seven-stars',
  'tango-railway',
]);

const LIMITS = {
  maxJumpKm: 3.0,
  maxMB: 6.5,
  minPts: 5,
};

const failures = [];
const warnings = [];

function pass(msg) {
  console.log(`  [PASS] ${msg}`);
}

function warn(msg) {
  warnings.push(msg);
  console.log(`  [WARN] ${msg}`);
}

function fail(msg) {
  failures.push(msg);
  console.error(`  [FAIL] ${msg}`);
}

function readJson(relPath) {
  const fullPath = join(ROOT, relPath);
  if (!existsSync(fullPath)) {
    throw new Error(`文件不存在: ${relPath}`);
  }
  const raw = readFileSync(fullPath, 'utf8');
  return { fullPath, size: statSync(fullPath).size, data: JSON.parse(raw) };
}

function getRouteKey(props = {}) {
  if (props.isPassSegment && props.parentRoute) return props.parentRoute;
  return props.laneSegmentOf || props.id || '';
}

function parseTranslations(tsSource) {
  const map = new Map();
  const entryRe = /["']([a-z0-9-]+)["']\s*:\s*\{([^}]*)\}/g;
  const extractField = (block, field) => {
    const m = block.match(new RegExp(`\\b${field}\\s*:\\s*(['"])((?:\\\\.|(?!\\1).)*)\\1`));
    return m ? m[2] : '';
  };

  for (const match of tsSource.matchAll(entryRe)) {
    const id = match[1];
    const block = match[2];
    map.set(id, {
      zh: extractField(block, 'zh'),
      ja: extractField(block, 'ja'),
      en: extractField(block, 'en'),
    });
  }
  return map;
}

function parsePassReferences(tsSource) {
  const covered = new Set();
  const privateIds = new Set();

  for (const match of tsSource.matchAll(/coveredRouteIds\s*:\s*\[([\s\S]*?)\]/g)) {
    for (const item of match[1].matchAll(/['"]([a-z0-9-]+)['"]/g)) {
      covered.add(item[1]);
    }
  }

  const privMatch = tsSource.match(/PRIVATE_RAILWAY_IDS[^=]*=\s*\[([\s\S]*?)\]/);
  if (privMatch) {
    for (const item of privMatch[1].matchAll(/['"]([a-z0-9-]+)['"]/g)) {
      privateIds.add(item[1]);
    }
  }

  return { covered, privateIds };
}

console.log('\n[data_integrity_check] 开始校验核心数据与静态资源...');

// ============================================================================
// Check 1: data/routes.json 核心几何 (G1-G5)
// ============================================================================
let routeFeatures = [];
try {
  const { size, data } = readJson('data/routes.json');
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features) || data.features.length === 0) {
    fail('Check 1: data/routes.json 必须是非空 FeatureCollection');
  } else {
    routeFeatures = data.features;
    const sizeMB = size / 1048576;
    if (sizeMB > LIMITS.maxMB) {
      fail(`Check 1 (G5): data/routes.json 体积 ${sizeMB.toFixed(2)} MB > ${LIMITS.maxMB} MB`);
    } else {
      pass(`G5 体积 ${sizeMB.toFixed(2)} MB <= ${LIMITS.maxMB} MB (${routeFeatures.length} features)`);
    }

    const idSet = new Set();
    const dupIds = [];
    const emptyIds = [];
    const badGeom = [];
    const badPts = [];
    const badJump = [];

    for (let idx = 0; idx < routeFeatures.length; idx++) {
      const f = routeFeatures[idx];
      const props = f?.properties || {};
      const id = typeof props.id === 'string' ? props.id.trim() : '';
      if (!id) {
        emptyIds.push(`feature#${idx}`);
        continue;
      }
      if (idSet.has(id)) dupIds.push(id);
      idSet.add(id);

      const g = f?.geometry;
      if (!g || (g.type !== 'LineString' && g.type !== 'MultiLineString')) {
        badGeom.push(`${id} (${g?.type ?? 'missing'})`);
        continue;
      }

      const baseId = id.replace(/@baked$/, '');
      if (g.type === 'MultiLineString' && !ALLOW_MULTI.has(baseId)) {
        badGeom.push(`${id} (不允许的 MultiLineString)`);
      }

      const parts = g.type === 'LineString' ? [g.coordinates] : g.coordinates;
      if (!Array.isArray(parts) || parts.some((p) => !Array.isArray(p))) {
        badGeom.push(`${id} (coordinates 结构异常)`);
        continue;
      }

      const totalPts = parts.reduce((acc, p) => acc + p.length, 0);
      const isSegment = Boolean(props.laneSegmentOf) || id.includes('#');
      const minPts = isSegment ? 2 : LIMITS.minPts;
      if (totalPts < minPts) {
        badPts.push(`${id} (${totalPts} < ${minPts})`);
      }

      let maxJump = 0;
      let maxJumpAt = -1;
      for (const part of parts) {
        for (let i = 1; i < part.length; i++) {
          const d = haversineKm(part[i - 1], part[i]);
          if (d > maxJump) {
            maxJump = d;
            maxJumpAt = i;
          }
        }
      }
      const allowKm = ALLOW_JUMP[id] ?? LIMITS.maxJumpKm;
      if (maxJump > allowKm) {
        badJump.push(`${id} ${maxJump.toFixed(2)}km @${maxJumpAt} > ${allowKm}km`);
      }
    }

    if (emptyIds.length) fail(`G2 存在空 feature id: ${emptyIds.join(', ')}`);
    else if (dupIds.length) fail(`G2 存在重复 feature id: ${dupIds.join(', ')}`);
    else pass(`G2 feature id 非空且唯一 (${idSet.size} 个)`);

    if (badGeom.length) fail(`G1 几何类型不合法: ${badGeom.join('; ')}`);
    else pass('G1 geometry 类型合法');

    if (badPts.length) fail(`G3 坐标点数不足: ${badPts.join('; ')}`);
    else pass('G3 所有 feature 坐标点数达标');

    if (badJump.length) fail(`G4 相邻坐标跳跃超限: ${badJump.join('; ')}`);
    else pass(`G4 无超限直线跳跃 (默认 <= ${LIMITS.maxJumpKm}km)`);
  }
} catch (err) {
  fail(`Check 1 异常: ${err.message}`);
}

// ============================================================================
// Check 2: 跨文件线路联动
// ============================================================================
const routeKeys = new Set();
const validPassTargets = new Set();
for (const f of routeFeatures) {
  const props = f?.properties || {};
  const rk = getRouteKey(props);
  if (rk) routeKeys.add(rk);
  if (props.id) validPassTargets.add(props.id);
  if (props.parentRoute) validPassTargets.add(props.parentRoute);
  if (props.laneSegmentOf) validPassTargets.add(props.laneSegmentOf);
}

let routeDetails = {};
try {
  const parsed = readJson('data/route_details.json');
  routeDetails = parsed.data;
  const detailKeys = new Set(Object.keys(routeDetails));

  const missingInDetails = [...routeKeys].filter((id) => !detailKeys.has(id));
  const extraInDetails = [...detailKeys].filter((id) => !routeKeys.has(id));
  if (missingInDetails.length || extraInDetails.length) {
    if (missingInDetails.length) {
      fail(`route_details.json 缺少路线详情: ${missingInDetails.join(', ')}`);
    }
    if (extraInDetails.length) {
      fail(`route_details.json 存在多余路线详情: ${extraInDetails.join(', ')}`);
    }
  } else {
    pass(`routes.json 与 route_details.json 逻辑线路 1:1 匹配 (${routeKeys.size} 条)`);
  }

  const badDetailFields = [];
  const fewImages = [];
  const DETAIL_SCHEMA = {
    id: 'string', name: 'string', duration: 'string', operator: 'string', fare: 'string',
    frequency: 'string', reservation: 'string', passCoverage: 'string', website: 'string',
    stops: 'array', trainTypes: 'objects', images: 'array', amenities: 'array',
  };
  for (const [key, detail] of Object.entries(routeDetails)) {
    if (!detail || typeof detail !== 'object') {
      badDetailFields.push(`${key}: 非对象`);
      continue;
    }
    if (detail.id !== key) badDetailFields.push(`${key}: id=${detail.id} 不一致`);
    for (const [field, type] of Object.entries(DETAIL_SCHEMA)) {
      const v = detail[field];
      if (type === 'objects') {
        if (!Array.isArray(v)) badDetailFields.push(`${key}: ${field} 非数组`);
        else if (v.some((x) => !x || typeof x.name !== 'string' || !x.name.trim() || typeof x.desc !== 'string')) {
          badDetailFields.push(`${key}: ${field} 项缺少 name/desc`);
        }
      } else if (type === 'array') {
        if (!Array.isArray(v)) badDetailFields.push(`${key}: ${field} 非数组`);
        else if (v.some((x) => typeof x !== 'string' || !x.trim())) badDetailFields.push(`${key}: ${field} 含空项/非字符串`);
      } else if (typeof v !== 'string' || !v.trim()) {
        badDetailFields.push(`${key}: ${field} 为空`);
      }
    }
    if (Array.isArray(detail.stops) && detail.stops.length < 2) badDetailFields.push(`${key}: stops 少于 2 站`);
    if (Array.isArray(detail.trainTypes) && detail.trainTypes.length === 0) badDetailFields.push(`${key}: trainTypes 为空`);
    if (typeof detail.website === 'string' && detail.website && !/^https?:\/\//.test(detail.website)) {
      badDetailFields.push(`${key}: website 非 http(s) URL`);
    }
    if (Array.isArray(detail.images) && detail.images.length < 3) fewImages.push(`${key}(${detail.images.length})`);
  }
  if (badDetailFields.length) fail(`route_details.json 字段异常: ${badDetailFields.join('; ')}`);
  else pass(`route_details.json 字段 schema 完整 (${Object.keys(DETAIL_SCHEMA).length} 个必填字段)`);
  if (fewImages.length) warn(`以下线路配图少于 3 张 (配图规范要求 3~5 张): ${fewImages.join(', ')}`);
} catch (err) {
  fail(`route_details.json 校验异常: ${err.message}`);
}

try {
  const trPath = join(ROOT, 'data/routeTranslations.ts');
  const trSrc = readFileSync(trPath, 'utf8');
  const translations = parseTranslations(trSrc);
  const missingTr = [];
  const incompleteTr = [];

  for (const rk of routeKeys) {
    const t = translations.get(rk);
    if (!t) {
      missingTr.push(rk);
    } else if (!t.zh.trim() || !t.ja.trim() || !t.en.trim()) {
      incompleteTr.push(rk);
    }
  }

  if (missingTr.length) fail(`routeTranslations.ts 缺少路线译名: ${missingTr.join(', ')}`);
  if (incompleteTr.length) fail(`routeTranslations.ts 存在空语种译名: ${incompleteTr.join(', ')}`);
  if (!missingTr.length && !incompleteTr.length) {
    pass(`routeTranslations.ts 三语译名完整 (${routeKeys.size} 条逻辑线路)`);
  }
} catch (err) {
  fail(`routeTranslations.ts 校验异常: ${err.message}`);
}

try {
  const passPath = join(ROOT, 'data/jr_passes.ts');
  const passSrc = readFileSync(passPath, 'utf8');
  const { covered, privateIds } = parsePassReferences(passSrc);

  const danglingCovered = [...covered].filter((id) => !validPassTargets.has(id));
  const danglingPrivate = [...privateIds].filter((id) => !validPassTargets.has(id));

  if (danglingCovered.length) {
    fail(`jr_passes.ts coveredRouteIds 存在悬空引用: ${danglingCovered.join(', ')}`);
  }
  if (danglingPrivate.length) {
    fail(`jr_passes.ts PRIVATE_RAILWAY_IDS 存在悬空引用: ${danglingPrivate.join(', ')}`);
  }
  if (!danglingCovered.length && !danglingPrivate.length) {
    pass(`jr_passes.ts 引用全部有效 (JR Pass ${covered.size} 项, 私铁 ${privateIds.size} 项)`);
  }

  const coveredRouteKeys = new Set();
  for (const f of routeFeatures) {
    const props = f?.properties || {};
    const rk = getRouteKey(props);
    if (
      covered.has(props.id) ||
      covered.has(rk) ||
      privateIds.has(props.id) ||
      privateIds.has(rk)
    ) {
      coveredRouteKeys.add(rk);
    }
  }
  const uncovered = [...routeKeys].filter((rk) => !coveredRouteKeys.has(rk));
  if (uncovered.length) {
    warn(`以下线路未列入任何 JR Pass 且不在 PRIVATE_RAILWAY_IDS (通常为特别观光/寝台列车): ${uncovered.join(', ')}`);
  }
} catch (err) {
  fail(`jr_passes.ts 校验异常: ${err.message}`);
}

const cfgPath = join(ROOT, 'data/routes.config.json');
if (existsSync(cfgPath)) {
  try {
    const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
    const cfgIds = new Set(Object.keys(cfg?.routes || {}));
    const onlyInRoutes = [...routeKeys].filter((id) => !cfgIds.has(id));
    const onlyInCfg = [...cfgIds].filter((id) => !routeKeys.has(id));
    if (onlyInRoutes.length || onlyInCfg.length) {
      fail(
        `routes.config.json 与 routes.json 存在差异 — 仅 routes.json: [${onlyInRoutes.join(', ')}]; 仅 config: [${onlyInCfg.join(', ')}]`
      );
    } else {
      pass(`routes.config.json 与 routes.json 一致 (${cfgIds.size} 条)`);
    }
  } catch (err) {
    fail(`读取本地 routes.config.json 失败: ${err.message}`);
  }
}

// RegionalDock: every logical route must be reachable from at least one regional camera anchor.
try {
  const dockSrc = readFileSync(join(ROOT, 'components/RegionalDock.tsx'), 'utf8');
  const regions = [...dockSrc.matchAll(/key:\s*'([a-z]+)',\s*center:\s*\[([\d.]+),\s*([\d.]+)\][^\n]*?zoom:\s*([\d.]+)/g)]
    .map((m) => ({ key: m[1], lng: Number(m[2]), lat: Number(m[3]), zoom: Number(m[4]) }))
    .filter((r) => r.key !== 'all');
  if (regions.length === 0) {
    fail('RegionalDock.tsx 未解析到任何区域锚点 (REGIONS 格式可能已变更)');
  } else {
    // Conservative viewport: 1000 x 700 px of 512px Web Mercator tiles
    const inView = (r, [lng, lat]) => {
      const degW = (360 / 2 ** r.zoom) * (1000 / 512);
      const degH = degW * (700 / 1000) * Math.cos((r.lat * Math.PI) / 180);
      return Math.abs(lng - r.lng) <= degW / 2 && Math.abs(lat - r.lat) <= degH / 2;
    };
    const reached = new Set();
    for (const f of routeFeatures) {
      const rk = getRouteKey(f?.properties || {});
      if (!rk || reached.has(rk)) continue;
      const g = f.geometry;
      const parts = g?.type === 'LineString' ? [g.coordinates] : g?.coordinates || [];
      if (parts.some((p) => p.some((c) => regions.some((r) => inView(r, c))))) reached.add(rk);
    }
    const orphan = [...routeKeys].filter((rk) => !reached.has(rk));
    if (orphan.length) warn(`以下线路不在任何 RegionalDock 区域锚点视口内 (按 1000x700 保守视口估算，建议新增或调整镜头锚点): ${orphan.join(', ')}`);
    else pass(`RegionalDock ${regions.length} 个区域锚点覆盖全部 ${routeKeys.size} 条逻辑线路`);
  }
} catch (err) {
  fail(`RegionalDock 覆盖校验异常: ${err.message}`);
}

// ============================================================================
// Check 3: 静态图片与核心 JSON 完整性
// ============================================================================
const missingAssets = [];
const emptyAssets = [];

function checkLocalPublicAsset(owner, rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) {
    missingAssets.push(`${owner} -> <空路径>`);
    return;
  }
  if (!rawPath.startsWith('/')) return;
  const rel = rawPath.slice(1).split('?')[0].split('#')[0];
  const fullPath = join(ROOT, 'public', rel);
  if (!existsSync(fullPath)) {
    missingAssets.push(`${owner} -> ${rawPath}`);
  } else if (statSync(fullPath).size === 0) {
    emptyAssets.push(`${owner} -> ${rawPath}`);
  }
}

let routeImgCount = 0;
for (const [id, detail] of Object.entries(routeDetails)) {
  const imgs = Array.isArray(detail?.images) ? detail.images : [];
  for (const img of imgs) {
    routeImgCount++;
    checkLocalPublicAsset(`route:${id}`, img);
  }
}

let attrImgCount = 0;
try {
  const { data: attractions } = readJson('data/attractions.json');
  if (!Array.isArray(attractions) || attractions.length === 0) {
    fail('data/attractions.json 必须是非空数组');
  } else {
    const attrIds = new Set();
    const dupAttrIds = [];
    const badCoords = [];

    for (let i = 0; i < attractions.length; i++) {
      const a = attractions[i];
      const id = typeof a?.id === 'string' ? a.id.trim() : '';
      if (!id) {
        badCoords.push(`index#${i} 缺少 id`);
        continue;
      }
      if (attrIds.has(id)) dupAttrIds.push(id);
      attrIds.add(id);

      if (!Number.isFinite(a.lng) || !Number.isFinite(a.lat)) {
        badCoords.push(`${id} (lng=${a.lng}, lat=${a.lat})`);
      }

      const imgs = new Set([a.image, ...(Array.isArray(a.images) ? a.images : [])].filter((v) => v !== undefined));
      for (const img of imgs) {
        attrImgCount++;
        checkLocalPublicAsset(`attraction:${id}`, img);
      }
      attrImgCount++;
      checkLocalPublicAsset(`attraction-thumb:${id}`, `/images/thumbs/attractions/${id}.webp`);
    }

    if (dupAttrIds.length) fail(`attractions.json 存在重复 id: ${dupAttrIds.join(', ')}`);
    else if (badCoords.length) fail(`attractions.json 存在无效 id 或经纬度: ${badCoords.join(', ')}`);
    else pass(`attractions.json 结构与经纬度合法 (${attractions.length} 个景点)`);
  }
} catch (err) {
  fail(`attractions.json 校验异常: ${err.message}`);
}

if (missingAssets.length) {
  fail(`引用了不存在的 public 静态图片 (${missingAssets.length}): ${missingAssets.slice(0, 10).join('; ')}`);
}
if (emptyAssets.length) {
  fail(`引用了空字节的 public 静态图片 (${emptyAssets.length}): ${emptyAssets.slice(0, 10).join('; ')}`);
}
if (!missingAssets.length && !emptyAssets.length) {
  pass(`路线与景点本地图片全部存在且非空 (检查引用 ${routeImgCount + attrImgCount} 处)`);
}

try {
  const splashSource = readFileSync(join(ROOT, 'data/splashThemes.ts'), 'utf8');
  const splashAssets = Array.from(
    new Set(Array.from(splashSource.matchAll(/["'](\/splash\/[^"']+)["']/g), (m) => m[1]))
  );
  if (splashAssets.length !== 48) {
    fail(`data/splashThemes.ts 应包含 48 个 /splash/ 媒体路径 (12 主题 × 4)，实际提取 ${splashAssets.length} 个`);
  } else {
    const missingBefore = missingAssets.length;
    const emptyBefore = emptyAssets.length;
    for (const assetPath of splashAssets) {
      checkLocalPublicAsset('splash', assetPath);
    }
    const splashMissing = missingAssets.slice(missingBefore);
    const splashEmpty = emptyAssets.slice(emptyBefore);
    if (splashMissing.length) {
      fail(`引用了不存在的 splash 静态资源 (${splashMissing.length}): ${splashMissing.slice(0, 10).join('; ')}`);
    }
    if (splashEmpty.length) {
      fail(`引用了空字节的 splash 静态资源 (${splashEmpty.length}): ${splashEmpty.slice(0, 10).join('; ')}`);
    }
    if (!splashMissing.length && !splashEmpty.length) {
      pass(`splashThemes.ts 本地媒体资源全部存在且非空 (${splashAssets.length} 个文件)`);
    }
  }
} catch (err) {
  fail(`splashThemes.ts 校验异常: ${err.message}`);
}

for (const jsonRel of [
  'public/climate-zones.json',
  'data/rail_stations.json',
  'data/jma_phenology_normals.json',
]) {
  try {
    const { data } = readJson(jsonRel);
    const isNonEmpty = Array.isArray(data)
      ? data.length > 0
      : data && typeof data === 'object' && Object.keys(data).length > 0;
    if (!isNonEmpty) {
      fail(`${jsonRel} 解析成功但内容为空`);
    } else {
      pass(`${jsonRel} 可正常解析且非空`);
    }
  } catch (err) {
    fail(`${jsonRel} 校验失败: ${err.message}`);
  }
}

console.log('');
if (failures.length > 0) {
  console.error(`[data_integrity_check] 失败: ${failures.length} 项未通过, ${warnings.length} 项警告`);
  process.exit(1);
}
console.log(`[data_integrity_check] 全部通过 (${warnings.length} 项非阻断警告)`);
