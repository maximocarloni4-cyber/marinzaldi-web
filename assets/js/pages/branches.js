// Sucursales. En WordPress: page-sucursales.php con los datos del Customizer / ACF.
import { escapeHtml as e } from '../core/format.js';
import { waLink } from '../core/whatsapp.js';
import { icon } from '../ui/icons.js';

export function init({ site }) {
  const list = document.querySelector('[data-branch-list]');
  list.innerHTML = site.branches.map((b) => {
    const tel = `tel:+54${b.phone.replace(/\D/g, '')}`;
    return `
    <article class="branch-detail" aria-labelledby="b-${b.id}">
      <div class="branch-detail__info">
        <h2 class="branch-detail__name" id="b-${b.id}">${e(b.name)}</h2>
        <p class="branch-card__row">${icon('pin', { size: 20 })}<span>${e(b.address)}<br><span class="muted">${e(b.city)}</span></span></p>
        ${b.hours.map((h) => `<p class="branch-card__row">${icon('clock', { size: 20 })}<span>${e(h.days)}<br><span class="muted">${e(h.hours)}</span></span></p>`).join('')}
        <p class="branch-card__row">${icon('phone', { size: 20 })}<a href="${tel}">${e(b.phone)}</a></p>
        <div class="branch-detail__actions">
          <a class="btn btn--primary" href="${e(b.mapsUrl)}" target="_blank" rel="noopener">${icon('pin', { size: 18 })} Cómo llegar</a>
          <a class="btn btn--whatsapp" href="${e(waLink(site.whatsapp, `Hola Marinzaldi! Tengo una consulta para la ${b.name}.`))}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} Escribir</a>
        </div>
      </div>
      <div class="map-facade" data-map="${e(b.mapsEmbed)}" data-map-title="Mapa de ${e(b.name)}">
        <div class="map-facade__inner">
          ${icon('pin', { size: 32 })}
          <p><strong>${e(b.address)}</strong><br>${e(b.city)}</p>
          <button type="button" class="btn btn--secondary" data-load-map>Ver mapa</button>
          <p class="map-facade__hint">El mapa de Google se carga al tocar el botón.</p>
        </div>
      </div>
    </article>`;
  }).join('');

  list.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-load-map]');
    if (!btn) return;
    const box = btn.closest('[data-map]');
    const iframe = document.createElement('iframe');
    iframe.src = box.dataset.map;
    iframe.title = box.dataset.mapTitle;
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.className = 'map-facade__frame';
    box.replaceChildren(iframe);
    box.classList.add('is-loaded');
  });
}
