# Web Marinzaldi — Documento de diseño

Fecha: 2026-12-10 · Estado: borrador para aprobación

## 1. Intención y por qué

Marinzaldi es una casa de electrodomésticos con dos sucursales en localidades vecinas: **Zavalla** y **Pérez** (Santa Fe). Venden electrodomésticos, climatización, tecnología, hogar/bazar (termos, mates, etc.) y **motos**.

Esta web es una **demo para presentarle al dueño/encargado** cómo funcionaría su tienda online. La verán solo el desarrollador (Maxi) y el dueño. Debe impresionar en la presentación y demostrar que todo será editable desde **WordPress + WooCommerce**, que es donde vivirá la versión final.

Funciona como una tienda pero **sin pagos online**: el cliente ve el producto con todo detalle y la venta se cierra por **WhatsApp**.

## 2. Objetivos

- Catálogo tipo tienda: precio, precio anterior/oferta, cuotas, galería, descripción detallada, ficha técnica, estado de stock.
- Estado de stock sin cantidades: **Disponible**, **Pocas unidades**, **Sin stock**.
- Derivación a WhatsApp: botón directo por producto y una **lista de consulta** con varios productos que genera un mensaje prearmado.
- Estética de retail de electrodomésticos (referencias: Frávega, OnCity, Mercado Libre), **profesional y sobria**, con animaciones y micro‑interacciones cuidadas.
- Muy completa pero liviana; funciona bien en celulares, tablets y escritorio.
- Estructura que se traslada casi 1:1 a un tema de WordPress/WooCommerce.

## 3. No‑objetivos (en esta etapa)

- Pagos, checkout, carrito con cobro, envíos, cuentas de usuario.
- Sincronización real de stock o precios.
- Generar el tema/plugin `.zip` de WordPress.
- Indexación en buscadores (la demo lleva `noindex`).
- Optimización fina de rendimiento: es la **Fase 2**, después de que la página esté "terminada" (ver §10). Igual se construye sin dependencias pesadas desde el principio.

## 4. Anti‑objetivos (sería un fracaso aunque funcione)

- Que parezca una plantilla genérica o una tienda de descuentos estridente (banners rojo/amarillo gritando "OFERTA").
- Tono "somos tus vecinos" / campechano. El dueño quiere **profesional**; la confianza se transmite con información clara, garantía oficial y posventa, no con cercanía emocional.
- Que sea lenta o se rompa en celulares de gama media.
- Usar fotos o textos de descripción copiados de publicaciones de Mercado Libre.
- Cualquier estructura que no tenga equivalente razonable en WordPress/WooCommerce.

## 5. Restricciones

- **Publicación:** GitHub Pages en la cuenta del usuario (`maximocarloni4-cyber`), repositorio público (cuenta gratuita). Sitio estático, sin backend.
- **Datos de productos:** nombres, precios y especificaciones técnicas tomados **solo de mercadolibre.com.ar**. Las **descripciones se redactan desde cero** a partir de las especificaciones. **No se copian fotos.** Hasta que el usuario pase fotos, cada producto muestra un placeholder prolijo con estilo de marca (p. ej. SVG con ícono de la categoría). Todos los productos se marcan internamente como "de muestra".
- **Cantidad:** 2–3 productos por categoría (≈25–30 en total). El usuario pasará fotos después y se ajustan juntos.
- **Marca:** logo y colores extraídos del Instagram de Marinzaldi (abierto en el Chrome del usuario, vía Claude in Chrome). **No se extraen fotos de Instagram.** Mientras no esté disponible, se usa una paleta provisoria en variables CSS que se reemplaza sin tocar estructura.
- **Presentación:** se mostrará en **notebook y en celular**; ambas versiones deben verse pulidas al cierre de la Fase 1.
- **WhatsApp:** un **único número** para ambas sucursales, configurable en un solo lugar. En la demo: número de ejemplo **341 123‑4567** (`wa.me/5493411234567`). Si luego resultan ser dos, se agrega elección de sucursal antes de abrir el chat.
- **Idioma:** español rioplatense (voseo), registro profesional de retail.

## 6. Enfoques considerados

