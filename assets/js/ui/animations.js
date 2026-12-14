// Animaciones con GSAP (si está disponible). Todo es no-op con reduced-motion.
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsapReady = () => typeof window.gsap !== 'undefined' && !reduce();

/** Aparición escalonada de elementos la primera vez que entran en pantalla. */
export function reveal(targets, { y = 18, stagger = 0.06, start = 'top 88%' } = {}) {
  if (document.documentElement.classList.contains('lite')) return; // Vidriera: sin animaciones de entrada
  const els = typeof targets === 'string' ? [...document.querySelectorAll(targets)] : [...targets];
  if (!els.length || !gsapReady()) return;
  const { gsap } = window;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  gsap.set(els, { opacity: 0, y });
  if (!window.ScrollTrigger) { gsap.to(els, { opacity: 1, y: 0, stagger, duration: 0.5, ease: 'power2.out' }); return; }
  window.ScrollTrigger.batch(els, {
    start,
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, stagger, duration: 0.55, ease: 'power2.out', overwrite: true }),
  });
}

/** Secuencia de entrada del primer pantallazo: un único momento orquestado. */
export function intro(root) {
  if (document.documentElement.classList.contains('lite')) return;
  if (!root || !gsapReady()) return;
  const { gsap } = window;
  const slide = root.querySelector('.hero-slide.is-active') ?? root.querySelector('.hero-slide');
  const parts = slide ? slide.querySelectorAll('.hero-slide__kicker, .hero-slide__title, .hero-slide__text, .hero-slide__cta') : [];
  const art = slide?.querySelector('.hero-slide__art');
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from(root, { opacity: 0, y: 12, duration: 0.5 })
    .from(parts, { opacity: 0, y: 22, stagger: 0.08, duration: 0.6 }, '-=0.2');
  if (art) tl.from(art, { opacity: 0, x: 40, scale: 0.96, duration: 0.8 }, '<0.05');
}

/** Cuenta hasta un número cuando el elemento entra en pantalla. */
export function countUp(el, to, { duration = 1.4, suffix = '' } = {}) {
  const fmt = (n) => Math.round(n).toLocaleString('es-AR') + suffix;
  if (!gsapReady()) { el.textContent = fmt(to); return; }
  const { gsap } = window;
  const obj = { n: 0 };
  el.textContent = fmt(0);
  const run = () => gsap.to(obj, { n: to, duration, ease: 'power1.out', onUpdate: () => { el.textContent = fmt(obj.n); } });
  if (window.ScrollTrigger) {
    gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: run });
  } else run();
}
