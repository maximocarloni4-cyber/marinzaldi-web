import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productCard, productImage, stockBadge, priceBlock, specsTable, emptyState, skeletonCards } from '../assets/js/ui/templates.js';

const plans = [{ count: 3, interestFree: true, cards: [] }, { count: 12, interestFree: true, minAmount: 100000, cards: [] }];
const base = {
  id: 101, name: 'Heladera No Frost 382 L', slug: 'heladera', short_description: 'Corta',
  prices: { price: '110499900', regular_price: '129999900', sale_price: '110499900', currency_code: 'ARS', currency_minor_unit: 2 },
  images: [], categories: [{ id: 11, name: 'Heladeras y freezers', slug: 'heladeras-y-freezers' }],
  brands: [{ id: 1, name: 'Samsung', slug: 'samsung' }],
  attributes: [{ name: 'Capacidad', terms: [{ name: '382 L' }] }, { name: 'Color', terms: [{ name: 'Inox' }] }],
  is_in_stock: true, low_stock_remaining: 2, extensions: { marinzaldi: { sample: true } },
};
const p = (over = {}) => ({ ...base, ...over });

test('productCard: raíz, link y acciones', () => {
  const html = productCard(p(), { plans });
  assert.match(html, /<article class="product-card[^"]*" data-product-id="101"/);
  assert.ok(html.includes('href="producto.html?id=101"'));
  for (const a of ['favorite-toggle', 'compare-toggle', 'quickview', 'inquiry-add']) {
    assert.ok(html.includes(`data-action="${a}"`), a);
  }
});

test('productCard: descuento, stock bajo y cuotas', () => {
  const html = productCard(p(), { plans });
  assert.ok(html.includes('−15%'));
  assert.ok(html.includes('Pocas unidades'));
  assert.ok(html.includes('12 cuotas sin interés'));
  assert.ok(html.includes('$\u00a01.104.999'));
  assert.ok(html.includes('$\u00a01.299.999'));
});

test('productCard escapa el nombre', () => {
  const html = productCard(p({ name: '<script>x</script>' }), { plans });
  assert.ok(!html.includes('<script>x'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('sin imágenes usa el placeholder de su categoría', () => {
  assert.ok(productImage(p()).includes('assets/img/placeholders/heladeras-y-freezers.svg'));
  assert.ok(productImage(p({ categories: [] })).includes('assets/img/placeholders/default.svg'));
  assert.ok(productImage(p({ images: [{ src: 'foto.jpg', alt: 'x' }] })).includes('src="foto.jpg"'));
});

test('imagen con dimensiones y lazy por defecto', () => {
  const img = productImage(p());
  assert.match(img, /width="\d+"/);
  assert.match(img, /height="\d+"/);
  assert.ok(img.includes('loading="lazy"'));
  assert.ok(productImage(p(), { eager: true }).includes('loading="eager"'));
});

test('sin stock: "Consultar ingreso"', () => {
  const html = productCard(p({ is_in_stock: false }), { plans });
  assert.ok(html.includes('Consultar ingreso'));
  assert.ok(html.includes('Sin stock'));
});

test('stockBadge y priceBlock', () => {
  assert.ok(stockBadge(p({ low_stock_remaining: null })).includes('stock--instock'));
  const pb = priceBlock(p({ prices: { ...base.prices, sale_price: '', price: '129999900' } }), plans);
  assert.ok(!pb.includes('<del'));
});

test('specsTable: una fila por atributo', () => {
  const html = specsTable(p());
  assert.equal((html.match(/<tr/g) ?? []).length, 2);
  assert.ok(html.includes('382 L'));
});

test('emptyState y skeletonCards', () => {
  assert.ok(emptyState({ title: 'Nada', text: 'Probá otra cosa' }).includes('Nada'));
  assert.equal((skeletonCards(3).match(/product-card--skeleton/g) ?? []).length, 3);
});
