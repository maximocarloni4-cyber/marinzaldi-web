import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, searchProducts, descendantCategoryIds, filterProducts, sortProducts, facets } from '../assets/js/core/catalog.js';

const cats = [
  { id: 1, slug: 'electrodomesticos', name: 'Electrodomésticos', parent: 0 },
  { id: 11, slug: 'heladeras-y-freezers', name: 'Heladeras y freezers', parent: 1 },
  { id: 12, slug: 'lavarropas-y-secarropas', name: 'Lavarropas y secarropas', parent: 1 },
  { id: 2, slug: 'tecnologia', name: 'Tecnología', parent: 0 },
  { id: 21, slug: 'smart-tv', name: 'Smart TV', parent: 2 },
];
const P = (id, name, brand, catId, price, inStock = true) => ({
  id, name, short_description: '',
  brands: [{ name: brand, slug: normalize(brand) }],
  categories: [cats.find((c) => c.id === catId)],
  prices: { price: String(price * 100), regular_price: String(price * 100), sale_price: '', currency_minor_unit: 2 },
  is_in_stock: inStock, low_stock_remaining: null,
});
const products = [
  P(1, 'Lavarropas Automático Drean Next 8 kg', 'Drean', 12, 700000),
  P(2, 'Heladera No Frost Samsung 382 L', 'Samsung', 11, 1100000, false),
  P(3, 'Smart TV Samsung 55" 4K', 'Samsung', 21, 900000),
];

test('normalize quita tildes y mayúsculas', () => {
  assert.equal(normalize('  AUTOMÁTICO   Drean '), 'automatico drean');
});

test('searchProducts es insensible a tildes/mayúsculas y exige todos los tokens', () => {
  assert.deepEqual(searchProducts(products, 'AUTOMATICO drean').map((p) => p.id), [1]);
  assert.deepEqual(searchProducts(products, 'lavarropas').map((p) => p.id), [1]);
  assert.deepEqual(searchProducts(products, 'heladera drean'), []);
  assert.equal(searchProducts(products, '').length, 3);
});

test('searchProducts busca también en marca y categoría', () => {
  assert.deepEqual(searchProducts(products, 'samsung tv').map((p) => p.id), [3]);
});

test('descendantCategoryIds incluye el propio y sus hijas', () => {
  assert.deepEqual(descendantCategoryIds(cats, 'electrodomesticos').sort(), [1, 11, 12]);
  assert.deepEqual(descendantCategoryIds(cats, 'smart-tv'), [21]);
  assert.deepEqual(descendantCategoryIds(cats, 'no-existe'), []);
});

test('filterProducts por categorías, marca, precio y stock', () => {
  assert.deepEqual(filterProducts(products, { categoryIds: [1, 11, 12] }).map((p) => p.id), [1, 2]);
  assert.deepEqual(filterProducts(products, { brands: ['samsung'] }).map((p) => p.id), [2, 3]);
  assert.deepEqual(filterProducts(products, { min: 700000, max: 900000 }).map((p) => p.id), [1, 3]);
  assert.deepEqual(filterProducts(products, { inStockOnly: true }).map((p) => p.id), [1, 3]);
});

test('sortProducts no muta y ordena', () => {
  const copy = [...products];
  assert.deepEqual(sortProducts(products, 'price-asc').map((p) => p.id), [1, 3, 2]);
  assert.deepEqual(sortProducts(products, 'price-desc').map((p) => p.id), [2, 3, 1]);
  assert.deepEqual(sortProducts(products, 'name').map((p) => p.id), [2, 1, 3]);
  assert.deepEqual(products, copy);
});

test('sortProducts relevance deja sin stock al final', () => {
  assert.deepEqual(sortProducts(products, 'relevance').map((p) => p.id), [1, 3, 2]);
});

test('facets cuenta marcas y rango de precio', () => {
  const f = facets(products);
  assert.deepEqual(f.brands, [{ slug: 'samsung', name: 'Samsung', count: 2 }, { slug: 'drean', name: 'Drean', count: 1 }]);
  assert.deepEqual(f.price, { min: 700000, max: 1100000 });
});

