import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syncPartial } from '../tools/sync-partials.mjs';

const H = (inner) => `a<!-- @partial:header -->${inner}<!-- /@partial:header -->b`;

test('reemplaza el contenido entre marcadores conservándolos', () => {
  assert.equal(syncPartial(H('OLD'), 'header', 'NEW'), H('\nNEW\n'));
});

test('es idempotente', () => {
  const once = syncPartial(H('OLD'), 'header', 'NEW');
  assert.equal(syncPartial(once, 'header', 'NEW'), once);
});

test('sin marcadores devuelve la entrada igual', () => {
  assert.equal(syncPartial('<p>hola</p>', 'header', 'NEW'), '<p>hola</p>');
});

test('solo cambia el partial pedido', () => {
  const html = H('X') + '<!-- @partial:footer -->F<!-- /@partial:footer -->';
  const out = syncPartial(html, 'footer', 'NF');
  assert.ok(out.includes(H('X')));
  assert.ok(out.includes('<!-- @partial:footer -->\nNF\n<!-- /@partial:footer -->'));
});