| Enfoque | Ventajas | Contras |
|---|---|---|
| **A. Estático (HTML/CSS/JS + GSAP) con estructura de tema WP y datos con formato WooCommerce** | Lo que se muestra es casi lo que termina en WP; sin build; liviano; publica directo en Pages | Código menos cómodo que con framework |
| B. Generador moderno (Astro/Vite con componentes) | Código ordenado, buen rendimiento | Al pasar a WP las plantillas se reescriben; requiere build en Actions |
| C. WordPress headless + React/Next | Lo más moderno | Excesivo: dos servidores, más caro y complejo para el negocio |

**Elegido: A** (decisión del usuario), porque evita hacer el trabajo dos veces al migrar a WordPress.

## 7. Diseño decidido

### 7.1 Páginas (una por plantilla futura de WP)

| Página demo | Contenido | Equivalente WordPress |
|---|---|---|
| `index.html` | Header, carrusel de banners, departamentos/categorías con íconos, destacados/ofertas, vitrina de **Motos**, "Por qué Marinzaldi" (retiro en el día, garantía oficial, posventa/servicio técnico, financiación), marcas, sucursales, footer | `front-page.php` |
| `categoria.html?cat=…` (y búsqueda `?q=…`) | Grilla con filtros (departamento/categoría, marca, rango de precio, solo con stock), orden (relevancia, menor/mayor precio, nombre), vista rápida | `archive-product.php` / `taxonomy-product_cat.php` / búsqueda |
| `producto.html?id=…` | Galería, marca, nombre, precio anterior/actual, cuotas, estado de stock, botones "Consultar ya" y "Sumar a mi consulta", favorito, comparar, descripción, ficha técnica (tabla), "retiro en sucursal", relacionados | `single-product.php` |
| `comparar.html` | Hasta 3 productos lado a lado (atributos alineados, diferencias resaltadas) | Plantilla de página propia |
| `sucursales.html` | Zavalla y Pérez: dirección, horarios, teléfono, mapa, "cómo llegar" | `page-sucursales.php` (campos ACF) |
| `servicio-tecnico.html` | Info del servicio + formulario (nombre, producto, marca, problema, sucursal) que **arma un mensaje de WhatsApp** | `page-servicio-tecnico.php` |
| `financiacion.html` | Planes de cuotas, tarjetas, financiación propia (datos de ejemplo editables) | `page-financiacion.php` |
| `marcas.html` | Logos/nombres de marcas → filtran el catálogo | Taxonomía `product_brand` (WooCommerce trae Brands nativo) |
| `nosotros.html` | Historia, fotos del local y equipo (las aporta el usuario) | `page-nosotros.php` |
| `404.html` | Página de error con buscador y accesos | `404.php` |

Header y footer son comunes a todas las páginas (→ `header.php` / `footer.php`).

### 7.2 Departamentos y categorías

- **Electrodomésticos:** Heladeras y freezers · Lavarropas y secarropas · Cocinas y hornos
- **Climatización:** Aires acondicionados · Calefacción
- **Tecnología:** Smart TV · Audio · Celulares
- **Hogar y bazar:** Termos y mates · Pequeños electrodomésticos
- **Motos:** Motos (ficha propia: cilindrada, motor, potencia, frenos, arranque, capacidad de tanque, etc.)

Menú principal tipo **mega‑menú** por departamento; agregar categorías no requiere rediseño.

### 7.3 Datos (formato WooCommerce)

- `data/products.json`: arreglo con la forma de la **WooCommerce Store API** (`/wp-json/wc/store/v1/products`): `id`, `name`, `slug`, `prices` (`price`, `regular_price`, `sale_price`, `currency_code`, `currency_minor_unit`), `images[]` (`src`, `alt`), `categories[]`, `brands[]`, `attributes[]` (ficha técnica), `short_description`, `description`, `is_in_stock`, `low_stock_remaining`, más un campo propio para "de muestra".
- **Cómo se traslada a WP (decisión de Claude):** el marcado de cada página se escribe con la forma de su plantilla WooCommerce (mismas secciones, clases y atributos `data-*`). En la demo, tarjetas, grillas y fichas se generan en el navegador desde el JSON con funciones de plantilla que producen **exactamente ese marcado**. En WP, PHP genera el mismo marcado en el servidor (mejor SEO, compatible con plugins de WooCommerce) y el JS de comportamiento (drawer, favoritos, comparador, vista rápida, carrusel, sugerencias del buscador) se reutiliza sin cambios porque solo depende del marcado y de `data-*`. Filtros y orden pasan a los parámetros de consulta de WooCommerce en el servidor; en la demo se resuelven en el navegador (≈30 productos).
- **Stock:** `is_in_stock=false` → Sin stock; `low_stock_remaining` no nulo → **Pocas unidades** (nunca se muestra el número); resto → Disponible.
- `data/site.json`: número de WhatsApp, sucursales (dirección, horarios, teléfono, coordenadas), planes de cuotas, banners del carrusel, textos de "Por qué Marinzaldi", marcas. En WP esto pasa a Opciones/ACF.
- **Cuotas:** precio de contado + "N cuotas sin interés de $X" según el mejor plan configurado. Valores de ejemplo, marcados como editables.

