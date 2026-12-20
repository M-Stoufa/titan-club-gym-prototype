import {
  BRAND,
  waLink,
  KIDS,
  TARIFS_ACCES,
  TARIFS_SPECIFIQUES,
  ASSURANCE,
  SEANCE_NOTE,
} from '../data.js';
import { $, $$ } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** Fill every empty `[data-icon]` slot with its inline SVG. */
export function hydrateIcons() {
  $$('[data-icon]').forEach((el) => {
    if (el.firstElementChild) return;
    el.innerHTML = icon(el.dataset.icon);
    el.setAttribute('aria-hidden', 'true');
  });
}

/** Point every contact / booking link at its verified destination. */
export function bindLinks() {
  $$('[data-wa]').forEach((el) => {
    el.setAttribute('href', waLink(el.dataset.wa || ''));
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  });
  $$('[data-tel-link]').forEach((el) => {
    el.setAttribute('href', BRAND.phoneHref);
  });
  $$('[data-maps-link]').forEach((el) => {
    el.setAttribute('href', BRAND.mapsUrl);
    if (!el.hasAttribute('rel')) el.setAttribute('rel', 'noopener');
  });
  $$('[data-directions-link]').forEach((el) => {
    el.setAttribute('href', BRAND.mapsDirectionsUrl);
  });
  $$('[data-spin-link]').forEach((el) => {
    el.setAttribute('href', BRAND.spinningPageUrl);
    el.removeAttribute('target');
    el.removeAttribute('rel');
  });
  $$('[data-map-embed]').forEach((el) => {
    el.setAttribute('src', BRAND.mapsEmbedUrl);
  });
}

/** Weekend kids planning + pricing (verified content only). */
export function renderKids() {
  const grid = $('#kidsGrid');
  if (!grid) return;

  grid.innerHTML = KIDS.map(
    (day) => `
      <article class="kids-card card">
        <header class="kids-card__head">
          <span class="kids-card__icon" aria-hidden="true">${icon('calendar')}</span>
          <h3 class="kids-card__day">${day.title}</h3>
        </header>
        <ul class="kids-list">
          ${day.classes
            .map(
              (c) => `
            <li class="kids-row">
              <span class="kids-row__time">${c.time}</span>
              <span class="kids-row__name">${c.name}</span>
              <span class="kids-row__icon" aria-hidden="true">${icon(c.icon)}</span>
            </li>`,
            )
            .join('')}
        </ul>
      </article>`,
  ).join('');
}

/** Pricing cards, specific programmes, insurance and unit-price note. */
export function renderPricing() {
  const grid = $('#tarifsGrid');
  const specGrid = $('#tarifsSpecGrid');
  const assurance = $('#assuranceBox');
  const note = $('#seanceNote');

  const card = (t) => `
    <article class="price-card card${t.highlighted ? ' price-card--highlight' : ''}${t.accent ? ' price-card--accent' : ''}">
      ${t.badge ? `<span class="price-card__badge">${t.badge}</span>` : ''}
      <h3 class="price-card__title">${t.title}</h3>
      <p class="price-card__price">
        <span class="price-card__num">${t.price}</span>
        <span class="price-card__unit">${t.unit}</span>
      </p>
      <p class="price-card__detail">${t.detail}</p>
    </article>`;

  if (grid) grid.innerHTML = TARIFS_ACCES.map(card).join('');
  if (specGrid) specGrid.innerHTML = TARIFS_SPECIFIQUES.map(card).join('');

  if (assurance) {
    assurance.innerHTML = `
      <span class="assurance__icon" aria-hidden="true">${icon('shield')}</span>
      <div class="assurance__body">
        <h3 class="assurance__title">${ASSURANCE.title}</h3>
        <p class="assurance__detail">${ASSURANCE.detail}</p>
      </div>
      <p class="assurance__price">
        <span class="price-card__num">${ASSURANCE.price}</span>
        <span class="price-card__unit">${ASSURANCE.unit}</span>
      </p>`;
  }

  if (note) note.textContent = SEANCE_NOTE;
}
