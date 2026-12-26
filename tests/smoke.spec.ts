import { expect, test, type Locator, type Page } from '@playwright/test';

const LOCAL_ORIGIN = `http://127.0.0.1:${process.env.SMOKE_PORT || 4173}`;
const EXTERNAL_HOST_WHITELIST = [
  'mapbox.com',
  'jma.go.jp',
  'n-kishou.com',
  'weathernews.jp',
];

function isWhitelistedExternal(urlOrText: string): boolean {
  const lower = urlOrText.toLowerCase();
  return EXTERNAL_HOST_WHITELIST.some((host) => lower.includes(host));
}

async function attachHealthGuards(page: Page) {
  const pageErrors: string[] = [];
  const sameOriginFailures: string[] = [];
  const crossOriginFailedUrls: string[] = [];
  const consoleErrors: string[] = [];

  await page.route('**/events.mapbox.com/**', (route) =>
    route.fulfill({ status: 204, body: '' })
  );

  page.on('pageerror', (err) => {
    pageErrors.push(err.message || String(err));
  });

  page.on('requestfailed', (req) => {
    const url = req.url();
    const errText = req.failure()?.errorText || 'requestfailed';
    if (url.startsWith(LOCAL_ORIGIN)) {
      sameOriginFailures.push(`${req.method()} ${url} -> ${errText}`);
    } else {
      crossOriginFailedUrls.push(`${url} (${errText})`);
    }
  });

  page.on('response', (res) => {
    const url = res.url();
    const status = res.status();
    if (status < 400) return;
    if (url.startsWith(LOCAL_ORIGIN)) {
      sameOriginFailures.push(`HTTP ${status} ${url}`);
    } else {
      crossOriginFailedUrls.push(`HTTP ${status} ${url}`);
    }
  });

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    const locUrl = msg.location()?.url || '';

    if (isWhitelistedExternal(text) || isWhitelistedExternal(locUrl)) {
      return;
    }

    if (
      text.startsWith('Failed to load resource') &&
      sameOriginFailures.length === 0 &&
      crossOriginFailedUrls.length > 0
    ) {
      return;
    }

    consoleErrors.push(locUrl ? `${text} (${locUrl})` : text);
  });

  return {
    assertHealthy() {
      expect(pageErrors, `Uncaught pageerror detected: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(
        sameOriginFailures,
        `Same-origin resource failures: ${sameOriginFailures.join(' | ')}`
      ).toEqual([]);
      expect(consoleErrors, `Console errors detected: ${consoleErrors.join(' | ')}`).toEqual([]);
    },
  };
}

async function expectFirstImageLoaded(container: Locator) {
  const firstImg = container.locator('img').first();
  await expect(firstImg).toBeVisible();
  await expect
    .poll(
      async () =>
        firstImg.evaluate((el) => {
          const img = el as HTMLImageElement;
          return img.complete && img.naturalWidth > 0;
        }),
      { message: 'Expected drawer cover image to load with naturalWidth > 0' }
    )
    .toBe(true);
}

test.describe('Japan Rail & Season Map smoke checks', () => {
  test('desktop initial render and health check', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await attachHealthGuards(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('status', { name: '正在展开地图…' })).toBeHidden({ timeout: 20000 });
    await expect(page.locator('header').getByText('四季の旅')).toBeVisible();
    await expect(
      page.getByRole('combobox', { name: '搜索日本铁道路线、车站或四季景点' })
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: '图层与季节' })).toBeVisible();
    await expect(page.locator('nav[aria-label="区域漫游"]')).toBeVisible();

    const canvas = page.locator('canvas.mapboxgl-canvas');
    const missingTokenNotice = page.getByText('Mapbox Token Missing');
    await expect(canvas.or(missingTokenNotice)).toBeVisible();

    if (await canvas.isVisible()) {
      const box = await canvas.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeGreaterThan(0);
    }

    guards.assertHealthy();
  });

  test('search opens route and attraction drawers with loaded images', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await attachHealthGuards(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('status', { name: '正在展开地图…' })).toBeHidden({ timeout: 20000 });

    const searchInput = page.getByRole('combobox', {
      name: '搜索日本铁道路线、车站或四季景点',
    });
    const listbox = page.getByRole('listbox', { name: '搜索结果' });

    await searchInput.click();
    await searchInput.fill('东海道');
    await expect(listbox).toBeVisible();

    const routeOption = listbox
      .getByRole('option')
      .filter({ hasText: '东海道新干线' })
      .first();
    await expect(routeOption).toBeVisible();
    await routeOption.click();

    const routeDrawer = page.locator('aside[aria-label="东海道新干线"]');
    await expect(routeDrawer).toBeVisible();
    await expectFirstImageLoaded(routeDrawer);

    await routeDrawer.getByRole('button', { name: '关闭详情' }).click();
    await expect(routeDrawer).toBeHidden();

    await searchInput.click();
    await searchInput.fill('富士山');
    await expect(listbox).toBeVisible();

    const poiOption = listbox
      .getByRole('option')
      .filter({ hasText: '富士山' })
      .filter({ hasText: '景点' })
      .first();
    await expect(poiOption).toBeVisible();
    await poiOption.click();

    const poiDrawer = page.locator('aside[aria-label="富士山"]');
    await expect(poiDrawer).toBeVisible();
    await expectFirstImageLoaded(poiDrawer);

    await poiDrawer.getByRole('button', { name: '关闭景点详情' }).click();
    await expect(poiDrawer).toBeHidden();

    guards.assertHealthy();
  });

  test('season switching, UI visibility toggle, and trip panel interaction', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await attachHealthGuards(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const autumnBtn = page.getByRole('button', { name: '秋', exact: true });
    const springBtn = page.getByRole('button', { name: '春', exact: true });
    await autumnBtn.click();
    await expect(autumnBtn).toHaveAttribute('aria-pressed', 'true');
    await springBtn.click();
    await expect(springBtn).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: '隐藏面板' }).click();
    await expect(page.getByRole('heading', { name: '图层与季节' })).toBeHidden();
    await page.getByRole('button', { name: '显示面板' }).click();
    await expect(page.getByRole('heading', { name: '图层与季节' })).toBeVisible();

    await page.getByRole('button', { name: /^我的行程/ }).click();
    const tripDrawer = page.locator('aside[aria-label="我的行程"]');
    await expect(tripDrawer).toBeVisible();
    await tripDrawer.getByRole('button', { name: '关闭行程' }).click();
    await expect(tripDrawer).toBeHidden();

    guards.assertHealthy();
  });

  test('regional dock switches active region state', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await attachHealthGuards(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const dock = page.locator('nav[aria-label="区域漫游"]');
    await expect(dock).toBeVisible();

    const kansaiBtn = dock.getByRole('button', { name: '关西', exact: true });
    await kansaiBtn.click();
    await expect(kansaiBtn).toHaveAttribute('aria-pressed', 'true');

    const hokkaidoBtn = dock.getByRole('button', { name: '北海道', exact: true });
    await hokkaidoBtn.click();
    await expect(hokkaidoBtn).toHaveAttribute('aria-pressed', 'true');

    guards.assertHealthy();
  });

  test('language switcher cycles zh-TW, ja, ko, en and restores zh-CN', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await attachHealthGuards(page);
    const i18nRequests: string[] = [];
    page.on('response', (res) => {
      const m = res.url().match(/\/i18n\/([^/?#]+\.json)$/);
      if (m) i18nRequests.push(m[1]);
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Stamp feature should be removed from TripPanel
    await page.getByRole('button', { name: /^我的行程/ }).click();
    const tripDrawer = page.locator('aside[aria-label="我的行程"]');
    await expect(tripDrawer).toBeVisible();
    await expect(tripDrawer.getByRole('tab')).toHaveCount(2);
    await tripDrawer.getByRole('button', { name: '关闭行程' }).click();
    expect(i18nRequests).toEqual([]);

    // Switch to Traditional Chinese
    await page.getByRole('button', { name: '切换界面语言' }).click();
    await page.getByRole('menuitemradio', { name: '繁體中文' }).click();
    await expect(page.getByRole('heading', { name: '圖層與季節' })).toBeVisible();

    // Switch to Japanese
    await page.getByRole('button', { name: '切換介面語言' }).click();
    await page.getByRole('menuitemradio', { name: '日本語' }).click();
    await expect(page.getByRole('heading', { name: 'レイヤーと季節' })).toBeVisible();

    // Switch to Korean
    await page.getByRole('button', { name: '表示言語を切り替え' }).click();
    await page.getByRole('menuitemradio', { name: '한국어' }).click();
    await expect(page.getByRole('heading', { name: '레이어 및 계절' })).toBeVisible();

    // Switch to English
    await page.getByRole('button', { name: '언어 전환' }).click();
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(page.getByRole('heading', { name: 'Layers & Seasons' })).toBeVisible();
    await expect.poll(() => i18nRequests.includes('en.core.json')).toBe(true);
    expect(i18nRequests).not.toContain('en.detail.json');

    // Open TRAIN SUITE Shiki-Shima in English and verify detail bundle lazy-loads with zero Chinese characters
    const enSearch = page.getByRole('combobox', {
      name: 'Search Japan rail routes, stations, or seasonal attractions',
    });
    await enSearch.click();
    await enSearch.fill('Shiki-Shima');
    const enListbox = page.getByRole('listbox', { name: 'Search results' });
    await expect(enListbox).toBeVisible();
    await enListbox.getByRole('option').filter({ hasText: 'Shiki-Shima' }).first().click();

    const enDrawer = page.locator('aside[aria-label*="Shiki-Shima"]');
    await expect(enDrawer).toBeVisible();
    await expect.poll(() => i18nRequests.includes('en.detail.json')).toBe(true);
    await expect(enDrawer.locator('dl')).toContainText('JR East');
    const bodyText = await enDrawer.locator('div.px-6.py-6').innerText();
    expect(bodyText).not.toMatch(/[\u4e00-\u9fff]/);
    await enDrawer.getByRole('button', { name: 'Close details' }).click();
    await expect(enDrawer).toBeHidden();

    // Switch back to Simplified Chinese
    await page.getByRole('button', { name: 'Switch language' }).click();
    await page.getByRole('menuitemradio', { name: '简体中文' }).click();
    await expect(page.getByRole('heading', { name: '图层与季节' })).toBeVisible();

    guards.assertHealthy();
  });

  test('mobile viewport renders cleanly without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const guards = await attachHealthGuards(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(
      page.getByRole('combobox', { name: '搜索日本铁道路线、车站或四季景点' })
    ).toBeVisible();
    await expect(page.locator('nav[aria-label="区域漫游"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /^我的行程/ })).toBeVisible();

    const overflowCheck = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflowCheck.scrollWidth).toBeLessThanOrEqual(overflowCheck.innerWidth + 1);

    guards.assertHealthy();
  });

  test('SEO static landing pages expose localized html lang, hreflang, JSON-LD, and OG cards', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const guards = await attachHealthGuards(page);

    await page.goto('/en/route/hokuriku-shinkansen/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toContainText('Hokuriku Shinkansen');
    await expect(page.locator('link[rel="alternate"][hreflang="ja"]')).toHaveAttribute(
      'href',
      /\/ja\/route\/hokuriku-shinkansen\/$/
    );
    await expect(page.locator('link[rel="alternate"][hreflang="zh-CN"]')).toHaveAttribute(
      'href',
      /\/zh\/route\/hokuriku-shinkansen\/$/
    );
    await expect(page.locator('link[rel="alternate"][hreflang="zh-TW"]')).toHaveAttribute(
      'href',
      /\/zh-tw\/route\/hokuriku-shinkansen\/$/
    );
    await expect(page.locator('link[rel="alternate"][hreflang="ko"]')).toHaveAttribute(
      'href',
      /\/ko\/route\/hokuriku-shinkansen\/$/
    );
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
      'href',
      /\/en\/route\/hokuriku-shinkansen\/$/
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/og\/route-hokuriku-shinkansen\.jpg$/
    );
    const routeLdCount = await page.locator('script[type="application/ld+json"]').count();
    expect(routeLdCount).toBeGreaterThanOrEqual(2);

    const ogRes = await page.request.get('/og/route-hokuriku-shinkansen.jpg');
    expect(ogRes.status()).toBe(200);

    await page.goto('/zh-tw/route/hokuriku-shinkansen/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
    await expect(page.locator('h1')).toBeVisible();

    await page.goto('/ko/pass/all-japan/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    await expect(page.locator('h1')).toBeVisible();

    await page.goto('/zh-tw/itinerary/kanto-fuji-izu-nikko/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/og\/itinerary-kanto-fuji-izu-nikko\.jpg$/
    );
    const itinOgRes = await page.request.get('/og/itinerary-kanto-fuji-izu-nikko.jpg');
    expect(itinOgRes.status()).toBe(200);

    await page.goto('/ja/pass/all-japan/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/og\/pass-all-japan\.jpg$/
    );

    await page.goto('/zh/station/tokyo/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.locator('h1')).toContainText('东京站');

    const smRes = await page.request.get('/sitemap.xml');
    expect(smRes.status()).toBe(200);
    const smText = await smRes.text();
    expect(smText).toContain('/en/route/hokuriku-shinkansen/');
    expect(smText).toContain('/ja/pass/all-japan/');
    expect(smText).toContain('/zh-tw/route/hokuriku-shinkansen/');
    expect(smText).toContain('/ko/pass/all-japan/');
    expect(smText).toContain('/en/itinerary/tokyo-alps-takayama/');

    guards.assertHealthy();
  });

  test('deep link skips splash immediately and repeat visit in same session skips splash', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await attachHealthGuards(page);

    await page.goto('/?route=tokaido-shinkansen', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('status', { name: '正在展开地图…' })).toHaveCount(0);
    await expect(page.locator('aside[aria-label="东海道新干线"]')).toBeVisible({ timeout: 10000 });

    // Pure homepage cold start sets session flag and reload skips splash
    const coldPage = await page.context().newPage();
    const coldGuards = await attachHealthGuards(coldPage);
    await coldPage.goto('/', { waitUntil: 'domcontentloaded' });
    await coldPage.evaluate(() => sessionStorage.setItem('japan-map:splash-seen:v1', '1'));
    await coldPage.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(coldPage.getByRole('status', { name: '正在展开地图…' })).toHaveCount(0);
    await expect(coldPage.getByRole('heading', { name: '图层与季节' })).toBeVisible();
    coldGuards.assertHealthy();
    await coldPage.close();

    guards.assertHealthy();
  });

  test('trip export dialog generates 1200x760 PNG route poster card', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const guards = await attachHealthGuards(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('status', { name: '正在展开地图…' })).toBeHidden({ timeout: 20000 });

    await page.getByRole('button', { name: /^我的行程/ }).click();
    const tripDrawer = page.locator('aside[aria-label="我的行程"]');
    await expect(tripDrawer).toBeVisible();

    // Apply the first starter itinerary template
    await tripDrawer.getByRole('button', { name: /南九州火山与日向滩/ }).click();
    await expect(tripDrawer.getByRole('button', { name: '导出' })).toBeVisible();

    await tripDrawer.getByRole('button', { name: '导出' }).click();
    const dialog = page.locator('dialog[aria-labelledby="export-dialog-title"]');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: '路线卡片' }).click();
    const previewImg = dialog.locator('img[alt="日本铁道行程路线海报卡片预览"]');
    await expect(previewImg).toBeVisible({ timeout: 15000 });
    const dims = await previewImg.evaluate((el) => {
      const img = el as HTMLImageElement;
      return { complete: img.complete, w: img.naturalWidth, h: img.naturalHeight };
    });
    expect(dims.complete).toBe(true);
    expect(dims.w).toBe(1200);
    expect(dims.h).toBe(760);

    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: '导出 PNG 卡片' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.png$/);

    await dialog.getByRole('button', { name: '关闭导出弹窗' }).click();
    await expect(dialog).toBeHidden();

    guards.assertHealthy();
  });
});
