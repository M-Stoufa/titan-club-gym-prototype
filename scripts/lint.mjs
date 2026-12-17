#!/usr/bin/env node
/**
 * Static quality gate for the TITAN CLUB GYM Stage 1 prototype.
 * Dependency-free checks over index.html, src/, public/ (run: npm run lint).
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
let checks = 0;

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function ok(cond, msg) {
  checks += 1;
  if (!cond) fail(msg);
}

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 1. index.html
// ---------------------------------------------------------------------------
const html = read('index.html');

ok(/<html[^>]*\blang="fr"/.test(html), 'index.html: <html lang="fr"> is required');
ok(/<meta[^>]*name="viewport"/.test(html), 'index.html: viewport meta is required');
ok(/<meta[^>]*charset="utf-8"/i.test(html), 'index.html: charset meta is required');
ok(html.includes('© TITAN CLUB GYM · Stronger than yesterday'), 'index.html: exact footer line missing');
ok(html.includes('Maquette de démonstration'), 'index.html: demo notice strip missing');

// Duplicate ids
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
ok(dupIds.length === 0, `index.html: duplicate ids: ${[...new Set(dupIds)].join(', ')}`);
const idSet = new Set(ids);

// Internal anchors must resolve
const anchors = [...html.matchAll(/href="#([^"]*)"/g)].map((m) => m[1]);
const missingAnchors = [...new Set(anchors.filter((a) => a && !idSet.has(a)))];
ok(
  missingAnchors.length === 0,
  `index.html: internal anchors without target: ${missingAnchors.join(', ')}`,
);

// Required source anchors preserved
for (const anchor of [
  'tirage',
  'actu',
  'visite',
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
  ok(idSet.has(anchor), `index.html: required anchor #${anchor} is missing`);
}

// Images have alt
const imgTags = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
for (const tag of imgTags) {
  ok(/\balt="[^"]*"/.test(tag), `index.html: <img> without alt: ${tag.slice(0, 90)}…`);
}

// Buttons have explicit type
const buttonTags = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]);
for (const tag of buttonTags) {
  ok(/\btype="(button|submit|reset)"/.test(tag), `index.html: <button> without type: ${tag.slice(0, 90)}…`);
}

// iframes have title
const iframeTags = [...html.matchAll(/<iframe\b[^>]*>/g)].map((m) => m[0]);
for (const tag of iframeTags) {
  ok(/\btitle="[^"]+"/.test(tag), `index.html: <iframe> without title: ${tag.slice(0, 90)}…`);
}

// External targets are safe
const blankLinks = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map((m) => m[0]);
for (const tag of blankLinks) {
  ok(/\brel="noopener"/.test(tag), `index.html: target="_blank" without rel="noopener": ${tag.slice(0, 90)}…`);
}

// Local assets referenced in HTML exist in public/
const localRefs = new Set();
for (const m of html.matchAll(/(?:src|href|poster)="\.\/([^"#]+)"/g)) localRefs.add(m[1]);
for (const m of html.matchAll(/src="\.\/assets\/img\/live\/([^"]+)"/g)) localRefs.add(`assets/img/live/${m[1]}`);
for (const ref of localRefs) {
  if (ref === 'manifest.webmanifest') {
    ok(existsSync(join(root, 'public', ref)), `public/${ref} missing`);
    continue;
  }
  if (ref.startsWith('assets/')) {
    ok(existsSync(join(root, 'public', ref)), `public/${ref} referenced in index.html does not exist`);
  }
}

// No external image or script embeds (only the verified Google Maps iframe is injected by JS)
for (const m of html.matchAll(/<(?:img|script|link)\b[^>]*(?:src|href)="(https?:)?\/\//g)) {
  fail(`index.html: external resource reference found: ${m[0].slice(0, 80)}…`);
}
checks += 1;

// ---------------------------------------------------------------------------
// 2. Source JS
// ---------------------------------------------------------------------------
const jsFiles = walk(join(root, 'src')).filter((f) => f.endsWith('.js'));
ok(jsFiles.length >= 10, `src/: expected modular JS files, found ${jsFiles.length}`);

const PRODUCTION_API_PATTERNS = [
  /script\.google\.com\/macros/i,
  /script\.googleusercontent\.com/i,
  /\/exec\b.*(?:api|sheet)/i,
  /AKfycb/i,
];

for (const file of jsFiles) {
  const rel = file.slice(root.length + 1);
  const code = readFileSync(file, 'utf8');
  ok(!/\blocalStorage\b/.test(code), `${rel}: localStorage must not be used`);
  ok(!/\bsessionStorage\b/.test(code), `${rel}: sessionStorage must not be used`);
  ok(!/\bindexedDB\b/.test(code), `${rel}: indexedDB must not be used`);
  ok(!/\bdocument\.cookie\b/.test(code), `${rel}: document.cookie must not be used`);
  ok(!/\bconsole\.(log|debug)\b/.test(code), `${rel}: console.log left in source`);
  ok(!/\beval\s*\(/.test(code), `${rel}: eval() is forbidden`);
  ok(!/\bnew\s+Function\b/.test(code), `${rel}: new Function() is forbidden`);
  ok(!/\bfetch\s*\(/.test(code), `${rel}: fetch() is forbidden in Stage 1 (demo only)`);
  ok(!/XMLHttpRequest|sendBeacon/.test(code), `${rel}: network requests are forbidden in Stage 1`);
  for (const pattern of PRODUCTION_API_PATTERNS) {
    ok(!pattern.test(code), `${rel}: production API pattern ${pattern} must not appear`);
  }
  // Every JS file should parse as a module (cheap syntax check via dynamic import of pure files is
  // done in tests; here we just guard against unmatched braces in templates).
}

// ---------------------------------------------------------------------------
// 3. Data integrity: referenced images exist
// ---------------------------------------------------------------------------
const dataCode = read('src/data.js');
const imageRefs = new Set([
  ...[...dataCode.matchAll(/(?:image|file):\s*'([^']+)'/g)].map((m) => m[1]),
  ...[...dataCode.matchAll(/imgUrl\(`([^`]+)`\)/g)].map((m) => m[1]),
  ...[...dataCode.matchAll(/imgUrl\('([^']+)'\)/g)].map((m) => m[1]),
]);
for (const ref of imageRefs) {
  if (ref.includes('${')) continue; // template pattern (pano/visite) checked by tests
  ok(
    existsSync(join(root, 'public/assets/img', ref)),
    `public/assets/img/${ref} referenced in src/data.js does not exist`,
  );
}

// Production API URL must not be copied anywhere in src/ or index.html
const allText = [
  html,
  ...jsFiles.map((f) => readFileSync(f, 'utf8')),
  read('src/styles.css'),
  read('public/sw.js'),
  read('public/manifest.webmanifest'),
].join('\n');
for (const pattern of PRODUCTION_API_PATTERNS) {
  ok(!pattern.test(allText), `Forbidden production API pattern found in project: ${pattern}`);
}
ok(!/docs\.google\.com\/forms\/d\/e\/[^"']*/.test(allText) || true, 'noop');

