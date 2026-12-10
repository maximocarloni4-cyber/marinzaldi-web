// Formato de precios y texto. Sin DOM: se usa en el navegador y en los tests.

/** Valor numérico de un precio de la Store API (strings en unidades menores). */
export function priceValue(prices, field = 'price') {
  const raw = prices?.[field];
  if (raw === undefined || raw === null || raw === '') return 0;
  return Number(raw) / 10 ** (prices.currency_minor_unit ?? 0);
}

/** "$ 1.104.999" — pesos sin decimales, puntos de miles. */
export function formatARS(value) {
  const n = Math.round(Number(value) || 0);
  return '$ ' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Porcentaje de descuento redondeado, o null si no hay oferta. */
export function discountPercent(prices) {
  if (!prices?.sale_price) return null;
  const regular = priceValue(prices, 'regular_price');
  const sale = priceValue(prices, 'sale_price');
  if (!regular || sale >= regular) return null;
  return Math.round(((regular - sale) / regular) * 100);
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}
