// Catálogo y búsqueda. En WordPress: archive-product.php; los filtros pasan a parámetros
// de consulta de WooCommerce y el marcado de tarjetas sale de content-product.php.
import {
  searchProducts, descendantCategoryIds, filterProducts, sortProducts, facets,
  parseCatalogQuery, catalogQueryString,
} from '../core/catalog.js';
import { formatARS, escapeHtml as e } from '../core/format.js';
import { categoryUrl } from '../core/data.js';
import { waLink } from '../core/whatsapp.js';
import { productCard, emptyState, skeletonCards } from '../ui/templates.js';
import { openDialog } from '../ui/dialog.js';
import { reveal } from '../ui/animations.js';
import { icon } from '../ui/icons.js';

let ctx;
let state;
const $ = (s) => document.querySelector(s);
const mobile = matchMedia('(max-width: 900px)');

export function init(context) {
  ctx = context;
  state = parseCatalogQuery(new URLSearchParams(location.search));
  $('[data-results]').innerHTML = skeletonCards(8);

  $('[data-sort]').addEventListener('change', (ev) => update({ sort: ev.target.value }));
  $('[data-open-filters]').addEventListener('click', () => openDialog($('[data-filters]')));
  const syncFilterMode = () => {
    const f = $('[data-filters]');
    if (mobile.matches) { f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.hidden = !f.classList.contains('is-open'); }
    else { f.removeAttribute('role'); f.removeAttribute('aria-modal'); f.hidden = false; f.classList.remove('is-open'); }
  };
  mobile.addEventListener('change', syncFilterMode);
  syncFilterMode();

  $('[data-filters-body]').addEventListener('change', onFilterChange);
  $('[data-filters-body]').addEventListener('submit', onPriceSubmit);
  $('[data-active-chips]').addEventListener('click', onChipClick);
  window.addEventListener('popstate', () => { state = parseCatalogQuery(new URLSearchParams(location.search)); render(); });
  render();
}

function update(patch, { push = false } = {}) {
  state = { ...state, ...patch };
  const url = `${location.pathname}${catalogQueryString(state)}`;
  history[push ? 'pushState' : 'replaceState'](null, '', url);
  render();
}

function currentCategory() {
  return ctx.categories.find((c) => c.slug === state.cat) ?? null;
}

function baseProducts() {
  let list = searchProducts(ctx.products, state.q);
  if (state.cat) list = filterProducts(list, { categoryIds: descendantCategoryIds(ctx.categories, state.cat) });
  return list;
}

function render() {
  const { products, categories, site } = ctx;
  const cat = currentCategory();
  const base = baseProducts();
  const results = sortProducts(filterProducts(base, {
    brands: state.brands, min: state.min, max: state.max,
    inStockOnly: state.inStockOnly, onSaleOnly: state.onSaleOnly,
  }), state.sort);

  // Título, migas y título del documento
  const brandName = state.brands.length === 1 ? facets(products).brands.find((b) => b.slug === state.brands[0])?.name : null;
  const title = state.q ? `Resultados para «${state.q}»`
    : cat ? cat.name
    : state.onSaleOnly ? 'Outlet'
    : brandName ?? 'Todos los productos';
  $('[data-title]').textContent = title;
  document.title = `${title} | Marinzaldi`;
  const crumbs = [`<li><a href="index.html">Inicio</a></li>`];
  if (cat) {
    const parent = categories.find((c) => c.id === cat.parent);
    if (parent) crumbs.push(`<li><a href="${categoryUrl(parent.slug)}">${e(parent.name)}</a></li>`);
    crumbs.push(`<li><span aria-current="page">${e(cat.name)}</span></li>`);
  } else crumbs.push(`<li><span aria-current="page">${e(title)}</span></li>`);
  $('[data-crumbs]').innerHTML = crumbs.join('');
  $('[data-results-count]').textContent = `${results.length} ${results.length === 1 ? 'producto' : 'productos'}`;
  $('[data-sort]').value = state.sort;
  $('[data-results-button]').textContent = `Ver ${results.length} ${results.length === 1 ? 'producto' : 'productos'}`;

  renderFilters(base, cat);
  renderChips(cat);

  const grid = $('[data-results]');
  if (!results.length) {
    const depts = categories.filter((c) => c.parent === 0);
    grid.innerHTML = emptyState({
      title: state.q ? `No encontramos productos para «${state.q}»` : 'No hay productos con estos filtros',
      text: 'Probá con otra palabra, quitá algún filtro o escribinos: si no lo tenemos en la web, te lo conseguimos.',
      actionHtml: `${hasFilters() ? '<button type="button" class="btn btn--secondary" data-clear-filters>Quitar filtros</button>' : ''}
        <a class="btn btn--whatsapp" href="${e(waLink(site.whatsapp, `Hola Marinzaldi! Estoy buscando: ${state.q || title}`))}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} Consultar por WhatsApp</a>
        <div class="empty-state__links">${depts.map((d) => `<a class="chip" href="${categoryUrl(d.slug)}">${e(d.name)}</a>`).join('')}</div>`,
    });
    grid.classList.add('product-grid--empty');
    grid.querySelector('[data-clear-filters]')?.addEventListener('click', clearFilters);
  } else {
    grid.classList.remove('product-grid--empty');
    grid.innerHTML = results.map((p, i) => productCard(p, { plans: site.plans, eager: i < 4 })).join('');
    ctx.syncButtons(grid);
    reveal(grid.querySelectorAll('.product-card'), { stagger: 0.04, y: 12 });
  }
}

