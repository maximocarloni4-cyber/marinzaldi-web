import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stockStatus } from '../assets/js/core/stock.js';

test('sin stock', () => {
  assert.deepEqual(stockStatus({ is_in_stock: false, low_stock_remaining: null }), { key: 'out', label: 'Sin stock' });
});
test('pocas unidades nunca expone la cantidad', () => {
  const s = stockStatus({ is_in_stock: true, low_stock_remaining: 2 });
  assert.deepEqual(s, { key: 'low', label: 'Pocas unidades' });
});
test('disponible', () => {
  assert.deepEqual(stockStatus({ is_in_stock: true, low_stock_remaining: null }), { key: 'instock', label: 'Disponible' });
});
