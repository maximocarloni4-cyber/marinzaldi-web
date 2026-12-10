import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('las páginas no consultan [data-count] (reservado a los contadores del header y del cajón)', () => {
  for (const f of readdirSync(new URL('assets/js/pages/', root))) {
    assert.ok(!/['"`]\[data-count\]['"`]/.test(read(`assets/js/pages/${f}`)), `${f} usa [data-count]`);
  }
  assert.ok(read('categoria.html').includes('data-results-count'));
  assert.ok(read('nosotros.html').includes('data-countup="2"'));
});
