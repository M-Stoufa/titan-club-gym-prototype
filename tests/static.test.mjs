import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const html = read('index.html');
const css = read('src/styles.css');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

test('every public section anchor required by the brief exists', () => {
  for (const id of [
    'tirage',
    'actu',
    'visite',
    'disciplines',
    'planning',
    'kids',
    'abo',
    'tarifs',
    'coach',
    'horaires',
    'affiches',
    'acces',
    'contact',
  ]) {
    assert.ok(new RegExp(`\\sid="${id}"`).test(html), `Missing anchor #${id}`);
  }
});

test('navigation preserves the source names and order', () => {
  const expected = [
    'Le club',
    'Disciplines',
    'Planning',
    'Kids',
    'Tarifs',
    'Coach privé',
    'Programmes',
    'Contact',
  ];
  const navMatch = html.match(/<nav class="desktop-nav"[\s\S]*?<\/nav>/);
  assert.ok(navMatch, 'desktop nav missing');
  const labels = [...navMatch[0].matchAll(/<a href="#[^"]+">([^<]+)<\/a>/g)].map((m) => m[1].trim());
  assert.deepEqual(labels, expected);

  const mobileMatch = html.match(/<nav aria-label="Navigation mobile">[\s\S]*?<\/nav>/);
  assert.ok(mobileMatch, 'mobile nav missing');
  const mobileLabels = [
    ...mobileMatch[0].matchAll(/<a href="#[^"]+">(?:<span[^>]*>[^<]*<\/span>)?([^<]+)<\/a>/g),
  ].map((m) => m[1].trim());
  assert.deepEqual(mobileLabels, expected);
});

test('sections appear in the intended reading order', () => {
  const order = ['accueil', 'actu', 'tirage', 'visite', 'disciplines', 'planning', 'kids', 'tarifs', 'abo', 'coach', 'affiches', 'horaires', 'acces', 'contact'];
  const positions = order.map((id) => html.indexOf(`id="${id}"`));
  positions.forEach((pos, i) => assert.ok(pos >= 0, `anchor ${order[i]} missing`));
  const sorted = [...positions].sort((a, b) => a - b);
  assert.deepEqual(positions, sorted, 'section anchors are not in reading order');
});

test('brand lockup uses the supplied logo files as single complete lockups', () => {
  // Desktop header: horizontal logo through <picture>, mobile: gradient logo.
  assert.match(
    html,
    /<picture class="brand__lockup">[\s\S]*?<source[^>]*media="\(min-width: 1200px\)"[^>]*srcset="\.\/assets\/img\/brand\/titan-club-gym-horizontal\.png"[\s\S]*?<img[^>]*class="brand__logo"[^>]*src="\.\/assets\/img\/brand\/titan_logo_green_gradient\.png"[^>]*alt="TITAN CLUB GYM"/,
  );
  // No second text lockup beside the logo, no preview image used as logo, no redrawn SVG emblem.
  assert.ok(!/class="brand__text"/.test(html), 'brand__text must not exist');
  assert.ok(!/alt="[^"]*"\s*\/?>[\s\S]{0,80}CLUB GYM\s*<\/span>/.test(html), 'no text beside logo');
  assert.ok(!/preview-dark-header/i.test(html), 'preview-dark-header must not be used');
  assert.ok(!/brand[^"']*\.svg/.test(html), 'no SVG brand substitute');
  // Footer uses the horizontal file directly.
  assert.match(
    html,
    /class="brand brand--footer"[\s\S]*?<img[^>]*class="brand__logo"[^>]*src="\.\/assets\/img\/brand\/titan-club-gym-horizontal\.png"[^>]*width="722"[^>]*height="226"/,
  );
  // Favicons use the supplied brand favicon/emblem assets.
  assert.match(html, /rel="icon"[^>]*href="\.\/assets\/img\/brand\/titan_favicon_circle\.png"/);
  assert.match(html, /rel="icon"[^>]*href="\.\/assets\/img\/brand\/titan_favicon_circle\.png"/);
  assert.match(html, /rel="apple-touch-icon"[^>]*href="\.\/assets\/img\/brand\/titan_favicon_circle\.png"/);
  // Manifest points at brand emblem icons with true non-square sizes.
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  assert.deepEqual(
    manifest.icons.map((i) => [i.src, i.sizes, i.type]),
    [
      ['./assets/img/brand/titan-emblem-128.png', '102x128', 'image/png'],
      ['./assets/img/brand/titan-emblem-256.png', '204x256', 'image/png'],
      ['./assets/img/brand/titan-emblem-512.png', '408x512', 'image/png'],
    ],
  );
  assert.equal(manifest.theme_color, '#04130c');
  assert.equal(manifest.background_color, '#04130c');
});

test('footer line is exact', () => {
  assert.ok(html.includes('<p>© TITAN CLUB GYM · Stronger than yesterday</p>'));
});

test('owner originals are used as-is (no CSS filters or transforms on originals)', () => {
  // Logo, hero and owner photos must not be recolored/cropped via CSS filters.
  assert.ok(
    !/(?<!backdrop-)filter\s*:\s*[^;]*(?:hue-rotate|saturate|grayscale|invert|brightness|contrast|sepia)/i.test(css),
    'CSS color filter on images found',
  );
  // The logo must keep object-fit contain (never stretched or cropped by CSS).
  assert.match(css, /\.brand__logo\s*\{[^}]*object-fit:\s*contain/s);
  // Owner mosaic images use natural aspect ratio (height:auto).
  assert.match(css, /\.mosaic-tile img\s*\{[^}]*height:\s*auto/s);
});

test('no external network calls or storage APIs exist in source', () => {
  const files = [
    join(root, 'index.html'),
    ...walk(join(root, 'src')).filter((f) => f.endsWith('.js') || f.endsWith('.css')),
    join(root, 'public/sw.js'),
    join(root, 'public/manifest.webmanifest'),
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!/\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b/.test(text), `Storage API used in ${file}`);
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon/.test(text), `Network request code in ${file}`);
    assert.ok(!/script\.google\.com|script\.googleusercontent|AKfycb/.test(text), `Production API pattern in ${file}`);
  }
});

test('only verified external URLs appear in the project source', () => {
  const files = [
    join(root, 'index.html'),
    ...walk(join(root, 'src')).filter((f) => f.endsWith('.js')),
    join(root, 'public/manifest.webmanifest'),
    join(root, 'public/sw.js'),
  ];
  const allowedHosts = new Set([
    'wa.me',
    'docs.google.com',
    'maps.app.goo.gl',
    'www.google.com',
    'maps.google.com',
    'www.w3.org',
    // Referenced only in a provenance comment in src/data.js, never linked.
    'titanclubgym.netlify.app',
  ]);
  const urls = new Set();
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/https?:\/\/[^\s"'`)<>]+/g)) urls.add(m[0].replace(/[.,;]+$/, ''));
  }
  for (const url of urls) {
    const host = new URL(url).host;
    assert.ok(allowedHosts.has(host), `Unexpected external URL: ${url}`);
  }
  // And the exact verified URLs are present.
  const data = read('src/data.js');
  assert.ok(data.includes('https://docs.google.com/forms/d/e/1FAIpQLSfFBP5KW71EnziS9JIWFlUAQFmVsYnzz7ZVVDfyKSwRD2HbpA/viewform'));
  assert.ok(data.includes('https://maps.app.goo.gl/xoarEe2xJrzr2vb38'));
  assert.ok(data.includes('21629773319'));
});

test('forms are explicitly demo-only and marked as such in the markup', () => {
  for (const id of ['tgForm', 'aboForm', 'coachForm']) {
    assert.ok(html.includes(`id="${id}"`), `form ${id} missing`);
  }
  // novalidate + custom accessible validation, no action/method posting anywhere.
  assert.ok(!/<form[^>]*\baction=/.test(html), 'forms must not post anywhere');
  assert.ok(!/<form[^>]*\bmethod=/i.test(html), 'forms must not declare a method');
  assert.match(html, /Maquette de démonstration — aucun formulaire n’envoie de données réelles\./);
});

test('required files exist for the prototype and the deliverable docs list', () => {
  // Prototype runtime files
  for (const rel of [
    'package.json',
    'vite.config.js',
    'index.html',
    'public/manifest.webmanifest',
    'public/sw.js',
    'src/main.js',
    'src/styles.css',
    'src/fonts.css',
    'scripts/lint.mjs',
  ]) {
    assert.ok(existsSync(join(root, rel)), `Missing ${rel}`);
  }
});

test('every image in HTML has an alt attribute and iframes a title', () => {
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(m[0], /\balt="[^"]*"/, `img missing alt: ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/<iframe\b[^>]*>/g)) {
    assert.match(m[0], /\btitle="[^"]+"/, `iframe missing title: ${m[0].slice(0, 80)}`);
  }
});
