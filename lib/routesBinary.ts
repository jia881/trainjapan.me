import type { RouteCollection, RouteFeature } from '@/hooks/useMapState';

const MAGIC = 0x314d524a; // 'JRM1' in little-endian
const DEFAULT_SCALE = 100_000; // 1e-5 deg (~1.1 m)

interface BinFeatureMeta {
  p: RouteFeature['properties'];
  g: 0 | 1; // 0 = LineString, 1 = MultiLineString
  r: number[]; // point counts per ring
}

function writeVarint(out: number[], n: number) {
  let v = n >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
}

function zigzagEncode(n: number): number {
  return ((n << 1) ^ (n >> 31)) >>> 0;
}

function readVarint(bytes: Uint8Array, state: { off: number }): number {
  let result = 0;
  let shift = 0;
  while (true) {
    const b = bytes[state.off++];
    result |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) break;
    shift += 7;
  }
  return result >>> 0;
}

function zigzagDecode(n: number): number {
  return (n >>> 1) ^ -(n & 1);
}

/** Encodes a GeoJSON FeatureCollection of LineString/MultiLineString routes into JRM1 binary. */
export function encodeRoutesBinary(fc: RouteCollection, scale = DEFAULT_SCALE): Uint8Array {
  const metas: BinFeatureMeta[] = [];
  const coordBytes: number[] = [];

  for (const f of fc.features) {
    const geom = f.geometry as { type?: string; coordinates?: unknown } | undefined;
    if (!geom || (geom.type !== 'LineString' && geom.type !== 'MultiLineString')) continue;
    const isMulti = geom.type === 'MultiLineString';
    const rings = (isMulti ? geom.coordinates : [geom.coordinates]) as number[][][];
    const counts: number[] = [];

    for (const ring of rings) {
      counts.push(ring.length);
      let prevX = 0;
      let prevY = 0;
      for (let i = 0; i < ring.length; i++) {
        const ix = Math.round(ring[i][0] * scale);
        const iy = Math.round(ring[i][1] * scale);
        writeVarint(coordBytes, zigzagEncode(ix - prevX));
        writeVarint(coordBytes, zigzagEncode(iy - prevY));
        prevX = ix;
        prevY = iy;
      }
    }

    metas.push({
      p: f.properties,
      g: isMulti ? 1 : 0,
      r: counts,
    });
  }

  const metaBytes = new TextEncoder().encode(JSON.stringify(metas));
  const totalLen = 12 + metaBytes.length + coordBytes.length;
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  view.setUint32(0, MAGIC, true);
  view.setUint32(4, scale, true);
  view.setUint32(8, metaBytes.length, true);
  out.set(metaBytes, 12);
  out.set(coordBytes, 12 + metaBytes.length);
  return out;
}

/** Decodes a JRM1 binary buffer back into a GeoJSON RouteCollection. */
export function decodeRoutesBinary(buffer: ArrayBuffer | Uint8Array): RouteCollection {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength < 12) throw new Error('routes.bin truncated header');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  if (magic !== MAGIC) throw new Error(`Invalid routes.bin magic: 0x${magic.toString(16)}`);
  const scale = view.getUint32(4, true);
  const metaLen = view.getUint32(8, true);
  const metaEnd = 12 + metaLen;
  if (metaEnd > bytes.byteLength) throw new Error('routes.bin truncated metadata');

  const metas = JSON.parse(new TextDecoder().decode(bytes.subarray(12, metaEnd))) as BinFeatureMeta[];
  const state = { off: metaEnd };
  const invScale = 1 / scale;

  const features: RouteFeature[] = metas.map((m) => {
    const rings: [number, number][][] = m.r.map((count) => {
      const ring: [number, number][] = new Array(count);
      let x = 0;
      let y = 0;
      for (let i = 0; i < count; i++) {
        x += zigzagDecode(readVarint(bytes, state));
        y += zigzagDecode(readVarint(bytes, state));
        ring[i] = [Math.round(x) * invScale, Math.round(y) * invScale];
      }
      return ring;
    });

    return {
      type: 'Feature',
      properties: m.p,
      geometry: m.g === 1
        ? { type: 'MultiLineString', coordinates: rings }
        : { type: 'LineString', coordinates: rings[0] ?? [] },
    } as RouteFeature;
  });

  return { type: 'FeatureCollection', features };
}

/** Self-contained Web Worker script for off-thread JRM1 decoding with zero-copy ArrayBuffer transfer. */
export const BINARY_DECODER_WORKER_SOURCE = `
self.onmessage = function(e) {
  try {
    var bytes = new Uint8Array(e.data);
    if (bytes.byteLength < 12) throw new Error('truncated');
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.getUint32(0, true) !== 0x314d524a) throw new Error('bad magic');
    var scale = view.getUint32(4, true);
    var metaLen = view.getUint32(8, true);
    var off = 12 + metaLen;
    var metas = JSON.parse(new TextDecoder().decode(bytes.subarray(12, off)));
    var inv = 1 / scale;
    var features = new Array(metas.length);
    for (var fi = 0; fi < metas.length; fi++) {
      var m = metas[fi];
      var rings = new Array(m.r.length);
      for (var ri = 0; ri < m.r.length; ri++) {
        var count = m.r[ri];
        var ring = new Array(count);
        var x = 0, y = 0;
        for (var i = 0; i < count; i++) {
          var v = 0, s = 0, b;
          do { b = bytes[off++]; v |= (b & 127) << s; s += 7; } while (b & 128);
          x += ((v >>> 1) ^ -(v & 1));
          v = 0; s = 0;
          do { b = bytes[off++]; v |= (b & 127) << s; s += 7; } while (b & 128);
          y += ((v >>> 1) ^ -(v & 1));
          ring[i] = [x * inv, y * inv];
        }
        rings[ri] = ring;
      }
      features[fi] = {
        type: 'Feature',
        properties: m.p,
        geometry: m.g === 1 ? { type: 'MultiLineString', coordinates: rings } : { type: 'LineString', coordinates: rings[0] || [] }
      };
    }
    self.postMessage({ ok: true, data: { type: 'FeatureCollection', features: features } });
  } catch (err) {
    self.postMessage({ ok: false, err: String(err) });
  }
};
`;
