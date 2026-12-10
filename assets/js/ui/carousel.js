// Carrusel accesible: autoplay que se pausa con hover/foco/pestaña oculta,
// flechas, puntos, swipe y botón de pausa. Sin autoplay con reduced-motion.
export function initCarousel(root, { interval = 6000 } = {}) {
  const track = root.querySelector('[data-hero-track]');
  const slides = [...track.children];
  const dotsBox = root.querySelector('[data-hero-dots]');
  const pauseBtn = root.querySelector('[data-hero-pause]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let timer = null;
  let userPaused = reduce;
  let hovered = false;

  dotsBox.innerHTML = slides.map((_, i) =>
    `<button type="button" class="hero__dot" aria-label="Ir a la novedad ${i + 1}"></button>`).join('');
  const dots = [...dotsBox.children];

  function go(i, { focus = false } = {}) {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(${-index * 100}%)`;
    slides.forEach((s, k) => {
      const on = k === index;
      s.setAttribute('aria-hidden', String(!on));
      s.inert = !on;
      s.classList.toggle('is-active', on);
    });
    dots.forEach((d, k) => d.setAttribute('aria-current', k === index ? 'true' : 'false'));
    if (focus) slides[index].querySelector('a, button')?.focus({ preventScroll: true });
  }
  const next = () => go(index + 1);
  const prev = () => go(index - 1);

  function schedule() {
    clearInterval(timer);
    timer = null;
    if (userPaused || hovered || document.hidden || slides.length < 2) return;
    timer = setInterval(next, interval);
  }
  function setPaused(p) {
    userPaused = p;
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Reanudar el carrusel' : 'Pausar el carrusel');
    pauseBtn.classList.toggle('is-paused', p);
    schedule();
  }

  root.querySelector('[data-hero-next]').addEventListener('click', () => { next(); schedule(); });
  root.querySelector('[data-hero-prev]').addEventListener('click', () => { prev(); schedule(); });
  dots.forEach((d, i) => d.addEventListener('click', () => { go(i); schedule(); }));
  pauseBtn.addEventListener('click', () => setPaused(!userPaused));
  root.addEventListener('mouseenter', () => { hovered = true; schedule(); });
  root.addEventListener('mouseleave', () => { hovered = false; schedule(); });
  root.addEventListener('focusin', () => { hovered = true; schedule(); });
  root.addEventListener('focusout', (ev) => { if (!root.contains(ev.relatedTarget)) { hovered = false; schedule(); } });
  const onVis = () => schedule();
  document.addEventListener('visibilitychange', onVis);

  // Swipe
  let startX = null;
  track.addEventListener('pointerdown', (ev) => { startX = ev.clientX; });
  track.addEventListener('pointerup', (ev) => {
    if (startX === null) return;
    const dx = ev.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); schedule(); }
  });
  track.addEventListener('pointercancel', () => { startX = null; });

  go(0);
  setPaused(userPaused);
  return {
    destroy() { clearInterval(timer); document.removeEventListener('visibilitychange', onVis); },
    go,
  };
}
