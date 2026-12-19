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
  let hideTimer = null;
  let hideDeadline = 0;
  let hideRemaining = 5000;

  function dismissSmoothly() {
    if (dismissed) return;
    dismissed = true;
    if (hideTimer) window.clearTimeout(hideTimer);
    banner.classList.add('is-leaving');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      banner.hidden = true;
      banner.classList.remove('is-leaving');
    }, reduce ? 0 : 420);
  }

  function pauseCountdown() {
    if (!shown || dismissed || !hideDeadline) return;
    hideRemaining = Math.max(0, hideDeadline - Date.now());
    if (hideTimer) window.clearTimeout(hideTimer);
  }

  function resumeCountdown() {
    if (!shown || dismissed) return;
    hideDeadline = Date.now() + hideRemaining;
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(dismissSmoothly, hideRemaining);
  }

  closeBtn?.addEventListener('click', dismissSmoothly);
  banner.addEventListener('mouseenter', pauseCountdown);
  banner.addEventListener('mouseleave', resumeCountdown);
  banner.addEventListener('focusin', pauseCountdown);
  banner.addEventListener('focusout', resumeCountdown);

  // Show the banner once, a moment after load so it doesn't compete with the hero.
  window.setTimeout(() => {
    if (dismissed || shown) return;
    shown = true;
    banner.hidden = false;
    banner.classList.remove('is-leaving');
    hideRemaining = 5000;
    hideDeadline = Date.now() + hideRemaining;
    hideTimer = window.setTimeout(dismissSmoothly, hideRemaining);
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

  window.addEventListener('appinstalled', dismissSmoothly);

  okBtn?.addEventListener('click', async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          dismissSmoothly();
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
