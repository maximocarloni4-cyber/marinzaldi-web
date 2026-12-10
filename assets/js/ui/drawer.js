// Panel lateral con pestañas Consulta / Favoritos.
import { resolveItems } from '../core/store.js';
import { priceValue, formatARS, escapeHtml as e } from '../core/format.js';
import { productUrl } from '../core/data.js';
import { inquiryMessage, waLink } from '../core/whatsapp.js';
import { productImage, stockBadge } from './templates.js';
import { icon } from './icons.js';
import { openDialog, isDialogOpen } from './dialog.js';

let ctx;
let tab = 'inquiry';
const el = () => document.getElementById('drawer');

export function absoluteUrl(path) { return new URL(path, location.href).href; }

export function initDrawer(context) {
  ctx = context;
  const drawer = el();
  if (!drawer) return;
  drawer.querySelectorAll('[data-drawer-tab]').forEach((btn) => {
    btn.addEventListener('click', () => { tab = btn.dataset.drawerTab; render(); });
  });
  drawer.addEventListener('keydown', (ev) => {
    if (!ev.target.matches('[role="tab"]') || !['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
    tab = tab === 'inquiry' ? 'favorites' : 'inquiry';
    render();
    drawer.querySelector(`[data-drawer-tab="${tab}"]`).focus();
  });
  ctx.stores.inquiry.subscribe(() => isDialogOpen(drawer) && render());
  ctx.stores.favorites.subscribe(() => isDialogOpen(drawer) && render());
}

export function openDrawer(which = 'inquiry') {
  tab = which;
  render();
  openDialog(el());
}

function render() {
  const drawer = el();
  const { stores, products, site } = ctx;
  const items = resolveItems(stores[tab].get(), products);
  drawer.querySelector('#drawer-title').textContent = tab === 'inquiry' ? 'Mi consulta' : 'Mis favoritos';
  drawer.querySelectorAll('[data-drawer-tab]').forEach((b) => {
    const on = b.dataset.drawerTab === tab;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  drawer.querySelector('#drawer-panel').setAttribute('aria-labelledby', `tab-${tab}`);
  const body = drawer.querySelector('.drawer__body');
  const foot = drawer.querySelector('[data-drawer-foot]');

  if (!items.length) {
    body.innerHTML = tab === 'inquiry'
      ? empty('list', 'Tu consulta está vacía', 'Sumá productos con "Sumar a mi consulta" y envialos juntos por WhatsApp.')
      : empty('heart', 'Todavía no guardaste favoritos', 'Tocá el corazón de cualquier producto para guardarlo acá.');
    foot.innerHTML = `<a class="btn btn--primary btn--block" href="categoria.html">Ver productos</a>`;
    return;
  }

  body.innerHTML = `<ul role="list">${items.map((p) => lineItem(p, tab)).join('')}</ul>`;
  if (tab === 'inquiry') {
    const lines = items.map((p) => ({ name: p.name, price: priceValue(p.prices), url: absoluteUrl(productUrl(p)) }));
    const total = lines.reduce((s, l) => s + l.price, 0);
    foot.innerHTML = `
      <div class="drawer__total"><span>${items.length} ${items.length === 1 ? 'producto' : 'productos'}</span><strong class="tabular">${formatARS(total)}</strong></div>
      <a class="btn btn--whatsapp btn--lg btn--block" href="${e(waLink(site.whatsapp, inquiryMessage(lines)))}" target="_blank" rel="noopener" data-inquiry-send>
        ${icon('whatsapp', { size: 20 })} Enviar consulta por WhatsApp
      </a>
      <p class="drawer__hint">Te respondemos con disponibilidad y formas de pago. Retiro en Zavalla o Pérez.</p>
      <button type="button" class="btn btn--ghost btn--block" data-action="inquiry-clear">Vaciar consulta</button>`;
  } else {
    foot.innerHTML = `<button type="button" class="btn btn--secondary btn--block" data-action="favorites-to-inquiry">${icon('plus', { size: 18 })} Sumar todos a mi consulta</button>`;
  }
}

function empty(iconName, title, text) {
  return `<div class="drawer-empty"><span class="drawer-empty__icon">${icon(iconName, { size: 28 })}</span><strong>${title}</strong><p>${text}</p></div>`;
}

function lineItem(p, list) {
  const removeAction = list === 'inquiry' ? 'inquiry-remove' : 'favorite-toggle';
  const extra = list === 'favorites'
    ? `<button type="button" class="icon-btn" data-action="inquiry-add" data-product-id="${p.id}" aria-label="Sumar ${e(p.name)} a mi consulta" aria-pressed="false">${icon('plus', { size: 18 })}</button>`
    : '';
  return `<li class="line-item" data-line="${p.id}">
    <a href="${productUrl(p)}" tabindex="-1" aria-hidden="true">${productImage(p)}</a>
    <div>
      <a class="line-item__name" href="${productUrl(p)}">${e(p.name)}</a>
      <div class="line-item__meta"><span class="line-item__price">${formatARS(priceValue(p.prices))}</span>${stockBadge(p)}</div>
    </div>
    <div class="line-item__actions">
      ${extra}
      <button type="button" class="icon-btn" data-action="${removeAction}" data-product-id="${p.id}" aria-label="Quitar ${e(p.name)}">${icon('trash', { size: 18 })}</button>
    </div>
  </li>`;
}
