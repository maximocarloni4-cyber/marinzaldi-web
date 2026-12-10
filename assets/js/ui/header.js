// Header: compactación al hacer scroll, mega-menú, menú móvil, buscador con sugerencias.
import { searchProducts, normalize } from '../core/catalog.js';
import { priceValue, formatARS, escapeHtml as e } from '../core/format.js';
import { productUrl, categoryUrl } from '../core/data.js';
import { waLink } from '../core/whatsapp.js';
import { productImage } from './templates.js';
import { openDialog, closeDialog } from './dialog.js';

export const GENERAL_MESSAGE = 'Hola Marinzaldi! Quiero hacer una consulta.';

export function initHeader(ctx) {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  initCompact(header);
  initMega(header);
  initMobileNav();
  initSearch(header, ctx);
  markCurrent(header);
  document.querySelectorAll('[data-wa-general]').forEach((a) => {
    a.href = waLink(ctx.site.whatsapp, GENERAL_MESSAGE);
    a.target = '_blank';
    a.rel = 'noopener';
  });
}

function initCompact(header) {
  let ticking = false;
  const update = () => {
    header.classList.toggle('is-compact', window.scrollY > 120);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}

function initMega(header) {
  const mega = header.querySelector('[data-mega]');
  if (!mega) return;
  const btn = mega.querySelector('.mainnav__all');
  const panel = mega.querySelector('.mega__panel');
  let timer;
  const set = (open) => {
    clearTimeout(timer);
    btn.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
  };
  btn.addEventListener('click', () => set(panel.hidden));
  const canHover = matchMedia('(hover: hover)').matches;
  if (canHover) {
    mega.addEventListener('mouseenter', () => { clearTimeout(timer); timer = setTimeout(() => set(true), 120); });
    mega.addEventListener('mouseleave', () => { clearTimeout(timer); timer = setTimeout(() => set(false), 200); });
  }
  mega.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
  mega.addEventListener('focusout', (ev) => { if (!mega.contains(ev.relatedTarget)) set(false); });
  document.addEventListener('click', (ev) => { if (!mega.contains(ev.target)) set(false); });
}

function initMobileNav() {
  const btn = document.querySelector('[data-open-mobile-nav]');
  const nav = document.getElementById('mobile-nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', () => {
    btn.setAttribute('aria-expanded', 'true');
    openDialog(nav, { onClose: () => btn.setAttribute('aria-expanded', 'false') });
  });
  nav.addEventListener('click', (ev) => { if (ev.target.closest('a')) closeDialog({ restoreFocus: false }); });
}

function markCurrent(header) {
  const cat = new URLSearchParams(location.search).get('cat');
  if (!cat) return;
  header.querySelectorAll('.mainnav__links a').forEach((a) => {
    if (new URL(a.href).searchParams.get('cat') === cat) a.setAttribute('aria-current', 'page');
  });
}

function highlight(text, q) {
  const tokens = normalize(q).split(' ').filter(Boolean);
  const safe = e(text);
  if (!tokens.length) return safe;
  // Marca coincidencias comparando sin tildes, carácter a carácter.
  const plain = normalize(text);
  if (plain.length !== text.toLowerCase().length) return safe;
  const marks = new Array(text.length).fill(false);
  for (const t of tokens) {
    let i = plain.indexOf(t);
    while (i !== -1) { for (let k = i; k < i + t.length; k++) marks[k] = true; i = plain.indexOf(t, i + t.length); }
  }
  let out = '';
  let open = false;
  [...text].forEach((ch, i) => {
    if (marks[i] && !open) { out += '<mark>'; open = true; }
    if (!marks[i] && open) { out += '</mark>'; open = false; }
    out += e(ch);
  });
  return out + (open ? '</mark>' : '');
}

function initSearch(header, { products, categories }) {
  const form = header.querySelector('[data-search]');
  const input = form?.querySelector('input');
  const panel = form?.querySelector('.search__panel');
  if (!form || !input || !panel) return;
  const q0 = new URLSearchParams(location.search).get('q');
  if (q0) input.value = q0;
  let active = -1;
  let timer;

  const options = () => [...panel.querySelectorAll('[role="option"]')];
  const close = () => { panel.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  const setActive = (i) => {
    const opts = options();
    if (!opts.length) return;
    active = (i + opts.length) % opts.length;
    opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === active)));
    input.setAttribute('aria-activedescendant', opts[active].id);
    opts[active].scrollIntoView({ block: 'nearest' });
  };

  const render = () => {
    const q = input.value.trim();
    if (q.length < 2) { close(); return; }
    const nq = normalize(q);
    const cats = categories.filter((c) => normalize(c.name).includes(nq)).slice(0, 3);
    const found = searchProducts(products, q).slice(0, 6);
    let html = '';
    if (cats.length) {
      html += `<div class="suggest__group">Categorías</div>` + cats.map((c, i) =>
        `<a class="suggest__item suggest__item--cat" role="option" id="sg-c${i}" aria-selected="false" href="${categoryUrl(c.slug)}"><span class="suggest__name">${highlight(c.name, q)}</span></a>`).join('');
    }
    if (found.length) {
      html += `<div class="suggest__group">Productos</div>` + found.map((p, i) =>
        `<a class="suggest__item" role="option" id="sg-p${i}" aria-selected="false" href="${productUrl(p)}">${productImage(p)}<span class="suggest__name">${highlight(p.name, q)}</span><span class="suggest__price">${formatARS(priceValue(p.prices))}</span></a>`).join('');
      html += `<a class="suggest__all" href="categoria.html?q=${encodeURIComponent(q)}">Ver todos los resultados para «${e(q)}»</a>`;
    }
    if (!html) html = `<p class="suggest__empty">No encontramos productos para «${e(q)}». Probá con otra palabra o consultanos por WhatsApp.</p>`;
    panel.innerHTML = html;
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    active = -1;
  };

  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 120); });
  input.addEventListener('focus', () => { if (input.value.trim().length >= 2) render(); });
  input.addEventListener('keydown', (ev) => {
    if (panel.hidden) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); setActive(active + 1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive(active - 1); }
    else if (ev.key === 'Escape') { close(); }
    else if (ev.key === 'Enter' && active >= 0) { ev.preventDefault(); options()[active].click(); }
  });
  form.addEventListener('submit', (ev) => { if (!input.value.trim()) ev.preventDefault(); });
  document.addEventListener('click', (ev) => { if (!form.contains(ev.target)) close(); });
}
