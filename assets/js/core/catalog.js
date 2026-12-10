// Búsqueda, filtros, orden y facetas del catálogo. Sin DOM.
import { priceValue, formatARS } from './format.js';
import { stockStatus } from './stock.js';
import { bestPlan } from './installments.js';

export function normalize(str) {
  return String(str ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}

function haystack(p) {
  return normalize([
    p.name,
    ...(p.brands ?? []).map((b) => b.name),
    ...(p.categories ?? []).map((c) => c.name),
    p.short_description,
  ].join(' '));
}

export function searchProducts(products, q) {
  const tokens = normalize(q).split(' ').filter(Boolean);
  if (!tokens.length) return [...products];
  return products.filter((p) => {
    const h = haystack(p);
    return tokens.every((t) => h.includes(t));
  });
}

export function descendantCategoryIds(categories, slug) {
  const root = categories.find((c) => c.slug === slug);
  if (!root) return [];
  const ids = [root.id];
  for (let i = 0; i < ids.length; i++) {
    for (const c of categories) if (c.parent === ids[i]) ids.push(c.id);
  }
  return ids;
}

export function filterProducts(products, { categoryIds, brands, min, max, inStockOnly, onSaleOnly } = {}) {
  return products.filter((p) => {
    if (categoryIds?.length && !(p.categories ?? []).some((c) => categoryIds.includes(c.id))) return false;
    if (brands?.length && !(p.brands ?? []).some((b) => brands.includes(b.slug))) return false;
    const price = priceValue(p.prices);
    if (min !== undefined && min !== null && price < min) return false;
    if (max !== undefined && max !== null && price > max) return false;
    if (inStockOnly && !p.is_in_stock) return false;
    if (onSaleOnly && !(p.prices?.sale_price && Number(p.prices.sale_price) < Number(p.prices.regular_price))) return false;
    return true;
  });
}

export function sortProducts(products, key = 'relevance') {
  const list = [...products];
  const price = (p) => priceValue(p.prices);
  switch (key) {
    case 'price-asc': return list.sort((a, b) => price(a) - price(b));
    case 'price-desc': return list.sort((a, b) => price(b) - price(a));
    case 'name': return list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    default: return list.sort((a, b) => Number(!a.is_in_stock) - Number(!b.is_in_stock));
  }
}

export function facets(products) {
  const map = new Map();
  let min = Infinity;
  let max = -Infinity;
  for (const p of products) {
    for (const b of p.brands ?? []) {
      const entry = map.get(b.slug) ?? { slug: b.slug, name: b.name, count: 0 };
      entry.count++;
      map.set(b.slug, entry);
    }
    const v = priceValue(p.prices);
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  const brands = [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
  return { brands, price: products.length ? { min, max } : { min: 0, max: 0 } };
}

const SORTS = ['relevance', 'price-asc', 'price-desc', 'name'];
const num = (v) => (v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** Estado del catálogo desde la URL (?cat, q, marca, min, max, stock, oferta, orden). */
export function parseCatalogQuery(params) {
  const sort = params.get('orden');
  return {
    cat: params.get('cat') ?? '',
    q: params.get('q') ?? '',
    brands: (params.get('marca') ?? '').split(',').map((b) => b.trim()).filter(Boolean),
    min: num(params.get('min')),
    max: num(params.get('max')),
    inStockOnly: params.get('stock') === '1',
    onSaleOnly: params.get('oferta') === '1',
    sort: SORTS.includes(sort) ? sort : 'relevance',
  };
}

/** Querystring mínima para un estado (omite valores por defecto). */
export function catalogQueryString(state) {
  const p = new URLSearchParams();
  if (state.cat) p.set('cat', state.cat);
  if (state.q) p.set('q', state.q);
  if (state.brands?.length) p.set('marca', state.brands.join(','));
  if (state.min !== null && state.min !== undefined) p.set('min', String(state.min));
  if (state.max !== null && state.max !== undefined) p.set('max', String(state.max));
  if (state.inStockOnly) p.set('stock', '1');
  if (state.onSaleOnly) p.set('oferta', '1');
  if (state.sort && state.sort !== 'relevance') p.set('orden', state.sort);
  const qs = p.toString();
  return qs ? `?${qs.replace(/%2C/g, ',')}` : '';
}

/** Productos relacionados: misma categoría primero, luego mismo departamento; con stock primero. */
export function findRelated(product, products, n = 4, categories = []) {
  const catId = product.categories?.[0]?.id;
  const parentId = categories.find((c) => c.id === catId)?.parent;
  const deptIds = parentId ? categories.filter((c) => c.parent === parentId).map((c) => c.id) : [];
  const others = products.filter((p) => p.id !== product.id);
  const byStock = (list) => [...list].sort((a, b) => Number(!a.is_in_stock) - Number(!b.is_in_stock));
  const same = byStock(others.filter((p) => p.categories?.some((c) => c.id === catId)));
  const dept = byStock(others.filter((p) => !same.includes(p) && p.categories?.some((c) => deptIds.includes(c.id))));
  return [...same, ...dept].slice(0, n);
}

/** Tabla de comparación: filas fijas + unión de atributos; "—" si falta; differs si no son todos iguales. */
export function compareMatrix(products, plans = []) {
  const row = (name, values) => ({ name, values, differs: new Set(values).size > 1 });
  const rows = [
    row('Precio', products.map((p) => formatARS(priceValue(p.prices)))),
    row('Cuotas', products.map((p) => bestPlan(priceValue(p.prices), plans)?.label ?? '—')),
    row('Stock', products.map((p) => stockStatus(p).label)),
    row('Marca', products.map((p) => p.brands?.[0]?.name ?? '—')),
  ];
  const names = [];
  products.forEach((p) => p.attributes?.forEach((a) => { if (!names.includes(a.name)) names.push(a.name); }));
  for (const name of names) {
    rows.push(row(name, products.map((p) => {
      const attr = p.attributes?.find((a) => a.name === name);
      return attr ? attr.terms.map((t) => t.name).join(', ') : '—';
    })));
  }
  return { rows };
}
