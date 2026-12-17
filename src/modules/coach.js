import {
  COACHS,
  OBJECTIFS,
  HEURES_PREF,
  JOURS_COACH,
  BRAND,
  imgUrl,
} from '../data.js';
import {
  validateCoach,
  buildCoachMessage,
  buildCoachWhatsAppUrl,
} from '../lib/validators.js';
import { $, $$, setError } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * Private-coach request: real coach list, objectives, days and time windows
 * from the live source. Stage 1 demo: validates, never sends automatically,
 * shows a preview and an optional verified WhatsApp hand-off.
 */
export function initCoach() {
  const form = $('#coachForm');
  if (!form) return;

  const coachList = $('#coachList');
  const daysBox = $('#cfJours');
  const objSelect = $('#cfObj');
  const hourSelect = $('#cfH');
  const nomInput = $('#cfNom');
  const errCoach = $('#cfCoachErr');
  const errNom = $('#cfNomErr');
  const errJours = $('#cfJoursErr');
  const result = $('#cfRes');

  // ---- Render verified options ----
  coachList.innerHTML = COACHS.map(
    (c) => `
      <label class="coach-option">
        <input class="sr-only" type="radio" name="coach" value="${c.name}" id="coach-${c.id}" />
        <span class="coach-option__body">
          <img class="coach-option__img" src="${imgUrl(c.image)}" alt="Coach ${c.name}" width="400" height="400" loading="lazy" decoding="async" />
          <span class="coach-option__check" aria-hidden="true">${icon('check')}</span>
          <span class="coach-option__name">${c.name}</span>
          <span class="coach-option__role">${c.specialty}</span>
        </span>
      </label>`,
  ).join('');

  objSelect.innerHTML = OBJECTIFS.map((o) => `<option value="${o}">${o}</option>`).join('');
  hourSelect.innerHTML = HEURES_PREF.map((h) => `<option value="${h}">${h}</option>`).join('');

  daysBox.innerHTML = JOURS_COACH.map(
    (day) => `
      <label class="chip">
        <input class="sr-only" type="checkbox" name="jours" value="${day}" />
        <span class="chip__ui">${day}</span>
      </label>`,
  ).join('');

  function clearResult() {
    if (result) result.innerHTML = '';
  }

  function selectedCoach() {
    const checked = coachList.querySelector('input[name="coach"]:checked');
    return checked ? checked.value : '';
  }

  function selectedDays() {
    return $$('input[name="jours"]:checked', daysBox).map((input) => input.value);
  }

  // Selecting Salah (Boxe) presets the objective to "Boxe", as on the live site.
  coachList.addEventListener('change', (e) => {
    const input = e.target.closest('input[name="coach"]');
    if (input && input.value === 'Salah') objSelect.value = 'Boxe';
    if (errCoach && errCoach.textContent) errCoach.textContent = '';
  });

  daysBox.addEventListener('change', () => {
    if (errJours && errJours.textContent) errJours.textContent = '';
    clearResult();
  });

  nomInput.addEventListener('input', () => {
    if (errNom && errNom.textContent) setError(nomInput, errNom, '');
    clearResult();
  });
  objSelect.addEventListener('change', clearResult);
  hourSelect.addEventListener('change', clearResult);

  form.addEventListener('change', (e) => {
    if (e.target.closest('input[name="coach"]')) clearResult();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
      coach: selectedCoach(),
      nom: nomInput.value.trim(),
      objectif: objSelect.value,
      jours: selectedDays(),
      heure: hourSelect.value,
    };
    const { valid, errors } = validateCoach(data);

    // Coach error is tied to the radio group; use aria-describedby on each radio.
    $$('input[name="coach"]', coachList).forEach((radio) => {
      if (errors.coach) radio.setAttribute('aria-invalid', 'true');
      else radio.removeAttribute('aria-invalid');
    });
    if (errCoach) errCoach.textContent = errors.coach || '';
    setError(nomInput, errNom, errors.nom || '');
    if (errJours) errJours.textContent = errors.jours || '';
    if (errors.jours) daysBox.setAttribute('aria-invalid', 'true');
    else daysBox.removeAttribute('aria-invalid');

    if (!valid) {
      clearResult();
      if (errors.coach) {
        const firstRadio = coachList.querySelector('input[name="coach"]');
        firstRadio?.focus();
      } else if (errors.nom) {
        nomInput.focus();
      } else if (errors.jours) {
        daysBox.querySelector('input[name="jours"]')?.focus();
      }
      return;
    }

    const message = buildCoachMessage(data);
    const waUrl = buildCoachWhatsAppUrl(data, BRAND.whatsappNumber);

    result.innerHTML = `
      <div class="demo-result demo-result--coach" role="status" tabindex="-1">
        <span class="demo-result__icon" aria-hidden="true">${icon('info')}</span>
        <div class="demo-result__body">
          <p class="demo-result__title">Démonstration uniquement : aucune demande réelle n’a été envoyée.</p>
          <p class="demo-result__text">Aucune donnée n’a été enregistrée. Tu peux ouvrir WhatsApp avec le message prérempli ci-dessous : rien n’est envoyé tant que tu ne valides pas dans WhatsApp.</p>
          <div class="wa-preview">
            <p class="wa-preview__label">Message proposé</p>
            <pre class="wa-preview__text" id="cfMsgPreview"></pre>
            <a class="btn btn--wa btn--sm" id="cfWaLink" href="${waUrl}" target="_blank" rel="noopener">
              ${icon('whatsapp')} Ouvrir WhatsApp avec ce message
            </a>
          </div>
        </div>
      </div>`;

    result.querySelector('#cfMsgPreview').textContent = message;
    result.querySelector('.demo-result')?.focus({ preventScroll: false });
  });
}