import { parseCatalogQuery, catalogQueryString } from '../assets/js/core/catalog.js';

test('filterProducts onSaleOnly deja solo ofertas', () => {
  const sale = { ...products[0], id: 9, prices: { ...products[0].prices, sale_price: '100', price: '100' } };
  assert.deepEqual(filterProducts([...products, sale], { onSaleOnly: true }).map((p) => p.id), [9]);
});

test('parseCatalogQuery lee todos los parámetros', () => {
  const s = parseCatalogQuery(new URLSearchParams('cat=smart-tv&q=55&marca=samsung,lg&min=100&max=900&stock=1&oferta=1&orden=price-asc'));
  assert.deepEqual(s, { cat: 'smart-tv', q: '55', brands: ['samsung', 'lg'], min: 100, max: 900, inStockOnly: true, onSaleOnly: true, sort: 'price-asc' });
});

test('parseCatalogQuery con valores inválidos usa defaults', () => {
  const s = parseCatalogQuery(new URLSearchParams('min=abc&orden=raro&marca='));
  assert.deepEqual(s, { cat: '', q: '', brands: [], min: null, max: null, inStockOnly: false, onSaleOnly: false, sort: 'relevance' });
});

test('catalogQueryString omite defaults y es simétrica', () => {
  assert.equal(catalogQueryString({ cat: '', q: '', brands: [], min: null, max: null, inStockOnly: false, onSaleOnly: false, sort: 'relevance' }), '');
  const qs = catalogQueryString({ cat: 'tv', q: 'smart 55', brands: ['lg'], min: 10, max: null, inStockOnly: true, onSaleOnly: false, sort: 'name' });
  assert.equal(qs, '?cat=tv&q=smart+55&marca=lg&min=10&stock=1&orden=name');
  assert.deepEqual(parseCatalogQuery(new URLSearchParams(qs)).brands, ['lg']);
});

import { findRelated } from '../assets/js/core/catalog.js';

test('findRelated excluye el propio, prioriza misma categoría y respeta n', () => {
  const extra = [
    P(4, 'Heladera Gafa 300 L', 'Gafa', 11, 800000),
    P(5, 'Lavarropas Gafa 7 kg', 'Gafa', 12, 500000),
    P(6, 'Heladera Patrick 250 L', 'Patrick', 11, 600000, false),
  ];
  const all = [...products, ...extra];
  const rel = findRelated(all.find((p) => p.id === 2), all, 3, cats);
  assert.ok(!rel.some((p) => p.id === 2));
  assert.deepEqual(rel.slice(0, 2).map((p) => p.id), [4, 6]);
  assert.equal(rel.length, 3);
  assert.ok([1, 5].includes(rel[2].id));
  assert.equal(findRelated(all[0], all, 1, cats).length, 1);
});

import { compareMatrix } from '../assets/js/core/catalog.js';

test('compareMatrix: filas fijas, unión de atributos, "—" y diferencias', () => {
  const a = { ...products[1], attributes: [{ name: 'Capacidad', terms: [{ name: '382 L' }] }, { name: 'Color', terms: [{ name: 'Inox' }] }] };
  const b = { ...products[0], attributes: [{ name: 'Color', terms: [{ name: 'Inox' }] }, { name: 'Carga', terms: [{ name: '8 kg' }] }] };
  const { rows } = compareMatrix([a, b], [{ count: 3, interestFree: true, cards: [] }]);
  assert.deepEqual(rows.map((r) => r.name), ['Precio', 'Cuotas', 'Stock', 'Marca', 'Capacidad', 'Color', 'Carga']);
  const cap = rows.find((r) => r.name === 'Capacidad');
  assert.deepEqual(cap.values, ['382 L', '—']);
  assert.equal(cap.differs, true);
  const color = rows.find((r) => r.name === 'Color');
  assert.equal(color.differs, false);
  assert.deepEqual(rows[0].values, ['$\u00a01.100.000', '$\u00a0700.000']);
  assert.deepEqual(rows[2].values, ['Sin stock', 'Disponible']);
});
