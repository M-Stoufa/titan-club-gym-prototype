import './fonts.css';

import { createLightbox } from './modules/lightbox.js';
import { bindLinks, hydrateIcons, renderKids, renderPricing } from './modules/static.js';
import { renderDisciplines } from './modules/disciplines.js';
import { initHeader } from './modules/header.js';
import { initHours } from './modules/hours.js';
import { initPlanning } from './modules/planning.js';
import { initRaffle } from './modules/raffle.js';
import { initSubscription } from './modules/subscription.js';
import { initCoach } from './modules/coach.js';
import { initPanorama } from './modules/panorama.js';
import { initGallery, initMosaic } from './modules/gallery.js';
import { initPosters } from './modules/posters.js';
import { initInstall } from './modules/install.js';

// Note: src/modules/motion.js is intentionally not auto-initialised here.
// The approved GitHub Pages reference (bundle from 2d264af + inline styles)
// does not run those extra effects (scroll progress bar, floating CTA glow,
// scroll-to-top button, scroll reveals); keeping them off matches the live design.
// Spinning booking lives on its own page (spinning.html + src/spinning-main.js).

function init() {
  // 1. Static content + verified links + icons.
  hydrateIcons();
  bindLinks();
  renderKids();
  renderPricing();
  renderDisciplines();

  // 2. Shared modal.
  const lightbox = createLightbox();

  // 3. Interactive modules.
  initHeader();
  initHours();
  initPlanning();
  initRaffle();
  initSubscription();
  initCoach();
  initPanorama();
  initGallery(lightbox);
  initMosaic(lightbox);
  initPosters(lightbox);
  initInstall();

  // 4. Pass-through service worker in production builds only (installability).
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* installability is optional; the site works without it */
      });
    });
  }

  document.documentElement.classList.add('is-ready');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
