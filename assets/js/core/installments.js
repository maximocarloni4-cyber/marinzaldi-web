import { formatARS } from './format.js';

/** Mejor plan sin interés aplicable a un monto. Plan = { count, interestFree, minAmount?, cards } */
export function bestPlan(amount, plans = []) {
  const eligible = plans.filter((p) => p.interestFree && amount >= (p.minAmount ?? 0));
  if (!eligible.length || !amount) return null;
  const { count } = eligible.reduce((a, b) => (b.count > a.count ? b : a));
  const perInstallment = Math.round(amount / count);
  return { count, perInstallment, label: `${count} cuotas sin interés de ${formatARS(perInstallment)}` };
}
