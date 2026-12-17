import { PLANNING, JOURS_COURTS, JOURS, SEMAINE, BRAND } from '../data.js';
import { $, $$ } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** Accessible day tabs (WAI-ARIA tabs pattern) rendering the verified schedule. */
export function initPlanning() {
  const tabsEl = $('#days');
  const panel = $('#schedulePanel');
  const list = $('#classes');
  if (!tabsEl || !panel || !list) return;

  const today = new Date().getDay();
  let selected = today;

  tabsEl.innerHTML = SEMAINE.map((d) => {
    const isToday = d === today;
    return `
      <button
        class="day-tab${isToday ? ' is-today' : ''}"
        type="button"
        role="tab"
        id="dayTab-${d}"
        data-day="${d}"
        aria-controls="schedulePanel"
        aria-selected="false"
        tabindex="-1"
        aria-label="${JOURS[d]}${isToday ? ' (aujourd’hui)' : ''}"
      >
        <span class="day-tab__label">${JOURS_COURTS[d].toUpperCase()}</span>
        ${isToday ? '<span class="day-tab__today" aria-hidden="true"></span>' : ''}
      </button>`;
  }).join('');

  const tabs = $$('.day-tab', tabsEl);

  function showDay(day) {
    selected = day;
    tabs.forEach((tab) => {
      const active = Number(tab.dataset.day) === day;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', `dayTab-${day}`);

    const items = PLANNING[day] || [];
    if (!items.length) {
      list.innerHTML =
        '<li class="class-empty">Pas de cours collectif ce jour-là. La salle reste ouverte !</li>';
      return;
    }

    list.innerHTML = items
      .map(
        (c) => `
        <li class="class-row">
          <span class="class-row__time">${c.time}</span>
          <span class="class-row__info">
            <span class="class-row__name">${c.name}</span>
            ${c.coach ? `<span class="class-row__coach">avec ${c.coach}</span>` : ''}
          </span>
          ${
            c.spin
              ? `<a class="btn btn--outline btn--sm class-row__action" href="${BRAND.spinningFormUrl}" target="_blank" rel="noopener">Réserver ${icon('arrowRight')}</a>`
              : ''
          }
        </li>`,
      )
      .join('');
  }

  tabsEl.addEventListener('click', (e) => {
    const tab = e.target.closest('.day-tab');
    if (tab) showDay(Number(tab.dataset.day));
  });

  tabsEl.addEventListener('keydown', (e) => {
    const idx = tabs.findIndex((t) => Number(t.dataset.day) === selected);
    let next = null;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    showDay(Number(tabs[next].dataset.day));
    tabs[next].focus();
  });

  showDay(selected);
}
