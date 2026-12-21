import { $, $$, lockScroll, unlockScroll } from '../lib/dom.js';

const DESKTOP = '(min-width: 1200px)';

/**
 * Mobile menu (accessible open/close, focus trap, Esc, link-close, resize-close)
 * and desktop/mobile scroll-spy for the section navigation.
 */
export function initHeader() {
  const toggle = $('#menuToggle');
  const menu = $('#mobileMenu');
  const header = $('#siteHeader');
  const desktopQuery = window.matchMedia(DESKTOP);

  let menuOpen = false;

  function focusablesInMenu() {
    return $$('a[href], button:not([disabled])', menu).filter(
      (el) => el.offsetParent !== null,
    );
  }

  function openMenu() {
    if (menuOpen || !menu || !toggle) return;
    menuOpen = true;
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Fermer le menu');
    header?.classList.add('is-menu-open');
    document.documentElement.classList.add('menu-open');
    // Anchor the menu below the sticky header (which can sit under the demo strip at scroll top).
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    menu.style.paddingTop = `${Math.max(0, Math.round(headerBottom)) + 8}px`;
    lockScroll();
    document.addEventListener('keydown', onMenuKeydown);
    window.requestAnimationFrame(() => {
      const first = focusablesInMenu()[0];
      first?.focus({ preventScroll: true });
    });
  }

  function closeMenu(returnFocus = true) {
    if (!menuOpen || !menu || !toggle) return;
    menuOpen = false;
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Ouvrir le menu');
    header?.classList.remove('is-menu-open');
    document.documentElement.classList.remove('menu-open');
    unlockScroll();
    document.removeEventListener('keydown', onMenuKeydown);
    if (returnFocus) toggle.focus({ preventScroll: true });
  }

  function onMenuKeydown(e) {
    if (!menuOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
      return;
    }
    if (e.key !== 'Tab') return;
    const focusables = [toggle, ...focusablesInMenu()].filter(Boolean);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    } else if (!focusables.includes(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  }

  toggle?.addEventListener('click', () => {
    if (menuOpen) closeMenu();
    else openMenu();
  });

  menu?.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (link) closeMenu(false);
  });

  // If the viewport grows to desktop while the menu is open, close it.
  const onMediaChange = (e) => {
    if (e.matches) closeMenu(false);
  };
  if (typeof desktopQuery.addEventListener === 'function') {
    desktopQuery.addEventListener('change', onMediaChange);
  } else if (typeof desktopQuery.addListener === 'function') {
    desktopQuery.addListener(onMediaChange);
  }

  // ----- Scroll-spy -----
  const navLinks = $$('.desktop-nav a[href^="#"], .mobile-nav a[href^="#"]');
  const targets = new Map();
  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    const section = document.querySelector(href);
    if (section) targets.set(href, section);
  });

  let ticking = false;
  function updateActive() {
    ticking = false;
    if (!targets.size) return;
    const probe = window.scrollY + window.innerHeight * 0.34;
    let currentHref = null;
    let bestTop = -Infinity;
    targets.forEach((section, href) => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (top <= probe && top > bestTop) {
        bestTop = top;
        currentHref = href;
      }
    });
    navLinks.forEach((link) => {
      const active = link.getAttribute('href') === currentHref;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateActive);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  updateActive();

  // Close the mobile menu with Escape even if focus left the menu.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) closeMenu();
  });
}
