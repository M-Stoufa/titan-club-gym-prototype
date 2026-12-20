import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('no real Supabase credentials are tracked', () => {
  assert.ok(existsSync(join(root, '.env.example')));
  assert.ok(!existsSync(join(root, '.env')));

  const ignore = readFileSync(join(root, '.gitignore'), 'utf8');
  assert.match(ignore, /^\.env$/m);
  assert.match(ignore, /^\.env\.\*$/m);
  assert.match(ignore, /^!\.env\.example$/m);

  // .env.local exists with public Supabase config but is gitignored
  const envLocalExists = existsSync(join(root, '.env.local'));
  assert.ok(envLocalExists, '.env.local must exist for Vite to pick up credentials');

  for (const rel of ['src/lib/supabase.js', 'src/modules/spinning-backend.js']) {
    const text = readFileSync(join(root, rel), 'utf8');
    assert.doesNotMatch(text, /service[_-]?role|SECRET_KEY|sk_(live|test)/i);
  }
});

test('migration includes constraints, RLS, RPCs, cleanup and safe search_path', () => {
  const sql = readFileSync(join(root, 'supabase/migrations/202612190001_init_spinning.sql'), 'utf8');
  assert.match(sql, /unique \(session_id, bike_number\)/);
  assert.match(sql, /bike_number between 1 and 9/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /list_spinning_sessions/);
  assert.match(sql, /get_spinning_session_availability/);
  assert.match(sql, /book_spinning_bike/);
  assert.match(sql, /select s\.\* into v_session/);
  assert.match(sql, /for update/);
  assert.match(sql, /cleanup_spinning_reservations/);
  assert.match(sql, /retention_days integer not null default 30/);
  assert.doesNotMatch(sql, /spinningFormUrl|docs\.google\.com\/forms/);
});
