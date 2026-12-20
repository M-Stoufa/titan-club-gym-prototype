import { validateRaffle } from '../lib/validators.js';
import { $, setError } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * Raffle form — visitors can submit their participation.
 * Sends name + phone to TitanGYM Supabase and shows real success/duplicate/error messages.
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

  form.addEventListener('submit', async (e) => {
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

    // Show loading state while waiting for Supabase
    if (result) {
      result.innerHTML = `
        <div class="demo-result" role="status" tabindex="-1">
          <span class="demo-result__icon" aria-hidden="true">${icon('info')}</span>
          <div class="demo-result__body">
            <p class="demo-result__title">Enregistrement en cours…</p>
            <p class="demo-result__text">Votre participation est en cours d'enregistrement.</p>
          </div>
        </div>`;
      result.querySelector('.demo-result')?.focus({ preventScroll: false });
    }

    try {
      const response = await submitGiveawayEntry({ fullName: nom.value, phone: tel.value });

      if (response.ok) {
        // Real success — entry was saved to TitanGYM
        result.innerHTML = `
          <div class="demo-result" role="status" tabindex="-1">
            <span class="demo-result__icon" aria-hidden="true">${icon('check')}</span>
            <div class="demo-result__body">
              <p class="demo-result__title">${response.message}</p>
            </div>
          </div>`;
      } else {
        // Duplicate or validation error from backend
        result.innerHTML = `
          <div class="demo-result" role="status" tabindex="-1">
            <span class="demo-result__icon" aria-hidden="true">${icon('error')}</span>
            <div class="demo-result__body">
              <p class="demo-result__title">Participation non enregistrée</p>
              <p class="demo-result__text">${response.error}</p>
            </div>
          </div>`;
      }
    } catch (e) {
      // Network or backend error
      if (result) {
        result.innerHTML = `
          <div class="demo-result" role="status" tabindex="-1">
            <span class="demo-result__icon" aria-hidden="true">${icon('error')}</span>
            <div class="demo-result__body">
              <p class="demo-result__title">Erreur de connexion</p>
              <p class="demo-result__text">Impossible de contacter le serveur. Réessaie plus tard.</p>
            </div>
          </div>`;
      }
    }
  });
}

/**
 * Submit the giveaway entry to TitanGYM Supabase via the controlled RPC.
 */
async function submitGiveawayEntry({ fullName, phone }) {
  const { default: supabase } = await import('../lib/supabase.js');

  if (!supabase || !supabaseConfigured) {
    // Return a rejection object so the frontend can show a useful error
    return Promise.resolve({ ok: false, error: 'Le service de réservation en ligne n\'est pas encore connecté.' });
  }

  const { data, error } = await supabase.rpc('submit_giveaway_entry', {
    p_full_name: fullName,
    p_phone: phone,
  });

  if (error) {
    return { ok: false, error: error.message || 'Erreur inconnue du backend' };
  }

  // The RPC returns a JSON object {ok, message, error}
  return data;
}
