import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const oldUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSfFBP5KW71EnziS9JIWFlUAQFmVsYnzz7ZVVDfyKSwRD2HbpA/viewform';
let autoBuildDir = null;

before(() => {
  if (process.env.TITAN_PRODUCTION_OUT) return;
  autoBuildDir = mkdtempSync(join(tmpdir(), 'titan-prod-'));
  execFileSync(
    process.execPath,
    [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--outDir', autoBuildDir, '--emptyOutDir'],
    { cwd: root, stdio: 'pipe' },
  );
});

after(() => {
  if (autoBuildDir) rmSync(autoBuildDir, { recursive: true, force: true });
});

function walk(dir, out = []) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, name.name);
    if (name.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

test('root source exposes native Spinning routing on a dedicated page', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const pageHtml = readFileSync(join(root, 'spinning.html'), 'utf8');
  assert.match(html, /data-spin-link href="\.\/spinning\.html"/);
  assert.doesNotMatch(html, /id="spinning"/);
  assert.doesNotMatch(html, /spinning__bike-grid/);
  assert.match(pageHtml, /id="spinning"/);
  assert.match(pageHtml, /spinning__bike-grid/);
  assert.match(pageHtml, /href="\.\/index\.html#planning"/);
  assert.match(pageHtml, /src="\.\/src\/spinning-main\.js"/);

  const planning = readFileSync(join(root, 'src/modules/planning.js'), 'utf8');
  const staticModule = readFileSync(join(root, 'src/modules/static.js'), 'utf8');
  const spinning = readFileSync(join(root, 'src/modules/spinning.js'), 'utf8');
  assert.match(planning, /BRAND\.spinningPageUrl/);
  assert.doesNotMatch(planning, /target="_blank" rel="noopener">Réserver/);
  assert.match(staticModule, /BRAND\.spinningPageUrl/);
  assert.match(spinning, /spinning__bike-art/);
});

test('production build must not contain obsolete Spinning Form implementation', () => {
  // Tests always validate an isolated build, never a tracked/committed dist snapshot.
  const outDir = process.env.TITAN_PRODUCTION_OUT || autoBuildDir;
  if (!outDir) {
    assert.fail('Production build could not be prepared in an isolated temporary directory.');
  }
  if (!existsSync(join(outDir, 'index.html'))) {
    assert.fail(`Production output missing: ${join(outDir, 'index.html')}`);
  }
  assert.ok(existsSync(join(outDir, 'spinning.html')), 'Production spinning.html missing');

  const indexHtml = readFileSync(join(outDir, 'index.html'), 'utf8');
  assert.match(indexHtml, /href="\.\/spinning\.html"/);
  assert.doesNotMatch(indexHtml, /id="spinning"/);
  const spinningHtml = readFileSync(join(outDir, 'spinning.html'), 'utf8');
  assert.match(spinningHtml, /id="spinning"/);

  const files = walk(outDir);
  for (const file of files) {
    if (!/\.(html|js|css)$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /spinningFormUrl/, `spinningFormUrl remains in ${file}`);
    assert.doesNotMatch(text, new RegExp(oldUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `old Spinning Form URL remains in ${file}`);
  }
  const jsFiles = files.filter((file) => /\.js$/.test(file));
  const allJs = jsFiles.map((file) => readFileSync(file, 'utf8')).join('\n');
  assert.match(allJs, /BACKEND_NOT_CONFIGURED/, 'Production build must keep the fail-closed Supabase path');
  assert.doesNotMatch(allJs, /demo-session-a|demoState/, 'Production build must not bundle demo fixtures');
});
