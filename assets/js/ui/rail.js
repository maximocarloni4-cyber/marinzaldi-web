// Fila horizontal de productos con scroll-snap y flechas (estilo retail).
import { productCard } from './templates.js';
import { icon } from './icons.js';

export function renderRail(el, products, { plans }) {
  if (!el) return;
  el.innerHTML = `
    <button type="button" class="rail__arrow rail__arrow--prev" aria-label="Ver anteriores" hidden>${icon('chevronLeft', { size: 22 })}</button>
    <div class="rail__track" tabindex="0" aria-label="Lista de productos, desplazable">${products.map((p) => productCard(p, { plans })).join('')}</div>
    <button type="button" class="rail__arrow rail__arrow--next" aria-label="Ver siguientes" hidden>${icon('chevronRight', { size: 22 })}</button>`;
  const track = el.querySelector('.rail__track');
  const prev = el.querySelector('.rail__arrow--prev');
  const next = el.querySelector('.rail__arrow--next');
  const update = () => {
    prev.hidden = track.scrollLeft <= 4;
    next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };
  const page = (dir) => track.scrollBy({ left: dir * track.clientWidth * 0.9, behavior: 'smooth' });
  prev.addEventListener('click', () => page(-1));
  next.addEventListener('click', () => page(1));
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  new ResizeObserver(update).observe(track);
  update();
}
