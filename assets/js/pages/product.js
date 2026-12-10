// Ficha de producto. En WordPress: single-product.php genera este mismo marcado.
import { getProduct, productUrl, categoryUrl } from '../core/data.js';
import { findRelated } from '../core/catalog.js';
import { priceValue, escapeHtml as e } from '../core/format.js';
import { singleMessage, waLink } from '../core/whatsapp.js';
import { productImage, priceBlock, stockBadge, specsTable, productCard, emptyState } from '../ui/templates.js';
import { absoluteUrl } from '../ui/drawer.js';
import { icon } from '../ui/icons.js';

export function init(ctx) {
  const { products, categories, site } = ctx;
  const root = document.querySelector('[data-product-root]');
  const id = new URLSearchParams(location.search).get('id');
  const product = id ? getProduct(products, id) : undefined;

  if (!product) {
    document.title = 'Producto no encontrado | Marinzaldi';
    root.innerHTML = `<div class="section">${emptyState({
      title: 'No encontramos este producto',
      text: 'Puede que ya no esté disponible o que el enlace esté incompleto. Buscalo de nuevo o mirá el catálogo.',
      actionHtml: `<form class="pdp-search" action="categoria.html" role="search">
          <label class="visually-hidden" for="nf-q">Buscar productos</label>
          <input class="input" id="nf-q" name="q" type="search" placeholder="¿Qué estás buscando? Ej.: heladera…">
          <button class="btn btn--primary" type="submit">Buscar</button>
        </form>
        <a class="btn btn--secondary" href="categoria.html">Ver todos los productos</a>`,
    })}</div>`;
    return;
  }

  const cat = categories.find((c) => c.id === product.categories?.[0]?.id);
  const dept = cat ? categories.find((c) => c.id === cat.parent) : null;
  const brand = product.brands?.[0];
  const price = priceValue(product.prices);
  const url = absoluteUrl(productUrl(product));
  const wa = waLink(site.whatsapp, singleMessage({ name: product.name, price, url }));
  const images = product.images?.length ? product.images : [null];
  document.title = `${product.name} | Marinzaldi`;

  root.innerHTML = `
    <nav class="breadcrumbs" aria-label="Ubicación"><ol>
      <li><a href="index.html">Inicio</a></li>
      ${dept ? `<li><a href="${categoryUrl(dept.slug)}">${e(dept.name)}</a></li>` : ''}
      ${cat ? `<li><a href="${categoryUrl(cat.slug)}">${e(cat.name)}</a></li>` : ''}
      <li><span aria-current="page">${e(product.name)}</span></li>
    </ol></nav>

    <article class="pdp product" data-product-id="${product.id}">
      <div class="pdp__gallery" data-gallery>
        <div class="pdp__stage" data-zoom>
          ${productImage(product, { eager: true, className: 'pdp__image' })}
        </div>
        ${images.length > 1 ? `<div class="pdp__thumbs" role="list">${images.map((_, i) => `
          <button type="button" class="pdp__thumb" role="listitem" data-thumb="${i}" aria-label="Ver imagen ${i + 1}" aria-current="${i === 0}">${productImage(product, { index: i })}</button>`).join('')}</div>` : ''}
      </div>

      <div class="pdp__summary">
        ${brand ? `<a class="pdp__brand" href="categoria.html?marca=${encodeURIComponent(brand.slug)}">${e(brand.name)}</a>` : ''}
        <h1 class="pdp__title product_title">${e(product.name)}</h1>
        ${stockBadge(product)}
        ${priceBlock(product, site.plans, { size: 'lg' })}
        <a class="pdp__plans" href="financiacion.html">Ver todos los planes de cuotas</a>
        <p class="pdp__short">${e(product.short_description)}</p>
        <div class="pdp__actions">
          <a class="btn btn--whatsapp btn--lg" href="${e(wa)}" target="_blank" rel="noopener" data-wa-single>${icon('whatsapp', { size: 20 })} ${product.is_in_stock ? 'Consultar ya por WhatsApp' : 'Consultar ingreso por WhatsApp'}</a>
          <button type="button" class="btn btn--secondary btn--lg add-to-inquiry" data-action="inquiry-add" data-product-id="${product.id}" aria-pressed="false">${icon('plus', { size: 18 })}<span class="add-to-inquiry__label">Sumar a mi consulta</span></button>
          <div class="pdp__secondary">
            <button type="button" class="btn btn--ghost pdp__toggle" data-action="favorite-toggle" data-product-id="${product.id}" aria-pressed="false">${icon('heart', { size: 18 })} Favorito</button>
            <button type="button" class="btn btn--ghost pdp__toggle" data-action="compare-toggle" data-product-id="${product.id}" aria-pressed="false">${icon('compare', { size: 18 })} Comparar</button>
          </div>
        </div>
        <ul class="pdp__perks" role="list">
          <li>${icon('store', { size: 22 })}<div><strong>Retiro en sucursal</strong><span>Zavalla o Pérez, en el día. No hacemos envíos.</span></div></li>
          <li>${icon('shield', { size: 22 })}<div><strong>Garantía oficial</strong><span>Producto nuevo con garantía del fabricante.</span></div></li>
          <li>${icon('tool', { size: 22 })}<div><strong>Servicio técnico</strong><span>Te acompañamos con la garantía desde el local.</span></div></li>
        </ul>
      </div>
    </article>

    <section class="pdp-info" aria-label="Información del producto">
      <div class="tabs" role="tablist" aria-label="Información del producto">
        <button type="button" role="tab" id="t-desc" aria-controls="p-desc" aria-selected="true">Descripción</button>
        <button type="button" role="tab" id="t-specs" aria-controls="p-specs" aria-selected="false" tabindex="-1">Características</button>
        <button type="button" role="tab" id="t-pickup" aria-controls="p-pickup" aria-selected="false" tabindex="-1">Garantía y retiro</button>
      </div>
      <div class="tabpanel prose" role="tabpanel" id="p-desc" aria-labelledby="t-desc">${product.description}</div>
      <div class="tabpanel" role="tabpanel" id="p-specs" aria-labelledby="t-specs" hidden>${specsTable(product)}</div>
      <div class="tabpanel prose" role="tabpanel" id="p-pickup" aria-labelledby="t-pickup" hidden>
        <p>Retirás el producto en nuestras sucursales de <strong>Zavalla</strong> (${e(site.branches[0]?.address ?? '')}) o <strong>Pérez</strong> (${e(site.branches[1]?.address ?? '')}), de ${e(site.branches[0]?.hours?.[0]?.hours ?? '')}. Coordinamos el día por WhatsApp.</p>
        <p>Todos los productos son nuevos, con factura y garantía oficial del fabricante. Ante cualquier inconveniente, acercate al local o pedí <a href="servicio-tecnico.html">servicio técnico</a>.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="related-title">
      <div class="section-head"><h2 class="section-title" id="related-title">También te puede interesar</h2></div>
      <div class="product-grid" data-related></div>
    </section>

    <div class="pdp-bar" data-pdp-bar>
      <div class="pdp-bar__price"><span class="muted">${e(product.name)}</span>${priceBlock(product, [], {})}</div>
      <a class="btn btn--whatsapp" href="${e(wa)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 18 })} Consultar</a>
    </div>`;

  // Relacionados
  const related = findRelated(product, products, 4, categories);
  const relWrap = root.querySelector('[data-related]');
  if (related.length) relWrap.innerHTML = related.map((p) => productCard(p, { plans: site.plans })).join('');
  else relWrap.closest('section').remove();

  initTabs(root.querySelector('.pdp-info'));
  initGallery(root.querySelector('[data-gallery]'), product);
  ctx.syncButtons(root);
}

function initTabs(box) {
  const tabs = [...box.querySelectorAll('[role="tab"]')];
  const select = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      box.querySelector(`#${t.getAttribute('aria-controls')}`).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (ev) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
      if (!k) return;
      const next = tabs[(i + k + tabs.length) % tabs.length];
      select(next); next.focus();
    });
  });
}

function initGallery(gallery, product) {
  const stage = gallery.querySelector('[data-zoom]');
  const main = stage.querySelector('img');
  gallery.querySelectorAll('[data-thumb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.thumb);
      main.src = product.images[i].src;
      main.alt = product.images[i].alt || product.name;
      gallery.querySelectorAll('[data-thumb]').forEach((b) => b.setAttribute('aria-current', String(b === btn)));
    });
  });
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  stage.addEventListener('mousemove', (ev) => {
    const r = stage.getBoundingClientRect();
    main.style.transformOrigin = `${((ev.clientX - r.left) / r.width) * 100}% ${((ev.clientY - r.top) / r.height) * 100}%`;
  });
  stage.addEventListener('mouseenter', () => stage.classList.add('is-zoomed'));
  stage.addEventListener('mouseleave', () => stage.classList.remove('is-zoomed'));
}
