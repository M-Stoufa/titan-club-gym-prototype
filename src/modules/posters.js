import { PROGRAMMES, imgUrl } from '../data.js';
import { $, $$, prefersReducedMotion } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { enableDragScroll } from '../lib/drag-scroll.js';

/**
 * Weekly programme posters carousel (7 posters, Monday → Sunday):
 * arrows, native swipe/drag snap, keyboard arrows, counter, click-to-lightbox.
 */
export function initPosters(lightbox) {
  const strip = $('#posters');
  const posEl = $('#postersPos');
  const prevBtn = $('#postersPrev');
  const nextBtn = $('#postersNext');
  if (!strip) return;

  const posterMarkup = PROGRAMMES.map(
    (p, i) => `
      <button
        class="poster"
        type="button"
        data-index="${i}"
        aria-label="Agrandir : ${p.alt}"
      >
        <img
          src="${imgUrl(p.file)}"
          alt="${p.alt}"
          width="600"
          height="800"
          loading="lazy"
          decoding="async"
          draggable="false"
        />
        <span class="poster__badge">${p.day}</span>
        <span class="poster__zoom" aria-hidden="true">${icon('expand')}</span>
      </button>`,
  ).join('');

  strip.innerHTML = posterMarkup;

  const items = $$('.poster', strip);
  enableDragScroll(strip);

  // The desktop CSS marquee expects a single .posters__track wrapper, while
  // mobile relies on the native flex scroll-snap row of direct .poster children.
  const desktopQuery = window.matchMedia('(min-width: 900px)');
  function syncDesktopTrack() {
    const existingTrack = strip.querySelector('.posters__track');
    if (desktopQuery.matches) {
      strip.classList.add('is-css-motion');
      if (!existingTrack) {
        const track = document.createElement('div');
        track.className = 'posters__track';
        items.forEach((poster) => track.appendChild(poster));
        strip.appendChild(track);
      }
    } else {
      strip.classList.remove('is-css-motion');
      if (existingTrack) {
        items.forEach((poster) => strip.appendChild(poster));
        existingTrack.remove();
      }
    }
  }
  syncDesktopTrack();
  if (typeof desktopQuery.addEventListener === 'function') {
    desktopQuery.addEventListener('change', syncDesktopTrack);
  } else if (typeof desktopQuery.addListener === 'function') {
    desktopQuery.addListener(syncDesktopTrack);
  }

  let current = 0;

  function updateCounter() {
    if (!posEl) return;
    const cRect = strip.getBoundingClientRect();
    const center = cRect.left + cRect.width / 2;
    let best = 0;
    let bestDist = Infinity;
    items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const dist = Math.abs(r.left + r.width / 2 - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    current = best;
    posEl.textContent = `${best + 1} / ${PROGRAMMES.length} · ${PROGRAMMES[best].day}`;
  }

  let scrollTick = false;
  strip.addEventListener(
    'scroll',
    () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        scrollTick = false;
        updateCounter();
      });
    },
    { passive: true },
  );
  window.addEventListener('resize', () => requestAnimationFrame(updateCounter));

  function scrollToItem(el, smooth = true) {
    const cRect = strip.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const left = strip.scrollLeft + (eRect.left - cRect.left) - (cRect.width - eRect.width) / 2;
    strip.scrollTo({
      left: Math.max(0, left),
      behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto',
    });
  }

  function go(delta) {
    const next = (current + delta + items.length) % items.length;
    current = next;
    if (posEl) posEl.textContent = `${next + 1} / ${items.length} · ${PROGRAMMES[next].day}`;
    scrollToItem(items[next]);
  }

  prevBtn?.addEventListener('click', () => go(-1));
  nextBtn?.addEventListener('click', () => go(1));

  strip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    }
  });

  strip.addEventListener('click', (e) => {
    const btn = e.target.closest('.poster');
    if (!btn) return;
    const entries = PROGRAMMES.map((p) => ({
      src: imgUrl(p.file),
      alt: p.alt,
      title: p.day,
      caption: `Programme ${p.day.toLowerCase()} — affiche officielle du club`,
    }));
    lightbox.open(entries, Number(btn.dataset.index), btn);
  });

  requestAnimationFrame(() => {
    scrollToItem(items[0], false);
    updateCounter();
  });
}
