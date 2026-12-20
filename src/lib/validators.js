/**
 * Pure validation, opening-status and WhatsApp-message helpers.
 * These functions have no DOM dependency and are unit-tested in tests/.
 */

export const PHONE_ERROR_EMPTY = 'Indique ton numéro de téléphone.';
export const PHONE_ERROR_INVALID =
  'Indique un numéro de téléphone valide (ex : 29 77 33 19).';
export const NAME_ERROR_EMPTY = 'Indique ton prénom et ton nom.';
export const NAME_ERROR_SHORT = 'Indique ton prénom et ton nom (2 caractères minimum).';
export const SPINNING_NAME_ERROR_EMPTY = 'Indique ton prénom et ton nom.';
export const SPINNING_NAME_ERROR_FORMAT = 'Écris ton prénom et ton nom.';

/** Match the original Spinning form rule: one first name and one last name. */
export function validateSpinningName(value) {
  const name = String(value ?? '').trim();
  if (!name) return { valid: false, error: SPINNING_NAME_ERROR_EMPTY };
  if (!/^\S+\s+\S.*$/u.test(name)) {
    return { valid: false, error: SPINNING_NAME_ERROR_FORMAT };
  }
  return { valid: true, error: '' };
}
export const MEMBER_NAME_ERROR_EMPTY = 'Indique ton nom ou prénom.';
export const MEMBER_NAME_ERROR_SHORT = 'Indique ton nom ou prénom (2 caractères minimum).';
export const MATRICULE_ERROR_EMPTY = 'Indique ton matricule.';
export const MATRICULE_ERROR_INVALID =
  'Le matricule ne doit contenir que des chiffres (8 chiffres maximum).';

/** Remove common phone separators, keep a leading +. */
export function normalizePhone(value) {
  const raw = String(value ?? '').trim();
  return raw.replace(/[\s.\-()]/g, '');
}

/**
 * Tunisian phone check: 8 local digits starting with 2, 4, 5, 7 or 9,
 * optionally prefixed with +216 or 00216.
 */
export function isValidPhone(value) {
  const phone = normalizePhone(value);
  return /^(?:(?:\+216|00216))?[24579]\d{7}$/.test(phone);
}

/** Raffle form: one full-name field + one phone field (as on the live site). */
export function validateRaffle({ nom, tel }) {
  const errors = {};
  const cleanName = String(nom ?? '').trim();
  const cleanTel = String(tel ?? '').trim();

  if (!cleanName) errors.nom = NAME_ERROR_EMPTY;
  else if (cleanName.length < 2) errors.nom = NAME_ERROR_SHORT;

  if (!cleanTel) errors.tel = PHONE_ERROR_EMPTY;
  else if (!isValidPhone(cleanTel)) errors.tel = PHONE_ERROR_INVALID;

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Subscription lookup: matricule (digits, max 8) + name as registered. */
export function validateSubscription({ matricule, nom }) {
  const errors = {};
  const mat = String(matricule ?? '').trim();
  const cleanName = String(nom ?? '').trim();

  if (!mat) errors.matricule = MATRICULE_ERROR_EMPTY;
  else if (!/^\d{1,8}$/.test(mat)) errors.matricule = MATRICULE_ERROR_INVALID;

  if (!cleanName) errors.nom = MEMBER_NAME_ERROR_EMPTY;
  else if (cleanName.length < 2) errors.nom = MEMBER_NAME_ERROR_SHORT;

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Private coach request, same rules and copy as the live source:
 * coach selected, name >= 3 characters, at least one preferred day.
 */
export function validateCoach({ coach, nom, jours }) {
  const errors = {};
  if (!coach) errors.coach = 'Choisis ton coach.';
  const cleanName = String(nom ?? '').trim();
  if (cleanName.length < 3) errors.nom = 'Écris ton nom et prénom.';
  if (!Array.isArray(jours) || jours.length === 0) {
    errors.jours = 'Choisis au moins un jour.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Same WhatsApp message structure as the live site's coach form. */
export function buildCoachMessage({ coach, nom, objectif, jours, heure }) {
  return (
    'Bonjour TITAN CLUB GYM, je souhaite réserver un coach privé.\n' +
    `• Coach : ${coach}\n` +
    `• Nom : ${nom}\n` +
    `• Objectif : ${objectif}\n` +
    `• Jours : ${jours.join(', ')}\n` +
    `• Heure : ${heure}`
  );
}

export function buildCoachWhatsAppUrl(data, number = '21629773319') {
  return `https://wa.me/${number}?text=${encodeURIComponent(buildCoachMessage(data))}`;
}

/**
 * Opening status computed from verified HORAIRES (0 = dimanche … 6 = samedi).
 * Accepts an explicit Date for deterministic tests.
 */
export function getOpenState(now, horaires, jours) {
  const day = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const [openH, closeH] = horaires[day];
  const openM = openH * 60;
  const closeM = closeH * 60;

  if (minutes >= openM && minutes < closeM) {
    return {
      open: true,
      state: 'open',
      label: `Ouvert maintenant · jusqu’à ${closeH}h`,
      day,
      todayHours: `${openH}h – ${closeH}h`,
      opensAt: null,
    };
  }

  if (minutes < openM) {
    return {
      open: false,
      state: 'closed',
      label: `Fermé · ouvre à ${openH}h`,
      day,
      todayHours: `${openH}h – ${closeH}h`,
      opensAt: { dayOffset: 0, dayLabel: 'aujourd’hui', hour: openH },
    };
  }

  // Closed for today: find the next opening day.
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDay = (day + offset) % 7;
    const [nextOpen] = horaires[nextDay];
    if (horaires[nextDay]) {
      const when = offset === 1 ? 'demain' : jours[nextDay].toLowerCase();
      return {
        open: false,
        state: 'closed',
        label: `Fermé · ouvre ${when} à ${nextOpen}h`,
        day,
        todayHours: `${openH}h – ${closeH}h`,
        opensAt: { dayOffset: offset, dayLabel: when, hour: nextOpen },
      };
    }
  }

  return {
    open: false,
    state: 'closed',
    label: 'Fermé',
    day,
    todayHours: `${openH}h – ${closeH}h`,
    opensAt: null,
  };
}
