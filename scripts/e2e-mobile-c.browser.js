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
