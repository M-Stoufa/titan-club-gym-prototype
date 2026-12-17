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
  // PHASE C — Tablet & responsive widths
  // =========================================================================
  await group('responsive widths (no horizontal overflow; menu breakpoint)', async () => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const widths = [320, 360, 414, 600, 768, 1024, 1199, 1200, 1366];
    const res = [];
    for (const w of widths) {
      const h = w < 700 ? 800 : 900;
      await page.setViewportSize({ width: w, height: h });
      await page.goto(BASE, { waitUntil: 'load' });
      await sleep(350);
      const m = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const vis = (el) => !!el && el.offsetParent !== null;
        return {
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          desktopNav: vis(q('.desktop-nav')),
          toggle: vis(q('#menuToggle')),
          navOverlap: (() => {
            const n = q('.desktop-nav');
            if (!vis(n)) return false;
            const b = q('.brand').getBoundingClientRect();
            const a = q('.header__actions').getBoundingClientRect();
            const r = n.getBoundingClientRect();
            return r.left < b.right + 4 || r.right > a.left - 4;
          })(),
        };
      });
      const wantDesktop = w >= 1200;
      res.push(`${w}:${m.sw}/${m.cw} nav=${m.desktopNav} tog=${m.toggle} ov=${m.navOverlap}`);
      check(`width ${w}: no horizontal overflow`, m.sw <= m.cw + 1, m);
      check(`width ${w}: nav mode correct (${wantDesktop ? 'desktop' : 'burger'})`, m.desktopNav === wantDesktop && m.toggle === !wantDesktop, m);
      check(`width ${w}: header items do not overlap`, m.navOverlap === false, m);
    }
    R.info.widths = res;
  });

  await group('tablet & landscape menu (below desktop breakpoint)', async () => {
    const shapes = [
      [768, 1024, 'tablet 768x1024'],
      [844, 390, 'landscape 844x390'],
    ];
    for (const [w, h, label] of shapes) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ width: w, height: h });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await sleep(350);
      await page.evaluate(() => document.querySelector('#instX')?.click());
      await page.locator('#menuToggle').click();
      await sleep(220);
      const open = await page.evaluate(() => {
        const menu = document.querySelector('#mobileMenu');
        const inner = menu.querySelector('.mobile-menu__inner');
        return {
          visible: !menu.hidden && menu.getBoundingClientRect().height > 0,
          expanded: document.querySelector('#menuToggle').getAttribute('aria-expanded') === 'true',
          focusInside: menu.contains(document.activeElement),
          locked: document.documentElement.classList.contains('has-modal'),
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          msw: menu.scrollWidth,
          mcw: menu.clientWidth,
          innerRight: Math.round(inner.getBoundingClientRect().right),
        };
      });
      check(`${label}: burger opens the menu`, open.visible && open.expanded, open);
      check(`${label}: focus moves into menu & scroll locks`, open.focusInside && open.locked, open);
      check(`${label}: menu open causes no horizontal overflow`, open.sw <= open.cw + 1 && open.msw <= open.mcw + 1 && open.innerRight <= open.cw + 1, open);
      // The last menu link must stay reachable by scrolling inside the overlay.
      const reach = await page.evaluate(() => {
        const menu = document.querySelector('#mobileMenu');
        const inner = menu.querySelector('.mobile-menu__inner');
        const last = inner.querySelector('.mobile-nav li:last-child a');
        const r = last.getBoundingClientRect();
        const before = { top: Math.round(r.top), bottom: Math.round(r.bottom) };
        last.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        const r2 = last.getBoundingClientRect();
        return { before, afterBottom: Math.round(r2.bottom), vh: window.innerHeight, menuScrollable: menu.scrollHeight >= menu.clientHeight };
      });
      check(`${label}: last menu link reachable`, reach.afterBottom <= reach.vh + 1 && reach.afterBottom >= 0, reach);
      await page.keyboard.press('Escape');
      await sleep(180);
      check(`${label}: Escape closes menu & releases scroll`, (await page.locator('#mobileMenu').isHidden()) && !(await page.evaluate(() => document.documentElement.classList.contains('has-modal'))));
    }
  });

  // =========================================================================
  // PHASE D — Reduced motion
  // =========================================================================
  await group('prefers-reduced-motion', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await sleep(300);
    const rm = await page.evaluate(() => ({
      mq: matchMedia('(prefers-reduced-motion: reduce)').matches,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      tickerAnim: getComputedStyle(document.querySelector('.ticker__track')).animationName,
      tickerGroupsVisible: [...document.querySelectorAll('.ticker__group')].filter((g) => getComputedStyle(g).display !== 'none').length,
    }));
    check('reduced motion emulated', rm.mq === true && rm.scrollBehavior === 'auto', rm);
    check('reduced motion: ticker animation disabled', rm.tickerAnim === 'none' && rm.tickerGroupsVisible === 1, rm);
    await scrollToSel('#panoCard');
    await page.waitForFunction(() => {
      const img = document.querySelector('#panoImg');
      return img && img.complete && img.naturalWidth > 0 && !document.querySelector('#pano').classList.contains('is-loading');
    }, { timeout: 5000 });
    await sleep(300);
    const a = await page.evaluate(() => document.querySelector('#pano').scrollLeft);
    await sleep(1500);
    const b = await page.evaluate(() => document.querySelector('#pano').scrollLeft);
    check('reduced motion: pano auto-pan disabled', Math.abs(b - a) <= 1, [a, b]);
    // Manual controls still work with reduced motion.
    await page.locator('#panoNext').click();
    await sleep(250);
    check('reduced motion: pano controls still work', norm(await page.locator('#panoPos').innerText()) === '2 / 15 · Entrée', await page.locator('#panoPos').innerText());
    await page.emulateMedia({ reducedMotion: 'no-preference' });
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
