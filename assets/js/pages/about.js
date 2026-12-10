// Nosotros: cifras animadas. En WordPress: page-nosotros.php con campos editables.
import { countUp } from '../ui/animations.js';

export function init() {
  document.querySelectorAll('[data-countup]').forEach((el) => countUp(el, Number(el.dataset.countup), { suffix: el.dataset.suffix ?? '' }));
}
