import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRAND } from '../src/data.js';
import {
  SPINNING_NAME_ERROR_EMPTY,
  SPINNING_NAME_ERROR_FORMAT,
  validateSpinningName,
} from '../src/lib/validators.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const pageHtml = readFileSync(join(root, 'spinning.html'), 'utf8');
const moduleSource = readFileSync(join(root, 'src/modules/spinning.js'), 'utf8');
const backendSource = readFileSync(join(root, 'src/modules/spinning-backend.js'), 'utf8');

test('Spinning no longer uses static session fixtures as booking availability', () => {
  assert.equal(BRAND.spinningPageUrl, './spinning.html');
  assert.match(moduleSource, /listSessions/);
  assert.match(moduleSource, /getAvailability/);
  assert.match(moduleSource, /bookBike/);
  assert.doesNotMatch(moduleSource, /SPINNING_SESSIONS|reservedBikeIds|demoOnly/);
});

test('Spinning name validation follows the original first-name plus last-name rule', () => {
  assert.deepEqual(validateSpinningName('  '), { valid: false, error: SPINNING_NAME_ERROR_EMPTY });
  assert.deepEqual(validateSpinningName('Amine'), { valid: false, error: SPINNING_NAME_ERROR_FORMAT });
  assert.deepEqual(validateSpinningName('Amine Ben Ali'), { valid: true, error: '' });
});

test('dedicated Spinning page uses Supabase RPC names and no Google Form', () => {
  assert.match(pageHtml, /id="spinning"/);
  assert.match(pageHtml, /spinning__bike-grid/);
  assert.match(pageHtml, /id="spinningForm"/);
  assert.match(pageHtml, /id="spinningResult"/);
  assert.match(pageHtml, /src="\.\/src\/spinning-main\.js"/);
  assert.match(html, /data-spin-link href="\.\/spinning\.html"/);
  assert.match(html, /src="\.\/src\/main\.js"/);
  assert.doesNotMatch(html, /id="spinning"/);
  assert.doesNotMatch(html, /spinning__bike-grid/);
  assert.doesNotMatch(html, /src="\.\/src\/modules\/spinning\.js"/);
  assert.match(backendSource, /list_spinning_sessions/);
  assert.match(backendSource, /get_spinning_session_availability/);
  assert.match(backendSource, /book_spinning_bike/);
  assert.doesNotMatch(moduleSource, /docs\.google\.com\/forms|spinningFormUrl/);
});

test('Spinning booking stays fail-closed without Supabase configuration', () => {
  assert.match(
    moduleSource,
    /import\.meta\.env\.DEV\s*&&\s*new URLSearchParams\(window\.location\.search\)\.has\('demo'\)/,
  );
  assert.match(backendSource, /if \(!supabaseConfigured \|\| !supabase\)/);
  assert.match(backendSource, /BACKEND_NOT_CONFIGURED/);
  assert.match(pageHtml, /Retour au site/);
  assert.match(pageHtml, /href="\.\/index\.html#planning"/);
});
