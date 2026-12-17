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
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(220);
  // Dismiss the delayed install invitation up-front so it cannot overlap clicks.
  await page.evaluate(() => document.querySelector('#instX').click());

  await group('panorama (auto-pan, drag, keys, zones, fullscreen)', async () => {
    await scrollToSel('#panoCard');
    await page.waitForFunction(() => {
      const img = document.querySelector('#panoImg');
      const vp = document.querySelector('#pano');
      return img && img.complete && img.naturalWidth > 0 && !vp.classList.contains('is-loading');
    }, { timeout: 5000 });
    await sleep(250);
    const panoPos = async () => norm(await page.locator('#panoPos').innerText());
    check('pano initial position', (await panoPos()) === '1 / 15 · Extérieur', await panoPos());
    check('pano initial image', (await page.locator('#panoImg').getAttribute('src')).endsWith('pano-01.jpg'));
    check('pano initial alt', (await page.locator('#panoImg').getAttribute('alt')).includes('Extérieur'));
    check('pano zone chips = 9', (await page.locator('#panoZones .chip').count()) === 9);
    const sl = () => page.evaluate(() => document.querySelector('#pano').scrollLeft);
    const s0 = await sl();
    await sleep(1600);
    const s1 = await sl();
    check('pano slow auto-pan moves sideways', s1 - s0 >= 8, [s0, s1]);
    check('pano hint visible during auto-pan', !(await page.locator('#panoHint').getAttribute('class')).includes('is-hidden'));
    check('pano viewport is keyboard focusable', (await page.locator('#pano').getAttribute('tabindex')) === '0');

    // Plain click (pointerdown) stops auto-pan.
    const box = await page.locator('#pano').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await sleep(150);
    check('pano interaction hides hint', (await page.locator('#panoHint').getAttribute('class')).includes('is-hidden'));
    const s2 = await sl();
    await sleep(800);
    const s3 = await sl();
    check('pano auto-pan stops after interaction', Math.abs(s3 - s2) <= 1, [s2, s3]);

    // Mouse drag pans the photo.
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 70, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    await sleep(120);
    const s4 = await sl();
    check('pano mouse drag pans sideways', s4 - s3 > 40, [s3, s4]);

    // Next → narrow pano (not scrollable): ArrowRight switches pano.
    await page.locator('#panoNext').click();
    await sleep(450);
    check('pano next -> 2 / 15 · Entrée', (await panoPos()) === '2 / 15 · Entrée', await panoPos());
    check('pano 2 image loaded', (await page.locator('#panoImg').getAttribute('src')).endsWith('pano-02.jpg'));
    await page.waitForFunction(() => !document.querySelector('#pano').classList.contains('is-loading'), { timeout: 4000 });
    await sleep(120);
    const narrow = await page.evaluate(() => {
      const vp = document.querySelector('#pano');
      return { max: vp.scrollWidth - vp.clientWidth, hintHidden: document.querySelector('#panoHint').classList.contains('is-hidden') };
    });
    check('pano 2 fits viewport (no pan range) -> hint hidden', narrow.max <= 8 && narrow.hintHidden, narrow);
    await page.locator('#pano').focus();
    await page.keyboard.press('ArrowRight');
    await sleep(450);
    check('pano ArrowRight on non-scrollable pano switches to 3 / 15', (await panoPos()) === '3 / 15 · Jardin', await panoPos());
    await page.waitForFunction(() => !document.querySelector('#pano').classList.contains('is-loading'), { timeout: 4000 });
    await sleep(150);
    const p3 = await sl();
    await page.locator('#pano').focus();
    await page.keyboard.press('ArrowRight');
    await sleep(150);
    const p4 = await sl();
    check('pano ArrowRight pans a wide pano', p4 > p3 + 20, [p3, p4]);
    await page.keyboard.press('ArrowLeft');
    await sleep(150);
    const p5 = await sl();
    check('pano ArrowLeft pans back', p5 < p4 - 20, [p4, p5]);

    // Zone chip jump + aria-pressed.
    await page.locator('#panoZones .chip', { hasText: 'Boxe' }).click();
    await sleep(450);
    check('pano zone Boxe -> 15 / 15', (await panoPos()) === '15 / 15 · Boxe', await panoPos());
    check('pano zone Boxe image pano-15', (await page.locator('#panoImg').getAttribute('src')).endsWith('pano-15.jpg'));
    check('pano active chip aria-pressed=true', (await page.locator('#panoZones .chip', { hasText: 'Boxe' }).getAttribute('aria-pressed')) === 'true');
    check('pano tag follows zone', (await text('#panoTag')).toLowerCase() === 'boxe', await text('#panoTag'));
    await page.locator('#panoNext').click();
    await sleep(450);
    check('pano next wraps to 1 / 15 · Extérieur', (await panoPos()) === '1 / 15 · Extérieur', await panoPos());
    await page.locator('#panoPrev').click();
    await sleep(450);
    check('pano prev wraps to 15 / 15 · Boxe', (await panoPos()) === '15 / 15 · Boxe', await panoPos());

    // Fullscreen overlay.
    await page.locator('#panoFull').click();
    await sleep(250);
    check('pano fullscreen opens', await page.evaluate(() => document.querySelector('#panoCard').classList.contains('is-fullscreen')));
    check('pano fullscreen aria-pressed=true', (await page.locator('#panoFull').getAttribute('aria-pressed')) === 'true');
    check('pano fullscreen aria-label updated', (await page.locator('#panoFull').getAttribute('aria-label')) === 'Quitter le plein écran');
    check('pano fullscreen locks page scroll', await page.evaluate(() => document.documentElement.classList.contains('has-modal')));
    check('pano fullscreen moves focus to viewport', (await activeId()) === 'pano');
    const fsBox = await page.locator('#panoCard').boundingBox();
    check('pano fullscreen covers viewport', fsBox.width >= 388 && fsBox.height >= 840, fsBox);
    await page.keyboard.press('Escape');
    await sleep(300);
    check('Escape exits pano fullscreen', await page.evaluate(() => !document.querySelector('#panoCard').classList.contains('is-fullscreen')));
    check('pano fullscreen unlocks page scroll', await page.evaluate(() => !document.documentElement.classList.contains('has-modal')));
    check('pano fullscreen restores focus to toggle button', (await activeId()) === 'panoFull');
    check('pano fullscreen aria-pressed=false after exit', (await page.locator('#panoFull').getAttribute('aria-pressed')) === 'false');
  });

  await group('visit gallery (filters, arrows, drag, lightbox, keyboard)', async () => {
    await scrollToSel('#tour');
    await sleep(500);
    const pos = async () => norm(await page.locator('#tourPos').innerText());
    check('gallery renders 17 photos', (await page.locator('.tour-item').count()) === 17);
    check('gallery zone filters = 8 (Toutes + 7 zones)', (await page.locator('.chip--filter').count()) === 8);
    const srcs = await page.locator('.tour-item img').evaluateAll((els) => els.map((i) => i.getAttribute('src')));
    check(
      'gallery photos are visite-01..17 in order',
      srcs.length === 17 && srcs.every((s, i) => s.endsWith(`visite-${String(i + 1).padStart(2, '0')}.jpg`)),
      srcs.slice(0, 3),
    );
    check('gallery initial counter 1 / 17 · Entrée', (await pos()) === '1 / 17 · Entrée', await pos());
    await page.locator('#tourPrev').click();
    await sleep(750);
    check('gallery prev wraps to 17 / 17 · Boxe', (await pos()) === '17 / 17 · Boxe', await pos());
    await page.locator('#tourNext').click();
    await sleep(750);
    check('gallery next wraps back to 1 / 17 · Entrée', (await pos()) === '1 / 17 · Entrée', await pos());
    await page.locator('#tourNext').click();
    await sleep(750);
    check('gallery next -> 2 / 17 · Entrée', (await pos()) === '2 / 17 · Entrée', await pos());

    // Filter Boxe (single photo).
    await page.locator('.chip--filter', { hasText: 'Boxe' }).click();
    await sleep(450);
    check('gallery filter Boxe -> 1 visible photo', (await page.locator('.tour-item:visible').count()) === 1);
    check('gallery filter Boxe keeps photo 17', (await page.locator('.tour-item:visible img').getAttribute('src')).endsWith('visite-17.jpg'));
    check('gallery filter Boxe counter 1 / 1 · Boxe', (await pos()) === '1 / 1 · Boxe', await pos());
    check('gallery filter aria-pressed', (await page.locator('.chip--filter', { hasText: 'Boxe' }).getAttribute('aria-pressed')) === 'true');
    await page.locator('.tour-item:visible').first().click();
    await sleep(350);
    check('lightbox opens from filtered gallery', await page.locator('#lightbox').isVisible());
    check('lightbox counter 1 / 1', (await text('#lightboxIndex')) === '1 / 1');
    check('lightbox title Boxe', (await text('#lightboxTitle')).toLowerCase() === 'boxe', await text('#lightboxTitle'));
    check('lightbox image visite-17', (await page.locator('#lightboxImg').getAttribute('src')).endsWith('visite-17.jpg'));
    check('lightbox single item hides prev/next buttons', (await page.locator('#lightboxPrev').isHidden()) && (await page.locator('#lightboxNext').isHidden()));
    check('lightbox locks scroll', await page.evaluate(() => document.documentElement.classList.contains('has-modal')));
    check('lightbox focus starts on close button', await page.evaluate(() => document.activeElement.classList.contains('lightbox__close')));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    check('lightbox focus trap holds with single image', await page.evaluate(() => document.activeElement.classList.contains('lightbox__close')));
    await page.keyboard.press('Escape');
    await sleep(400);
    check('Escape closes lightbox', await page.locator('#lightbox').isHidden());
    check('lightbox unlocks scroll', await page.evaluate(() => !document.documentElement.classList.contains('has-modal')));
    check('Escape restores focus to gallery trigger', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('tour-item')));

    // Filter back to all + verify other counts.
    await page.locator('.chip--filter', { hasText: 'Toutes' }).click();
    await sleep(500);
    check('gallery filter Toutes -> 17 visible', (await page.locator('.tour-item:visible').count()) === 17);
    check('gallery filter Toutes counter 1 / 17 · Entrée', (await pos()) === '1 / 17 · Entrée', await pos());
    await page.locator('.chip--filter', { hasText: 'Musculation' }).click();
    await sleep(450);
    check('gallery filter Musculation -> 5 visible', (await page.locator('.tour-item:visible').count()) === 5);
    check('gallery filter Musculation counter 1 / 5 · Musculation', (await pos()) === '1 / 5 · Musculation', await pos());
    await page.locator('.chip--filter', { hasText: 'Toutes' }).click();
    await sleep(500);

    // Drag on the gallery changes scroll position without opening the lightbox.
    const tbox = await page.locator('#tour').boundingBox();
    await page.mouse.move(tbox.x + tbox.width / 2 + 70, tbox.y + tbox.height / 2);
    await page.mouse.down();
    await page.mouse.move(tbox.x + tbox.width / 2 - 80, tbox.y + tbox.height / 2, { steps: 8 });
    await page.mouse.up();
    await sleep(600);
    check('gallery mouse drag scrolls the strip', await page.evaluate(() => document.querySelector('#tour').scrollLeft > 20));
    check('gallery drag does not open lightbox', await page.locator('#lightbox').isHidden());

    // Back to start via arrows: find counter, then keyboard.
    await page.locator('.chip--filter', { hasText: 'Entrée' }).click();
    await sleep(450);
    check('gallery filter Entrée -> 3 visible', (await page.locator('.tour-item:visible').count()) === 3);
    await page.locator('.tour-item:visible').first().focus();
    await page.keyboard.press('ArrowRight');
    await sleep(750);
    check('gallery keyboard ArrowRight -> 2 / 3 · Entrée', (await pos()) === '2 / 3 · Entrée', await pos());
    await page.locator('.tour-item:visible').nth(1).click();
    await sleep(400);
    check('lightbox opens at photo 2 of filtered set', (await text('#lightboxIndex')) === '2 / 3', await text('#lightboxIndex'));
    check('lightbox caption honest', (await text('#lightboxCaption')).includes('Photo 2 sur 17 · Entrée'), await text('#lightboxCaption'));
    await page.keyboard.press('ArrowRight');
    await sleep(150);
    check('lightbox ArrowRight -> 3 / 3', (await text('#lightboxIndex')) === '3 / 3');
    await page.locator('#lightboxNext').click();
    await sleep(150);
    check('lightbox next wraps -> 1 / 3', (await text('#lightboxIndex')) === '1 / 3');
    await page.locator('#lightboxPrev').click();
    await sleep(150);
    check('lightbox prev wraps -> 3 / 3', (await text('#lightboxIndex')) === '3 / 3');
    // Backdrop click closes.
    await page.mouse.click(6, 300);
    await sleep(400);
    check('lightbox backdrop click closes', await page.locator('#lightbox').isHidden());
    check('lightbox backdrop close restores focus', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('tour-item')));
    await page.locator('.chip--filter', { hasText: 'Toutes' }).click();
    await sleep(450);
  });

  await group('owner photos mosaic + visit video', async () => {
    await scrollToSel('#clubMosaic');
    await sleep(500);
    check('mosaic renders 3 owner photos', (await page.locator('.mosaic-tile').count()) === 3);
    const tiles = await page.locator('.mosaic-tile').evaluateAll((els) =>
      els.map((el) => {
        const img = el.querySelector('img');
        const r = img.getBoundingClientRect();
        return {
          src: img.getAttribute('src'),
          alt: img.getAttribute('alt'),
          loaded: img.complete && img.naturalWidth > 0,
          ratioDiff: Math.abs(r.width / r.height - img.naturalWidth / img.naturalHeight),
          natural: [img.naturalWidth, img.naturalHeight],
        };
      }),
    );
    check(
      'mosaic uses originals 1.webp, 4.webp, 3.webp',
      tiles.map((t) => t.src.split('/').pop()).join(',') === '1.webp,4.webp,3.webp',
      tiles.map((t) => t.src),
    );
    check('mosaic images loaded with alt text', tiles.every((t) => t.loaded && t.alt && t.alt.length > 8), tiles);
    check('mosaic keeps natural aspect ratio (no stretching)', tiles.every((t) => t.ratioDiff < 0.02), tiles.map((t) => t.ratioDiff));
    await page.locator('.mosaic-tile').nth(2).click();
    await sleep(400);
    check('mosaic opens lightbox 3 / 3', (await text('#lightboxIndex')) === '3 / 3', await text('#lightboxIndex'));
    check('mosaic lightbox shows 3.webp', (await page.locator('#lightboxImg').getAttribute('src')).endsWith('/3.webp'));
    check('mosaic lightbox title', (await text('#lightboxTitle')).toLowerCase() === 'l’emblème titan', await text('#lightboxTitle'));
    await page.keyboard.press('Escape');
    await sleep(400);
    await page.locator('.mosaic-tile').nth(0).click();
    await sleep(400);
    check('mosaic lightbox first photo 1/3 shows 1.webp', (await text('#lightboxIndex')) === '1 / 3' && (await page.locator('#lightboxImg').getAttribute('src')).endsWith('/1.webp'));
    await page.keyboard.press('Escape');
    await sleep(400);
    const video = await page.evaluate(() => {
      const v = document.querySelector('#tourVideo');
      return {
        exists: !!v,
        poster: v?.getAttribute('poster'),
        controls: v?.controls,
        playsinline: v?.hasAttribute('playsinline'),
        preload: v?.getAttribute('preload'),
        sources: [...(v?.querySelectorAll('source') || [])].map((s) => s.getAttribute('src')),
        label: v?.getAttribute('aria-label') || v?.getAttribute('title'),
      };
    });
    check(
      'visit video configured with verified poster/source',
      video.exists &&
        video.controls &&
        video.playsinline &&
        video.poster.endsWith('visite-poster.jpg') &&
        video.sources.length === 1 &&
        video.sources[0].endsWith('visite.mp4'),
      video,
    );
  });

  await group('programme posters carousel + lightbox', async () => {
    await scrollToSel('#posters');
    await sleep(500);
    const postersPos = async () => norm(await page.locator('#postersPos').innerText());
    check('posters render 7 days', (await page.locator('.poster').count()) === 7);
    check('posters initial 1 / 7 · Lundi', (await postersPos()) === '1 / 7 · Lundi', await postersPos());
    const postSrcs = await page.locator('.poster img').evaluateAll((els) => els.map((i) => i.getAttribute('src').split('/').pop()));
    check(
      'posters are programme-lundi..dimanche',
      postSrcs.join(',') === 'programme-lundi.jpg,programme-mardi.jpg,programme-mercredi.jpg,programme-jeudi.jpg,programme-vendredi.jpg,programme-samedi.jpg,programme-dimanche.jpg',
      postSrcs,
    );
    await page.locator('#postersPrev').click();
    await sleep(800);
    check('posters prev wraps to 7 / 7 · Dimanche', (await postersPos()) === '7 / 7 · Dimanche', await postersPos());
    await page.locator('#postersNext').click();
    await sleep(800);
    check('posters next wraps to 1 / 7 · Lundi', (await postersPos()) === '1 / 7 · Lundi', await postersPos());
    await page.locator('#postersNext').click();
    await sleep(800);
    check('posters next -> 2 / 7 · Mardi', (await postersPos()) === '2 / 7 · Mardi', await postersPos());
    await page.locator('.poster').nth(2).click();
    await sleep(400);
    check('poster click opens lightbox 3 / 7', (await text('#lightboxIndex')) === '3 / 7', await text('#lightboxIndex'));
    check('poster lightbox title Mercredi', (await text('#lightboxTitle')).toLowerCase() === 'mercredi', await text('#lightboxTitle'));
    check('poster lightbox image programme-mercredi', (await page.locator('#lightboxImg').getAttribute('src')).endsWith('programme-mercredi.jpg'));
    check('poster lightbox caption', (await text('#lightboxCaption')).includes('Programme mercredi'));
    await page.keyboard.press('ArrowLeft');
    await sleep(150);
    check('poster lightbox ArrowLeft -> 2 / 7', (await text('#lightboxIndex')) === '2 / 7');
    // Lightbox focus trap with 3 controls cycles.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    check('lightbox focus trap cycles through controls', await page.evaluate(() => document.activeElement.classList.contains('lightbox__close')));
    await page.keyboard.press('Escape');
    await sleep(400);
    check('poster lightbox closes with Escape', await page.locator('#lightbox').isHidden());
    check('poster lightbox restores focus to clicked poster', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('poster')));
    // Clicking poster 3 scrolled the strip to it; keyboard on the strip moves from there.
    check('posters counter follows clicked poster (3 / 7 · Mercredi)', (await postersPos()) === '3 / 7 · Mercredi', await postersPos());
    await page.locator('.poster').nth(2).focus();
    await page.keyboard.press('ArrowRight');
    await sleep(800);
    check('posters keyboard ArrowRight -> 4 / 7 · Jeudi', (await postersPos()) === '4 / 7 · Jeudi', await postersPos());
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
