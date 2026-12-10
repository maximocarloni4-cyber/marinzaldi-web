// Comparador (hasta 3). En WordPress: plantilla de página que lee la lista del navegador.
import { resolveItems } from '../core/store.js';
import { compareMatrix } from '../core/catalog.js';
import { priceValue, escapeHtml as e } from '../core/format.js';
import { productUrl } from '../core/data.js';
import { singleMessage, waLink } from '../core/whatsapp.js';
import { productImage, emptyState } from '../ui/templates.js';
import { absoluteUrl } from '../ui/drawer.js';
import { icon } from '../ui/icons.js';

export function init(ctx) {
  const root = document.querySelector('[data-compare-root]');
  const highlight = document.querySelector('[data-highlight]');
  const count = document.querySelector('[data-compare-count]');
  const render = () => {
    const items = resolveItems(ctx.stores.compare.get(), ctx.products);
    count.textContent = items.length ? `${items.length} de 3 productos` : '';
    highlight.closest('label').hidden = items.length < 2;
    if (!items.length) {
      root.innerHTML = emptyState({
        title: 'No elegiste productos para comparar',
        text: 'Tocá el ícono de comparar en hasta 3 productos y vas a verlos acá, lado a lado.',
        actionHtml: '<a class="btn btn--primary" href="categoria.html">Ver productos</a>',
      });
      return;
    }
    const { rows } = compareMatrix(items, ctx.site.plans);
    root.innerHTML = `
      <div class="compare-table-wrap" tabindex="0" aria-label="Tabla comparativa, desplazable">
        <table class="compare-table${highlight.checked ? ' is-highlighting' : ''}" style="--cols:${items.length}">
          <caption class="visually-hidden">Comparación de ${items.length} productos</caption>
          <thead><tr><td class="compare-table__corner"></td>${items.map((p) => `
            <th scope="col" class="compare-table__product" data-product-id="${p.id}">
              <button type="button" class="icon-btn compare-table__remove" data-action="compare-toggle" data-product-id="${p.id}" aria-label="Quitar ${e(p.name)} de la comparación">${icon('x', { size: 18 })}</button>
              <a href="${productUrl(p)}" class="compare-table__media">${productImage(p)}</a>
              <a href="${productUrl(p)}" class="compare-table__name">${e(p.name)}</a>
              <div class="compare-table__actions">
                <a class="btn btn--whatsapp" href="${e(waLink(ctx.site.whatsapp, singleMessage({ name: p.name, price: priceValue(p.prices), url: absoluteUrl(productUrl(p)) })))}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} Consultar</a>
                <button type="button" class="btn btn--secondary add-to-inquiry" data-action="inquiry-add" data-product-id="${p.id}" aria-pressed="false">${icon('plus', { size: 16 })}<span class="add-to-inquiry__label">Sumar</span></button>
              </div>
            </th>`).join('')}
            ${items.length < 3 ? `<td class="compare-table__add"><a href="categoria.html" class="compare-add">${icon('plus', { size: 24 })}<span>Agregar otro producto</span></a></td>` : ''}
          </tr></thead>
          <tbody>${rows.map((r) => `
            <tr class="${r.differs ? 'is-different' : ''}">
              <th scope="row">${e(r.name)}</th>
              ${r.values.map((v) => `<td>${e(v)}</td>`).join('')}
              ${items.length < 3 ? '<td class="compare-table__add" aria-hidden="true"></td>' : ''}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
    ctx.syncButtons(root);
  };
  highlight.addEventListener('change', () => root.querySelector('.compare-table')?.classList.toggle('is-highlighting', highlight.checked));
  ctx.stores.compare.subscribe(render);
  render();
}
