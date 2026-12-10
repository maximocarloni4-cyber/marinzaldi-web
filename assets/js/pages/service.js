// Servicio técnico: el formulario arma el mensaje y abre WhatsApp. En WordPress: page-servicio-tecnico.php.
import { serviceMessage, waLink } from '../core/whatsapp.js';
import { icon } from '../ui/icons.js';

const MESSAGES = {
  nombre: { valueMissing: 'Escribí tu nombre.' },
  producto: { valueMissing: 'Contanos qué producto es.' },
  sucursal: { valueMissing: 'Elegí la sucursal donde lo vas a llevar o retirar.' },
  problema: { valueMissing: 'Describí brevemente qué le pasa.', tooShort: 'Contanos un poco más (al menos 10 caracteres).' },
};

function errorFor(field) {
  const v = field.validity;
  if (v.valid) return '';
  const m = MESSAGES[field.name] ?? {};
  if (v.valueMissing) return m.valueMissing ?? 'Completá este campo.';
  if (v.tooShort) return m.tooShort ?? 'El texto es muy corto.';
  return 'Revisá este dato.';
}

function showError(field) {
  const msg = errorFor(field);
  const out = document.getElementById(`${field.id}-err`);
  if (out) out.textContent = msg;
  field.setAttribute('aria-invalid', String(Boolean(msg)));
  return !msg;
}

export function init({ site }) {
  const form = document.querySelector('[data-service-form]');
  const done = form.querySelector('[data-service-done]');
  form.querySelector('[data-icon-whatsapp]').insertAdjacentHTML('afterbegin', icon('whatsapp', { size: 20 }));
  const fields = [...form.querySelectorAll('[required]')];
  fields.forEach((f) => f.addEventListener('blur', () => { if (f.getAttribute('aria-invalid')) showError(f); }));
  fields.forEach((f) => f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') showError(f); }));

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const problema = form.problema.value.trim();
    // minlength no aplica a valores puestos por script; se valida a mano también.
    form.problema.setCustomValidity(problema && problema.length < 10 ? 'corto' : '');
    const results = fields.map(showError);
    if (form.problema.validity.customError) {
      document.getElementById('sf-problema-err').textContent = MESSAGES.problema.tooShort;
      form.problema.setAttribute('aria-invalid', 'true');
    }
    const firstBad = fields.find((f, i) => !results[i] || !f.validity.valid);
    if (firstBad) { firstBad.focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    const url = waLink(site.whatsapp, serviceMessage(data));
    window.open(url, '_blank', 'noopener');
    done.hidden = false;
    done.innerHTML = `Listo. Si WhatsApp no se abrió, <a href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noopener">tocá acá para enviar el pedido</a>.`;
  });
}