function hasFilters() {
  return state.brands.length || state.min !== null || state.max !== null || state.inStockOnly || state.onSaleOnly;
}
function clearFilters() {
  update({ brands: [], min: null, max: null, inStockOnly: false, onSaleOnly: false });
}

function renderFilters(base, cat) {
  const { categories } = ctx;
  const f = facets(base);
  // Categorías: hijas del departamento actual, hermanas de la hoja actual o departamentos.
  let catLinks;
  if (!cat) catLinks = categories.filter((c) => c.parent === 0);
  else if (cat.parent === 0) catLinks = categories.filter((c) => c.parent === cat.id);
  else catLinks = categories.filter((c) => c.parent === cat.parent);
  const parent = cat && cat.parent !== 0 ? categories.find((c) => c.id === cat.parent) : null;
  const countIn = (slug) => filterProducts(searchProducts(ctx.products, state.q), { categoryIds: descendantCategoryIds(categories, slug) }).length;
  const keep = (slug) => catalogQueryString({ ...state, cat: slug, brands: [], min: null, max: null });

  const brandOptions = f.brands.length ? f.brands : [];
  const priceMin = Math.floor(f.price.min);
  const priceMax = Math.ceil(f.price.max);

  // Se re-renderiza el panel: guardar foco, grupos cerrados y precio tipeado para restaurarlos.
  const body = $('[data-filters-body]');
  const active = body.contains(document.activeElement) ? document.activeElement : null;
  const focusKey = active ? { name: active.name, value: active.value, tag: active.tagName, text: active.textContent.trim() } : null;
  const closed = [...body.querySelectorAll('details:not([open]) > summary')].map((x) => x.textContent.trim());
  const typed = Object.fromEntries([...body.querySelectorAll('[data-price-form] input')].map((i) => [i.name, i.value]));
  body.innerHTML = `
    <details class="filter-group" open>
      <summary>Categorías</summary>
      <ul class="filter-links" role="list">
        ${parent ? `<li><a href="categoria.html${keep(parent.slug)}">${icon('chevronLeft', { size: 16 })} ${e(parent.name)}</a></li>` : ''}
        ${cat && cat.parent === 0 ? `<li><a href="categoria.html${catalogQueryString({ ...state, cat: '' })}">${icon('chevronLeft', { size: 16 })} Todos los productos</a></li>` : ''}
        ${catLinks.map((c) => `<li><a href="categoria.html${keep(c.slug)}" ${c.slug === state.cat ? 'aria-current="page"' : ''}>${e(c.name)} <span class="filter-count">${countIn(c.slug)}</span></a></li>`).join('')}
      </ul>
    </details>
    ${brandOptions.length ? `<details class="filter-group" open>
      <summary>Marca</summary>
      <ul class="filter-checks" role="list">
        ${brandOptions.map((b) => `<li><label class="check"><input type="checkbox" name="brand" value="${e(b.slug)}" ${state.brands.includes(b.slug) ? 'checked' : ''}><span>${e(b.name)}</span><span class="filter-count">${b.count}</span></label></li>`).join('')}
      </ul>
    </details>` : ''}
    <details class="filter-group" open>
      <summary>Precio</summary>
      <form class="price-filter" data-price-form novalidate>
        <div class="price-filter__row">
          <label><span class="visually-hidden">Precio mínimo</span><input class="input" type="number" inputmode="numeric" name="min" min="0" step="1000" placeholder="${base.length ? `Mín. ${formatARS(priceMin)}` : 'Mínimo'}" value="${state.min ?? ''}"></label>
          <span aria-hidden="true">a</span>
          <label><span class="visually-hidden">Precio máximo</span><input class="input" type="number" inputmode="numeric" name="max" min="0" step="1000" placeholder="${base.length ? `Máx. ${formatARS(priceMax)}` : 'Máximo'}" value="${state.max ?? ''}"></label>
        </div>
        <button type="submit" class="btn btn--secondary btn--block">Aplicar precio</button>
      </form>
    </details>
    <details class="filter-group" open>
      <summary>Disponibilidad</summary>
      <ul class="filter-checks" role="list">
        <li><label class="check"><input type="checkbox" name="stock" ${state.inStockOnly ? 'checked' : ''}><span>Solo con stock</span></label></li>
        <li><label class="check"><input type="checkbox" name="oferta" ${state.onSaleOnly ? 'checked' : ''}><span>Solo outlet</span></label></li>
      </ul>
    </details>`;

  body.querySelectorAll('details > summary').forEach((sum) => { if (closed.includes(sum.textContent.trim())) sum.parentElement.open = false; });
  if (focusKey?.tag === 'INPUT' && focusKey.name !== 'min' && focusKey.name !== 'max') {
    [...body.querySelectorAll(`input[name="${focusKey.name}"]`)].find((i) => i.value === focusKey.value)?.focus();
  } else if (focusKey) {
    [...body.querySelectorAll(focusKey.tag)].find((x) => x.textContent.trim() === focusKey.text)?.focus();
  }
  if (!active || !('min' in typed) || state.min !== null || state.max !== null) return finishBadge();
  const form = body.querySelector('[data-price-form]');
  if (form) { form.min.value = typed.min ?? ''; form.max.value = typed.max ?? ''; }
  finishBadge();
}

