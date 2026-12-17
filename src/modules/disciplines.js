import { DISCIPLINES, CLUB_PHOTOS, imgUrl } from '../data.js';
import { $ } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * "Nos disciplines": only the activities actually named on the current site
 * (musculation, cours collectifs, spinning, boxe, pilates, kids) plus one
 * editorial photo of the real cardio area supplied by the owner.
 */
export function renderDisciplines() {
  const grid = $('#disciplinesGrid');
  if (!grid) return;

  const arrow = `<span class="icon-slot" aria-hidden="true">${icon('arrowRight')}</span>`;

  const card = (d) => `
    <article class="disc disc--${d.id} disc--${d.tone}">
      ${
        d.image
          ? `<img class="disc__img" src="${imgUrl(d.image)}" alt="${d.alt}" width="1184" height="844" loading="lazy" decoding="async" />`
          : ''
      }
      <div class="disc__body">
        <span class="disc__num" aria-hidden="true">${d.n}</span>
        <h3 class="disc__title">${d.title}</h3>
        <p class="disc__text">${d.text}</p>
        <a class="disc__link" href="${d.link}">${d.linkLabel} ${arrow}</a>
      </div>
    </article>`;

  const cardio = CLUB_PHOTOS.find((p) => p.file === '4.webp');

  grid.innerHTML =
    DISCIPLINES.map(card).join('') +
    `
    <a class="disc disc--cardio" href="#visite" aria-label="Voir le club en images — espace cardio">
      <img
        src="${imgUrl(cardio.file)}"
        alt="${cardio.alt}"
        width="${cardio.width}"
        height="${cardio.height}"
        loading="lazy"
        decoding="async"
      />
      <span class="disc__caption" aria-hidden="true">
        <strong>Espace cardio</strong>
        <span>Photos originales du club</span>
        <span class="disc__caption-icon">${icon('expand')}</span>
      </span>
    </a>`;
}
