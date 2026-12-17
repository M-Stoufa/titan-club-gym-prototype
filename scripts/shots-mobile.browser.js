/*
 * Final screenshot capture — mobile 390 × 844.
 * Run through Playwright MCP browser_run_code_unsafe({ filename: <this file> }).
 */
async (page) => {
  const dir = '/mnt/c/Users/bouss/Documents/WeMayCare/Web/Me/TitanGYM/titan-public-prototype/screenshots/mobile/';
  const BASE = 'http://127.0.0.1:4173/';
  const sleep = (ms) => page.waitForTimeout(ms);
  const taken = [];
  const shot = async (name) => {
    await sleep(280);
    await page.screenshot({ path: dir + name });
    taken.push(name);
  };
  const toTop = async (sel, offset = 92) => {
    await page.evaluate(
      ([s, o]) => {
        const el = document.querySelector(s);
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - o, behavior: 'instant' });
      },
      [sel, offset],
    );
  };
  const toSel = async (sel) => {
    await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center', behavior: 'instant' }), sel);
  };

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await shot('m-01-hero.png');

  // Install invitation (appears after ~2.6 s) + honest manual fallback.
  await sleep(2500);
  await shot('m-02-install-banner.png');
  await page.locator('#instOk').click();
  await shot('m-03-install-help.png');
  await page.locator('#instX').click();
  await sleep(250);

  // Mobile menu.
  await page.locator('#menuToggle').click();
  await sleep(300);
  await shot('m-04-menu.png');
  await page.keyboard.press('Escape');
  await sleep(250);

  // Actualités.
  await toTop('#actu', 90);
  await sleep(450);
  await shot('m-05-actualites.png');

  // Tirage + demo result.
  await toTop('#tirage', 92);
  await page.locator('#tgNom').fill('Sami Ben Ali');
  await page.locator('#tgTel').fill('29 77 33 19');
  await page.locator('#tgForm button[type=submit]').click();
  await sleep(250);
  await toTop('#tirage', 92);
  await shot('m-06-tirage-demo.png');

  // Visite — panorama.
  await toTop('#visite', 92);
  await shot('m-07-visite-head.png');
  await toTop('#panoCard', 100);
  await page.waitForFunction(() => {
    const img = document.querySelector('#panoImg');
    return img && img.complete && img.naturalWidth > 0 && !document.querySelector('#pano').classList.contains('is-loading');
  }, { timeout: 6000 });
  await sleep(300);
  await shot('m-08-panorama.png');

  // Gallery + lightbox.
  await toSel('#tour');
  await sleep(400);
  await shot('m-09-galerie.png');
  await page.locator('.tour-item').first().click();
  await sleep(600);
  await shot('m-10-lightbox.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  // Video + mosaic.
  await toTop('.visit-media', 90);
  await sleep(500);
  await shot('m-11-video-mosaique.png');

  // Disciplines.
  await toTop('#disciplines', 92);
  await sleep(750);
  await shot('m-12-disciplines.png');

  // Planning (Wednesday shows 5 classes; today highlight stays on Thursday).
  await toTop('#planning', 92);
  await page.locator('#dayTab-3').click();
  await sleep(250);
  await shot('m-13-planning.png');

  // Kids.
  await toTop('#kids', 92);
  await shot('m-14-kids.png');

  // Tarifs.
  await toTop('#tarifs', 92);
  await shot('m-15-tarifs.png');
  await toTop('#tarifsSpecGrid', 200);
  await shot('m-16-tarifs-specifiques.png');
  await toTop('.assurance', 380);
  await shot('m-17-tarifs-assurance.png');

  // Mon abonnement (submitted to show the honest not-connected notice).
  await toTop('#abo', 92);
  await page.locator('#aboMat').fill('7708');
  await page.locator('#aboNom').fill('Sami');
  await page.locator('#aboForm button[type=submit]').click();
  await sleep(250);
  await toTop('#aboForm', 110);
  await shot('m-18-abonnement.png');

  // Coach privé (filled to show the generated WhatsApp preview).
  await toTop('#coach', 92);
  await sleep(350);
  await shot('m-19-coach.png');
  await page.locator('.coach-option', { hasText: 'Salah' }).click();
  await page.locator('#cfNom').fill('Sami Ben Ali');
  await page.locator('#cfJours label.chip', { hasText: 'Lundi' }).click();
  await page.locator('#cfJours label.chip', { hasText: 'Mercredi' }).click();
  await page.locator('#cfH').selectOption({ label: 'Soir (17h – 22h)' });
  await page.locator('#coachForm button[type=submit]').click();
  await sleep(300);
  await page.evaluate(() => document.querySelector('#cfRes')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await shot('m-20-coach-resultat.png');

  // Programmes.
  await toTop('#affiches', 92);
  await sleep(500);
  await shot('m-21-programmes.png');

  // Horaires.
  await toTop('#horaires', 92);
  await sleep(350);
  await shot('m-22-horaires.png');

  // Accès + carte.
  await toTop('#acces', 92);
  await sleep(500);
  await shot('m-23-acces.png');
  await toTop('.map-card', 110);
  await sleep(1500);
  await shot('m-24-carte.png');

  // Footer.
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await sleep(350);
  await shot('m-25-footer.png');

  // Pano fullscreen.
  await toTop('#panoCard', 100);
  await sleep(300);
  await page.locator('#panoFull').click();
  await sleep(500);
  await shot('m-26-panorama-plein-ecran.png');
  await page.keyboard.press('Escape');

  return JSON.stringify({ count: taken.length, taken });
}
