import { $ } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * App-install prompt (same copy as the live site) rebuilt honestly:
 *  - uses the browser's real `beforeinstallprompt` when available;
 *  - otherwise explains the manual browser / iOS steps instead of pretending;
 *  - dismissal is kept in memory only (nothing written to storage).
 */
export function initInstall() {
  const banner = $('#install');
  const okBtn = $('#instOk');
  const closeBtn = $('#instX');
  const text = $('#instTxt');
  if (!banner) return;

  let deferredPrompt = null;
  let dismissed = false;
  let shown = false;

  closeBtn?.addEventListener('click', () => {
    dismissed = true;
    banner.hidden = true;
  });

  // Show the banner once, a moment after load so it doesn't compete with the hero.
  window.setTimeout(() => {
    if (dismissed || shown) return;
    shown = true;
    banner.hidden = false;
  }, 2600);

  const isIos =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isStandalone) {
    // Already installed: nothing to invite.
    dismissed = true;
    return;
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (text) text.textContent = 'Ajoute-la à ton écran d’accueil.';
  });

  window.addEventListener('appinstalled', () => {
    dismissed = true;
    banner.hidden = true;
  });

  okBtn?.addEventListener('click', async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          dismissed = true;
          banner.hidden = true;
          return;
        }
      } catch {
        /* fall through to the manual instructions */
      }
      return;
    }

    if (text) {
      if (isIos) {
        text.textContent = 'Touchez Partager puis « Sur l’écran d’accueil ».';
      } else {
        text.textContent =
          'Ouvre le menu de ton navigateur puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».';
      }
    }
    // Nothing was installed automatically; keep the banner open so the visitor
    // can read the instructions and dismiss it.
    banner.classList.add('is-help');
  });

  // Icons are hydrated in main.js before this runs; the close glyph is static here.
  if (closeBtn && !closeBtn.firstElementChild) closeBtn.innerHTML = icon('x');
}
