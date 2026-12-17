import { HORAIRES, JOURS, SEMAINE } from '../data.js';
import { getOpenState } from '../lib/validators.js';
import { $ } from '../lib/dom.js';

/** Renders the verified opening-hours table and live open/closed status. */
export function initHours() {
  const list = $('#hoursList');
  if (!list) return;

  const now = new Date();
  const today = now.getDay();

  list.innerHTML = SEMAINE.map((d) => {
    const isToday = d === today;
    const [openH, closeH] = HORAIRES[d];
    return `
      <div class="hours-row${isToday ? ' is-today' : ''}"${isToday ? ' aria-current="date"' : ''}>
        <span class="hours-row__day">
          ${JOURS[d]}
          ${isToday ? '<em class="hours-row__badge">Aujourd’hui</em>' : ''}
        </span>
        <span class="hours-row__time">${openH}h – ${closeH}h</span>
      </div>`;
  }).join('');

  function update() {
    const current = new Date();
    const state = getOpenState(current, HORAIRES, JOURS);

    const heroText = $('#heroStatusText');
    const heroDot = $('#heroStatusDot');
    const hero = $('#heroStatus');
    if (heroText) heroText.textContent = state.label;
    if (heroDot) heroDot.classList.toggle('is-open', state.open);
    if (hero) hero.classList.toggle('is-open', state.open);

    const label = $('#hoursStatusLabel');
    const todayEl = $('#hoursStatusToday');
    const box = $('#hoursStatus');
    if (label) {
      label.innerHTML = `<span class="status-dot${state.open ? ' is-open' : ''}" aria-hidden="true"></span><span>${state.label}</span>`;
    }
    if (todayEl) {
      todayEl.textContent = `Aujourd’hui (${JOURS[state.day].toLowerCase()}) : ${state.todayHours}`;
    }
    if (box) box.classList.toggle('is-open', state.open);
  }

  update();
  window.setInterval(update, 30000);
}
