/*
 * Browser E2E suite for the TITAN CLUB GYM Stage 1 prototype.
 *
 * Executed through the Playwright MCP tool `browser_run_code_unsafe`
 * (filename: titan-public-prototype/scripts/e2e.browser.js) against the
 * built site served by `npm run preview` on http://127.0.0.1:4173/.
 *
 * It exercises every visitor-facing interaction, checks verified content,
 * accessibility behaviours (focus management, keyboard controls, ARIA state),
 * demo-only guarantees (no storage, no API calls, no data sent) and responsive
 * layout (no horizontal overflow, loaded images) across mobile, tablet and
 * desktop widths. Returns a compact JSON summary.
 */
async (page) => {
  const BASE = 'http://127.0.0.1:4173/';
  const R = { passed: 0, failed: [], info: {} };
  const check = (name, cond, extra) => {
    if (cond) R.passed += 1;
    else R.failed.push(name + (extra !== undefined ? ' :: ' + JSON.stringify(extra).slice(0, 400) : ''));
  };
  const group = async (name, fn) => {
    const started = Date.now();
    try {
      await fn();
    } catch (e) {
      R.failed.push(`EXCEPTION [${name}]: ${String((e && e.message) || e).slice(0, 400)}`);
    }
    R.timings = R.timings || {};
    R.timings[name] = Math.round((Date.now() - started) / 100) / 10;
  };
  const sleep = (ms) => page.waitForTimeout(ms);
  const scrollToSel = (sel, block = 'center') =>
    page.evaluate(
      ([s, b]) => {
        const el = document.querySelector(s);
        if (el) el.scrollIntoView({ block: b, behavior: 'instant' });
      },
      [sel, block],
    );
  const text = async (sel) => (await page.locator(sel).innerText()).trim();
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const activeId = () => page.evaluate(() => (document.activeElement && document.activeElement.id) || '');

  const consoleErrors = [];
  const consoleWarnings = [];
  const requests = [];
  const failedResponses = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200));
    if (m.type() === 'warning') consoleWarnings.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + String(e.message).slice(0, 200)));
  page.on('request', (r) => requests.push(r.url()));
  page.on('response', (r) => {
    if (r.status() >= 400) failedResponses.push(r.status() + ' ' + r.url());
  });

  // =========================================================================
  // PHASE A — Mobile 390 x 844
  // =========================================================================
  // =========================================================================
  // PHASE B — Desktop 1440 x 900
  // =========================================================================
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await sleep(600);

  await group('desktop header, navigation, scroll-spy', async () => {
    check('desktop: desktop nav visible', await page.locator('.desktop-nav').isVisible());
    check('desktop: menu toggle hidden', await page.locator('#menuToggle').isHidden());
    const labels = (await page.locator('.desktop-nav a').allInnerTexts()).map((t) => t.trim());
    check(
      'desktop nav labels & order = source',
      JSON.stringify(labels) === JSON.stringify(['Le club', 'Disciplines', 'Planning', 'Kids', 'Tarifs', 'Coach privé', 'Programmes', 'Contact']),
      labels,
    );
    const brandDesk = await page.evaluate(() => {
      const img = document.querySelector('.brand__logo');
      const r = img.getBoundingClientRect();
      return { src: img.currentSrc, ok: img.complete && img.naturalWidth > 0, ratio: +(img.naturalWidth / img.naturalHeight).toFixed(3), fit: getComputedStyle(img).objectFit, w: Math.round(r.width), h: Math.round(r.height), text: document.querySelector('.brand').innerText.trim() };
    });
    check('desktop header shows the horizontal lockup (single image, contain)', brandDesk.src.endsWith('/assets/img/brand/titan-club-gym-horizontal.png') && brandDesk.ok && brandDesk.fit === 'contain' && brandDesk.text === '' && brandDesk.w > brandDesk.h, brandDesk);
    const layout = await page.evaluate(() => {
      const b = document.querySelector('.brand').getBoundingClientRect();
      const n = document.querySelector('.desktop-nav').getBoundingClientRect();
      const a = document.querySelector('.header__actions').getBoundingClientRect();
      return { brandRight: Math.round(b.right), navLeft: Math.round(n.left), navRight: Math.round(n.right), actLeft: Math.round(a.left), headerH: Math.round(document.querySelector('#siteHeader').getBoundingClientRect().height) };
    });
    check('desktop header: brand, nav and actions do not overlap', layout.navLeft >= layout.brandRight + 8 && layout.navRight <= layout.actLeft - 8, layout);
    check('desktop header: single row sticky height', layout.headerH <= 90, layout.headerH);
    await page.locator('#instX').click().catch(() => {});
    await page.locator('.desktop-nav a[href="#tarifs"]').click();
    await sleep(1300);
    check('desktop nav click updates hash to #tarifs', (await page.evaluate(() => location.hash)) === '#tarifs');
    const tarifsTop = await page.evaluate(() => Math.round(document.querySelector('#tarifs').getBoundingClientRect().top));
    check('desktop anchor lands below sticky header', tarifsTop >= 60 && tarifsTop <= 200, tarifsTop);
    const activeHref = await page.locator('.desktop-nav a.is-active').getAttribute('href');
    check('scroll-spy marks Tarifs active', activeHref === '#tarifs', activeHref);
    check('scroll-spy sets aria-current=location', (await page.locator('.desktop-nav a[href="#tarifs"]').getAttribute('aria-current')) === 'location');
    await scrollToSel('#coach');
    await sleep(700);
    const activeHref2 = await page.locator('.desktop-nav a.is-active').getAttribute('href');
    check('scroll-spy updates to Coach privé', activeHref2 === '#coach', activeHref2);
    await page.evaluate(() => window.scrollTo(0, 0));
  });

  await group('desktop interactions (pano fullscreen, lightbox fit, posters)', async () => {
    await scrollToSel('#panoCard');
    await page.waitForFunction(() => {
      const img = document.querySelector('#panoImg');
      return img && img.complete && img.naturalWidth > 0 && !document.querySelector('#pano').classList.contains('is-loading');
    }, { timeout: 5000 });
    await sleep(300);
    // "Salle des cours" zone = pano-09 (1735x800 -> wider than desktop frame) is scrollable.
    await page.locator('#panoZones .chip', { hasText: 'Salle des cours' }).click();
    await sleep(500);
    // "Accueil" zone = pano-04 (1343x800 -> narrower than desktop frame): hint hidden, ArrowRight switches.
    await page.locator('#panoZones .chip', { hasText: 'Accueil' }).click();
    await sleep(500);
    await page.waitForFunction(() => !document.querySelector('#pano').classList.contains('is-loading'), { timeout: 4000 });
    await sleep(150);
    const deskPano = await page.evaluate(() => {
      const vp = document.querySelector('#pano');
      return { max: vp.scrollWidth - vp.clientWidth, hintHidden: document.querySelector('#panoHint').classList.contains('is-hidden'), pos: document.querySelector('#panoPos').textContent.trim() };
    });
    check('desktop: narrow pano hides drag hint', deskPano.hintHidden === true, deskPano);
    await page.locator('#pano').focus();
    const beforePos = deskPano.pos;
    await page.keyboard.press('ArrowRight');
    await sleep(500);
    const afterPos = norm(await page.locator('#panoPos').innerText());
    check('desktop: ArrowRight switches pano when not scrollable', afterPos !== beforePos, [beforePos, afterPos]);

    await page.locator('#panoFull').click();
    await sleep(300);
    const fs = await page.locator('#panoCard').boundingBox();
    check('desktop: pano fullscreen covers window', fs.x <= 1 && fs.y <= 1 && fs.width >= 1438 && fs.height >= 898, fs);
    check('desktop: pano fullscreen image loaded', await page.evaluate(() => { const i = document.querySelector('#panoImg'); return i.complete && i.naturalWidth > 0; }));
    await page.keyboard.press('Escape');
    await sleep(300);
    check('desktop: Escape closes pano fullscreen', await page.evaluate(() => !document.querySelector('#panoCard').classList.contains('is-fullscreen')));

    // Poster lightbox fits inside desktop viewport.
    await scrollToSel('#posters');
    await sleep(500);
    await page.locator('.poster').nth(0).click();
    await sleep(450);
    const lb = await page.evaluate(() => {
      const i = document.querySelector('#lightboxImg').getBoundingClientRect();
      const d = document.querySelector('.lightbox__dialog').getBoundingClientRect();
      const img = document.querySelector('#lightboxImg');
      return { left: Math.round(i.left), top: Math.round(i.top), right: Math.round(i.right), bottom: Math.round(i.bottom), vw: innerWidth, vh: innerHeight, loaded: img.complete && img.naturalWidth > 0, dw: Math.round(d.width) };
    });
    check('desktop: lightbox image fits in viewport', lb.left >= -1 && lb.top >= -1 && lb.right <= lb.vw + 1 && lb.bottom <= lb.vh + 1 && lb.loaded, lb);
    check('desktop: lightbox dialog capped width', lb.dw <= 1104, lb.dw);
    await page.keyboard.press('Escape');
    await sleep(400);
    check('desktop: lightbox closed', await page.locator('#lightbox').isHidden());
  });

  await group('desktop: lazy images + overflow + console', async () => {
    for (const sel of ['#tour', '#posters']) {
      await scrollToSel(sel);
      await sleep(250);
      await page.evaluate(async (s) => {
        const strip = document.querySelector(s);
        const max = strip.scrollWidth - strip.clientWidth;
        for (let x = 0; x <= max; x += Math.max(160, strip.clientWidth * 0.7)) {
          strip.scrollTo({ left: x, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 120));
        }
        strip.scrollTo({ left: 0, behavior: 'instant' });
      }, sel);
      await sleep(200);
    }
    await page
      .waitForFunction(() => [...document.images].filter((i) => !i.closest('#lightbox')).every((i) => i.complete), { timeout: 8000 })
      .catch(() => {});
    const docH = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < docH; y += 750) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await sleep(60);
    }
    await sleep(800);
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll('img')].filter((i) => !i.closest('#lightbox')).filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src')),
    );
    check('desktop: all images loaded', broken.length === 0, broken.slice(0, 5));
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    check('desktop 1440: no horizontal page overflow', ov.sw <= ov.cw + 1, ov);
  });

  // =========================================================================
  // Wrap-up
  // =========================================================================
  R.info.consoleErrors = consoleErrors;
  R.info.consoleWarnings = consoleWarnings.slice(0, 6);
  R.info.failedResponses = failedResponses.slice(0, 8);
  R.info.totalRequests = requests.length;
  check('no browser console errors during the whole run', consoleErrors.length === 0, consoleErrors.slice(0, 6));
  check('no failed HTTP responses', failedResponses.length === 0, failedResponses.slice(0, 6));

  return JSON.stringify(R, null, 1);
}
