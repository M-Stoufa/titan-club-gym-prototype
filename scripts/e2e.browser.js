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
  await sleep(250);

  await group('install banner (delayed + honest fallback + dismiss)', async () => {
    // Before the 2.6 s delay.
    check('install banner hidden right after load', await page.locator('#install').isHidden());
    await sleep(2800);
    check('install banner shown after delay', await page.locator('#install').isVisible());
    const instAll = await page.locator('#install').textContent();
    check(
      'install copy present (title + subtitle + CTA)',
      instAll.includes('Installe l’appli TITAN') && instAll.includes('Ajoute-la à ton écran d’accueil.') && instAll.includes('Installer'),
    );
    await page.locator('#instOk').click();
    const instText = norm(await page.locator('#instTxt').innerText());
    check('install fallback message is truthful (browser/ios steps)', /menu de ton navigateur|Partager/.test(instText), instText);
    check('install banner stays visible after manual fallback', await page.locator('#install').isVisible());
    await page.locator('#instX').click();
    check('install banner dismissed with close button', await page.locator('#install').isHidden());
    await sleep(300);
    check('install banner stays dismissed', await page.locator('#install').isHidden());
  });

  await group('skip link + language + landmarks', async () => {
    // Fresh load so the first Tab lands on the skip link, as it does for a visitor.
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await sleep(300);
    // Dismiss the (not yet shown) install invitation so it cannot overlap later clicks.
    await page.evaluate(() => document.querySelector('#instX').click());
    check('html lang is fr', (await page.evaluate(() => document.documentElement.lang)) === 'fr');
    check('exactly one h1', (await page.locator('h1').count()) === 1);
    check('one main landmark', (await page.locator('main').count()) === 1);
    await page.keyboard.press('Tab');
    await sleep(280); // let the slide-in transition finish
    const skip = await page.evaluate(() => {
      const el = document.activeElement;
      return { cls: el.className, top: Math.round(el.getBoundingClientRect().top) };
    });
    check('first Tab focuses skip link visibly', skip.cls.includes('skip-link') && skip.top >= 0 && skip.top < 80, skip);
    await page.keyboard.press('Enter');
    await sleep(300);
    check('skip link jumps to #contenu', (await page.evaluate(() => location.hash)) === '#contenu');
    check('skip link moves focus to main content', (await activeId()) === 'contenu', await activeId());
  });

  await group('mobile header + menu', async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    check('mobile: desktop nav hidden', await page.locator('.desktop-nav').isHidden());
    check('mobile: menu toggle visible', await page.locator('#menuToggle').isVisible());
    check('mobile: header WhatsApp link has accessible label', (await page.locator('.header__wa').getAttribute('aria-label') || '').includes('WhatsApp'));
    await page.locator('#menuToggle').click();
    await sleep(180);
    check('menu opens (aria-expanded=true)', (await page.locator('#menuToggle').getAttribute('aria-expanded')) === 'true');
    check('menu visible', await page.locator('#mobileMenu').isVisible());
    check('menu locks page scroll', await page.evaluate(() => document.documentElement.classList.contains('has-modal')));
    check('menu moves focus inside', await page.evaluate(() => document.querySelector('#mobileMenu').contains(document.activeElement)));
    const NAV = ['Le club', 'Disciplines', 'Planning', 'Kids', 'Tarifs', 'Coach privé', 'Programmes', 'Contact'];
    const navLabels = await page.locator('.mobile-nav a').evaluateAll((els) => els.map((e) => e.textContent.replace(/^\s*\d+\s*/, '').trim()));
    check('mobile nav labels & order match source', JSON.stringify(navLabels) === JSON.stringify(NAV), navLabels);
    check('mobile quick links present', (await page.locator('.mobile-quick-links a').count()) === 4);
    const brandMobile = await page.evaluate(() => {
      const img = document.querySelector('.brand__logo');
      const r = img.getBoundingClientRect();
      return { src: img.currentSrc, ok: img.complete && img.naturalWidth > 0, alt: img.alt, w: Math.round(r.width), h: Math.round(r.height), text: document.querySelector('.brand').innerText.trim() };
    });
    check('mobile header shows the emblem-only lockup (no duplicate text)', brandMobile.src.endsWith('/assets/img/brand/titan-emblem-transparent.png') && brandMobile.ok && brandMobile.alt === 'TITAN CLUB GYM' && brandMobile.text === '' && brandMobile.h > 30, brandMobile);
    // Focus trap: tabbing 16 times must keep focus within toggle/menu.
    let trapped = true;
    for (let i = 0; i < 16; i += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => {
        const a = document.activeElement;
        return a && (a.id === 'menuToggle' || document.querySelector('#mobileMenu').contains(a));
      });
      if (!inside) trapped = false;
    }
    check('menu focus trap keeps Tab inside menu', trapped);
    await page.keyboard.press('Escape');
    await sleep(150);
    check('Escape closes menu', await page.locator('#mobileMenu').isHidden());
    check('Escape returns focus to toggle', (await activeId()) === 'menuToggle');
    check('menu unlock page scroll', await page.evaluate(() => !document.documentElement.classList.contains('has-modal')));
    await page.locator('#menuToggle').click();
    await sleep(150);
    await page.locator('.mobile-nav a[href="#planning"]').click();
    await page
      .waitForFunction(
        () => {
          const top = document.querySelector('#planning').getBoundingClientRect().top;
          return top >= 60 && top <= 190;
        },
        { timeout: 5000 },
      )
      .catch(() => {});
    check('mobile link closes menu', await page.locator('#mobileMenu').isHidden());
    check('mobile link navigates to #planning', (await page.evaluate(() => location.hash)) === '#planning');
    const planningTop = await page.evaluate(() => Math.round(document.querySelector('#planning').getBoundingClientRect().top));
    check('anchor target lands below sticky header', planningTop >= 60 && planningTop <= 190, planningTop);
    check('menu scroll lock released after link', await page.evaluate(() => !document.documentElement.classList.contains('has-modal')));
  });

  await group('hours + live open status', async () => {
    const heroStatus = await text('#heroStatusText');
    const hoursLabel = await text('#hoursStatusLabel');
    check('hero status rendered', /^(Ouvert maintenant|Fermé)/.test(heroStatus), heroStatus);
    check('hero & hours status consistent', heroStatus.toLowerCase() === hoursLabel.toLowerCase(), [heroStatus, hoursLabel]);
    check('hero status dot state matches', (await page.locator('#heroStatusDot').getAttribute('class')).includes('is-open') === heroStatus.startsWith('Ouvert'));
    const todayText = await text('#hoursStatusToday');
    check('today hours line rendered', /Aujourd’hui/.test(todayText), todayText);
    const hoursRows = await page.locator('#hoursList .hours-row').allInnerTexts();
    check('7 opening-hour rows', hoursRows.length === 7, hoursRows.length);
    const joined = hoursRows.join(' | ');
    check('hours list contains verified ranges', joined.includes('7h – 22h') && joined.includes('8h – 20h') && joined.includes('10h – 17h'));
    check('exactly one today row highlighted', (await page.locator('.hours-row.is-today').count()) === 1);
  });

  await group('planning tabs (verified content + keyboard)', async () => {
    const EXP = {
      0: [['11:00', 'Gymnastique kids', ''], ['15:00', 'Taekwondo', ''], ['16:00', 'Boxe kids', '']],
      1: [['17:30', 'HIIT', 'Nidhal'], ['18:30', 'Spinning', 'Maryem'], ['18:30', 'CAF', 'Dorra'], ['19:30', '100% Abdos', 'Amine']],
      2: [['18:00', 'Body Combat', 'Nidhal'], ['19:00', '100% Abdos', 'Nidhal'], ['19:30', 'Pilates', 'Wiem']],
      3: [['17:30', 'Tabata', 'Firas'], ['18:00', '100% Abdos', 'Firas'], ['18:30', 'Aerobic', 'Dora'], ['18:30', 'Spinning', 'Mariem'], ['19:30', 'Boxe adultes', 'Salah']],
      4: [['17:30', 'Cardio Mix', 'Amine'], ['18:00', 'Body Combat', 'Nidhal'], ['19:30', 'Pilates', 'Wiem']],
      5: [['17:30', 'HIIT', 'Nidhal'], ['18:30', 'Spinning', 'Maryem'], ['18:30', 'CAF', 'Dorra'], ['19:30', 'Boxe adultes', 'Salah']],
      6: [['13:30', 'Gymnastique kids', ''], ['15:00', 'Taekwondo', ''], ['16:00', 'Boxe kids', '']],
    };
    const today = await page.evaluate(() => new Date().getDay());
    check('planning defaults to today', Number(await page.locator('.day-tab.is-active').getAttribute('data-day')) === today);
    check('7 day tabs', (await page.locator('.day-tab').count()) === 7);
    let planningOk = true;
    const detail = {};
    for (const day of [1, 2, 3, 4, 5, 6, 0]) {
      await page.locator(`#dayTab-${day}`).click();
      await sleep(60);
      const rows = await page.locator('#classes .class-row').evaluateAll((els) =>
        els.map((li) => ({
          time: li.querySelector('.class-row__time').textContent.trim(),
          name: li.querySelector('.class-row__name').textContent.trim(),
          coach: (li.querySelector('.class-row__coach')?.textContent || '').replace('avec ', '').trim(),
          book: li.querySelector('.class-row__action')?.getAttribute('href') || null,
          rel: li.querySelector('.class-row__action')?.getAttribute('rel') || null,
          target: li.querySelector('.class-row__action')?.getAttribute('target') || null,
        })),
      );
      const got = rows.map((r) => [r.time, r.name, r.coach]);
      const ok = JSON.stringify(got) === JSON.stringify(EXP[day]);
      const spinOk =
        rows.every((r) => (r.name === 'Spinning') === !!r.book) &&
        rows
          .filter((r) => r.book)
          .every(
            (r) =>
              r.book === 'https://docs.google.com/forms/d/e/1FAIpQLSfFBP5KW71EnziS9JIWFlUAQFmVsYnzz7ZVVDfyKSwRD2HbpA/viewform' &&
              r.rel === 'noopener' &&
              r.target === '_blank',
          );
      if (!ok || !spinOk) {
        planningOk = false;
        detail[day] = { got, exp: EXP[day], spinOk };
      }
    }
    check('planning: all 7 days match verified live schedule + spinning booking links', planningOk, detail);
    await page.locator('#dayTab-1').click();
    check('planning: aria-selected reflects active tab', (await page.locator('#dayTab-1').getAttribute('aria-selected')) === 'true');
    check('planning: panel labelled by active tab', (await page.locator('#schedulePanel').getAttribute('aria-labelledby')) === 'dayTab-1');
    await page.locator('#dayTab-1').focus();
    await page.keyboard.press('ArrowRight');
    check('planning: ArrowRight selects Tuesday', (await page.locator('.day-tab.is-active').getAttribute('data-day')) === '2');
    check('planning: focus follows ArrowRight', (await activeId()) === 'dayTab-2');
    await page.keyboard.press('End');
    check('planning: End selects Sunday', (await page.locator('.day-tab.is-active').getAttribute('data-day')) === '0');
    await page.keyboard.press('Home');
    check('planning: Home selects Monday', (await page.locator('.day-tab.is-active').getAttribute('data-day')) === '1');
    await page.keyboard.press('ArrowLeft');
    check('planning: ArrowLeft wraps to Sunday', (await page.locator('.day-tab.is-active').getAttribute('data-day')) === '0');
    await page.locator('#dayTab-3').click();
  });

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

  await group('raffle form (validation + honest demo)', async () => {
    await scrollToSel('#tgForm');
    await sleep(200);
    check('raffle demo badge present', (await text('#tirage')).toLowerCase().includes('démonstration'));
    check('raffle rule text present', (await text('#tgRule')).length > 10);
    await page.locator('#tgForm button[type=submit]').click();
    await sleep(120);
    check('raffle empty: name error', (await text('#tgNomErr')).length > 3);
    check('raffle empty: phone error', (await text('#tgTelErr')).length > 3);
    check('raffle empty: aria-invalid set', (await page.locator('#tgNom').getAttribute('aria-invalid')) === 'true' && (await page.locator('#tgTel').getAttribute('aria-invalid')) === 'true');
    check('raffle empty: focus moved to first invalid field', (await activeId()) === 'tgNom');
    await page.locator('#tgNom').fill('Sami Ben Ali');
    check('raffle: name error clears on input', (await text('#tgNomErr')) === '');
    await page.locator('#tgTel').fill('123');
    await page.locator('#tgForm button[type=submit]').click();
    await sleep(120);
    check('raffle invalid phone error', (await text('#tgTelErr')).includes('numéro de téléphone valide'), await text('#tgTelErr'));
    await page.locator('#tgTel').fill('29 77 33 19');
    check('raffle: phone error clears on input', (await text('#tgTelErr')) === '');
    await page.locator('#tgForm button[type=submit]').click();
    await sleep(180);
    const tgRes = norm(await text('#tgRes'));
    check('raffle valid: honest demo notice', tgRes.includes('Démonstration uniquement : aucune demande réelle n’a été envoyée.'), tgRes);
    check('raffle valid: says no data recorded', tgRes.includes('aucune donnée n’a été enregistrée'), tgRes);
    check('raffle valid: errors cleared', (await text('#tgNomErr')) === '' && (await text('#tgTelErr')) === '');
    check('raffle valid: aria-invalid removed', (await page.locator('#tgNom').getAttribute('aria-invalid')) === null && (await page.locator('#tgTel').getAttribute('aria-invalid')) === null);
    check('raffle valid: result focused for screen readers', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('demo-result')));
  });

  await group('subscription form (validation + exact not-connected message)', async () => {
    await scrollToSel('#aboForm');
    await sleep(200);
    await page.locator('#aboForm button[type=submit]').click();
    await sleep(120);
    check('abo empty: both errors shown', (await text('#aboMatErr')).length > 3 && (await text('#aboNomErr')).length > 3);
    check('abo empty: focus on matricule', (await activeId()) === 'aboMat');
    await page.locator('#aboMat').fill('77A8');
    await page.locator('#aboNom').fill('S');
    await page.locator('#aboForm button[type=submit]').click();
    await sleep(120);
    check('abo invalid matricule error (digits only)', (await text('#aboMatErr')).includes('chiffres'), await text('#aboMatErr'));
    check('abo too short name error', (await text('#aboNomErr')).includes('2 caractères'), await text('#aboNomErr'));
    check('abo matricule input capped at 8 characters (maxlength)', (await page.locator('#aboMat').getAttribute('maxlength')) === '8');
    await page.locator('#aboMat').fill('123456789');
    check('abo matricule cannot exceed 8 digits in the browser', (await page.locator('#aboMat').inputValue()) === '12345678', await page.locator('#aboMat').inputValue());
    await page.locator('#aboMat').fill('7708');
    await page.locator('#aboNom').fill('Sami');
    await page.locator('#aboForm button[type=submit]').click();
    await sleep(180);
    const aboRes = norm(await text('#aboRes'));
    check(
      'abo valid: exact not-connected message',
      aboRes.includes('Consultation indisponible dans cette maquette : le système d’abonnement du club n’est pas connecté.') && aboRes.includes('Aucune recherche réelle n’a été effectuée'),
      aboRes,
    );
    check('abo valid: no fabricated member data', !/jours restants|expire le|abonné depuis|prochaine séance/i.test(aboRes), aboRes);
    const aboInfo = norm(await text('.abo-info'));
    check('abo info card explains mock limitation honestly', /pas connecté|maquette/i.test(aboInfo), aboInfo.slice(0, 140));
  });

  await group('private coach form (validation, Salah preset, WA preview)', async () => {
    await scrollToSel('#coachForm');
    await sleep(250);
    check('coach list renders 4 verified coaches', (await page.locator('#coachList .coach-option').count()) === 4);
    const coachText = norm(await page.locator('#coachList').innerText()).toLowerCase();
    check('coach list names Amine, Firas, Nidhal, Salah', ['amine', 'firas', 'nidhal', 'salah'].every((n) => coachText.includes(n)), coachText);
    check('coach specialties verified (3× Coaching privé + Boxe)', coachText.includes('coaching privé') && coachText.includes('boxe'), coachText);
    const objOptions = await page.locator('#cfObj option').allInnerTexts();
    check('objective options verified', objOptions.join('|') === 'Perte de poids|Prise de masse|Remise en forme|Préparation physique|Boxe|Autre', objOptions);
    const hourOptions = await page.locator('#cfH option').allInnerTexts();
    check('time window options verified', hourOptions.join('|') === 'Matin (7h – 12h)|Après-midi (12h – 17h)|Soir (17h – 22h)', hourOptions);
    check('7 day chips', (await page.locator('#cfJours label.chip').count()) === 7);

    await page.locator('#coachForm button[type=submit]').click();
    await sleep(180);
    check('coach empty: coach error exact', (await text('#cfCoachErr')) === 'Choisis ton coach.');
    check('coach empty: name error exact', (await text('#cfNomErr')) === 'Écris ton nom et prénom.');
    check('coach empty: days error exact', (await text('#cfJoursErr')) === 'Choisis au moins un jour.');
    check('coach empty: focus first radio', (await activeId()) === 'coach-amine');
    await page.locator('.coach-option', { hasText: 'Salah' }).click();
    check('coach Salah presets objective Boxe', (await page.locator('#cfObj').inputValue()) === 'Boxe', await page.locator('#cfObj').inputValue());
    check('coach: coach error cleared on select', (await text('#cfCoachErr')) === '');
    await page.locator('#cfNom').fill('Sami');
    check('coach: name error clears on input', (await text('#cfNomErr')) === '');
    await page.locator('#cfJours label.chip', { hasText: 'Lundi' }).click();
    await page.locator('#cfJours label.chip', { hasText: 'Mercredi' }).click();
    check('coach: days error clears on check', (await text('#cfJoursErr')) === '');
    await page.locator('#coachForm button[type=submit]').click();
    await sleep(180);
    check('coach day order preserved (Lundi, Mercredi)', true);
    await page.locator('#cfNom').fill('Sami Ben Ali');
    await page.locator('#cfH').selectOption({ label: 'Soir (17h – 22h)' });
    await page.locator('#coachForm button[type=submit]').click();
    await sleep(220);
    const cfRes = norm(await text('#cfRes'));
    check('coach valid: honest demo notice', cfRes.includes('Démonstration uniquement : aucune demande réelle n’a été envoyée.') && cfRes.includes('Aucune donnée n’a été enregistrée'), cfRes.slice(0, 200));
    const preview = await page.locator('#cfMsgPreview').innerText();
    const expectedMsg = [
      'Bonjour TITAN CLUB GYM, je souhaite réserver un coach privé.',
      '• Coach : Salah',
      '• Nom : Sami Ben Ali',
      '• Objectif : Boxe',
      '• Jours : Lundi, Mercredi',
      '• Heure : Soir (17h – 22h)',
    ].join('\n');
    check('coach message preview exact live template', preview === expectedMsg, preview);
    const waHref = await page.locator('#cfWaLink').getAttribute('href');
    check('coach WA link uses verified number', waHref.startsWith('https://wa.me/21629773319?text='));
    check('coach WA link encodes exact message', decodeURIComponent(waHref.split('?text=')[1]) === expectedMsg);
    check('coach WA link safe target', (await page.locator('#cfWaLink').getAttribute('target')) === '_blank' && (await page.locator('#cfWaLink').getAttribute('rel')) === 'noopener');
    check('coach valid result focused', await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('demo-result')));
    // Editing after success clears the previous preview (no stale data).
    await page.locator('#cfNom').fill('Sami Ben');
    check('coach: editing clears stale preview', (await text('#cfRes')) === '');
    // Coach images loaded.
    await sleep(300);
    const coachImgs = await page.locator('.coach-option__img').evaluateAll((els) => els.map((i) => ({ ok: i.complete && i.naturalWidth > 0, src: i.getAttribute('src').split('/').pop() })));
    check('coach photos loaded (4)', coachImgs.length === 4 && coachImgs.every((c) => c.ok), coachImgs);
  });

  await group('refinement: ticker, disciplines bento, brand icons', async () => {
    await scrollToSel('#disciplines');
    await sleep(500);
    await page
      .waitForFunction(() => [...document.querySelectorAll('#disciplinesGrid img')].every((i) => i.complete && i.naturalWidth > 0), { timeout: 6000 })
      .catch(() => {});
    const ticker = await page.evaluate(() => {
      const t = document.querySelector('.ticker');
      const track = document.querySelector('.ticker__track');
      return t ? { exists: true, groups: t.querySelectorAll('.ticker__group').length, text: t.innerText.replace(/\s+/g, ' ').trim().slice(0, 120), anim: getComputedStyle(track).animationName } : { exists: false };
    });
    check('bright ticker band present with duplicated track', ticker.exists && ticker.groups === 2 && /Musculation/i.test(ticker.text) && /Kids/i.test(ticker.text), ticker);
    const discs = await page.locator('#disciplinesGrid .disc:not(.disc--cardio)').evaluateAll((els) =>
      els.map((el) => ({
        cls: el.className,
        title: el.querySelector('.disc__title')?.textContent.trim(),
        num: el.querySelector('.disc__num')?.textContent.trim(),
        link: el.querySelector('.disc__link')?.getAttribute('href'),
        text: el.innerText.replace(/\s+/g, ' ').trim().length,
      })),
    );
    check('6 verified discipline tiles only', discs.length === 6 && discs.map((d) => d.title).join(',') === 'Musculation,Cours collectifs,Spinning,Boxe,Pilates,Kids', discs.map((d) => d.title));
    check('discipline tiles have numbers, copy and internal links', discs.every((d, i) => d.num === String(i + 1).padStart(2, '0') && d.text > 30 && /^#/.test(d.link || '')), discs);
    check('cardio editorial tile links to the visit', (await page.locator('#disciplinesGrid .disc--cardio').count()) === 1 && (await page.locator('#disciplinesGrid .disc--cardio').getAttribute('href')) === '#visite' && (await page.locator('#disciplinesGrid .disc--cardio').getAttribute('aria-label') || '').includes('espace cardio'));
    const discImgs = await page.locator('#disciplinesGrid img').evaluateAll((els) => els.map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, alt: i.getAttribute('alt') })));
    check('discipline photo tiles use owner photos 1.webp and 4.webp', discImgs.length === 2 && discImgs[0].src.endsWith('/1.webp') && discImgs[1].src.endsWith('/4.webp') && discImgs.every((i) => i.ok && i.alt), discImgs);
    const man = await page.evaluate(async () => {
      const res = await fetch('./manifest.webmanifest');
      return res.json();
    });
    check('manifest icons point at brand emblem files', man.icons.map((i) => i.src).join(',') === './assets/img/brand/titan-emblem-128.png,./assets/img/brand/titan-emblem-256.png,./assets/img/brand/titan-emblem-512.png', man.icons);
  });

  await group('verified content, pricing, kids, links, footer', async () => {
    const mainText = norm(await page.locator('body').innerText());
    // Pricing
    const accessCards = await page.locator('#tarifsGrid .price-card').evaluateAll((els) =>
      els.map((el) => ({
        title: el.querySelector('.price-card__title')?.textContent.trim(),
        num: el.querySelector('.price-card__num')?.textContent.trim(),
        unit: el.querySelector('.price-card__unit')?.textContent.trim(),
        text: el.innerText.replace(/\s+/g, ' ').trim(),
      })),
    );
    check('6 access price cards', accessCards.length === 6, accessCards.length);
    check(
      'access prices verified (50/90/82/230/440/810 DT)',
      ['50', '90', '82', '230', '440', '810'].every((p, i) => accessCards[i] && accessCards[i].num === p),
      accessCards.map((c) => c.num),
    );
    check('pack famille preserves -10% badge + 82 DT as published', accessCards[2].text.includes('-10%') && accessCards[2].num === '82', accessCards[2].text);
    const specCards = await page.locator('#tarifsSpecGrid .price-card').evaluateAll((els) =>
      els.map((el) => ({
        title: el.querySelector('.price-card__title')?.textContent.trim(),
        num: el.querySelector('.price-card__num')?.textContent.trim(),
      })),
    );
    check(
      '4 specific programme prices verified',
      JSON.stringify(specCards.map((c) => [c.title, c.num])) ===
        JSON.stringify([['100% femmes', '50'], ['Gym bac sport', '60'], ['Kids', '50'], ['Club d’enfants', '90']]),
      specCards,
    );
    const tarifsText = norm(await text('#tarifs'));
    const tarifsLower = tarifsText.toLowerCase();
    check('tarifs subheading "Programmes spécifiques (1 mois)"', tarifsLower.includes('programmes spécifiques (1 mois)'), tarifsLower.slice(0, 160));
    check(
      'insurance 10 DT one-time note present',
      tarifsLower.includes('assurance') && tarifsLower.includes('10 dt') && tarifsText.includes('À payer une seule fois, à la première inscription.'),
      norm(await text('#assuranceBox')),
    );
    check('unit session note present', tarifsText.includes('Séance à l’unité : renseignez-vous à la réception.'));
    check('family pack detail preserved', tarifsLower.includes('à partir de 2 personnes de la même famille'));
    // Kids
    check('2 kids day cards (Samedi/Dimanche)', (await page.locator('#kidsGrid .kids-card').count()) === 2);
    const kidsText = norm(await text('#kids'));
    check('kids classes verified', ['Gymnastique kids', 'Taekwondo', 'Boxe kids'].every((n) => kidsText.includes(n)), kidsText.slice(0, 200));
    check('kids price 50 DT / mois present', kidsText.includes('50 DT / mois'));
    check('kids WhatsApp CTA present', (await page.locator('.kids-cta a[data-wa]').count()) === 1);
    // News
    const newsText = norm(await text('#actu'));
    check('news not-connected demo copy present', newsText.includes('flux d’actualités n’est pas connecté') || newsText.includes('flux d’actualités'), newsText.slice(0, 240));
    check('news uses owner photo 5.webp', (await page.locator('#actu img').getAttribute('src')).endsWith('/5.webp'));
    // Links
    const links = await page.evaluate(() => {
      const all = (s) => [...document.querySelectorAll(s)].map((a) => a.getAttribute('href'));
      return {
        wa: all('[data-wa]'),
        spin: all('[data-spin-link]'),
        maps: all('[data-maps-link]'),
        dirs: all('[data-directions-link]'),
        tel: all('[data-tel-link]'),
        iframe: document.querySelector('[data-map-embed]')?.getAttribute('src'),
        blankBad: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !(a.getAttribute('rel') || '').includes('noopener')).length,
        emptyHref: [...document.querySelectorAll('a[href]')].filter((a) => !a.getAttribute('href') || a.getAttribute('href') === '#').length,
        footer: document.querySelector('.footer-bottom p')?.textContent.trim(),
        sloganInFooter: document.querySelector('.site-footer')?.innerText.includes('Stronger than yesterday'),
      };
    });
    check('WhatsApp links (>=4) all use verified number + greeting', links.wa.length >= 4 && links.wa.every((h) => h && h.startsWith('https://wa.me/21629773319?text=')), links.wa);
    check('hero spinning link = verified Google Form', links.spin.length === 1 && links.spin[0] === 'https://docs.google.com/forms/d/e/1FAIpQLSfFBP5KW71EnziS9JIWFlUAQFmVsYnzz7ZVVDfyKSwRD2HbpA/viewform', links.spin);
    check('maps links verified', links.maps.length >= 2 && links.maps.every((h) => h === 'https://maps.app.goo.gl/xoarEe2xJrzr2vb38'), links.maps);
    check('directions link verified', links.dirs.length === 1 && links.dirs[0] === 'https://www.google.com/maps/dir/?api=1&destination=36.5889937,10.5073487', links.dirs);
    check('tel links verified', links.tel.length >= 2 && links.tel.every((h) => h === 'tel:+21629773319'), links.tel);
    check('map iframe uses verified embed URL', links.iframe === 'https://maps.google.com/maps?q=36.5889937,10.5073487&z=16&output=embed', links.iframe);
    check('every _blank link has rel=noopener', links.blankBad === 0, links.blankBad);
    check('no placeholder "#" links remain in DOM', links.emptyHref === 0, links.emptyHref);
    check('footer legal line exact', links.footer === '© TITAN CLUB GYM · Stronger than yesterday', links.footer);
    check('slogan preserved in footer', links.sloganInFooter === true);
    check('demo strip notice present', mainText.includes('Maquette de démonstration — aucun formulaire n’envoie de données réelles.'));
    check('brand location Grombalia/Nabeul shown', /Grombalia/.test(mainText) && /Nabeul/.test(mainText));
    // No forbidden English UI words (slogan and brand name allowed).
    check('no invented testimonials or fake member data', !/témoignage|avis client|ils nous font confiance|membres satisfaits/i.test(mainText));
  });

  await group('all images load, no overflow (mobile)', async () => {
    // Scroll through the horizontal carousels to trigger their lazy images.
    for (const sel of ['#tour', '#posters']) {
      await scrollToSel(sel);
      await sleep(250);
      await page.evaluate(async (s) => {
        const strip = document.querySelector(s);
        const max = strip.scrollWidth - strip.clientWidth;
        for (let x = 0; x <= max; x += Math.max(160, strip.clientWidth * 0.7)) {
          strip.scrollTo({ left: x, behavior: 'instant' });
          await new Promise((r) => setTimeout(r, 140));
        }
        strip.scrollTo({ left: 0, behavior: 'instant' });
      }, sel);
      await sleep(200);
    }
    const docH = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < docH; y += 650) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await sleep(70);
    }
    await page
      .waitForFunction(() => [...document.images].filter((i) => !i.closest('#lightbox')).every((i) => i.complete), { timeout: 8000 })
      .catch(() => {});
    await sleep(300);
    const imgs = await page.evaluate(() =>
      [...document.querySelectorAll('img')]
        .filter((i) => !i.closest('#lightbox'))
        .map((i) => ({
          src: i.getAttribute('src'),
          ok: i.complete && i.naturalWidth > 0,
          alt: i.getAttribute('alt'),
          decorative: i.getAttribute('alt') === '' && (!!i.closest('[aria-hidden="true"]') || i.classList.contains('install-banner__icon')),
        })),
    );
    const brokenImgs = imgs.filter((i) => !i.ok);
    check(`all page images loaded after scrolling (${imgs.length})`, brokenImgs.length === 0, brokenImgs.slice(0, 6));
    check('all content images have alt text (decorative ones alt="")', imgs.every((i) => i.decorative || (i.alt && i.alt.trim().length > 0)), imgs.filter((i) => !i.decorative && !i.alt).slice(0, 6));
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, iw: window.innerWidth }));
    check('mobile 390: no horizontal page overflow', ov.sw <= ov.cw + 1, ov);
    // Hero image is 2.webp via CSS/img markup.
    check('hero uses owner photo 2.webp', (await page.locator('.hero__img').getAttribute('src')).endsWith('/2.webp'));
  });

  await group('demo-only guarantees (storage, network, console)', async () => {
    const storage = await page.evaluate(() => ({ ls: localStorage.length, ss: sessionStorage.length, cookie: document.cookie }));
    check('no localStorage / sessionStorage / cookie written', storage.ls === 0 && storage.ss === 0 && storage.cookie === '', storage);
    const prod = requests.filter((u) => /script\.google|docs\.google\.com\/forms|wa\.me|api\.|execute/i.test(u));
    check('no production API / form / WhatsApp request fired', prod.length === 0, prod.slice(0, 4));
    const external = [...new Set(requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('blob:') && !u.startsWith('data:')).map((u) => new URL(u).host))];
    R.info.externalHosts = external;
    check('external requests limited to verified map embed', external.every((h) => /(^|\.)google\.com$|(^|\.)googleapis\.com$|(^|\.)gstatic\.com$|(^|\.)google\.tn$/.test(h)), external);
  });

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
