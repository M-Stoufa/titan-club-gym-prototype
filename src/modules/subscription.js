import { DEMO_COPY } from '../data.js';
import { validateSubscription } from '../lib/validators.js';
import { $, setError } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * "Mon abonnement" lookup (matricule + name), preserved as a public lookup.
 * Stage 1 demo: validates locally and shows an explicit not-connected state.
 * No request, no storage, no fabricated member result.
 */
export function initSubscription() {
  const form = $('#aboForm');
  if (!form) return;

  const mat = $('#aboMat');
  const nom = $('#aboNom');
  const errMat = $('#aboMatErr');
  const errNom = $('#aboNomErr');
  const result = $('#aboRes');

  function clearResult() {
    if (result) result.innerHTML = '';
  }

  mat?.addEventListener('input', () => {
    if (mat.getAttribute('aria-invalid') === 'true') setError(mat, errMat, '');
    clearResult();
  });
  nom?.addEventListener('input', () => {
    if (nom.getAttribute('aria-invalid') === 'true') setError(nom, errNom, '');
    clearResult();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { valid, errors } = validateSubscription({
      matricule: mat.value,
      nom: nom.value,
    });
    setError(mat, errMat, errors.matricule || '');
    setError(nom, errNom, errors.nom || '');

    if (!valid) {
      clearResult();
      if (errors.matricule) mat.focus();
      else nom.focus();
      return;
    }

    if (result) {
      result.innerHTML = `
        <div class="demo-result demo-result--info" role="status" tabindex="-1">
          <span class="demo-result__icon" aria-hidden="true">${icon('info')}</span>
          <div class="demo-result__body">
            <p class="demo-result__title">Consultation indisponible dans cette maquette : le système d’abonnement du club n’est pas connecté.</p>
            <p class="demo-result__text">Aucune recherche réelle n’a été effectuée et aucune donnée n’a été enregistrée.</p>
          </div>
        </div>`;
      result.querySelector('.demo-result')?.focus({ preventScroll: false });
    }
  });

  // Keep the constant referenced for future copy updates without dead code.
  form.dataset.demoNotice = DEMO_COPY.subscription;
}
