import './fonts.css';
import './styles.css';
import { icon } from './lib/icons.js';
import { initSpinning } from './modules/spinning.js';

/** Fill static [data-icon] slots on the dedicated booking page. */
function hydrateIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.firstElementChild) return;
    el.innerHTML = icon(el.dataset.icon);
    el.setAttribute('aria-hidden', 'true');
  });
}

function init() {
  hydrateIcons();
  initSpinning();
  document.documentElement.classList.add('is-ready');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
