import { $, lockScroll, unlockScroll } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * Shared accessible lightbox used by the visit gallery, the owner-photo
 * mosaic and the weekly programme posters.
 *
 * Usage:
 *   const lightbox = createLightbox();
 *   lightbox.open([{ src, alt, title, caption }], index, triggerElement);
 */
export function createLightbox() {
  const root = $('#lightbox');
  if (!root) return { open() {}, close() {} };

  const img = $('#lightboxImg', root);
  const caption = $('#lightboxCaption', root);
  const counter = $('#lightboxIndex', root);
  const titleEl = $('#lightboxTitle', root);
  const btnPrev = $('#lightboxPrev', root);
  const btnNext = $('#lightboxNext', root);
  const btnClose = $('.lightbox__close', root);

  let items = [];
  let index = 0;
  let trigger = null;
  let isOpen = false;

  function render() {
    const item = items[index];
    if (!item) return;
    root.classList.add('is-loading');
    img.src = item.src;
    img.alt = item.alt || '';
    caption.textContent = item.caption || '';
    counter.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '1 / 1';
    titleEl.textContent = item.title || '';
    const multiple = items.length > 1;
    btnPrev.hidden = !multiple;
    btnNext.hidden = !multiple;
    if (multiple) {
      btnPrev.disabled = false;
      btnNext.disabled = false;
    }
  }

  img.addEventListener('load', () => root.classList.remove('is-loading'));
  img.addEventListener('error', () => root.classList.remove('is-loading'));

  function show(nextIndex) {
    if (!items.length) return;
    index = (nextIndex + items.length) % items.length;
    render();
  }

  function onKeydown(e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === 'Tab') {
      // Focus trap inside the dialog.
      const focusables = [btnClose, btnPrev, btnNext].filter(
        (node) => node && !node.hidden && !node.disabled && node.offsetParent !== null,
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!root.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function open(nextItems, nextIndex = 0, nextTrigger = null) {
    if (!nextItems || !nextItems.length) return;
    items = nextItems;
    index = Math.max(0, Math.min(nextItems.length - 1, nextIndex));
    trigger = nextTrigger || document.activeElement;
    isOpen = true;
    render();
    root.hidden = false;
    requestAnimationFrame(() => root.classList.add('is-open'));
    lockScroll();
    document.addEventListener('keydown', onKeydown);
    btnClose?.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('is-open');
    unlockScroll();
    document.removeEventListener('keydown', onKeydown);
    window.setTimeout(() => {
      if (!isOpen) {
        root.hidden = true;
        img.removeAttribute('src');
      }
    }, 180);
    if (trigger && typeof trigger.focus === 'function') {
      trigger.focus({ preventScroll: true });
    }
    trigger = null;
  }

  btnPrev?.addEventListener('click', () => show(index - 1));
  btnNext?.addEventListener('click', () => show(index + 1));
  root.querySelectorAll('[data-lightbox-close]').forEach((el) => {
    el.addEventListener('click', close);
  });

  // Touch swipe inside the lightbox.
  let touchX = null;
  const stage = $('.lightbox__stage', root);
  stage?.addEventListener(
    'touchstart',
    (e) => {
      touchX = e.changedTouches[0]?.clientX ?? null;
    },
    { passive: true },
  );
  stage?.addEventListener(
    'touchend',
    (e) => {
      if (touchX === null || items.length < 2) return;
      const dx = (e.changedTouches[0]?.clientX ?? touchX) - touchX;
      if (Math.abs(dx) > 45) show(dx < 0 ? index + 1 : index - 1);
      touchX = null;
    },
    { passive: true },
  );

  // Keep the close/prev/next icons crisp and consistent.
  btnClose.innerHTML = icon('x');
  btnPrev.innerHTML = icon('chevronLeft');
  btnNext.innerHTML = icon('chevronRight');

  return { open, close };
}