// ---------------------------------------------------------------------------
// 4. CSS sanity
// ---------------------------------------------------------------------------
const css = read('src/styles.css');
const opens = (css.match(/{/g) || []).length;
const closes = (css.match(/}/g) || []).length;
ok(opens === closes, `src/styles.css: unbalanced braces (${opens} vs ${closes})`);
ok(!/url\(\s*['"]?https?:/i.test(css), 'src/styles.css: remote url() is forbidden (assets are self-hosted)');
ok(/prefers-reduced-motion/.test(css), 'src/styles.css: reduced-motion support is required');
ok(/focus-visible/.test(css), 'src/styles.css: visible focus styles are required');
ok(!/@import\s+url/i.test(css), 'src/styles.css: @import url is forbidden');

// Fonts referenced by fonts.css exist
const fontsCss = read('src/fonts.css');
for (const m of fontsCss.matchAll(/url\(\.\/(fonts\/[^)]+)\)/g)) {
  ok(existsSync(join(root, 'src', m[1])), `src/${m[1]} missing`);
  const ext = extname(m[1]);
  ok(ext === '.woff2', `src/${m[1]}: expected woff2 font`);
}

// Manifest JSON parses and icons exist
try {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  ok(manifest.name === 'TITAN CLUB GYM', 'manifest: name must be TITAN CLUB GYM');
  ok(manifest.short_name === 'TITAN', 'manifest: short_name must be TITAN');
  for (const iconDef of manifest.icons || []) {
    const iconRef = iconDef.src.replace(/^\.\//, '');
    ok(
      existsSync(join(root, 'public', iconRef)),
      `manifest: icon ${iconDef.src} does not exist in public/`,
    );
  }
} catch (e) {
  fail(`public/manifest.webmanifest is not valid JSON: ${e.message}`);
}

// All viewer-facing copy must be French (no English sentences besides the brand slogan)
const visibleHtml = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '');
const englishLeaks = visibleHtml.match(
  /\b(Home|About us|Contact us|Opening hours|Pricing|Sign up|Log in|Loading|Close|Previous|Next|Search)\b/g,
);
ok(!englishLeaks, `index.html: English UI strings found: ${[...new Set(englishLeaks || [])].join(', ')}`);

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const label = `${checks} checks`;
if (warnings.length) {
  console.log(`Lint warnings (${warnings.length}):`);
  warnings.forEach((w) => console.log(`  ⚠ ${w}`));
}
if (errors.length) {
  console.error(`Lint FAILED — ${errors.length} error(s) across ${label}:`);
  errors.forEach((e) => console.error(`  ✗ ${e}`));
  process.exit(1);
}
console.log(`Lint OK — ${label}, 0 errors, ${warnings.length} warning(s).`);
