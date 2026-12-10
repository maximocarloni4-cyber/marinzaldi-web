import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestPlan } from '../assets/js/core/installments.js';

const plans = [
  { count: 3, interestFree: true, cards: [] },
  { count: 12, interestFree: true, minAmount: 100000, cards: [] },
  { count: 18, interestFree: false, cards: [] },
];

test('elige el mayor plan sin interés que aplica', () => {
  assert.deepEqual(bestPlan(1104999, plans), { count: 12, perInstallment: 92083, label: '12 cuotas sin interés de $\u00a092.083' });
});
test('respeta el monto mínimo', () => {
  assert.equal(bestPlan(50000, plans).count, 3);
});
test('sin planes devuelve null', () => {
  assert.equal(bestPlan(1000, []), null);
});
