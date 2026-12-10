// Marcas: grilla tipográfica (sin logos de terceros). En WordPress: taxonomía product_brand.
import { facets } from '../core/catalog.js';
import { escapeHtml as e } from '../core/format.js';

export function init({ products }) {
  const { brands } = facets(products);
  const sorted = [...brands].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  document.querySelector('[data-brand-grid]').innerHTML = sorted.map((b) => `
    <li><a class="brand-tile" href="categoria.html?marca=${encodeURIComponent(b.slug)}">
      <span class="brand-tile__name">${e(b.name)}</span>
      <span class="brand-tile__count">${b.count} ${b.count === 1 ? 'producto' : 'productos'}</span>
    </a></li>`).join('');
}
