// Copies data/routes.json to public/routes.json and builds a lightweight LOD variant
// public/routes.low.json (<280 KB) for instant nationwide zoom-5 rendering.
// data/routes.json stays the single source the scripts edit.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcPath = join(root, "data", "routes.json");
const fullDest = join(root, "public", "routes.json");
const lowDest = join(root, "public", "routes.low.json");
const binDest = join(root, "public", "routes.bin");
const climatePath = join(root, "public", "climate-zones.json");
const swPath = join(root, "public", "sw.js");

copyFileSync(srcPath, fullDest);

function sqSegDist(p, a, b) {
  let x = a[0];
  let y = a[1];
  let dx = b[0] - x;
  let dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = b[0];
      y = b[1];
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  dx = p[0] - x;
  dy = p[1] - y;
  return dx * dx + dy * dy;
}

function simplifyRing(points, eps = 0.0011) {
  if (!Array.isArray(points) || points.length <= 2) return points;
  const epsSq = eps * eps;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  // Iterative Douglas-Peucker stack avoids call-stack limits on long trunk rings
  const stack = [[0, points.length - 1]];
  while (stack.length > 0) {
    const [first, last] = stack.pop();
    let maxDist = epsSq;
    let index = -1;
    const a = points[first];
    const b = points[last];
    for (let i = first + 1; i < last; i++) {
      const d = sqSegDist(points[i], a, b);
      if (d > maxDist) {
        maxDist = d;
        index = i;
      }
    }
    if (index !== -1) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }

  const out = [];
  for (let i = 0; i < points.length; i++) {
    if (!keep[i]) continue;
    const lng = Math.round(points[i][0] * 1000) / 1000;
    const lat = Math.round(points[i][1] * 1000) / 1000;
    const prev = out[out.length - 1];
    if (!prev || prev[0] !== lng || prev[1] !== lat) {
      out.push([lng, lat]);
    }
  }

  if (out.length < 2) {
    const p0 = points[0];
    const p1 = points[points.length - 1];
    return [
      [Math.round(p0[0] * 1000) / 1000, Math.round(p0[1] * 1000) / 1000],
      [Math.round(p1[0] * 1000) / 1000, Math.round(p1[1] * 1000) / 1000],
    ];
  }
  return out;
}

const raw = JSON.parse(readFileSync(srcPath, "utf8"));
const lowFeatures = (raw.features || []).map((f) => {
  const geom = f.geometry;
  if (!geom) return f;
  if (geom.type === "LineString") {
    return {
      ...f,
      geometry: {
        type: "LineString",
        coordinates: simplifyRing(geom.coordinates),
      },
    };
  }
  if (geom.type === "MultiLineString") {
    return {
      ...f,
      geometry: {
        type: "MultiLineString",
        coordinates: geom.coordinates.map((ring) => simplifyRing(ring)),
      },
    };
  }
  return f;
});

writeFileSync(
  lowDest,
  JSON.stringify({ type: "FeatureCollection", features: lowFeatures })
);

// Encode full-resolution GeoJSON into compact JRM1 delta-varint binary (/routes.bin)
function encodeRoutesBin(fc, scale = 100_000) {
  const metas = [];
  const coordBytes = [];
  const writeVarint = (n) => {
    let v = n >>> 0;
    while (v >= 0x80) {
      coordBytes.push((v & 0x7f) | 0x80);
      v >>>= 7;
    }
    coordBytes.push(v);
  };
  for (const f of fc.features || []) {
    const geom = f.geometry;
    if (!geom || (geom.type !== "LineString" && geom.type !== "MultiLineString")) continue;
    const isMulti = geom.type === "MultiLineString";
    const rings = isMulti ? geom.coordinates : [geom.coordinates];
    const counts = [];
    for (const ring of rings) {
      counts.push(ring.length);
      let px = 0;
      let py = 0;
      for (let i = 0; i < ring.length; i++) {
        const ix = Math.round(ring[i][0] * scale);
        const iy = Math.round(ring[i][1] * scale);
        const dx = ix - px;
        const dy = iy - py;
        writeVarint(((dx << 1) ^ (dx >> 31)) >>> 0);
        writeVarint(((dy << 1) ^ (dy >> 31)) >>> 0);
        px = ix;
        py = iy;
      }
    }
    metas.push({ p: f.properties, g: isMulti ? 1 : 0, r: counts });
  }
  const metaBuf = Buffer.from(JSON.stringify(metas), "utf8");
  const out = Buffer.allocUnsafe(12 + metaBuf.length + coordBytes.length);
  out.writeUInt32LE(0x314d524a, 0); // 'JRM1'
  out.writeUInt32LE(scale, 4);
  out.writeUInt32LE(metaBuf.length, 8);
  metaBuf.copy(out, 12);
  Buffer.from(coordBytes).copy(out, 12 + metaBuf.length);
  return out;
}

const binBuf = encodeRoutesBin(raw);
writeFileSync(binDest, binBuf);
console.log(
  `[sync_public_data] routes.bin generated: ${(binBuf.length / 1024).toFixed(1)} KB (vs routes.json ${(
    Buffer.byteLength(JSON.stringify(raw)) / 1024
  ).toFixed(1)} KB)`
);

if (existsSync(climatePath) && existsSync(swPath)) {
  const hash = createHash("sha256")
    .update(binBuf)
    .update(readFileSync(climatePath))
    .digest("hex")
    .slice(0, 8);
  const expectedCacheName = `japan-rail-v15-${hash}`;
  const swSrc = readFileSync(swPath, "utf8");
  const cacheRe = /const CACHE_NAME = 'japan-rail-[^']+';/;
  if (!cacheRe.test(swSrc)) {
    throw new Error("[sync_public_data] Could not locate CACHE_NAME declaration in public/sw.js");
  }
  const nextSwSrc = swSrc.replace(cacheRe, `const CACHE_NAME = '${expectedCacheName}';`);
  if (nextSwSrc !== swSrc) {
    writeFileSync(swPath, nextSwSrc, "utf8");
    console.log(`[sync_public_data] sw.js CACHE_NAME updated -> ${expectedCacheName}`);
  } else {
    console.log(`[sync_public_data] sw.js CACHE_NAME already synced -> ${expectedCacheName}`);
  }
}
