// Financiación: planes, medios de pago, crédito propio y simulador. En WordPress: page-financiacion.php.
import { formatARS, priceValue, escapeHtml as e } from '../core/format.js';
import { waLink } from '../core/whatsapp.js';
import { icon } from '../ui/icons.js';
import { searchProducts } from '../core/catalog.js';

export function init({ site, products }) {
  const { plans, cards, ownFinancing } = site;

  document.querySelector('[data-plans-table]').innerHTML = `
    <caption class="visually-hidden">Planes de cuotas con tarjeta</caption>
    <thead><tr><th scope="col">Cuotas</th><th scope="col">Interés</th><th scope="col">Compra mínima</th><th scope="col">Tarjetas</th></tr></thead>
    <tbody>${plans.map((p) => `<tr>
      <th scope="row">${p.count} cuotas</th>
      <td>${p.interestFree ? '<span class="tag tag--ok">Sin interés</span>' : '<span class="tag">Con interés</span>'}</td>
      <td>${p.minAmount ? formatARS(p.minAmount) : 'Sin mínimo'}</td>
      <td>${p.cards.map(e).join(', ')}</td>
    </tr>`).join('')}</tbody>`;

  document.querySelector('[data-pay-list]').innerHTML = cards.map((c) => `<li class="pay-chip">${e(c)}</li>`).join('');

  document.querySelector('[data-own-credit]').innerHTML = `
    <p class="own-credit__kicker">Financiación propia</p>
    <h2 class="own-credit__title" id="own-title">${e(ownFinancing.title)}</h2>
    <p>${e(ownFinancing.text)}</p>
    <ul class="own-credit__reqs" role="list">
      <li>${icon('check', { size: 18 })} DNI</li>
      <li>${icon('check', { size: 18 })} Recibo de sueldo o constancia de ingresos</li>
      <li>${icon('check', { size: 18 })} Un servicio a tu nombre</li>
    </ul>
    <a class="btn btn--whatsapp btn--block" href="${e(waLink(site.whatsapp, `Hola Marinzaldi! Quiero consultar por el ${ownFinancing.title}.`))}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} Consultar requisitos</a>
    ${ownFinancing.sample ? '<p class="own-credit__note">Condiciones de ejemplo.</p>' : ''}`;

  const input = document.querySelector('[data-sim-product]');
  const list = document.querySelector('[data-sim-options]');
  const amountInput = document.querySelector('[data-sim-amount]');
  const results = document.querySelector('[data-sim-results]');
  let matches = [];
  let active = -1;

  const render = () => {
    const amount = Math.max(0, Number(amountInput.value) || 0);
    if (!amount) { results.innerHTML = '<li class="sim-row sim-row--off">Ingresá un monto para ver las cuotas.</li>'; return; }
    results.innerHTML = plans.map((p) => {
      if (p.minAmount && amount < p.minAmount) {
        return `<li class="sim-row sim-row--off"><span class="sim-row__count">${p.count} cuotas</span><span>Disponible desde ${formatARS(p.minAmount)}</span></li>`;
      }
      if (!p.interestFree) {
        return `<li class="sim-row"><span class="sim-row__count">${p.count} cuotas</span><span>Con interés. Consultá el recargo vigente.</span></li>`;
      }
      return `<li class="sim-row sim-row--ok"><span class="sim-row__count">${p.count} cuotas</span><span><strong>${formatARS(Math.round(amount / p.count))}</strong> sin interés</span></li>`;
    }).join('');
  };

  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  const highlight = (i) => {
    active = i;
    list.querySelectorAll('[role="option"]').forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
    const el = list.children[i];
    if (el?.id) { input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); }
  };
  const open = () => {
    const q = input.value.trim();
    matches = q ? searchProducts(products, q).slice(0, 8) : [];
    if (!q) { close(); return; }
    list.innerHTML = matches.length
      ? matches.map((p, i) => `<li role="option" id="sim-opt-${p.id}" aria-selected="false" data-index="${i}"><span class="picker__name">${e(p.name)}</span><span class="picker__price">${formatARS(priceValue(p.prices))}</span></li>`).join('')
      : '<li class="picker__empty">No encontramos productos. Escribí el monto a mano.</li>';
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (matches.length) highlight(0);
  };
  const choose = (p) => {
    input.value = p.name;
    amountInput.value = String(priceValue(p.prices));
    close();
    render();
  };

  input.addEventListener('input', open);
  input.addEventListener('focus', () => { if (input.value.trim()) open(); });
  input.addEventListener('keydown', (ev) => {
    if (list.hidden && ev.key === 'ArrowDown') { open(); return; }
    if (list.hidden) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); if (matches.length) highlight((active + 1) % matches.length); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (matches.length) highlight((active - 1 + matches.length) % matches.length); }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (matches[active]) choose(matches[active]); }
    else if (ev.key === 'Escape') { close(); }
  });
  list.addEventListener('mousedown', (ev) => ev.preventDefault());
  list.addEventListener('click', (ev) => {
    const li = ev.target.closest('[role="option"]');
    if (li) choose(matches[Number(li.dataset.index)]);
  });
  input.addEventListener('blur', close);
  amountInput.addEventListener('input', () => { input.value = ''; render(); });

  const fromUrl = new URLSearchParams(location.search).get('id');
  const pre = fromUrl && products.find((p) => String(p.id) === fromUrl);
  if (pre) choose(pre); else render();
}
