import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const site = read('site.json');
const categories = read('categories.json');
const products = read('products.json');

const leafIds = new Set(categories.filter((c) => c.parent !== 0 && !categories.some((x) => x.parent === c.id)).map((c) => c.id));
const intString = (s) => typeof s === 'string' && /^\d+$/.test(s);

test('departamentos y categorías del diseño', () => {
  const depts = categories.filter((c) => c.parent === 0).map((c) => c.name);
  assert.deepEqual(depts, ['Electrodomésticos', 'Climatización', 'Tecnología', 'Hogar y bazar', 'Muebles', 'Motos']);
  assert.equal(leafIds.size, 13);
});

test('cada producto tiene la forma de la Store API', () => {
  for (const p of products) {
    for (const k of ['id', 'name', 'slug', 'permalink', 'short_description', 'description', 'prices', 'images', 'categories', 'brands', 'attributes', 'is_in_stock', 'low_stock_remaining', 'extensions']) {
      assert.ok(k in p, `producto ${p.id} sin ${k}`);
    }
    assert.equal(p.permalink, `producto.html?id=${p.id}`);
    assert.equal(p.prices.currency_code, 'ARS');
    assert.equal(p.prices.currency_minor_unit, 2);
    assert.ok(intString(p.prices.price) && intString(p.prices.regular_price), `precios de ${p.id}`);
    if (p.prices.sale_price) {
      assert.ok(intString(p.prices.sale_price));
      assert.ok(Number(p.prices.sale_price) < Number(p.prices.regular_price), `oferta de ${p.id}`);
      assert.equal(p.prices.price, p.prices.sale_price);
    } else {
      assert.equal(p.prices.price, p.prices.regular_price);
    }
    assert.ok(p.attributes.length >= 5, `ficha de ${p.id}`);
    assert.equal(p.extensions.marinzaldi.sample, true);
  }
});

test('ids únicos y cantidad total', () => {
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  assert.ok(products.length >= 24 && products.length <= 32, `total ${products.length}`);
});

test('cada categoría de producto existe y es hoja; cada hoja tiene ≥ 2 productos', () => {
  const count = new Map();
  for (const p of products) {
    assert.equal(p.categories.length, 1);
    const c = p.categories[0];
    assert.ok(leafIds.has(c.id), `categoría ${c.id} de ${p.id}`);
    const cat = categories.find((x) => x.id === c.id);
    assert.equal(c.slug, cat.slug);
    count.set(c.id, (count.get(c.id) ?? 0) + 1);
  }
  for (const id of leafIds) assert.ok((count.get(id) ?? 0) >= 2, `hoja ${id} con ${count.get(id) ?? 0}`);
});

test('variedad de stock y destacados', () => {
  assert.ok(products.filter((p) => p.is_in_stock && p.low_stock_remaining !== null).length >= 2);
  assert.ok(products.filter((p) => !p.is_in_stock).length >= 1);
  assert.ok(products.filter((p) => p.extensions.marinzaldi.featured).length >= 6);
});

test('sitio: WhatsApp, marcas y sucursales', () => {
  assert.equal(site.whatsapp, '5493411234567');
  const brandSlugs = new Set(site.brands.map((b) => b.slug));
  for (const p of products) for (const b of p.brands) assert.ok(brandSlugs.has(b.slug), `marca ${b.slug}`);
  assert.deepEqual(site.branches.map((b) => b.id), ['zavalla', 'perez']);
  assert.ok(site.plans.length >= 3);
});
