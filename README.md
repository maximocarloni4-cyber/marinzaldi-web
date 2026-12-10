# Marinzaldi — demo de tienda online

Demo estática de la tienda de Marinzaldi (sucursales Zavalla y Pérez). Catálogo con precios, cuotas,
stock y consulta por WhatsApp — **sin pagos online**. Productos y precios **de muestra**.

> Sitio de demostración, marcado `noindex`. No es la versión final.

## Uso local

```powershell
npm run serve   # http://localhost:4173
npm test        # tests de la lógica (node:test, sin dependencias)
npm run sync    # copia partials/header.html y partials/footer.html dentro de cada página
```

Después de editar un partial, correr `npm run sync` y commitear las páginas actualizadas.

## Estructura → WordPress / WooCommerce

| Demo | WordPress |
|---|---|
| `partials/header.html` · `partials/footer.html` | `header.php` · `footer.php` |
| `index.html` | `front-page.php` |
| `categoria.html?cat=…` / `?q=…` | `archive-product.php` / `taxonomy-product_cat.php` |
| `producto.html?id=…` | `single-product.php` |
| `comparar.html` | plantilla de página |
| `sucursales.html`, `servicio-tecnico.html`, `financiacion.html`, `nosotros.html` | `page-*.php` (campos ACF) |
| `marcas.html` | taxonomía `product_brand` |
| `404.html` | `404.php` |
| `data/products.json` | productos WooCommerce (formato Store API) |
| `data/site.json` | Opciones del tema / ACF |

El HTML de tarjetas y fichas que genera `assets/js/ui/templates.js` es el mismo que generarán las
plantillas PHP; el JS de comportamiento (`data-action`) se reutiliza tal cual.
