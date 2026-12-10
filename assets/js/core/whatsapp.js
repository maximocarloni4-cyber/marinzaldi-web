// Enlaces y mensajes prearmados de WhatsApp.
import { formatARS } from './format.js';

export function waLink(number, text) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function singleMessage({ name, price, url }) {
  return `Hola Marinzaldi! Quiero consultar por: ${name} (${formatARS(price)}).\n${url}`;
}

export function inquiryMessage(lines) {
  const items = lines.map((l, i) => `${i + 1}. ${l.name} — ${formatARS(l.price)}\n${l.url}`).join('\n\n');
  return `Hola Marinzaldi! Quiero consultar por estos productos:\n\n${items}\n\n¿Me confirman disponibilidad y formas de pago?`;
}

export function serviceMessage({ nombre, producto, marca, problema, sucursal }) {
  const rows = [['Nombre', nombre], ['Producto', producto], ['Marca', marca], ['Sucursal', sucursal], ['Problema', problema]]
    .filter(([, v]) => v && String(v).trim())
    .map(([k, v]) => `${k}: ${String(v).trim()}`);
  return `Hola Marinzaldi! Necesito servicio técnico.\n\n${rows.join('\n')}`;
}
