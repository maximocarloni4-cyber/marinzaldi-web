// Búsqueda, filtros, orden y facetas del catálogo. Sin DOM.
import { priceValue } from './format.js';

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

export function filterProducts(products, { categoryIds, brands, min, max, inStockOnly } = {}) {
  return products.filter((p) => {
    if (categoryIds?.length && !(p.categories ?? []).some((c) => categoryIds.includes(c.id))) return false;
    if (brands?.length && !(p.brands ?? []).some((b) => brands.includes(b.slug))) return false;
    const price = priceValue(p.prices);
    if (min !== undefined && min !== null && price < min) return false;
    if (max !== undefined && max !== null && price > max) return false;
    if (inStockOnly && !p.is_in_stock) return false;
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
