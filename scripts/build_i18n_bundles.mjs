// Splits data/i18n/{zh-TW,ja,ko,en}.json into lightweight public/i18n/{locale}.core.json (<35 KB)
// for initial map labels/search and lazy public/i18n/{locale}.detail.json for drawers/panels.
// Keeps zh-CN at 0 KB extra load and avoids static imports of generated files during tsc --noEmit.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = join(ROOT, 'data', 'i18n');
const OUT_DIR = join(ROOT, 'public', 'i18n');
const LOCALES = ['zh-TW', 'ja', 'ko', 'en'];
const MAX_CORE_BYTES = 35 * 1024;

function writeIfChanged(filePath, content) {
  if (existsSync(filePath) && readFileSync(filePath, 'utf8') === content) {
    return false;
  }
  writeFileSync(filePath, content, 'utf8');
  return true;
}

mkdirSync(OUT_DIR, { recursive: true });

let wroteCount = 0;
for (const locale of LOCALES) {
  const srcPath = join(SRC_DIR, `${locale}.json`);
  const rawBuf = readFileSync(srcPath);
  const src = JSON.parse(rawBuf.toString('utf8'));

  const coreAttractions = {};
  if (src.attractions && typeof src.attractions === 'object') {
    for (const [id, entry] of Object.entries(src.attractions)) {
      if (entry && typeof entry.name === 'string') {
        coreAttractions[id] = { name: entry.name };
      }
    }
  }

  const coreJrPasses = {};
  if (src.jrPasses && typeof src.jrPasses === 'object') {
    for (const [id, entry] of Object.entries(src.jrPasses)) {
      if (entry && typeof entry.name === 'string') {
        coreJrPasses[id] = { name: entry.name };
      }
    }
  }

  const coreBundle = {
    stations: src.stations ?? {},
    jrPasses: coreJrPasses,
    tripTemplates: src.tripTemplates ?? {},
    attractions: coreAttractions,
  };

  const detailBundle = {};
  for (const [key, value] of Object.entries(src)) {
    if (key === 'stations' || key === 'tripTemplates') continue;
    detailBundle[key] = value;
  }

  const coreStr = JSON.stringify(coreBundle);
  const detailStr = JSON.stringify(detailBundle);
  const coreBytes = Buffer.byteLength(coreStr, 'utf8');
  const detailBytes = Buffer.byteLength(detailStr, 'utf8');

  if (coreBytes > MAX_CORE_BYTES) {
    console.error(
      `[build_i18n_bundles] ERROR: ${locale}.core.json exceeds budget: ${(coreBytes / 1024).toFixed(1)} KB > ${(MAX_CORE_BYTES / 1024).toFixed(0)} KB`
    );
    process.exit(1);
  }

  if (writeIfChanged(join(OUT_DIR, `${locale}.core.json`), coreStr)) wroteCount++;
  if (writeIfChanged(join(OUT_DIR, `${locale}.detail.json`), detailStr)) wroteCount++;

  console.log(
    `[build_i18n_bundles] ${locale}: core ${(coreBytes / 1024).toFixed(1)} KB | detail ${(detailBytes / 1024).toFixed(1)} KB (raw ${(rawBuf.length / 1024).toFixed(1)} KB)`
  );
}

console.log(`[build_i18n_bundles] done (wrote ${wroteCount} file(s))`);
