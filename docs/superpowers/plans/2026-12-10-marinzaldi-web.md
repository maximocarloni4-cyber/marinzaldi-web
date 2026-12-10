# Web Marinzaldi — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Demo estática de la tienda Marinzaldi (catálogo con consulta por WhatsApp), publicada en GitHub Pages y estructurada para pasar a un tema WordPress/WooCommerce.

**Architecture:** Páginas HTML estáticas, una por plantilla WP futura, con header/footer compartidos que un script local (`tools/sync-partials.mjs`) copia dentro de cada página (sin build en CI). Lógica pura en módulos ES (`assets/js/core/`) testeados con `node --test`; plantillas que devuelven HTML con la forma de WooCommerce (`assets/js/ui/templates.js`); comportamiento por delegación de eventos sobre atributos `data-action` (reutilizable en WP). Datos en JSON con forma de la WooCommerce Store API.

**Tech Stack:** HTML, CSS (custom properties), JavaScript ES modules sin framework, GSAP 3 + ScrollTrigger por CDN, Node 24 (`node:test`) solo para tests y herramientas locales, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-10-marinzaldi-web-design.md`

## Global Constraints

- Copy en español rioplatense (voseo), registro **profesional de retail**; nada de tono "somos tus vecinos".
- WhatsApp único: `5493411234567` (se muestra como "341 123‑4567"), definido solo en `data/site.json`.
- Productos: nombres, precios y especificaciones **solo de mercadolibre.com.ar**; descripciones redactadas desde cero; **ninguna foto de ML ni de Instagram** (solo el logo y colores de Instagram). Cada producto lleva `extensions.marinzaldi.sample: true`.
- Stock: nunca mostrar cantidades. Estados exactos: "Disponible", "Pocas unidades", "Sin stock".
- Sin pagos, checkout, envíos ni cuentas. Única modalidad: "Retiro en sucursal".
- Todas las páginas llevan `<meta name="robots" content="noindex, nofollow">`; `robots.txt` con `Disallow: /`.
- Única dependencia de runtime: GSAP 3 + ScrollTrigger por CDN (jsDelivr). Sin frameworks.
- Animaciones solo con `transform`/`opacity`; con `prefers-reduced-motion: reduce` no hay animaciones de movimiento.
- Mobile‑first; debe verse pulido en 375px y en 1440px. Imágenes con `loading="lazy"` (salvo las del primer pantallazo) y `width`/`height` o `aspect-ratio` para evitar saltos de layout.
- Departamentos/categorías exactos de spec §7.2.

## Review Focus

1. **`producto.html?id=` inexistente o vacío** → mensaje "No encontramos este producto" con buscador y link al catálogo; nunca pantalla en blanco ni "undefined". (Test en Task 10.)
2. **`localStorage` corrupto o inaccesible** (modo privado, JSON roto) → listas arrancan vacías y el sitio funciona. (Test en Task 4.)
3. **Producto guardado en consulta/favoritos/comparador que ya no existe en los datos** → se ignora sin romper el render ni el mensaje de WhatsApp. (Test en Task 4: `resolveItems`.)
4. **Búsqueda con mayúsculas, tildes o sin resultados** ("AUTOMATICO" encuentra "automático") → coincidencia insensible a tildes/mayúsculas; estado vacío con sugerencias. (Test en Task 3.)
5. **Comparador lleno (4º producto) o productos de distinta categoría** → el 4º se rechaza con aviso; comparar categorías distintas se permite y los atributos faltantes muestran "—". (Tests en Task 4 y Task 11.)

---

## Estructura de archivos

```
index.html  categoria.html  producto.html  comparar.html  sucursales.html
servicio-tecnico.html  financiacion.html  marcas.html  nosotros.html  404.html
robots.txt  package.json  .nojekyll  README.md
partials/header.html          → header.php (header, mega‑menú, buscador, nav móvil)
partials/footer.html          → footer.php (footer + drawer + barra comparador + modal vista rápida + WhatsApp flotante + toasts + scripts)
tools/sync-partials.mjs       copia partials dentro de cada página entre marcadores
tools/serve.mjs               servidor estático local (sin dependencias)
data/site.json  data/categories.json  data/products.json
assets/css/tokens.css  base.css  components.css  pages.css
assets/img/brand/logo.(svg|png)   assets/img/placeholders/<category-slug>.svg
assets/js/core/format.js  stock.js  installments.js  catalog.js  store.js  whatsapp.js  data.js
assets/js/ui/templates.js  header.js  drawer.js  compare-bar.js  quickview.js  carousel.js  animations.js  toast.js
assets/js/pages/home.js  catalog.js  product.js  compare.js  service.js  brands.js  branches.js
assets/js/app.js              boot: UI global + módulo de página según <body data-page="…">
tests/*.test.mjs
```

---

### Task 1: Repositorio, herramientas y sincronización de partials

**Files:**
- Create: `package.json`, `.gitignore`, `.nojekyll`, `robots.txt`, `README.md`, `tools/sync-partials.mjs`, `tools/serve.mjs`, `.claude/launch.json`, `tests/sync-partials.test.mjs`

**Interfaces:**
- Produces: `syncPartial(html: string, name: string, content: string) -> string` (exportada desde `tools/sync-partials.mjs`). Reemplaza todo lo que haya entre `<!-- @partial:NAME -->` y `<!-- /@partial:NAME -->` por `\n` + content + `\n`, conservando los marcadores. Si los marcadores no están, devuelve el html sin cambios. Ejecutado como script (`node tools/sync-partials.mjs`) aplica `header` y `footer` a todos los `*.html` de la raíz.
- Produces: `npm test` → `node --test tests/`; `npm run sync` → sync de partials; `npm run serve` → `tools/serve.mjs` en puerto 4173 (sirve la raíz, `404.html` para rutas inexistentes, MIME correctos para html/css/js/json/svg/png/jpg/webp).

- [ ] **Step 1:** `git init -b main`; crear `package.json` (`"type": "module"`, `"private": true`, scripts `test`, `sync`, `serve`), `.gitignore` (`node_modules/`), `.nojekyll`, `robots.txt` (`User-agent: *` / `Disallow: /`).
- [ ] **Step 2: Test que falla** — `tests/sync-partials.test.mjs`:
  - `syncPartial('a<!-- @partial:header -->OLD<!-- /@partial:header -->b', 'header', 'NEW')` === `'a<!-- @partial:header -->\nNEW\n<!-- /@partial:header -->b'`
  - aplicarlo dos veces da el mismo resultado (idempotente)
  - sin marcadores → devuelve la entrada igual
  - con `header` y `footer` en el mismo html, solo cambia el pedido
- [ ] **Step 3:** `npm test` → FAIL (módulo inexistente).
- [ ] **Step 4:** Implementar `tools/sync-partials.mjs` (export + ejecución como script si `import.meta.url` coincide con `process.argv[1]`) y `tools/serve.mjs`.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** `.claude/launch.json` con configuración `marinzaldi` (`node tools/serve.mjs`, puerto 4173). README breve (cómo servir, testear, sincronizar, mapa a WP de spec §7.1).
- [ ] **Step 7: Commit** — `git add -A` (incluye `docs/`) · `git commit -m "chore: estructura inicial, sync de partials y servidor local"`.

---

### Task 2: Marca, tokens y estilos base

**Files:**
- Create: `assets/img/brand/logo.*`, `assets/css/tokens.css`, `assets/css/base.css`, `assets/img/placeholders/*.svg` (uno por slug de categoría de spec §7.2 + `default.svg`)

**Interfaces:**
- Produces (CSS custom properties en `:root`, usadas por todo el resto): `--brand-500` (color principal del logo), `--brand-600`, `--brand-700`, `--brand-50`, `--accent-500` (secundario del logo, si existe), `--ink-900/700/500/300`, `--surface-0/50/100`, `--success-600` (cuotas, Disponible), `--warning-600` (Pocas unidades), `--muted-500` (Sin stock), `--danger-600` (badge −%), `--radius-sm/md/lg`, `--shadow-sm/md/lg`, `--space-1…10`, `--font-sans`, `--font-display`, `--fs-xs…3xl`, `--container: 1280px`, `--header-h`, `--ease-out`.
- Produces (clases base): `.container`, `.visually-hidden`, `.btn` + `.btn--primary|--secondary|--ghost|--whatsapp`, `.chip`, `.skeleton`.

- [ ] **Step 1: Logo y colores.** Con Claude in Chrome, abrir la pestaña del Instagram de Marinzaldi que dejó el usuario; obtener la imagen de perfil (logo) en la mayor resolución disponible y guardarla en `assets/img/brand/`. Extraer 2–3 colores dominantes del logo (p. ej. con un `<canvas>` en la página o leyendo el archivo). **No tomar ninguna otra imagen.** Si Chrome no está conectado: pedirle al usuario que lo conecte; mientras tanto usar paleta provisoria (azul `#0B4F9C` / acento `#F2A900`) y un wordmark de texto, y dejar anotado en README que falta el logo.
- [ ] **Step 2:** Leer la skill `frontend-design:frontend-design` y la skill `ui-ux-pro-max` para elegir tipografías (Google Fonts, máx. 2 familias, `display=swap`) y escalas. Escribir `tokens.css` con los nombres exactos de arriba; derivar la escala de marca del color del logo; verificar contraste AA de texto sobre `--brand-500`.
- [ ] **Step 3:** `base.css`: reset moderno, tipografía, `.container`, botones, chips, skeleton (shimmer con `transform`), foco visible, `@media (prefers-reduced-motion: reduce)` que anula transiciones de movimiento.
- [ ] **Step 4:** Placeholders SVG por categoría (ícono lineal del producto sobre fondo `--surface-50`, proporción 1:1, liviano < 3 KB).
- [ ] **Step 5: Verificación:** página temporal `scratch` (no commitear) que muestre botones/chips/placeholders en 375px y 1440px vía preview; contraste OK.
- [ ] **Step 6: Commit** — `git commit -m "feat: identidad de marca, tokens y estilos base"`.

---

### Task 3: Lógica pura — formato, stock, cuotas, catálogo

**Files:**
- Create: `assets/js/core/format.js`, `stock.js`, `installments.js`, `catalog.js`
- Test: `tests/format.test.mjs`, `tests/stock.test.mjs`, `tests/installments.test.mjs`, `tests/catalog.test.mjs`

**Interfaces (Produces):**
- `format.js`: `priceValue(prices, field = 'price') -> number` (`Number(prices[field]) / 10 ** prices.currency_minor_unit`); `formatARS(value: number) -> string` (`"$ 1.104.999"`, sin decimales, separador de miles `.`, espacio normal tras `$`); `discountPercent(prices) -> number | null` (redondeado; `null` si `sale_price` vacío o igual a `regular_price`); `escapeHtml(str) -> string`.
- `stock.js`: `stockStatus(product) -> { key: 'instock' | 'low' | 'out', label: 'Disponible' | 'Pocas unidades' | 'Sin stock' }`.
- `installments.js`: `bestPlan(amount: number, plans: Plan[]) -> { count, perInstallment, label } | null`; `Plan = { count: number, interestFree: boolean, minAmount?: number, cards: string[] }`. Elige el mayor `count` con `interestFree` y `amount >= (minAmount ?? 0)`. `perInstallment = Math.round(amount / count)`; `label = "${count} cuotas sin interés de ${formatARS(perInstallment)}"`.
- `catalog.js`: `normalize(str) -> string` (minúsculas, sin tildes, espacios colapsados); `searchProducts(products, q) -> Product[]` (cada token de `q` debe aparecer en `name + brands[].name + categories[].name + short_description` normalizados; `q` vacío → todos); `descendantCategoryIds(categories, slug) -> number[]` (incluye el propio); `filterProducts(products, { categoryIds?, brands?, min?, max?, inStockOnly? }) -> Product[]` (`brands` = slugs; precio con `priceValue`); `sortProducts(products, key: 'relevance' | 'price-asc' | 'price-desc' | 'name') -> Product[]` (no muta; `relevance` = orden original, con sin stock al final); `facets(products) -> { brands: { slug, name, count }[], price: { min, max } }`.

- [ ] **Step 1: Tests que fallan** con estos casos exactos:
  - `formatARS(1104999)` === `"$ 1.104.999"`; `formatARS(0)` === `"$ 0"`.
  - `priceValue({price:'110499900', currency_minor_unit:2})` === `1104999`.
  - `discountPercent({regular_price:'129999900', sale_price:'110499900', currency_minor_unit:2})` === `15`; sin `sale_price` → `null`.
  - `escapeHtml('<a "x">&')` === `'&lt;a &quot;x&quot;&gt;&amp;'`.
  - `stockStatus({is_in_stock:false})` → `out`/"Sin stock"; `{is_in_stock:true, low_stock_remaining:2}` → `low`/"Pocas unidades"; `{is_in_stock:true, low_stock_remaining:null}` → `instock`/"Disponible".
  - `bestPlan(1104999, [{count:3,interestFree:true,cards:[]},{count:12,interestFree:true,minAmount:100000,cards:[]},{count:18,interestFree:false,cards:[]}])` → `{count:12, perInstallment:92083, label:'12 cuotas sin interés de $ 92.083'}`; `bestPlan(50000, mismos planes)` → count 3; `bestPlan(1000, [])` → `null`.
  - `searchProducts` con producto "Lavarropas Automático Drean" encuentra `"AUTOMATICO drean"` y `"lavarropas"`; `"heladera samsung"` no lo encuentra; `""` devuelve todos.
  - `descendantCategoryIds` del slug de un departamento incluye las categorías hijas.
  - `filterProducts` con `inStockOnly` excluye `is_in_stock:false`; con `min/max` respeta límites inclusivos.
  - `sortProducts(…,'price-asc')` ordena ascendente y no muta el arreglo original; `relevance` deja los sin stock al final.
  - `facets` cuenta marcas y devuelve min/max correctos.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar los cuatro módulos (sin acceso al DOM: deben importarse desde Node).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: lógica de precios, stock, cuotas y catálogo"`.

---

### Task 4: Listas persistentes y mensajes de WhatsApp

**Files:**
- Create: `assets/js/core/store.js`, `assets/js/core/whatsapp.js`
- Test: `tests/store.test.mjs`, `tests/whatsapp.test.mjs`

**Interfaces (Produces):**
- `store.js`: `createListStore(key: string, { max?: number, storage?: Storage }) -> { get(): number[], has(id): boolean, add(id): 'added' | 'exists' | 'full', remove(id): void, toggle(id): 'added' | 'removed' | 'full', clear(): void, subscribe(fn: (ids:number[]) => void): () => void }`. Storage por defecto `globalThis.localStorage`; si falta o lanza, usa memoria. JSON corrupto o no‑arreglo → `[]`. Instancias de la app (en `app.js`): `inquiry` (`'mz:inquiry'`, sin máx.), `favorites` (`'mz:favorites'`), `compare` (`'mz:compare'`, `max: 3`).
- `store.js`: `resolveItems(ids: number[], products: Product[]) -> Product[]` (mantiene orden de `ids`, descarta los inexistentes).
- `whatsapp.js`: `waLink(number, text) -> string` = `https://wa.me/${number}?text=${encodeURIComponent(text)}`; `productLine(product, url) -> string`; `inquiryMessage(lines: {name, price: number, url}[]) -> string`; `singleMessage({name, price, url}) -> string`; `serviceMessage({ nombre, producto, marca, problema, sucursal }) -> string`.
  Texto exacto:
  - `singleMessage`: `Hola Marinzaldi! Quiero consultar por: ${name} (${formatARS(price)}).\n${url}`
  - `inquiryMessage`: `Hola Marinzaldi! Quiero consultar por estos productos:\n\n` + por ítem `${i}. ${name} — ${formatARS(price)}\n${url}` separados por `\n\n` + `\n\n¿Me confirman disponibilidad y formas de pago?`
  - `serviceMessage`: `Hola Marinzaldi! Necesito servicio técnico.\n\nNombre: …\nProducto: …\nMarca: …\nSucursal: …\nProblema: …` (líneas vacías se omiten).

- [ ] **Step 1: Tests que fallan:** storage falso (objeto con `getItem/setItem`); `add` dos veces → `'exists'`; `compare` con 3 ítems → `add` devuelve `'full'` y no agrega; storage con `'{oops'` → `get()` `[]`; storage cuyo `getItem` lanza → funciona en memoria; `subscribe` recibe la lista tras `add` y deja de recibir tras desuscribir; `resolveItems([3,99,1], [{id:1},{id:3}])` → ids `[3,1]`; `waLink('5493411234567','a b')` === `'https://wa.me/5493411234567?text=a%20b'`; `inquiryMessage` con 2 ítems === texto exacto de arriba; `serviceMessage` omite `marca` vacía.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: listas persistentes y mensajes de WhatsApp"`.

---

### Task 5: Datos — sitio, categorías y productos de muestra

**Files:**
- Create: `data/site.json`, `data/categories.json`, `data/products.json`, `assets/js/core/data.js`
- Test: `tests/data.test.mjs`

**Interfaces:**
- `categories.json`: `[{ id, name, slug, parent (0 = departamento), icon }]` — departamentos y categorías exactos de spec §7.2.
- `site.json`: `{ name, whatsapp: "5493411234567", whatsappDisplay: "341 123-4567", branches: [{ id: "zavalla" | "perez", name, address, city, phone, hours: [{ days, hours }], mapsUrl, sample: boolean }], plans: Plan[], cards: string[], banners: [{ id, eyebrow, title, text, cta: { label, href }, image?, theme }], highlights: [{ icon, title, text }], brands: [{ slug, name }], ownFinancing: { title, text, sample: true } }`.
- `products.json`: arreglo Store API: `id` (desde 101), `name`, `slug`, `permalink` (`producto.html?id=ID`), `short_description`, `description` (HTML simple: `<p>`, `<ul>`), `prices { price, regular_price, sale_price, currency_code: "ARS", currency_minor_unit: 2 }`, `images: []`, `categories: [{ id, name, slug }]` (categoría hoja), `brands: [{ id, name, slug }]`, `attributes: [{ name, terms: [{ name }] }]`, `is_in_stock`, `low_stock_remaining`, `extensions: { marinzaldi: { sample: true, featured: boolean } }`.
- `data.js` (Produces): `loadSite() -> Promise<Site>`, `loadCategories() -> Promise<Category[]>`, `loadProducts() -> Promise<Product[]>` (fetch con caché en memoria; ruta relativa `data/…`), `productUrl(product) -> string`, `categoryUrl(slug) -> string` (`categoria.html?cat=slug`), `getProduct(products, id) -> Product | undefined`.

- [ ] **Step 1: Test que falla** `tests/data.test.mjs` (lee los JSON con `fs`): cada producto tiene los campos de arriba; `id` únicos; cada categoría de producto existe en `categories.json` y es hoja; cada categoría hoja tiene ≥ 2 productos; total entre 24 y 32; precios son strings de enteros; si `sale_price` no vacío entonces `< regular_price`; hay al menos 2 con `low_stock_remaining` no nulo y al menos 1 sin stock; todos `extensions.marinzaldi.sample === true`; ≥ 6 `featured`; `site.whatsapp === "5493411234567"`; marcas de productos existen en `site.brands`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Relevar productos** en el navegador integrado (`mcp__Claude_Browser__*`) solo en `mercadolibre.com.ar`: por cada categoría hoja, 2–3 productos de marcas reconocidas (motos: 2–3 modelos 110–150 cc). Tomar nombre, precio, precio anterior si hay, y especificaciones técnicas (6–10 atributos). **No copiar fotos ni textos de descripción.** Si aparece un captcha o login, detenerse y avisar al usuario (no saltearlo).
- [ ] **Step 4:** Escribir los JSON; redactar `short_description` (1 línea) y `description` (2 párrafos + lista de puntos clave) propios, tono profesional. Sucursales: buscar en la web direcciones/horarios públicos de Marinzaldi en Zavalla y Pérez; si no aparecen, usar datos de ejemplo con `sample: true`. Planes de ejemplo: 3, 6 y 12 cuotas sin interés (12 con `minAmount: 100000`).
- [ ] **Step 5:** Implementar `data.js`.
- [ ] **Step 6:** `npm test` → PASS.
- [ ] **Step 7: Commit** — `git commit -m "feat: datos de sitio, categorías y productos de muestra"`.

---

### Task 6: Plantillas HTML (forma WooCommerce)

**Files:**
- Create: `assets/js/ui/templates.js`
- Test: `tests/templates.test.mjs`

**Interfaces:**
- Consumes: Task 3 (`priceValue`, `formatARS`, `discountPercent`, `escapeHtml`, `stockStatus`, `bestPlan`), Task 5 (`productUrl`).
- Produces (todas devuelven string HTML):
  - `productImage(product, { index = 0, eager = false }) -> string` — usa `images[index].src` o `assets/img/placeholders/<category-slug>.svg` (o `default.svg`); siempre `alt`, `width`, `height`, `loading`.
  - `stockBadge(product)` → `<span class="stock stock--{key}">{label}</span>`.
  - `priceBlock(product, plans)` → precio anterior tachado (si oferta), precio actual, cuotas (`.price__installments`).
  - `productCard(product, { plans, eager? })` → raíz `<article class="product-card" data-product-id="{id}">` con link a `productUrl`, badge `−{n}%` si hay descuento, botones `data-action="favorite-toggle"`, `data-action="compare-toggle"`, `data-action="quickview"`, `data-action="inquiry-add"` (todos con `data-product-id` y `aria-label`/`aria-pressed`); sin stock → botón de consulta igual disponible con texto "Consultar ingreso".
  - `specsTable(product)` → `<table class="specs">` filas `attributes`.
  - `emptyState({ title, text, actionHtml })`.
  - `skeletonCards(n)`.
- Clases según WooCommerce donde existan (`.price`, `.product`, `del`/`ins` en precios) para facilitar el paso a `content-product.php`.

- [ ] **Step 1: Tests que fallan:** `productCard` contiene `data-product-id="101"`, los cuatro `data-action`, `href="producto.html?id=101"`, "−15%" cuando corresponde, "Pocas unidades" cuando `low_stock_remaining`, "12 cuotas sin interés"; nombre con `<script>` sale escapado; sin `images` usa placeholder de su categoría; sin stock muestra "Consultar ingreso"; `specsTable` tiene una fila por atributo.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat: plantillas de producto con forma WooCommerce"`.

---

### Task 7: Header, footer y UI global

**Files:**
- Create: `partials/header.html`, `partials/footer.html`, `assets/css/components.css`, `assets/js/app.js`, `assets/js/ui/header.js`, `drawer.js`, `compare-bar.js`, `quickview.js`, `toast.js`; los 10 HTML de página como cascarones (`<body data-page="home|catalog|product|compare|branches|service|financing|brands|about|404">`, marcadores de partials, `<main id="main">`, meta noindex, CSS, GSAP CDN `defer`, `<script type="module" src="assets/js/app.js">`).

**Interfaces:**
- Consumes: Tasks 3–6.
- Produces:
  - `app.js`: crea `stores = { inquiry, favorites, compare }`; carga datos; inicializa header/drawer/compare-bar/quickview/toast; delega clics por `data-action` (`inquiry-add`, `inquiry-remove`, `favorite-toggle`, `compare-toggle`, `quickview`, `open-drawer`, `whatsapp-single`); refleja estado en todos los botones con `aria-pressed`; importa dinámicamente `pages/<page>.js` y llama `init({ site, categories, products, stores })`.
  - `toast.js`: `showToast(message: string, { action? }) -> void`.
  - `drawer.js`: `initDrawer(ctx)`, `openDrawer(tab: 'inquiry' | 'favorites')`. Pestañas Consulta/Favoritos; ítems con imagen, nombre, precio, quitar; total de ítems; botón "Enviar consulta por WhatsApp" (`inquiryMessage` + `waLink`, abre en nueva pestaña); estado vacío.
  - `compare-bar.js`: barra inferior visible con ≥ 1 producto; muestra miniaturas, "Comparar (n)" → `comparar.html`; al intentar un 4º → toast "Podés comparar hasta 3 productos".
  - `quickview.js`: `openQuickview(id)` — modal accesible (foco atrapado, Esc, clic fuera) con imagen, precio, stock, short_description, acciones y link "Ver ficha completa".
  - `header.js`: barra superior de servicio (retiro en sucursal · WhatsApp · sucursales), logo, buscador con sugerencias en vivo (máx. 6 productos + categorías coincidentes, teclado ↑↓ Enter Esc, envía a `categoria.html?q=`), íconos favoritos y consulta con contador animado, mega‑menú por departamento (hover en escritorio, clic/teclado accesible), nav móvil lateral; clase `.is-compact` al hacer scroll > 80px.
  - Footer: departamentos, institucional (Sucursales, Servicio técnico, Financiación, Marcas, Nosotros), sucursales resumidas, WhatsApp, medios de pago, aviso "Sitio de demostración — precios y productos de muestra".
  - Botón flotante WhatsApp (mensaje genérico).
- [ ] **Step 1:** Escribir partials y cascarones; `npm run sync`; verificar que las 10 páginas contienen header y footer.
- [ ] **Step 2:** Implementar CSS de componentes y módulos JS.
- [ ] **Step 3: Verificación** (preview `marinzaldi`, 375px y 1440px): buscador sugiere "Heladera" al tipear "hela"; sumar a consulta desde un botón actualiza el contador y el drawer, y persiste al recargar; el link de WhatsApp del drawer contiene `wa.me/5493411234567` y el texto de `inquiryMessage`; 4º en comparador muestra toast; quick view abre/cierra con Esc y devuelve el foco; nav móvil abre y cierra; sin errores en consola.
- [ ] **Step 4: Commit** — `git commit -m "feat: header, footer, drawer de consulta, comparador y vista rápida"`.

---

### Task 8: Inicio

**Files:**
- Create: `assets/js/pages/home.js`, `assets/js/ui/carousel.js`, `assets/js/ui/animations.js`; Modify: `index.html`, `assets/css/pages.css`

**Interfaces:**
- Produces: `initCarousel(root: HTMLElement, { interval = 6000 }) -> { destroy() }` (autoplay que se pausa en hover/foco/pestaña oculta, flechas, puntos, swipe táctil, `aria-roledescription="carousel"`, sin autoplay con reduced‑motion). `animations.js`: `reveal(selector | elements, opts?)` (aparición escalonada con ScrollTrigger; no‑op si `window.gsap` falta o reduced‑motion), `countUp(el, to)`.
- Secciones en orden: carrusel de banners (`site.banners`) · departamentos/categorías con íconos · "Destacados" (`featured`) · "Ofertas" (con `sale_price`) · vitrina **Motos** (bloque propio, fondo oscuro/marca) · "Por qué Marinzaldi" (`site.highlights`: retiro en el día, garantía oficial, servicio técnico, financiación) · franja de marcas · sucursales (2 tarjetas con link a `sucursales.html`).
- [ ] **Step 1:** Implementar; los productos se renderizan con `productCard`, primero `skeletonCards` mientras cargan.
- [ ] **Step 2: Verificación** (375 y 1440): carrusel avanza solo y por swipe; con `prefers-reduced-motion` emulado no hay autoplay ni animaciones de aparición; no hay saltos de layout visibles al cargar; consola limpia.
- [ ] **Step 3: Commit** — `git commit -m "feat: página de inicio"`.

---

### Task 9: Catálogo y búsqueda

**Files:**
- Create: `assets/js/pages/catalog.js`; Modify: `categoria.html`, `assets/css/pages.css`

**Interfaces:**
- Consumes: `searchProducts`, `descendantCategoryIds`, `filterProducts`, `sortProducts`, `facets`, `productCard`, `emptyState`.
- Produces: estado en la URL: `cat`, `q`, `marca` (coma‑separado), `min`, `max`, `stock=1`, `orden` (`relevance|price-asc|price-desc|name`); `history.replaceState` al cambiar filtros (el link es compartible y el "atrás" no se llena de pasos).
- UI: migas, título (categoría, "Resultados para «q»" o "Todos los productos"), contador de resultados, filtros (categorías del departamento, marcas con conteo, rango de precio, "Solo con stock") en barra lateral de escritorio y panel deslizable en móvil, chips de filtros activos con "Limpiar", orden, grilla 2/3/4 columnas, estado vacío con sugerencias de categorías y link a WhatsApp.
- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Verificación:** `categoria.html?cat=electrodomesticos` muestra productos de sus 3 categorías; `?q=AUTOMATICO` encuentra lavarropas automáticos; `?q=zzzz` muestra estado vacío; filtros + orden se reflejan en la URL y sobreviven a recargar; panel de filtros móvil usable en 375px.
- [ ] **Step 3: Commit** — `git commit -m "feat: catálogo con filtros, orden y búsqueda"`.

---

### Task 10: Ficha de producto

**Files:**
- Create: `assets/js/pages/product.js`; Modify: `producto.html`, `assets/css/pages.css`

**Interfaces:**
- Consumes: `getProduct`, plantillas, `singleMessage`, `waLink`, stores.
- Produces (`core/catalog.js`, para poder testearla): `findRelated(product, products, n = 4) -> Product[]` — misma categoría primero, luego mismo departamento; excluye el propio; con stock primero.
- UI: migas; galería (imagen principal + miniaturas, zoom en hover escritorio, swipe en móvil; con un solo placeholder se oculta la tira de miniaturas); marca, nombre, estado de stock, precio, cuotas + "Ver planes" (link a `financiacion.html`); "Consultar ya por WhatsApp" (`singleMessage`), "Sumar a mi consulta", favorito, comparar; aviso "Retiro en sucursal Zavalla o Pérez"; puntos clave (`short_description`); pestañas/acordeón Descripción · Especificaciones (`specsTable`) · Garantía y retiro; relacionados (grilla de `productCard`); barra de acción fija inferior en móvil con precio + "Consultar"; `document.title` = nombre del producto.
- [ ] **Step 1: Test que falla** (`tests/catalog.test.mjs`): `findRelated` excluye el producto propio, prioriza misma categoría y devuelve ≤ n.
- [ ] **Step 2:** `npm test` → FAIL; implementar `findRelated`; `npm test` → PASS.
- [ ] **Step 3:** Implementar la página; `?id=` inexistente o ausente → `emptyState` "No encontramos este producto" + buscador + link al catálogo (Review Focus 1).
- [ ] **Step 4: Verificación:** `producto.html?id=101` completo en 375/1440; `?id=99999` y sin `id` muestran el estado vacío sin errores de consola; el link "Consultar ya" contiene nombre, precio y URL del producto.
- [ ] **Step 5: Commit** — `git commit -m "feat: ficha de producto"`.

---

### Task 11: Comparador

**Files:**
- Create: `assets/js/pages/compare.js`; Modify: `comparar.html`, `core/catalog.js`, `tests/catalog.test.mjs`

**Interfaces:**
- Produces (`core/catalog.js`): `compareMatrix(products) -> { rows: { name: string, values: string[], differs: boolean }[] }` — filas = unión de nombres de atributos en orden de aparición; valor faltante `"—"`; `differs` si no todos los valores son iguales. Primeras filas fijas: Precio, Cuotas, Stock, Marca.
- [ ] **Step 1: Test que falla:** dos productos con atributos distintos → la fila faltante tiene `"—"` y `differs: true`; atributos iguales → `differs: false`.
- [ ] **Step 2:** `npm test` → FAIL; implementar; `npm test` → PASS.
- [ ] **Step 3:** Página: columnas por producto (imagen, nombre, precio, acciones, quitar), tabla de `compareMatrix`, toggle "Resaltar diferencias", scroll horizontal con primera columna fija en móvil; 0 productos → estado vacío con link al catálogo.
- [ ] **Step 4: Verificación:** comparar heladera vs lavarropas muestra "—" donde corresponde; quitar actualiza barra y tabla; móvil usable.
- [ ] **Step 5: Commit** — `git commit -m "feat: comparador de productos"`.

---

### Task 12: Páginas institucionales

**Files:**
- Create: `assets/js/pages/service.js`, `brands.js`, `branches.js`; Modify: `sucursales.html`, `servicio-tecnico.html`, `financiacion.html`, `marcas.html`, `nosotros.html`, `404.html`, `assets/css/pages.css`

**Interfaces:** Consumes `serviceMessage`, `waLink`, `site.json`, `categoryUrl`.
- **Sucursales:** tarjeta por sucursal (dirección, horarios, teléfono, "Cómo llegar" → `mapsUrl`, WhatsApp); mapa como `<iframe loading="lazy">` de Google Maps insertado solo al hacer clic en "Ver mapa" (fachada liviana).
- **Servicio técnico:** qué se atiende, pasos del proceso, formulario (nombre, producto, marca, sucursal, problema; validación nativa + mensajes en español) que abre `waLink(site.whatsapp, serviceMessage(...))`.
- **Financiación:** tabla de planes (`site.plans`), tarjetas aceptadas, bloque financiación propia (`ownFinancing`), simulador: elegir un monto o un producto → cuotas por plan (usa `bestPlan`/división por plan). Aviso "Valores de ejemplo".
- **Marcas:** grilla de marcas (nombre tipográfico, sin logos de terceros) con conteo, link a `categoria.html?marca=slug`.
- **Nosotros:** historia (texto de ejemplo profesional, editable), cifras animadas con `countUp` (ejemplo), espacios para fotos del local/equipo (placeholder), valores.
- **404:** mensaje, buscador, accesos a departamentos.
- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Verificación:** formulario vacío no envía y muestra errores; completo abre `wa.me` con el mensaje exacto de `serviceMessage`; mapa no carga hasta el clic; marcas filtran el catálogo; 375/1440 sin desbordes; ruta inexistente en el servidor local sirve `404.html`.
- [ ] **Step 3: Commit** — `git commit -m "feat: páginas institucionales"`.

---

### Task 13: Pulido de animación, responsive y accesibilidad

**Files:** Modify: CSS y módulos de UI según hallazgos.

- [ ] **Step 1:** Leer la skill `web-design-guidelines` y revisar todas las páginas con ella.
- [ ] **Step 2:** Recorrer cada página en 375, 768, 1024 y 1440px (Playwright o navegador integrado): sin scroll horizontal, objetivos táctiles ≥ 44px, foco visible, `alt` en imágenes, labels en formularios, contraste AA, orden de tabulación lógico, `prefers-reduced-motion` respetado, animaciones fluidas (solo `transform`/`opacity`).
- [ ] **Step 3:** Corregir hallazgos; `npm test` → PASS; consola limpia en todas las páginas.
- [ ] **Step 4: Commit** — `git commit -m "fix: pulido responsive, accesibilidad y animaciones"`.

---

### Task 14: Publicación en GitHub Pages

- [ ] **Step 1:** `npm run sync` y `npm test` → PASS; `git status` limpio.
- [ ] **Step 2:** `gh repo create marinzaldi-web --public --source . --push` (cuenta `maximocarloni4-cyber`).
- [ ] **Step 3:** Activar Pages desde `main` / raíz: `gh api -X POST repos/maximocarloni4-cyber/marinzaldi-web/pages -f "source[branch]=main" -f "source[path]=/"`; esperar el primer deploy (`gh api repos/maximocarloni4-cyber/marinzaldi-web/pages` → `status: built`).
- [ ] **Step 4: Verificación** en `https://maximocarloni4-cyber.github.io/marinzaldi-web/`: todas las páginas cargan (rutas relativas correctas bajo el subpath), datos y CSS cargan, meta `noindex` presente, recorrido completo producto → consulta → WhatsApp en 375 y 1440.
- [ ] **Step 5:** Entregar la URL al usuario.
