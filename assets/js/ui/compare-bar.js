import { resolveItems } from '../core/store.js';
import { escapeHtml as e } from '../core/format.js';
import { productImage } from './templates.js';
import { icon } from './icons.js';

export function initCompareBar({ stores, products }) {
  const bar = document.querySelector('[data-compare-bar]');
  if (!bar) return;
  const onComparePage = document.body.dataset.page === 'compare';
  const render = (ids) => {
    const items = resolveItems(ids, products);
    const visible = items.length > 0 && !onComparePage;
    bar.querySelector('[data-compare-items]').innerHTML = items.map((p) => `
      <li>${productImage(p)}<button type="button" data-action="compare-toggle" data-product-id="${p.id}" aria-label="Quitar ${e(p.name)} del comparador">${icon('x', { size: 14 })}</button></li>`).join('');
    if (visible) bar.hidden = false;
    requestAnimationFrame(() => bar.classList.toggle('is-visible', visible));
    document.documentElement.style.setProperty('--compare-offset', visible ? `${bar.offsetHeight || 78}px` : '0px');
    if (!visible) setTimeout(() => { if (!bar.classList.contains('is-visible')) bar.hidden = true; }, 300);
  };
  stores.compare.subscribe(render);
  render(stores.compare.get());
}