### 7.4 Funciones globales

- **Lista de consulta:** panel lateral (drawer) con contador animado en el header; persiste en `localStorage`; botón "Enviar por WhatsApp" que abre `wa.me` con mensaje: saludo + lista de productos con precio + link a cada uno.
- **Consultar ya:** en cada producto, abre WhatsApp con el producto puntual.
- **Favoritos** (♡) y **comparador** (⇄, máx. 3) en `localStorage`. Los favoritos se ven en una pestaña del mismo panel lateral de la consulta (sin página propia); el comparador muestra una barra inferior con los elegidos y lleva a `comparar.html`.
- **Buscador** en header con sugerencias en vivo (productos y categorías).
- **Vista rápida** (modal) desde las tarjetas.
- **Botón flotante de WhatsApp.**
- Retiro en sucursal como única modalidad, explícito (no hay envíos).

### 7.5 Estética y animación

- Retail de electrodomésticos: fondo claro, header con color de marca, buscador prominente, tarjetas con precio/cuotas muy legibles, badge de descuento, estado de stock con color (verde / ámbar / gris).
- Tarjeta: badge −%, favorito, comparar; hover muestra 2ª imagen; marca, nombre, precio tachado + precio, cuotas en verde, estado de stock, "+ Sumar a consulta".
- Animaciones (GSAP + ScrollTrigger): carrusel automático de banners, aparición de tarjetas al hacer scroll, header que se compacta y queda fijo, drawer deslizante, contador animado, skeletons al cargar. Todas respetan `prefers-reduced-motion`.
- Mobile‑first; navegación móvil con menú lateral y barra de búsqueda accesible.

## 8. Qué queda en manos del constructor

- Tipografías, escala tipográfica, íconos, sistema de espaciado y paleta derivada de los colores del logo.
- Cómo se comparten header/footer entre páginas sin build (duplicado vs. inyección por JS), cuidando que no haya saltos de layout visibles y que mapee bien a `header.php`/`footer.php`.
- Nombre del repositorio y configuración de GitHub Pages.
- Elección exacta de productos de Mercado Libre por categoría y redacción de descripciones.
- Diseño de los placeholders de imagen.
- Direcciones/horarios reales de las sucursales si son públicos; si no, datos de ejemplo marcados.
- Contenido de banners y textos institucionales (registro profesional).
- Mapa: embed liviano y diferido, o imagen + link a Google Maps.

## 9. Decisiones tomadas por Claude (a revisar)

- Una sola web (sin hub de sucursales), con sucursales como información de servicio.
- Lista de consulta en lugar de carrito.
- Favoritos, comparador y vista rápida.
- `noindex` en la demo, porque GitHub Pages es público.
- Formato de datos de la WooCommerce Store API.
- Marcado con forma de plantillas WooCommerce; en la demo se genera desde JSON, en WP desde PHP (§7.3).
- Favoritos como pestaña del panel lateral, sin página propia.

## 10. Fases

1. **Fase 1 — Página completa:** todas las páginas y funciones de §7 con productos de muestra y marca aplicada, pulida en celular y escritorio. Incluye lo mínimo para que no se trabe en un celular común: imágenes diferidas, sin saltos de layout, animaciones solo con `transform`/`opacity`.
2. **Fase 2 — Optimización:** peso de imágenes y formatos, carga diferida, auditoría Lighthouse/accesibilidad, pruebas en dispositivos reales, ajustes de rendimiento en celulares de gama media.
3. **Después (fuera de este documento):** fotos reales del usuario, pase a tema WordPress/WooCommerce.
