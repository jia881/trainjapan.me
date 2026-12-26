// Generates responsive WebP variants (800w + 1280w) for route & attraction JPEGs.
// Incremental by mtime so repeated dev/build runs finish in <200ms; outputs are gitignored.
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = [
  join(ROOT, 'public', 'photo'),
  join(ROOT, 'public', 'images', 'attractions'),
];
const WIDTHS = [
  { w: 800, quality: 86 },
  { w: 1280, quality: 88 },
];
const CONCURRENCY = 8;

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

const t0 = Date.now();
let generated = 0;
let skipped = 0;
let removed = 0;
let srcBytes = 0;
let outSmallBytes = 0;
let out1280Bytes = 0;

for (const dir of DIRS) {
  if (!existsSync(dir)) continue;
  const outDir = join(dir, '_webp');
  mkdirSync(outDir, { recursive: true });

  const jpgs = readdirSync(dir).filter((f) => /\.jpe?g$/i.test(f));
  const expected = new Set();
  const tasks = [];

  for (const fn of jpgs) {
    const srcPath = join(dir, fn);
    const srcStat = statSync(srcPath);
    srcBytes += srcStat.size;
    const stem = parse(fn).name;

    for (const { w, quality } of WIDTHS) {
      const outName = `${stem}_${w}.webp`;
      expected.add(outName);
      const dstPath = join(outDir, outName);
      if (existsSync(dstPath) && statSync(dstPath).mtimeMs >= srcStat.mtimeMs) {
        skipped++;
        const sz = statSync(dstPath).size;
        if (w === 800) outSmallBytes += sz;
        else out1280Bytes += sz;
      } else {
        tasks.push({ srcPath, dstPath, w, quality });
      }
    }
  }

  // Prune stale WebP files whose source JPEG was deleted
  for (const existing of readdirSync(outDir)) {
    if (!expected.has(existing)) {
      unlinkSync(join(outDir, existing));
      removed++;
    }
  }

  await runPool(tasks, async ({ srcPath, dstPath, w, quality }) => {
    await sharp(srcPath)
      .rotate()
      .resize({ width: w, height: w, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toFile(dstPath);
    generated++;
    const sz = statSync(dstPath).size;
    if (w === 800) outSmallBytes += sz;
    else out1280Bytes += sz;
  });
}

const ms = Date.now() - t0;
console.log(
  `[build_webp_variants] done in ${ms}ms — generated=${generated}, cached=${skipped}, pruned=${removed} | ` +
    `JPEG ${(srcBytes / 1048576).toFixed(1)} MB -> WebP 800w ${(outSmallBytes / 1048576).toFixed(1)} MB / 1280w ${(
      out1280Bytes / 1048576
    ).toFixed(1)} MB`
);
