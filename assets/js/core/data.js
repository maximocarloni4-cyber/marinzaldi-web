// Carga de datos. En WordPress: productos desde la Store API, sitio desde opciones del tema.
const cache = new Map();

function load(file) {
  if (!cache.has(file)) {
    cache.set(file, fetch(`data/${file}`).then((r) => {
      if (!r.ok) throw new Error(`No se pudo cargar ${file} (${r.status})`);
      return r.json();
    }));
  }
  return cache.get(file);
}

export const loadSite = () => load('site.json');
export const loadCategories = () => load('categories.json');
export const loadProducts = () => load('products.json');

export const productUrl = (product) => `producto.html?id=${product.id}`;
export const categoryUrl = (slug) => `categoria.html?cat=${encodeURIComponent(slug)}`;
export const getProduct = (products, id) => products.find((p) => p.id === Number(id));
