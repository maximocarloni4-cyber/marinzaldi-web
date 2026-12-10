import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waLink, singleMessage, inquiryMessage, serviceMessage } from '../assets/js/core/whatsapp.js';

test('waLink codifica el texto', () => {
  assert.equal(waLink('5493417489006', 'a b'), 'https://wa.me/5493417489006?text=a%20b');
});

test('singleMessage', () => {
  assert.equal(
    singleMessage({ name: 'Heladera X', price: 1104999, url: 'https://x/p?id=1' }),
    'Hola Marinzaldi! Quiero consultar por: Heladera X ($\u00a01.104.999).\nhttps://x/p?id=1',
  );
});

test('inquiryMessage con dos ítems', () => {
  const text = inquiryMessage([
    { name: 'Heladera X', price: 1104999, url: 'https://x/1' },
    { name: 'Lavarropas Y', price: 700000, url: 'https://x/2' },
  ]);
  assert.equal(text,
    'Hola Marinzaldi! Quiero consultar por estos productos:\n\n' +
    '1. Heladera X — $\u00a01.104.999\nhttps://x/1\n\n' +
    '2. Lavarropas Y — $\u00a0700.000\nhttps://x/2' +
    '\n\n¿Me confirman disponibilidad y formas de pago?');
});

test('serviceMessage omite campos vacíos', () => {
  assert.equal(
    serviceMessage({ nombre: 'Ana', producto: 'Lavarropas', marca: '', problema: 'No centrifuga', sucursal: 'Pérez' }),
    'Hola Marinzaldi! Necesito servicio técnico.\n\nNombre: Ana\nProducto: Lavarropas\nSucursal: Pérez\nProblema: No centrifuga',
  );
});