function finishBadge() {
  const n = state.brands.length + (state.min !== null || state.max !== null ? 1 : 0) + (state.inStockOnly ? 1 : 0) + (state.onSaleOnly ? 1 : 0);
  const badge = $('[data-active-count]');
  badge.hidden = n === 0;
  badge.textContent = String(n);
}

function onFilterChange(ev) {
  const t = ev.target;
  if (t.name === 'brand') {
    const brands = [...document.querySelectorAll('[data-filters-body] input[name="brand"]:checked')].map((i) => i.value);
    update({ brands });
  } else if (t.name === 'stock') update({ inStockOnly: t.checked });
  else if (t.name === 'oferta') update({ onSaleOnly: t.checked });
}

function onPriceSubmit(ev) {
  if (!ev.target.matches('[data-price-form]')) return;
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const toNum = (v) => (v === '' || v === null ? null : Math.max(0, Number(v)));
  let min = toNum(fd.get('min'));
  let max = toNum(fd.get('max'));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  update({ min, max });
}

function renderChips(cat) {
  const chips = [];
  const brandsAll = facets(ctx.products).brands;
  state.brands.forEach((slug) => chips.push({ key: `brand:${slug}`, label: brandsAll.find((b) => b.slug === slug)?.name ?? slug }));
  if (state.min !== null || state.max !== null) {
    chips.push({ key: 'price', label: `${state.min !== null ? formatARS(state.min) : 'Hasta'}${state.min !== null && state.max !== null ? ' a ' : ' '}${state.max !== null ? formatARS(state.max) : 'o más'}` });
  }
  if (state.inStockOnly) chips.push({ key: 'stock', label: 'Con stock' });
  if (state.onSaleOnly) chips.push({ key: 'oferta', label: 'Outlet' });
  if (state.q && cat) chips.push({ key: 'q', label: `«${state.q}»` });
  $('[data-active-chips]').innerHTML = chips.length
    ? chips.map((c) => `<button type="button" class="chip chip--removable" data-chip="${e(c.key)}" aria-label="Quitar filtro ${e(c.label)}">${e(c.label)} ${icon('x', { size: 14 })}</button>`).join('')
      + (chips.length > 1 ? '<button type="button" class="chip-clear" data-chip="all">Limpiar todo</button>' : '')
    : '';
}

function onChipClick(ev) {
  const btn = ev.target.closest('[data-chip]');
  if (!btn) return;
  const key = btn.dataset.chip;
  if (key === 'all') return clearFilters();
  if (key.startsWith('brand:')) return update({ brands: state.brands.filter((b) => b !== key.slice(6)) });
  if (key === 'price') return update({ min: null, max: null });
  if (key === 'stock') return update({ inStockOnly: false });
  if (key === 'oferta') return update({ onSaleOnly: false });
  if (key === 'q') return update({ q: '' });
}
