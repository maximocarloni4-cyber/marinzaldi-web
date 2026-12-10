// Nosotros: cifras animadas. En WordPress: page-nosotros.php con campos editables.
import { countUp } from '../ui/animations.js';

export function init() {
  document.querySelectorAll('[data-count]').forEach((el) => countUp(el, Number(el.dataset.count), { suffix: el.dataset.suffix ?? '' }));
}
