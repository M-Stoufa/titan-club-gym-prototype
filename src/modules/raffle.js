import { validateRaffle } from '../lib/validators.js';
import { $, setError } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * Raffle form — same two visible fields as the live site (full name + phone).
 * Stage 1 demo: validates locally, never sends or stores anything.
 */
export function initRaffle() {
  const form = $('#tgForm');
  if (!form) return;

  const nom = $('#tgNom');
  const tel = $('#tgTel');
  const errNom = $('#tgNomErr');
  const errTel = $('#tgTelErr');
  const result = $('#tgRes');

  function clearResult() {
    if (result) result.innerHTML = '';
  }

  nom?.addEventListener('input', () => {
    if (nom.getAttribute('aria-invalid') === 'true') setError(nom, errNom, '');
    clearResult();
  });
  tel?.addEventListener('input', () => {
    if (tel.getAttribute('aria-invalid') === 'true') setError(tel, errTel, '');
    clearResult();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { valid, errors } = validateRaffle({ nom: nom.value, tel: tel.value });
    setError(nom, errNom, errors.nom || '');
    setError(tel, errTel, errors.tel || '');

    if (!valid) {
      clearResult();
      if (errors.nom) nom.focus();
      else tel.focus();
      return;
    }

    if (result) {
      result.innerHTML = `
        <div class="demo-result" role="status" tabindex="-1">
          <span class="demo-result__icon" aria-hidden="true">${icon('info')}</span>
          <div class="demo-result__body">
            <p class="demo-result__title">Démonstration uniquement : aucune demande réelle n’a été envoyée.</p>
            <p class="demo-result__text">Le tirage au sort du club n’est pas connecté dans cette maquette et aucune donnée n’a été enregistrée.</p>
          </div>
        </div>`;
      result.querySelector('.demo-result')?.focus({ preventScroll: false });
    }
  });
}
