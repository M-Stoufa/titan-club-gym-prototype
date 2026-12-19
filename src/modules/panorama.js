import { PANOS, PANO_ZONES, panoUrl } from '../data.js';
import { $, $$, prefersReducedMotion, lockScroll, unlockScroll } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { enableDragScroll } from '../lib/drag-scroll.js';

/**
 * Interactive panorama strip (port of the live site's panorama block, rebuilt
 * with accessible controls):
 *  - horizontal drag / native touch scroll inside the photo ("look around")
 *  - prev / next pano, zone chips, position counter
 *  - CSS fullscreen overlay (Escape to exit, scroll locked)
 *  - slow automatic pan until the visitor interacts (off with reduced motion)
 */
export function initPanorama() {
  const card = $('#panoCard');
  const viewport = $('#pano');
  const img = $('#panoImg');
  const tag = $('#panoTag');
  const hint = $('#panoHint');
  const pos = $('#panoPos');
  const zonesEl = $('#panoZones');
  const prevBtn = $('#panoPrev');
  const nextBtn = $('#panoNext');
  const fullBtn = $('#panoFull');
  if (!card || !viewport || !img || !zonesEl) return;

  let cur = 0;
  let isFull = false;
  let autoStopped = prefersReducedMotion();
  let visible = true;
  let started = false;
  let raf = null;
  let lastT = 0;
  let acc = 0;
  let dir = 1;

  // ----- Zone chips -----
  zonesEl.innerHTML = PANO_ZONES.map(
    (zone) =>
      `<button class="chip chip--zone" type="button" data-zone="${zone}">${zone}</button>`,
  ).join('');
  const zoneButtons = $$('.chip--zone', zonesEl);

  function updateChips() {
    const zone = PANOS[cur].zone;
    zoneButtons.forEach((btn) => {
      const active = btn.dataset.zone === zone;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  // The "drag to look around" hint only makes sense while the current photo
  // is actually wider than the viewport and the slow auto-pan is still active.
  function syncHint() {
    if (!hint) return;
    const max = viewport.scrollWidth - viewport.clientWidth;
    hint.classList.toggle('is-hidden', autoStopped || max <= 8);
  }

  function stopAuto() {
    if (autoStopped) return;
    autoStopped = true;
    syncHint();
  }

  function centerView() {
    viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2);
  }

  function show(index, { reset = true } = {}) {
    started = true;
    cur = (index + PANOS.length) % PANOS.length;
    const pano = PANOS[cur];
    if (tag) tag.textContent = pano.zone;
    if (pos) pos.textContent = `${cur + 1} / ${PANOS.length} · ${pano.zone}`;
    img.alt = `Panorama de la salle — ${pano.zone} (${cur + 1} sur ${PANOS.length})`;
    viewport.classList.add('is-loading');
    updateChips();

    const finish = () => {
      requestAnimationFrame(() => {
        if (reset) centerView();
        viewport.classList.remove('is-loading');
        syncHint();
      });
    };

    img.addEventListener('load', finish, { once: true });
    img.addEventListener(
      'error',
      () => viewport.classList.remove('is-loading'),
      { once: true },
    );
    img.src = panoUrl(pano.n);
    if (img.complete && img.naturalWidth > 0) finish();

    // Preload neighbours for snappy navigation.
    [cur + 1, cur - 1].forEach((i) => {
      const n = (i + PANOS.length) % PANOS.length;
      const pre = new Image();
      pre.src = panoUrl(PANOS[n].n);
    });
  }

  // ----- Controls -----
  prevBtn?.addEventListener('click', () => {
    stopAuto();
    show(cur - 1);
  });
  nextBtn?.addEventListener('click', () => {
    stopAuto();
    show(cur + 1);
  });

  zonesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip--zone');
    if (!btn) return;
    stopAuto();
    const idx = PANOS.findIndex((p) => p.zone === btn.dataset.zone);
    if (idx >= 0) show(idx);
  });

  // ----- Fullscreen overlay -----
  function setFullscreen(next) {
    if (next === isFull) return;
    isFull = next;
    card.classList.toggle('is-fullscreen', isFull);
    if (fullBtn) {
      fullBtn.setAttribute('aria-pressed', String(isFull));
      fullBtn.setAttribute('aria-label', isFull ? 'Quitter le plein écran' : 'Afficher le panorama en plein écran');
      fullBtn.innerHTML = icon(isFull ? 'shrink' : 'expand');
    }
    if (isFull) lockScroll();
    else unlockScroll();
    requestAnimationFrame(() => {
      if (isFull) {
        centerView();
        viewport.focus({ preventScroll: true });
      } else {
        fullBtn?.focus({ preventScroll: true });
      }
    });
  }

  fullBtn?.addEventListener('click', () => setFullscreen(!isFull));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isFull) {
      e.preventDefault();
      setFullscreen(false);
    }
  });

  // ----- Drag / touch / keyboard "look around" -----
  enableDragScroll(viewport);

  viewport.addEventListener('pointerdown', stopAuto);
  viewport.addEventListener('wheel', stopAuto, { passive: true });

  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const max = viewport.scrollWidth - viewport.clientWidth;
      if (max > 4) {
        e.preventDefault();
        stopAuto();
        const step = Math.max(120, viewport.clientWidth * 0.25);
        viewport.scrollLeft += e.key === 'ArrowRight' ? step : -step;
      } else {
        e.preventDefault();
        stopAuto();
        show(e.key === 'ArrowRight' ? cur + 1 : cur - 1);
      }
    }
  });

  // ----- Slow auto-pan (respects prefers-reduced-motion) -----
  function tick(t) {
    raf = null;
    if (!visible) return;
    const dt = Math.min(64, lastT ? t - lastT : 16);
    lastT = t;
    if (!autoStopped && !document.hidden) {
      const max = viewport.scrollWidth - viewport.clientWidth;
      if (max > 8) {
        acc += dir * 0.016 * dt; // ≈ 16 px / second
        if (Math.abs(acc) >= 1) {
          const step = Math.trunc(acc);
          acc -= step;
          let next = viewport.scrollLeft + step;
          if (next >= max) {
            next = max;
            dir = -1;
            acc = 0;
          } else if (next <= 0) {
            next = 0;
            dir = 1;
            acc = 0;
          }
          viewport.scrollLeft = next;
        }
      }
    }
    raf = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (autoStopped) return;
    if (raf === null) {
      lastT = 0;
      raf = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
  }

  function watchVisibility() {
    if (typeof IntersectionObserver !== 'function') {
      startLoop();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        visible = entry.isIntersecting;
        if (visible) startLoop();
        else stopLoop();
      },
      { threshold: 0.15 },
    );
    io.observe(viewport);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (visible && !autoStopped) startLoop();
  });

  function start() {
    if (!started) show(0);
    if (!autoStopped) watchVisibility();
  }

  // Defer loading the panorama photos until the card is about to enter the
  // viewport (keeps the initial page load light).
  if (typeof IntersectionObserver === 'function') {
    const loader = new IntersectionObserver(
      (entries, observer) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        start();
      },
      { rootMargin: '600px 0px' },
    );
    loader.observe(card);
  } else {
    start();
  }
}
