// Arranque: datos, listas, UI global, delegación de acciones y módulo de la página.
// En WordPress este archivo se encola en todas las páginas (wp_enqueue_script type=module).
import { loadSite, loadCategories, loadProducts, getProduct } from './core/data.js';
import { createListStore } from './core/store.js';
import { initHeader } from './ui/header.js';
import { initDrawer, openDrawer } from './ui/drawer.js';
import { initCompareBar } from './ui/compare-bar.js';
import { initQuickview, openQuickview } from './ui/quickview.js';
import { showToast } from './ui/toast.js';

const PAGES = {
  home: './pages/home.js',
  catalog: './pages/catalog.js',
  product: './pages/product.js',
  compare: './pages/compare.js',
  branches: './pages/branches.js',
  service: './pages/service.js',
  financing: './pages/financing.js',
  brands: './pages/brands.js',
  about: './pages/about.js',
};

const stores = {
  inquiry: createListStore('mz:inquiry'),
  favorites: createListStore('mz:favorites'),
  compare: createListStore('mz:compare', { max: 3 }),
};

// Otra pestaña cambió una lista: releer y refrescar contadores y botones.
window.addEventListener('storage', (ev) => {
  const store = { 'mz:inquiry': stores.inquiry, 'mz:favorites': stores.favorites, 'mz:compare': stores.compare }[ev.key];
  store?.sync();
});

const STORE_OF = { 'inquiry-add': 'inquiry', 'favorite-toggle': 'favorites', 'compare-toggle': 'compare' };

export function syncButtons(root = document) {
  root.querySelectorAll('[data-action][data-product-id]').forEach((btn) => {
    const store = stores[STORE_OF[btn.dataset.action]];
    if (!store) return;
    const on = store.has(Number(btn.dataset.productId));
    btn.setAttribute('aria-pressed', String(on));
    const label = btn.querySelector('.add-to-inquiry__label');
    if (label) {
      label.dataset.default ??= label.textContent;
      label.textContent = on ? 'En tu consulta' : label.dataset.default;
    }
  });
}

function updateCounts(animate = true) {
  for (const [name, store] of Object.entries(stores)) {
    const n = store.get().length;
    document.querySelectorAll(`[data-count="${name}"]`).forEach((el) => {
      const changed = el.textContent !== String(n);
      el.textContent = String(n);
      if (el.classList.contains('counter')) el.hidden = n === 0;
      if (animate && changed && el.classList.contains('counter')) {
        el.classList.remove('is-bumped');
        void el.offsetWidth;
        el.classList.add('is-bumped');
      }
    });
  }
}

function makeActionHandler(ctx) {
  const name = (id) => getProduct(ctx.products, id)?.name ?? 'el producto';
  return (ev) => {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.productId);
    switch (btn.dataset.action) {
      case 'inquiry-add': {
        const r = stores.inquiry.add(id);
        if (r === 'added') showToast(`Sumaste ${name(id)} a tu consulta`, { action: { label: 'Ver consulta', onClick: () => openDrawer('inquiry') } });
        else openDrawer('inquiry');
        break;
      }
      case 'inquiry-remove': {
        const li = btn.closest('.line-item');
        if (li && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          li.classList.add('is-leaving');
          setTimeout(() => stores.inquiry.remove(id), 250);
        } else stores.inquiry.remove(id);
        break;
      }
      case 'inquiry-clear': stores.inquiry.clear(); break;
      case 'favorite-toggle': {
        const r = stores.favorites.toggle(id);
        showToast(r === 'added' ? 'Guardado en favoritos' : 'Quitado de favoritos', {
          iconName: 'heart',
          action: r === 'added' ? { label: 'Ver favoritos', onClick: () => openDrawer('favorites') } : undefined,
        });
        break;
      }
      case 'compare-toggle': {
        const r = stores.compare.toggle(id);
        if (r === 'full') showToast('Podés comparar hasta 3 productos', { iconName: 'compare', action: { label: 'Comparar', onClick: () => { location.href = 'comparar.html'; } } });
        break;
      }
      case 'compare-clear': stores.compare.clear(); break;
      case 'quickview': openQuickview(id); break;
      case 'open-drawer': openDrawer(btn.dataset.tab); break;
      case 'favorites-to-inquiry': {
        const added = stores.favorites.get().filter((fid) => stores.inquiry.add(fid) === 'added').length;
        showToast(added ? `Sumaste ${added} ${added === 1 ? 'producto' : 'productos'} a tu consulta` : 'Tus favoritos ya están en la consulta', { action: { label: 'Ver consulta', onClick: () => openDrawer('inquiry') } });
        break;
      }
      default: return;
    }
  };
}

async function boot() {
  let site, categories, products;
  try {
    [site, categories, products] = await Promise.all([loadSite(), loadCategories(), loadProducts()]);
  } catch (err) {
    console.error(err);
    showToast('No pudimos cargar los productos. Recargá la página.', { iconName: 'x', duration: 8000 });
    return;
  }
  // Quita de las listas productos que ya no existen (p. ej. dados de baja en WordPress).
  const valid = new Set(products.map((p) => p.id));
  for (const store of Object.values(stores)) store.get().filter((id) => !valid.has(id)).forEach((id) => store.remove(id));

  const ctx = { site, categories, products, stores, syncButtons };
  initHeader(ctx);
  initDrawer(ctx);
  initCompareBar(ctx);
  initQuickview(ctx);
  document.addEventListener('click', makeActionHandler(ctx));
  for (const store of Object.values(stores)) store.subscribe(() => { updateCounts(); syncButtons(); });
  updateCounts(false);

  const mod = PAGES[document.body.dataset.page];
  if (mod) {
    try {
      const page = await import(mod);
      await page.init?.(ctx);
    } catch (err) {
      console.error(`Error en la página ${document.body.dataset.page}`, err);
    }
  }
  syncButtons();
  document.documentElement.classList.add('is-ready');
}

boot();
