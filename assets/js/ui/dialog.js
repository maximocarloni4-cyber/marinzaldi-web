// Diálogos accesibles compartidos: menú móvil, drawer, vista rápida, filtros.
// Foco atrapado, Esc, clic en el fondo, bloqueo de scroll y devolución del foco.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
let current = null;

function overlay() { return document.querySelector('[data-overlay]'); }

export function openDialog(el, { onClose, initialFocus } = {}) {
  if (current?.el === el) return;
  if (current) closeDialog({ restoreFocus: false });
  const returnTo = document.activeElement;
  el.hidden = false;
  const ov = overlay();
  if (ov) { ov.hidden = false; }
  document.body.classList.add('has-dialog');
  requestAnimationFrame(() => {
    el.classList.add('is-open');
    ov?.classList.add('is-visible');
    const target = initialFocus ?? el.querySelector('[data-close-dialog]') ?? el.querySelector(FOCUSABLE);
    target?.focus({ preventScroll: true });
  });
  const onKey = (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); closeDialog(); }
    if (ev.key === 'Tab') {
      const items = [...el.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  };
  const onClick = (ev) => {
    if (ev.target.closest('[data-close-dialog]') || ev.target === el) closeDialog();
  };
  document.addEventListener('keydown', onKey);
  el.addEventListener('click', onClick);
  ov?.addEventListener('click', closeDialog, { once: true });
  current = { el, returnTo, onClose, onKey, onClick };
}

export function closeDialog({ restoreFocus = true } = {}) {
  if (!current) return;
  const { el, returnTo, onClose, onKey, onClick } = current;
  current = null;
  document.removeEventListener('keydown', onKey);
  el.removeEventListener('click', onClick);
  el.classList.remove('is-open');
  const ov = overlay();
  ov?.classList.remove('is-visible');
  document.body.classList.remove('has-dialog');
  const done = () => { if (!el.classList.contains('is-open')) el.hidden = true; if (ov && !current) ov.hidden = true; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  reduce ? done() : setTimeout(done, 300);
  onClose?.();
  if (restoreFocus && returnTo?.focus) returnTo.focus({ preventScroll: true });
}

export const isDialogOpen = (el) => current?.el === el;
