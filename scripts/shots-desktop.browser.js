/*
 * Final screenshot capture — desktop 1440 × 900 then tablet 768 × 1024.
 * Run through Playwright MCP browser_run_code_unsafe({ filename: <this file> }).
 */
async (page) => {
  const root = '/mnt/c/Users/bouss/Documents/WeMayCare/Web/Me/TitanGYM/titan-public-prototype/screenshots/';
  const dDir = root + 'desktop/';
  const tDir = root + 'tablet/';
  const BASE = 'http://127.0.0.1:4173/';
  const sleep = (ms) => page.waitForTimeout(ms);
  const taken = [];
  const shot = async (dir, name) => {
    await sleep(280);
    await page.screenshot({ path: dir + name });
    taken.push(name);
  };
  const toTop = async (sel, offset = 100) => {
    await page.evaluate(
      ([s, o]) => {
        const el = document.querySelector(s);
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - o, behavior: 'instant' });
      },
      [sel, offset],
    );
  };
  const dismissInstall = async () => {
    await sleep(300);
    await page.evaluate(() => document.querySelector('#instX')?.click());
  };

  // ---------------------------------------------------------------- desktop
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await shot(dDir, 'd-01-hero.png');
  await dismissInstall();

  await toTop('#actu', 100);
  await shot(dDir, 'd-02-actualites.png');

  await toTop('#tirage', 110);
  await page.locator('#tgNom').fill('Sami Ben Ali');
  await page.locator('#tgTel').fill('29 77 33 19');
  await page.locator('#tgForm button[type=submit]').click();
  await sleep(250);
  await toTop('#tirage', 110);
  await shot(dDir, 'd-03-tirage-demo.png');

  await toTop('#visite', 100);
  await sleep(300);
  await shot(dDir, 'd-04-visite-titre.png');
  await toTop('#panoCard', 110);
  await page.waitForFunction(() => {
    const img = document.querySelector('#panoImg');
    return img && img.complete && img.naturalWidth > 0 && !document.querySelector('#pano').classList.contains('is-loading');
  }, { timeout: 6000 });
  await sleep(300);
  await shot(dDir, 'd-05-panorama.png');

  await toTop('#tour', 330);
  await sleep(400);
  await shot(dDir, 'd-06-galerie.png');
  await page.locator('.tour-item').nth(2).click();
  await sleep(700);
  await shot(dDir, 'd-07-lightbox.png');
  await page.keyboard.press('Escape');
  await sleep(400);

  await toTop('.visit-media', 120);
  await sleep(500);
  await shot(dDir, 'd-08-video-mosaique.png');

  await toTop('#disciplines', 100);
  await sleep(700);
  await shot(dDir, 'd-09-disciplines.png');

  await toTop('#planning', 100);
  await page.locator('#dayTab-3').click();
  await sleep(250);
  await shot(dDir, 'd-10-planning.png');

  await toTop('#kids', 100);
  await shot(dDir, 'd-11-kids.png');

  await toTop('#tarifs', 100);
  await shot(dDir, 'd-12-tarifs.png');
  await toTop('#tarifsSpecGrid', 190);
  await shot(dDir, 'd-13-tarifs-specifiques.png');

  await toTop('#abo', 100);
  await page.locator('#aboMat').fill('7708');
  await page.locator('#aboNom').fill('Sami');
  await page.locator('#aboForm button[type=submit]').click();
  await sleep(250);
  await toTop('#abo', 100);
  await shot(dDir, 'd-14-abonnement.png');

  await toTop('#coach', 100);
  await sleep(400);
  await shot(dDir, 'd-15-coach.png');
  await page.locator('.coach-option', { hasText: 'Salah' }).click();
  await page.locator('#cfNom').fill('Sami Ben Ali');
  await page.locator('#cfJours label.chip', { hasText: 'Lundi' }).click();
  await page.locator('#cfJours label.chip', { hasText: 'Mercredi' }).click();
  await page.locator('#cfH').selectOption({ label: 'Soir (17h – 22h)' });
  await page.locator('#coachForm button[type=submit]').click();
  await sleep(300);
  await page.evaluate(() => document.querySelector('#cfRes')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await shot(dDir, 'd-16-coach-resultat.png');

  await toTop('#affiches', 100);
  await sleep(500);
  await shot(dDir, 'd-17-programmes.png');

  await toTop('#horaires', 100);
  await sleep(350);
  await shot(dDir, 'd-18-horaires.png');

  await toTop('#acces', 100);
  await sleep(600);
  await shot(dDir, 'd-19-acces.png');

  await toTop('.site-footer', 140);
  await shot(dDir, 'd-20-footer.png');

  await toTop('#panoCard', 110);
  await sleep(300);
  await page.locator('#panoFull').click();
  await sleep(500);
  await shot(dDir, 'd-21-panorama-plein-ecran.png');
  await page.keyboard.press('Escape');
  await sleep(250);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

  // ----------------------------------------------------------------- tablet
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await shot(tDir, 't-01-hero.png');
  await dismissInstall();

  await toTop('#disciplines', 96);
  await sleep(700);
  await shot(tDir, 't-02-disciplines.png');

  await toTop('#panoCard', 110);
  await page.waitForFunction(() => {
    const img = document.querySelector('#panoImg');
    return img && img.complete && img.naturalWidth > 0 && !document.querySelector('#pano').classList.contains('is-loading');
  }, { timeout: 6000 });
  await sleep(300);
  await shot(tDir, 't-03-panorama.png');

  await toTop('#planning', 100);
  await page.locator('#dayTab-3').click();
  await sleep(250);
  await shot(tDir, 't-04-planning.png');

  await toTop('#kids', 100);
  await shot(tDir, 't-05-kids.png');

  await toTop('#tarifs', 100);
  await shot(tDir, 't-06-tarifs.png');

  await toTop('#abo', 100);
  await shot(tDir, 't-07-abonnement.png');

  await toTop('#coach', 100);
  await sleep(400);
  await shot(tDir, 't-08-coach.png');

  await toTop('#horaires', 100);
  await sleep(400);
  await shot(tDir, 't-09-horaires.png');

  await toTop('#affiches', 100);
  await sleep(500);
  await shot(tDir, 't-10-programmes.png');

  // Restore mobile width for any later MCP call.
  await page.setViewportSize({ width: 390, height: 844 });
  return JSON.stringify({ count: taken.length, taken });
}
