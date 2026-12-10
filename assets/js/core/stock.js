// Estado de stock visible. Nunca expone cantidades.
export function stockStatus(product) {
  if (!product?.is_in_stock) return { key: 'out', label: 'Sin stock' };
  if (product.low_stock_remaining !== null && product.low_stock_remaining !== undefined) {
    return { key: 'low', label: 'Pocas unidades' };
  }
  return { key: 'instock', label: 'Disponible' };
}
