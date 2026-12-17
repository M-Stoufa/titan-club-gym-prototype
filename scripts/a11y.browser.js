/*
 * Accessibility audit — axe-core (WCAG 2.0/2.1/2.2 A + AA tags) against the
 * built prototype on http://127.0.0.1:4173/, in the key visible states.
 *
 * Run through Playwright MCP browser_run_code_unsafe({ filename: <this file> }).
 * Requires internet access to load axe-core 4.10.3 from jsDelivr (QA only; the
 * prototype itself has no CDN dependency). Returns a compact JSON summary.
 */
async (page) => {
  const BASE = 'http://127.0.0.1:4173/';
  const AXE_URL = 'https://cdn.jsdelivr.net/npm/axe-core@4.10.3/axe.min.js';
  const sleep = (ms) => page.waitForTimeout(ms);
  const out = { states: {}, consoleErrors: [] };

  page.on('console', (msg) => {
    if (msg.type() === 'error') out.consoleErrors.push(msg.text().slice(0, 200));
  });

  const loadAxe = async () => {
    const has = await page.evaluate(() => typeof window.axe !== 'undefined');
    if (!has) await page.addScriptTag({ url: AXE_URL });
  };

  const audit = async (label) => {
    await loadAxe();
    await sleep(120);
    const r = await page.evaluate(async () => {
      const res = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      });
      return {
        violations: res.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.length,
          targets: v.nodes.slice(0, 4).map((n) => n.target.join(' ')),
          summary: (v.nodes[0] && v.nodes[0].failureSummary ? v.nodes[0].failureSummary : '').slice(0, 240),
        })),
        passes: res.passes.length,
        incomplete: res.incomplete
          .filter((i) => i.id !== 'color-contrast')
          .map((i) => ({ id: i.id, nodes: i.nodes.length, targets: i.nodes.slice(0, 2).map((n) => n.target.join(' ')) })),
        contrastNeedsManualCheck: (res.incomplete.find((i) => i.id === 'color-contrast') || { nodes: [] }).nodes.length,
      };
    });
    out.states[label] = r;
  };

  // 1. Mobile default with the install banner visible.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(3100);
  await audit('mobile-default-install-visible');

  // 2. Mobile menu open.
  await page.evaluate(() => document.querySelector('#instX')?.click());
  await sleep(200);
  await page.locator('#menuToggle').click();
  await sleep(260);
  await audit('mobile-menu-open');
  await page.keyboard.press('Escape');
  await sleep(200);

  // 3. Gallery lightbox open.
  await page.evaluate(() => document.querySelector('#tour').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(300);
  await page.locator('.tour-item').first().click();
  await sleep(450);
  await audit('mobile-lightbox-open');
  await page.keyboard.press('Escape');
  await sleep(300);

  // 4. Panorama fullscreen.
  await page.evaluate(() => document.querySelector('#panoCard').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(600);
  await page.locator('#panoFull').click();
  await sleep(450);
  await audit('mobile-pano-fullscreen');
  await page.keyboard.press('Escape');
  await sleep(250);

  // 5. Coach form with validation errors + 6. with the valid demo result.
  await page.evaluate(() => document.querySelector('#coach').scrollIntoView({ block: 'start', behavior: 'instant' }));
  await sleep(300);
  await page.locator('#coachForm button[type=submit]').click();
  await sleep(250);
  await audit('mobile-coach-errors');
  await page.locator('.coach-option', { hasText: 'Salah' }).click();
  await page.locator('#cfNom').fill('Sami Ben Ali');
  await page.locator('#cfJours label.chip', { hasText: 'Lundi' }).click();
  await page.locator('#coachForm button[type=submit]').click();
  await sleep(300);
  await audit('mobile-coach-demo-result');

  // 7. Desktop default.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(600);
  await page.evaluate(() => document.querySelector('#instX')?.click());
  await audit('desktop-default');

  // 8. Desktop lightbox (programme poster).
  await page.evaluate(() => document.querySelector('#posters').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(400);
  await page.locator('.poster').nth(2).click();
  await sleep(500);
  await audit('desktop-lightbox-open');
  await page.keyboard.press('Escape');

  // Restore phone width for any later MCP step.
  await page.setViewportSize({ width: 390, height: 844 });

  out.totals = {
    states: Object.keys(out.states).length,
    violations: Object.values(out.states).reduce((n, s) => n + s.violations.length, 0),
    consoleErrors: out.consoleErrors.length,
  };
  return JSON.stringify(out, null, 1);
}
