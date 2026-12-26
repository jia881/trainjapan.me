import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'out');
const MAX_LOW_ROUTES_BYTES = 350 * 1024;
const MAX_BIN_ROUTES_BYTES = 1200 * 1024; // routes.bin JRM1 binary budget (currently ~600 KB)
const MAX_I18N_CORE_BYTES = 35 * 1024;
const MAX_INITIAL_ASSETS_BYTES = 1800 * 1024; // index.html direct JS+CSS budget
const MAX_APP_CHUNK_BYTES = 550 * 1024; // single non-mapbox JS chunk budget

const failures = [];

function pass(msg) {
  console.log(`  [PASS] ${msg}`);
}

function fail(msg) {
  failures.push(msg);
  console.error(`  [FAIL] ${msg}`);
}

function hasAnyFiles(dirPath) {
  if (!existsSync(dirPath)) return false;
  const entries = readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dirPath, entry.name);
    if (entry.isFile() && statSync(full).size > 0) return true;
    if (entry.isDirectory() && hasAnyFiles(full)) return true;
  }
  return false;
}

console.log('\n[check_export] 开始校验静态导出目录 out/ ...');

if (!existsSync(OUT_DIR) || !statSync(OUT_DIR).isDirectory()) {
  fail('out/ 目录不存在，请先执行 npm run build');
} else {
  const requiredFiles = [
    'index.html',
    'routes.low.json',
    'routes.bin',
    'routes.json',
    'climate-zones.json',
    'CNAME',
    'icon.svg',
    'icon-192.png',
    'icon-512.png',
    'apple-touch-icon.png',
  ];

  for (const rel of requiredFiles) {
    const full = join(OUT_DIR, rel);
    if (!existsSync(full)) {
      fail(`缺少必选导出文件: out/${rel}`);
    } else {
      const size = statSync(full).size;
      if (size === 0) {
        fail(`导出文件为空: out/${rel}`);
      } else {
        pass(`out/${rel} 存在 (${(size / 1024).toFixed(1)} KB)`);
      }
    }
  }

  const lowPath = join(OUT_DIR, 'routes.low.json');
  if (existsSync(lowPath)) {
    const lowSize = statSync(lowPath).size;
    if (lowSize > MAX_LOW_ROUTES_BYTES) {
      fail(
        `out/routes.low.json 体积超限: ${(lowSize / 1024).toFixed(1)} KB > ${(
          MAX_LOW_ROUTES_BYTES / 1024
        ).toFixed(0)} KB`
      );
    } else {
      try {
        const parsed = JSON.parse(readFileSync(lowPath, 'utf8'));
        if (parsed?.type !== 'FeatureCollection' || !Array.isArray(parsed.features) || parsed.features.length === 0) {
          fail('out/routes.low.json 不是非空 FeatureCollection');
        } else {
          pass(
            `out/routes.low.json 体积 ${(lowSize / 1024).toFixed(1)} KB <= 350 KB (${parsed.features.length} features)`
          );
        }
      } catch (err) {
        fail(`out/routes.low.json JSON 解析失败: ${err.message}`);
      }
    }
  }

  const binPath = join(OUT_DIR, 'routes.bin');
  if (existsSync(binPath)) {
    const binSize = statSync(binPath).size;
    const magic = readFileSync(binPath).subarray(0, 4).toString('ascii');
    if (magic !== 'JRM1') {
      fail(`out/routes.bin 文件头异常: "${magic}" (预期 JRM1)`);
    } else if (binSize > MAX_BIN_ROUTES_BYTES) {
      fail(
        `out/routes.bin 体积超限: ${(binSize / 1024).toFixed(1)} KB > ${(MAX_BIN_ROUTES_BYTES / 1024).toFixed(0)} KB`
      );
    } else {
      pass(`out/routes.bin (JRM1) 体积 ${(binSize / 1024).toFixed(1)} KB <= ${(MAX_BIN_ROUTES_BYTES / 1024).toFixed(0)} KB`);
    }
  }

  // Split non-zh-CN i18n bundles check
  const i18nDir = join(OUT_DIR, 'i18n');
  if (!existsSync(i18nDir)) {
    fail('缺少拆分后的多语包目录: out/i18n/');
  } else {
    for (const loc of ['zh-TW', 'ja', 'ko', 'en']) {
      for (const tier of ['core', 'detail']) {
        const rel = `i18n/${loc}.${tier}.json`;
        const full = join(OUT_DIR, rel);
        if (!existsSync(full)) {
          fail(`缺少拆分多语包: out/${rel}`);
          continue;
        }
        const sz = statSync(full).size;
        if (sz === 0) {
          fail(`拆分多语包为空: out/${rel}`);
          continue;
        }
        try {
          JSON.parse(readFileSync(full, 'utf8'));
        } catch (err) {
          fail(`out/${rel} JSON 解析失败: ${err.message}`);
          continue;
        }
        if (tier === 'core' && sz > MAX_I18N_CORE_BYTES) {
          fail(`out/${rel} 首屏多语包超预算: ${(sz / 1024).toFixed(1)} KB > ${(MAX_I18N_CORE_BYTES / 1024).toFixed(0)} KB`);
        } else {
          pass(`out/${rel} 有效 (${(sz / 1024).toFixed(1)} KB${tier === 'core' ? ' <= 35 KB' : ''})`);
        }
      }
    }
  }

  // Service Worker CACHE_NAME hash check
  const climateOutPath = join(OUT_DIR, 'climate-zones.json');
  const swOutPath = join(OUT_DIR, 'sw.js');
  if (existsSync(binPath) && existsSync(climateOutPath) && existsSync(swOutPath)) {
    const expectedHash = createHash('sha256')
      .update(readFileSync(binPath))
      .update(readFileSync(climateOutPath))
      .digest('hex')
      .slice(0, 8);
    const expectedLine = `const CACHE_NAME = 'japan-rail-v15-${expectedHash}';`;
    const swOut = readFileSync(swOutPath, 'utf8');
    if (!swOut.includes(expectedLine)) {
      fail(`out/sw.js CACHE_NAME 未与数据哈希同步 (预期: ${expectedLine})`);
    } else {
      pass(`out/sw.js CACHE_NAME 已自动同步 (${`japan-rail-v15-${expectedHash}`})`);
    }
  } else {
    fail('缺少 out/sw.js 或哈希输入文件');
  }

  // Responsive WebP variants check (800w + 1280w for every route & attraction JPEG)
  for (const relDir of ['photo', 'images/attractions']) {
    const srcDir = join(OUT_DIR, relDir);
    const webpDir = join(srcDir, '_webp');
    if (!existsSync(srcDir) || !existsSync(webpDir)) {
      fail(`缺少响应式 WebP 目录: out/${relDir}/_webp`);
      continue;
    }
    const jpgCount = readdirSync(srcDir).filter((f) => /\.jpe?g$/i.test(f)).length;
    const webpCount = readdirSync(webpDir).filter((f) => /\.webp$/i.test(f)).length;
    if (webpCount < jpgCount * 2) {
      fail(`out/${relDir}/_webp 变体数量不足: ${webpCount} < ${jpgCount * 2} (${jpgCount} 张源 JPEG × 2 尺寸)`);
    } else {
      pass(`out/${relDir}/_webp 响应式变体完整 (${webpCount} 个 WebP / ${jpgCount} 张源图)`);
    }
  }

  // Build-time OG cards check (routes + attractions + passes + itineraries)
  const ogDir = join(OUT_DIR, 'og');
  if (!existsSync(ogDir)) {
    fail('缺少构建期 OG 图目录: out/og/');
  } else {
    const ogJpgs = readdirSync(ogDir).filter((f) => /\.jpe?g$/i.test(f));
    if (ogJpgs.length < 150) {
      fail(`out/og/ 合成 OG 图数量不足: ${ogJpgs.length} < 150`);
    } else {
      pass(`out/og/ 构建期 OG 图完整 (${ogJpgs.length} 张 JPEG)`);
    }
  }

  // Dynamic localized sitemap.xml & sample 5-locale static SEO pages check
  const sitemapPath = join(OUT_DIR, 'sitemap.xml');
  if (!existsSync(sitemapPath)) {
    fail('缺少静态导出的 out/sitemap.xml');
  } else {
    const xml = readFileSync(sitemapPath, 'utf8');
    const urlCount = (xml.match(/<url>/g) || []).length;
    if (urlCount < 1350) {
      fail(`out/sitemap.xml URL 数量异常偏少: ${urlCount} < 1350`);
    } else {
      pass(`out/sitemap.xml 已生成 (${urlCount} 个索引 URL)`);
    }
  }

  const countHtmlFiles = (dir) => {
    let total = 0;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) total += countHtmlFiles(full);
      else if (entry.name.endsWith('.html')) total++;
    }
    return total;
  };
  const totalHtmlPages = countHtmlFiles(OUT_DIR);
  pass(`out/ 静态 HTML 页面总数: ${totalHtmlPages} 页`);

  const sampleSeoPages = [
    'zh/index.html',
    'zh-tw/index.html',
    'ja/index.html',
    'ko/index.html',
    'en/index.html',
    'en/route/hokuriku-shinkansen/index.html',
    'zh-tw/route/hokuriku-shinkansen/index.html',
    'ja/pass/all-japan/index.html',
    'ko/pass/all-japan/index.html',
    'zh/station/tokyo/index.html',
    'ko/station/tokyo/index.html',
    'en/attraction/mount-fuji/index.html',
    'ja/itinerary/kyushu-loop/index.html',
    'zh-tw/itinerary/kanto-fuji-izu-nikko/index.html',
    'en/itinerary/tokyo-alps-takayama/index.html',
  ];
  const missingSeo = sampleSeoPages.filter((rel) => !existsSync(join(OUT_DIR, rel)));
  if (missingSeo.length > 0) {
    fail(`缺少五语静态 SEO 页面: ${missingSeo.join(', ')}`);
  } else {
    pass(`五语静态 SEO 页面抽样校验通过 (${sampleSeoPages.length} 处关键路由均已落盘)`);
  }

  const staticDir = join(OUT_DIR, '_next', 'static');
  if (!hasAnyFiles(staticDir)) {
    fail('out/_next/static/ 缺少有效构建产物');
  } else {
    pass('out/_next/static/ 包含有效构建产物');
  }

  const indexPath = join(OUT_DIR, 'index.html');
  if (existsSync(indexPath)) {
    const html = readFileSync(indexPath, 'utf8');
    const assetRefs = new Set();
    const refRe = /(?:href|src)=["'](\/_next\/static\/[^"'?#]+)(?:[?#][^"']*)?["']/g;
    for (const match of html.matchAll(refRe)) {
      assetRefs.add(match[1]);
    }

    if (assetRefs.size === 0) {
      fail('out/index.html 未匹配到任何 /_next/static/ 资源引用');
    } else {
      const missingRefs = [];
      for (const ref of assetRefs) {
        let decodedRel;
        try {
          decodedRel = decodeURIComponent(ref).replace(/^\/+/, '');
        } catch {
          missingRefs.push(`${ref} (URI 解码失败)`);
          continue;
        }
        const diskPath = join(OUT_DIR, decodedRel);
        if (!existsSync(diskPath) || statSync(diskPath).size === 0) {
          missingRefs.push(ref);
        }
      }

      if (missingRefs.length > 0) {
        fail(`out/index.html 引用的静态资源未落盘或为空: ${missingRefs.join(', ')}`);
      } else {
        let initialBytes = 0;
        for (const ref of assetRefs) {
          const diskPath = join(OUT_DIR, decodeURIComponent(ref).replace(/^\/+/, ''));
          initialBytes += statSync(diskPath).size;
        }
        if (initialBytes > MAX_INITIAL_ASSETS_BYTES) {
          fail(
            `首屏关键静态资源体积超预算: ${(initialBytes / 1024).toFixed(1)} KB > ${(
              MAX_INITIAL_ASSETS_BYTES / 1024
            ).toFixed(0)} KB`
          );
        } else {
          pass(
            `out/index.html 引用的 ${assetRefs.size} 个 /_next/static/ 资源均已落盘，总计 ${(
              initialBytes / 1024
            ).toFixed(1)} KB <= ${(MAX_INITIAL_ASSETS_BYTES / 1024).toFixed(0)} KB`
          );
        }
      }
    }
  }

  // Single non-mapbox JS chunk size budget
  const chunksDir = join(OUT_DIR, '_next', 'static', 'chunks');
  if (existsSync(chunksDir)) {
    const oversized = [];
    const walkJs = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walkJs(full);
        else if (entry.name.endsWith('.js')) {
          const sz = statSync(full).size;
          if (sz > MAX_APP_CHUNK_BYTES) {
            const sample = readFileSync(full, 'utf8').slice(0, 65536);
            const isMapbox = /mapbox-gl|MapboxGL|mapboxgl/i.test(sample) || sz > 1200 * 1024;
            if (!isMapbox) oversized.push(`${entry.name}(${(sz / 1024).toFixed(1)} KB)`);
          }
        }
      }
    };
    walkJs(chunksDir);
    if (oversized.length > 0) {
      fail(`非 mapbox JS chunk 体积超限 (> ${(MAX_APP_CHUNK_BYTES / 1024).toFixed(0)} KB): ${oversized.join(', ')}`);
    } else {
      pass(`所有业务 JS chunk 体积均 <= ${(MAX_APP_CHUNK_BYTES / 1024).toFixed(0)} KB (不含独立异步 mapbox-gl 引擎)`);
    }
  }
}

console.log('');
if (failures.length > 0) {
  console.error(`[check_export] 失败: ${failures.length} 项未通过`);
  process.exit(1);
}
console.log('[check_export] 静态导出校验通过');
