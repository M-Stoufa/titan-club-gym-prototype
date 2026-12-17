import { GALERIE, VISITE, VISITE_ZONES, CLUB_PHOTOS, visiteUrl, imgUrl } from '../data.js';
import { $, $$, prefersReducedMotion } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { enableDragScroll } from '../lib/drag-scroll.js';

/**
 * Visit gallery: 17 photos, 7 zone filters, snap carousel, arrows, counter
 * and lightbox. Mirrors the live site's zones/photo order exactly.
 */
export function initGallery(lightbox) {
  const tour = $('#tour');
  const zonesEl = $('#zones');
  const posEl = $('#tourPos');
  const prevBtn = $('#tourPrev');
  const nextBtn = $('#tourNext');
  if (!tour || !zonesEl) return;

  const ALL_ZONES = 'Toutes';
  let activeZone = ALL_ZONES;
  let currentIndex = 0;

  // ----- Zone chips -----
  zonesEl.innerHTML = [ALL_ZONES, ...VISITE_ZONES]
    .map(
      (zone) =>
        `<button class="chip chip--filter${zone === ALL_ZONES ? ' is-active' : ''}" type="button" data-zone="${zone}" aria-pressed="${zone === ALL_ZONES}">${zone}</button>`,
    )
    .join('');
  const zoneButtons = $$('.chip--filter', zonesEl);

  // ----- Slides -----
  tour.innerHTML = GALERIE.map(
    (photo, i) => `
      <button
        class="tour-item"
        type="button"
        data-index="${i}"
        data-zone="${photo.zone}"
        aria-label="Agrandir la photo ${i + 1} sur ${GALERIE.length} — ${photo.zone}"
      >
        <img
          src="${visiteUrl(photo.n)}"
          alt="Salle TITAN Club Gym — ${photo.zone}"
          width="720"
          height="960"
          loading="${i < 3 ? 'eager' : 'lazy'}"
          decoding="async"
          draggable="false"
        />
        <span class="tour-item__tag">${photo.zone}</span>
        <span class="tour-item__zoom" aria-hidden="true">${icon('expand')}</span>
      </button>`,
  ).join('');

  const items = $$('.tour-item', tour);
  enableDragScroll(tour);

  function visibleItems() {
    return items.filter((el) => !el.hidden);
  }

  function updateCounter() {
    const vis = visibleItems();
    if (!vis.length || !posEl) return;
    const cRect = tour.getBoundingClientRect();
    const center = cRect.left + cRect.width / 2;
    let best = 0;
    let bestDist = Infinity;
    vis.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const dist = Math.abs(r.left + r.width / 2 - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    currentIndex = items.indexOf(vis[best]);
    posEl.textContent = `${best + 1} / ${vis.length} · ${GALERIE[currentIndex].zone}`;
  }

  let scrollTick = false;
  tour.addEventListener(
    'scroll',
    () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        scrollTick = false;
        // During a programmatic/initial jump the scroll position can still be
        // at the start while items are transitioning; updateCounter is cheap.
        updateCounter();
      });
    },
    { passive: true },
  );
  window.addEventListener('resize', () => requestAnimationFrame(updateCounter));

  function scrollToItem(el, smooth = true) {
    const cRect = tour.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const left = tour.scrollLeft + (eRect.left - cRect.left) - (cRect.width - eRect.width) / 2;
    tour.scrollTo({
      left: Math.max(0, left),
      behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto',
    });
  }

  function go(delta) {
    const vis = visibleItems();
    if (!vis.length) return;
    let pos = vis.indexOf(items[currentIndex]);
    if (pos < 0) pos = 0;
    const next = (pos + delta + vis.length) % vis.length;
    currentIndex = items.indexOf(vis[next]);
    scrollToItem(vis[next]);
    // Update immediately for responsiveness; the scroll handler will refine it.
    if (posEl) {
      posEl.textContent = `${next + 1} / ${vis.length} · ${GALERIE[currentIndex].zone}`;
    }
  }

  prevBtn?.addEventListener('click', () => go(-1));
  nextBtn?.addEventListener('click', () => go(1));

  zonesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip--filter');
    if (!btn) return;
    activeZone = btn.dataset.zone;
    zoneButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    items.forEach((el) => {
      el.hidden = activeZone !== ALL_ZONES && el.dataset.zone !== activeZone;
    });
    const vis = visibleItems();
    currentIndex = items.indexOf(vis[0]);
    tour.scrollTo({ left: 0, behavior: 'auto' });
    requestAnimationFrame(() => {
      scrollToItem(vis[0], false);
      updateCounter();
    });
  });

  tour.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    }
  });

  tour.addEventListener('click', (e) => {
    if (e.target.closest('.is-dragging')) return;
    const itemEl = e.target.closest('.tour-item');
    if (!itemEl) return;
    const vis = visibleItems();
    const indexInVis = vis.indexOf(itemEl);
    if (indexInVis < 0) return;
    const entries = vis.map((el) => {
      const photo = GALERIE[Number(el.dataset.index)];
      return {
        src: visiteUrl(photo.n),
        alt: `Salle TITAN Club Gym — ${photo.zone}`,
        title: photo.zone,
        caption: `Photo ${photo.n} sur ${GALERIE.length} · ${photo.zone}`,
      };
    });
    lightbox.open(entries, indexInVis, itemEl);
  });

  // Initial counter (after layout has the images sized).
  requestAnimationFrame(() => {
    // Start centered on the first photo rather than on the left padding.
    scrollToItem(items[0], false);
    updateCounter();
  });
}

/** Editorial mosaic of the owner-supplied original photos in Visite. */
export function initMosaic(lightbox) {
  const root = $('#clubMosaic');
  if (!root) return;

  const byFile = Object.fromEntries(CLUB_PHOTOS.map((p) => [p.file, p]));
  const wideA = byFile['1.webp'];
  const wideB = byFile['4.webp'];
  const tall = byFile['3.webp'];

  const entries = [wideA, wideB, tall].map((p) => ({
    src: imgUrl(p.file),
    alt: p.alt,
    title: p.title,
    caption: p.detail,
  }));

  function tile(photo, index, extraClass) {
    return `
      <button class="mosaic-tile ${extraClass}" type="button" data-index="${index}" aria-label="Agrandir : ${photo.title}">
        <img
          src="${imgUrl(photo.file)}"
          alt="${photo.alt}"
          width="${photo.width}"
          height="${photo.height}"
          loading="lazy"
          decoding="async"
          draggable="false"
        />
        <span class="mosaic-tile__caption">
          <strong>${photo.title}</strong>
          <span>${photo.detail}</span>
        </span>
      </button>`;
  }

  root.innerHTML = `
    <div class="mosaic-col mosaic-col--left">
      ${tile(wideA, 0, 'mosaic-tile--wide')}
      ${tile(wideB, 1, 'mosaic-tile--wide')}
    </div>
    <div class="mosaic-col mosaic-col--right">
      ${tile(tall, 2, 'mosaic-tile--tall')}
    </div>`;

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.mosaic-tile');
    if (!btn) return;
    lightbox.open(entries, Number(btn.dataset.index), btn);
  });
}
