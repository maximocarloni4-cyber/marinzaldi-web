import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priceValue, formatARS, discountPercent, escapeHtml } from '../assets/js/core/format.js';

test('formatARS usa $ con espacio y puntos de miles, sin decimales', () => {
  assert.equal(formatARS(1104999), '$\u00a01.104.999');
  assert.equal(formatARS(0), '$\u00a00');
  assert.equal(formatARS(999), '$\u00a0999');
  assert.equal(formatARS(5000), '$\u00a05.000');
});

test('priceValue convierte unidades menores', () => {
  assert.equal(priceValue({ price: '110499900', currency_minor_unit: 2 }), 1104999);
  assert.equal(priceValue({ regular_price: '129999900', currency_minor_unit: 2 }, 'regular_price'), 1299999);
});

test('discountPercent redondea y devuelve null sin oferta', () => {
  const p = { regular_price: '129999900', sale_price: '110499900', currency_minor_unit: 2 };
  assert.equal(discountPercent(p), 15);
  assert.equal(discountPercent({ regular_price: '100', sale_price: '', currency_minor_unit: 2 }), null);
  assert.equal(discountPercent({ regular_price: '100', sale_price: '100', currency_minor_unit: 2 }), null);
});

test('escapeHtml escapa caracteres especiales', () => {
  assert.equal(escapeHtml('<a "x">&'), '&lt;a &quot;x&quot;&gt;&amp;');
  assert.equal(escapeHtml("it's"), 'it&#39;s');
});
