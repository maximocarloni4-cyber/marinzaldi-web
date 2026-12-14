// Plantillas HTML. Mismo marcado que generarán las plantillas PHP de WooCommerce
// (content-product.php, single-product.php). El comportamiento depende solo de clases y data-*.
import { priceValue, formatARS, discountPercent, escapeHtml as e } from '../core/format.js';
import { stockStatus } from '../core/stock.js';
import { bestPlan } from '../core/installments.js';
import { productUrl } from '../core/data.js';
import { icon } from './icons.js';

const IMG_SIZE = 800;

export function productImage(product, { index = 0, eager = false, className = '' } = {}) {
  const img = product.images?.[index];
  const slug = product.categories?.[0]?.slug;
  const src = img?.src ?? `assets/img/placeholders/${slug ?? 'default'}.svg`;
  const alt = img?.alt || product.name;
  return `<img class="${className}" src="${e(src)}" alt="${e(alt)}" width="${IMG_SIZE}" height="${IMG_SIZE}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
}

export function stockBadge(product) {
  const s = stockStatus(product);
  return `<span class="stock stock--${s.key}"><span class="stock__dot" aria-hidden="true"></span>${s.label}</span>`;
}

export function priceBlock(product, plans = [], { size = 'md' } = {}) {
  const price = priceValue(product.prices);
  const onSale = discountPercent(product.prices) !== null;
  const plan = bestPlan(price, plans);
  return `<div class="price price--${size}">
    ${onSale ? `<del class="price__regular tabular" aria-label="Precio anterior">${formatARS(priceValue(product.prices, 'regular_price'))}</del>` : ''}
    <ins class="price__current tabular" aria-label="Precio">${formatARS(price)}</ins>
    ${plan ? `<span class="price__installments">${plan.label}</span>` : ''}
  </div>`;
}

function actionButton(action, product, label, iconName, extra = '') {
  return `<button type="button" class="icon-btn" data-action="${action}" data-product-id="${product.id}" aria-label="${e(label)}" aria-pressed="false" ${extra}>${icon(iconName, { size: 18 })}</button>`;
}

export function productCard(product, { plans = [], eager = false } = {}) {
  const url = productUrl(product);
  const pct = discountPercent(product.prices);
  const brand = product.brands?.[0]?.name ?? '';
  const second = product.images?.length > 1 ? productImage(product, { index: 1, className: 'product-card__img product-card__img--alt' }) : '';
  const inStock = product.is_in_stock;
  return `<article class="product-card product${inStock ? '' : ' product-card--out'}" data-product-id="${product.id}">
  <div class="product-card__media">
    <a href="${url}" class="product-card__image-link" tabindex="-1" aria-hidden="true">
      ${productImage(product, { eager, className: 'product-card__img' })}${second}
    </a>
    ${pct ? `<span class="badge badge--sale onsale">−${pct}%</span>` : ''}
    <div class="product-card__tools">
      ${actionButton('favorite-toggle', product, `Guardar ${product.name} en favoritos`, 'heart')}
      ${actionButton('compare-toggle', product, `Comparar ${product.name}`, 'compare')}
      ${actionButton('quickview', product, `Vista rápida de ${product.name}`, 'eye', 'aria-haspopup="dialog"')}
    </div>
  </div>
  <div class="product-card__body">
    ${brand ? `<p class="product-card__brand">${e(brand)}</p>` : ''}
    <h3 class="product-card__title woocommerce-loop-product__title"><a href="${url}">${e(product.name)}</a></h3>
    ${priceBlock(product, plans)}
    ${stockBadge(product)}
  </div>
  <div class="product-card__footer">
    <button type="button" class="btn btn--secondary btn--block add-to-inquiry" data-action="inquiry-add" data-product-id="${product.id}" aria-pressed="false">
      ${icon('plus', { size: 18 })}<span class="add-to-inquiry__label">${inStock ? 'Sumar a mi consulta' : 'Consultar ingreso'}</span>
    </button>
    <a class="btn btn--secondary btn--block lite-only" href="${url}">Ver producto</a>
  </div>
</article>`;
}

export function specsTable(product) {
  const rows = (product.attributes ?? []).map((a) =>
    `<tr><th scope="row">${e(a.name)}</th><td>${e(a.terms.map((t) => t.name).join(', '))}</td></tr>`).join('');
  return `<table class="specs woocommerce-product-attributes shop_attributes"><tbody>${rows}</tbody></table>`;
}

export function emptyState({ title, text = '', actionHtml = '' }) {
  return `<div class="empty-state" role="status">
  <div class="empty-state__icon" aria-hidden="true">${icon('search', { size: 28 })}</div>
  <h2 class="empty-state__title">${e(title)}</h2>
  ${text ? `<p class="empty-state__text">${e(text)}</p>` : ''}
  ${actionHtml ? `<div class="empty-state__actions">${actionHtml}</div>` : ''}
</div>`;
}

export function skeletonCards(n) {
  const one = `<div class="product-card product-card--skeleton" aria-hidden="true">
  <div class="skeleton product-card__skeleton-media"></div>
  <div class="product-card__body"><div class="skeleton sk-line sk-line--sm"></div><div class="skeleton sk-line"></div><div class="skeleton sk-line sk-line--lg"></div></div>
</div>`;
  return Array.from({ length: n }, () => one).join('');
}
