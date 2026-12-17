/** Small DOM helpers shared by the UI modules. */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

/**
 * Toggle an accessible inline error for a form field.
 * @param {HTMLElement} input
 * @param {HTMLElement|null} errorEl
 * @param {string} message
 */
export function setError(input, errorEl, message) {
  if (!input) return;
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    if (errorEl) errorEl.textContent = message;
  } else {
    input.removeAttribute('aria-invalid');
    if (errorEl) errorEl.textContent = '';
  }
}

/** Clear all errors of a form's controls. */
export function clearErrors(form, fields) {
  fields.forEach(({ input, error }) => setError(input, error, ''));
}

export function prefersReducedMotion() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Smooth-scroll helper that respects prefers-reduced-motion. */
export function scrollBehavior() {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

/** Lock/unlock page scroll while a modal/menu is open. */
let lockCount = 0;
export function lockScroll() {
  lockCount += 1;
  document.documentElement.classList.add('has-modal');
}
export function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) document.documentElement.classList.remove('has-modal');
}
