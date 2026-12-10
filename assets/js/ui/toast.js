import { icon } from './icons.js';

export function showToast(message, { action, iconName = 'check', duration = 3600 } = {}) {
  const region = document.querySelector('[data-toasts]');
  if (!region) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon(iconName, { size: 18 })}<span class="toast__msg"></span>`;
  el.querySelector('.toast__msg').textContent = message;
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast__action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => { action.onClick(); dismiss(); });
    el.append(btn);
  }
  region.append(el);
  while (region.children.length > 3) region.firstElementChild.remove();
  let timer = setTimeout(dismiss, duration);
  el.addEventListener('mouseenter', () => clearTimeout(timer));
  el.addEventListener('mouseleave', () => { timer = setTimeout(dismiss, 1800); });
  function dismiss() {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 300);
  }
}
