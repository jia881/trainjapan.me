// Copies data/routes.json to public/routes.json and builds a lightweight LOD variant
// public/routes.low.json (<280 KB) for instant nationwide zoom-5 rendering.
// data/routes.json stays the single source the scripts edit.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcPath = join(root, "data", "routes.json");
const fullDest = join(root, "public", "routes.json");
const lowDest = join(root, "public", "routes.low.json");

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
