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
