import { getProduct, productUrl } from '../core/data.js';
import { priceValue, escapeHtml as e } from '../core/format.js';
import { singleMessage, waLink } from '../core/whatsapp.js';
import { productImage, priceBlock, stockBadge } from './templates.js';
import { icon } from './icons.js';
import { openDialog } from './dialog.js';
import { absoluteUrl } from './drawer.js';

let ctx;
export function initQuickview(context) { ctx = context; }

export function openQuickview(id) {
  const dialog = document.getElementById('quickview');
  const p = getProduct(ctx.products, id);
  if (!dialog || !p) return;
  const url = productUrl(p);
  const msg = singleMessage({ name: p.name, price: priceValue(p.prices), url: absoluteUrl(url) });
  dialog.querySelector('[data-quickview-content]').innerHTML = `
    <div class="quickview__grid">
      <div class="quickview__media">${productImage(p, { eager: true })}</div>
      <div class="quickview__info">
        <p class="quickview__brand">${e(p.brands?.[0]?.name ?? '')}</p>
        <h2 class="quickview__title" id="quickview-title">${e(p.name)}</h2>
        ${stockBadge(p)}
        ${priceBlock(p, ctx.site.plans, { size: 'lg' })}
        <p class="muted">${e(p.short_description)}</p>
        <div class="quickview__actions">
          <a class="btn btn--whatsapp btn--lg" href="${e(waLink(ctx.site.whatsapp, msg))}" target="_blank" rel="noopener">${icon('whatsapp', { size: 20 })} Consultar ya por WhatsApp</a>
          <button type="button" class="btn btn--secondary btn--lg" data-action="inquiry-add" data-product-id="${p.id}" aria-pressed="false">${icon('plus', { size: 18 })}<span class="add-to-inquiry__label">Sumar a mi consulta</span></button>
        </div>
        <a class="quickview__more" href="${url}">Ver ficha completa</a>
      </div>
    </div>`;
  ctx.syncButtons(dialog);
  openDialog(dialog);
}
