#!/usr/bin/env node
/**
 * Splits scripts/e2e.browser.js into small runnable Playwright MCP snippets so
 * each MCP call finishes well under the tool's request timeout (90 s):
 *   - scripts/e2e-mobile-a.browser.js  (header, menu, install, hours, planning)
 *   - scripts/e2e-mobile-b.browser.js  (pano, gallery, mosaic, posters)
 *   - scripts/e2e-mobile-c.browser.js  (forms, content, images, demo guarantees)
 *   - scripts/e2e-desktop.browser.js   (desktop 1440x900)
 *   - scripts/e2e-responsive.browser.js (widths 320→1366 + reduced motion)
 *
 * Run: node scripts/split-e2e.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'e2e.browser.js'), 'utf8');

function must(token, from = 0) {
  const i = src.indexOf(token, from);
  if (i < 0) {
    console.error(`Marker not found: ${token.slice(0, 70)}`);
    process.exit(1);
  }
  return i;
}

const headEnd = must('  await page.emulateMedia({ reducedMotion: \'no-preference\' });');
const gInstall = must("  await group('install banner");
const gPano = must("  await group('panorama");
const gRaffle = must("  await group('raffle form");
const banner = (phrase) => src.lastIndexOf('  // =====', must(phrase));
const pB = banner('  // PHASE B —');
const pC = banner('  // PHASE C —');
const wrapStart = banner('  // Wrap-up');

const head = src.slice(0, headEnd);
const aSetup = src.slice(headEnd, gInstall);
const bSetup = `  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await sleep(220);
  // Dismiss the delayed install invitation up-front so it cannot overlap clicks.
  await page.evaluate(() => document.querySelector('#instX').click());

`;
const closing = '\n}\n';

const parts = {
  'mobile-a': head + aSetup + src.slice(gInstall, gPano) + src.slice(wrapStart, wrapStart + src.slice(wrapStart).lastIndexOf('}')),
  'mobile-b': head + bSetup + src.slice(gPano, gRaffle) + src.slice(wrapStart, wrapStart + src.slice(wrapStart).lastIndexOf('}')),
  'mobile-c': head + bSetup + src.slice(gRaffle, pB) + src.slice(wrapStart, wrapStart + src.slice(wrapStart).lastIndexOf('}')),
  desktop: head + src.slice(pB, pC) + src.slice(wrapStart, wrapStart + src.slice(wrapStart).lastIndexOf('}')),
  responsive: head + src.slice(pC, wrapStart) + src.slice(wrapStart, wrapStart + src.slice(wrapStart).lastIndexOf('}')),
};

for (const [name, body] of Object.entries(parts)) {
  const code = body.trimEnd() + closing;
  const out = join(here, `e2e-${name}.browser.js`);
  writeFileSync(out, code, 'utf8');
  console.log(`wrote ${out} (${code.split('\n').length} lines)`);
}
