// Financiación: planes, medios de pago, crédito propio y simulador. En WordPress: page-financiacion.php.
import { formatARS, priceValue, escapeHtml as e } from '../core/format.js';
import { waLink } from '../core/whatsapp.js';
import { icon } from '../ui/icons.js';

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

  const select = document.querySelector('[data-sim-product]');
  const amountInput = document.querySelector('[data-sim-amount]');
  const results = document.querySelector('[data-sim-results]');
  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  select.insertAdjacentHTML('beforeend', sorted.map((p) => `<option value="${p.id}">${e(p.name)} (${formatARS(priceValue(p.prices))})</option>`).join(''));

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
  select.addEventListener('change', () => {
    const p = products.find((x) => String(x.id) === select.value);
    if (p) amountInput.value = String(priceValue(p.prices));
    render();
  });
  amountInput.addEventListener('input', () => { select.value = ''; render(); });
  const fromUrl = new URLSearchParams(location.search).get('id');
  if (fromUrl && products.some((p) => String(p.id) === fromUrl)) { select.value = fromUrl; select.dispatchEvent(new Event('change')); }
  else render();
}
