// Inicio. En WordPress: front-page.php con banners y destacados desde ACF/WooCommerce.
import { discountPercent, escapeHtml as e } from '../core/format.js';
import { categoryUrl } from '../core/data.js';
import { productCard, skeletonCards } from '../ui/templates.js';
import { renderRail } from '../ui/rail.js';
import { initCarousel } from '../ui/carousel.js';
import { reveal, intro } from '../ui/animations.js';
import { icon } from '../ui/icons.js';
import { waLink } from '../core/whatsapp.js';
import { GENERAL_MESSAGE } from '../ui/header.js';

export function brandsFrom(site, products) {
  if (site.brands?.length) return site.brands;
  const map = new Map();
  products.forEach((p) => p.brands?.forEach((b) => map.set(b.slug, b)));
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function slide(b, i, total) {
  const art = b.image
    ? `<img src="${e(b.image)}" alt="" width="640" height="480" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>`
    : `<img src="assets/img/placeholders/${b.theme === 'accent' ? 'art-dark' : 'art-light'}/${e(b.category ?? 'default')}.svg" alt="" width="800" height="800" ${i === 0 ? '' : 'loading="lazy"'}>`;
  return `<article class="hero-slide hero-slide--${e(b.theme)}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${total}">
    <div class="hero-slide__copy">
      <p class="hero-slide__kicker">${e(b.eyebrow)}</p>
      <h2 class="hero-slide__title">${e(b.title)}</h2>
      <p class="hero-slide__text">${e(b.text)}</p>
      <a class="btn btn--lg hero-slide__cta" href="${e(b.cta.href)}">${e(b.cta.label)}</a>
    </div>
    <div class="hero-slide__art" aria-hidden="true">${art}</div>
  </article>`;
}

export function init(ctx) {
  const { site, categories, products } = ctx;
  const plans = site.plans;
  const $ = (s) => document.querySelector(s);

  // Carrusel
  const hero = $('[data-hero]');
  const track = $('[data-hero-track]');
  track.innerHTML = site.banners.map((b, i) => slide(b, i, site.banners.length)).join('');
  initCarousel(hero);
  intro(hero);

  // Categorías (hojas). TILE_PICKS elige qué producto ilustra cada categoría.
  const TILE_PICKS = { 'motos-0km': 512 };
  const leaves = categories.filter((c) => c.parent !== 0);
  $('[data-cat-tiles]').innerHTML = leaves.map((c) => {
    const inCat = products.filter((p) => p.images?.length && p.categories?.some((pc) => pc.slug === c.slug));
    const pic = inCat.find((p) => p.id === TILE_PICKS[c.slug]) || inCat[0];
    const src = pic ? pic.images[0].src : `assets/img/placeholders/${c.icon}.svg`;
    return `
    <li><a class="cat-tile" href="${categoryUrl(c.slug)}">
      <span class="cat-tile__icon${pic ? ' cat-tile__icon--photo' : ''}"><img src="${e(src)}" alt="" width="128" height="128" loading="lazy"></span>
      <span class="cat-tile__name">${e(c.name).replace(/electrodomésticos/gi, (w) => `${w.slice(0, 12)}&shy;${w.slice(12)}`)}</span>
    </a></li>`;
  }).join('');

  // Outlet y motos
  const outlet = products.filter((p) => discountPercent(p.prices) !== null)
    .sort((a, b) => discountPercent(b.prices) - discountPercent(a.prices)).slice(0, 10);
  renderRail($('[data-rail="outlet"]'), outlet, { plans });
  const motos = products.filter((p) => p.categories?.some((c) => c.slug === 'motos-0km'));
  renderRail($('[data-rail="motos"]'), motos, { plans });

  // Destacados
  const grid = $('[data-grid="featured"]');
  grid.innerHTML = skeletonCards(8);
  // Vidriera: todos los productos juntos en el inicio, sin outlet ni destacados.
  const lite = document.documentElement.classList.contains('lite');
  if (lite) $('#featured-title').textContent = 'Nuestros productos';
  const featured = lite ? products : products.filter((p) => p.extensions?.marinzaldi?.featured).slice(0, 10);
  grid.innerHTML = featured.map((p) => productCard(p, { plans })).join('');

  // Por qué Marinzaldi
  $('[data-highlights]').innerHTML = site.highlights.map((h) => `
    <li class="why__item">${icon(h.icon, { size: 28, className: 'why__icon' })}
      <div><h3 class="why__title">${e(h.title)}</h3><p class="why__text">${e(h.text)}</p></div></li>`).join('');

  // Marcas
  $('[data-brand-strip]').innerHTML = brandsFrom(site, products).map((b) =>
    `<li><a class="brand-chip" href="categoria.html?marca=${encodeURIComponent(b.slug)}">${e(b.name)}</a></li>`).join('');

  // Sucursales
  $('[data-branches]').innerHTML = site.branches.map((b) => `
    <article class="branch-card">
      <h3 class="branch-card__name">${e(b.name)}</h3>
      <p class="branch-card__row">${icon('pin', { size: 18 })}<span>${e(b.address)}<br><span class="muted">${e(b.city)}</span></span></p>
      ${b.hours.map((h) => `<p class="branch-card__row">${icon('clock', { size: 18 })}<span>${e(h.days)}<br><span class="muted">${e(h.hours)}</span></span></p>`).join('')}
      <div class="branch-card__actions">
        <a class="btn btn--secondary" href="${e(b.mapsUrl)}" target="_blank" rel="noopener">${icon('pin', { size: 18 })} Cómo llegar</a>
        <a class="btn btn--whatsapp" href="${e(waLink(site.whatsapp, `${GENERAL_MESSAGE} (${b.name})`))}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} WhatsApp</a>
      </div>
    </article>`).join('');

  ctx.syncButtons(document.querySelector('main'));
  reveal('.cat-tile', { stagger: 0.03 });
  reveal('[data-grid="featured"] .product-card');
}
