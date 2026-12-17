import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizePhone,
  isValidPhone,
  validateRaffle,
  validateSubscription,
  validateCoach,
  buildCoachMessage,
  buildCoachWhatsAppUrl,
  getOpenState,
} from '../src/lib/validators.js';
import { HORAIRES, JOURS, waLink, BRAND } from '../src/data.js';

test('normalizePhone strips spaces, dots, dashes and parentheses', () => {
  assert.equal(normalizePhone(' 29 77 33 19 '), '29773319');
  assert.equal(normalizePhone('+216 (29) 77-33.19'), '+21629773319');
  assert.equal(normalizePhone(null), '');
});

test('isValidPhone accepts Tunisian mobile formats and rejects invalid input', () => {
  assert.equal(isValidPhone('29 77 33 19'), true);
  assert.equal(isValidPhone('+216 29 77 33 19'), true);
  assert.equal(isValidPhone('0021629773319'), true);
  assert.equal(isValidPhone('24 12 34 56'), true);
  assert.equal(isValidPhone('55 12 34 56'), true);
  assert.equal(isValidPhone('97 12 34 56'), true);

  assert.equal(isValidPhone(''), false);
  assert.equal(isValidPhone('12345678'), false, 'must start with 2, 4, 5, 7 or 9');
  assert.equal(isValidPhone('2977331'), false, '7 digits is too short');
  assert.equal(isValidPhone('297733199'), false, '9 digits is too long');
  assert.equal(isValidPhone('2977331a'), false);
  assert.equal(isValidPhone('+33 6 12 34 56 78'), false);
});

test('validateRaffle requires a full name and a valid phone', () => {
  const empty = validateRaffle({ nom: '', tel: '' });
  assert.equal(empty.valid, false);
  assert.match(empty.errors.nom, /prénom et ton nom/i);
  assert.match(empty.errors.tel, /numéro de téléphone/i);

  const short = validateRaffle({ nom: 'A', tel: '123' });
  assert.equal(short.valid, false);
  assert.ok(short.errors.nom);
  assert.ok(short.errors.tel);

  const valid = validateRaffle({ nom: '  Sami Ben Ali ', tel: '29 77 33 19' });
  assert.deepEqual(valid, { valid: true, errors: {} });

  const noName = validateRaffle({ nom: '   ', tel: '29 77 33 19' });
  assert.equal(noName.valid, false);
  assert.ok(noName.errors.nom);
  assert.equal(noName.errors.tel, undefined);
});

test('validateSubscription checks matricule (digits, max 8) and member name', () => {
  const empty = validateSubscription({ matricule: '', nom: '' });
  assert.equal(empty.valid, false);
  assert.match(empty.errors.matricule, /matricule/i);
  assert.match(empty.errors.nom, /nom ou prénom/i);

  const badMat = validateSubscription({ matricule: '77A8', nom: 'Sami' });
  assert.equal(badMat.valid, false);
  assert.match(badMat.errors.matricule, /chiffres/i);

  const tooLong = validateSubscription({ matricule: '123456789', nom: 'Sami' });
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.errors.matricule, /8 chiffres maximum/i);

  const shortName = validateSubscription({ matricule: '7708', nom: 'S' });
  assert.equal(shortName.valid, false);
  assert.ok(shortName.errors.nom);

  const valid = validateSubscription({ matricule: '7708', nom: 'Sami' });
  assert.deepEqual(valid, { valid: true, errors: {} });
});

test('validateCoach mirrors the live site rules (coach, name >= 3 chars, one day)', () => {
  const empty = validateCoach({ coach: '', nom: '', jours: [] });
  assert.equal(empty.valid, false);
  assert.equal(empty.errors.coach, 'Choisis ton coach.');
  assert.equal(empty.errors.nom, 'Écris ton nom et prénom.');
  assert.equal(empty.errors.jours, 'Choisis au moins un jour.');

  const shortName = validateCoach({ coach: 'Amine', nom: 'Sa', jours: ['Lundi'] });
  assert.equal(shortName.valid, false);
  assert.equal(shortName.errors.nom, 'Écris ton nom et prénom.');

  const noDay = validateCoach({ coach: 'Amine', nom: 'Sami Ben Ali', jours: [] });
  assert.equal(noDay.valid, false);
  assert.equal(noDay.errors.jours, 'Choisis au moins un jour.');

  const valid = validateCoach({ coach: 'Salah', nom: 'Sami', jours: ['Lundi', 'Mercredi'] });
  assert.deepEqual(valid, { valid: true, errors: {} });
});

test('buildCoachMessage produces the exact live WhatsApp template', () => {
  const message = buildCoachMessage({
    coach: 'Salah',
    nom: 'Sami Ben Ali',
    objectif: 'Boxe',
    jours: ['Lundi', 'Mercredi'],
    heure: 'Soir (17h – 22h)',
  });
  assert.equal(
    message,
    [
      'Bonjour TITAN CLUB GYM, je souhaite réserver un coach privé.',
      '• Coach : Salah',
      '• Nom : Sami Ben Ali',
      '• Objectif : Boxe',
      '• Jours : Lundi, Mercredi',
      '• Heure : Soir (17h – 22h)',
    ].join('\n'),
  );
});

test('buildCoachWhatsAppUrl targets the verified number with an encoded message', () => {
  const url = buildCoachWhatsAppUrl(
    {
      coach: 'Amine',
      nom: 'Sami Ben Ali',
      objectif: 'Perte de poids',
      jours: ['Mardi'],
      heure: 'Matin (7h – 12h)',
    },
    BRAND.whatsappNumber,
  );
  assert.ok(url.startsWith('https://wa.me/21629773319?text='));
  const text = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(text.includes('• Coach : Amine'));
  assert.ok(text.includes('• Heure : Matin (7h – 12h)'));
});

test('waLink uses the verified number and greeting', () => {
  assert.equal(
    waLink(),
    'https://wa.me/21629773319?text=Bonjour%20TITAN%20CLUB%20GYM%2C%20',
  );
  const titled = waLink('je souhaite des informations.');
  assert.ok(titled.startsWith('https://wa.me/21629773319?text='));
  assert.equal(
    decodeURIComponent(titled.split('?text=')[1]),
    'Bonjour TITAN CLUB GYM, je souhaite des informations.',
  );
});

// 2026-12-14 is a Monday, 2026-12-19 a Saturday, 2026-12-20 a Sunday.
const at = (y, m, d, h, min = 0) => new Date(y, m - 1, d, h, min, 0, 0);

test('getOpenState reports open during weekday hours', () => {
  const state = getOpenState(at(2026, 12, 14, 10, 15), HORAIRES, JOURS);
  assert.equal(state.open, true);
  assert.equal(state.state, 'open');
  assert.equal(state.label, 'Ouvert maintenant · jusqu’à 22h');
  assert.equal(state.day, 1);
  assert.equal(state.todayHours, '7h – 22h');
});

test('getOpenState reports closed before opening on the same day', () => {
  const state = getOpenState(at(2026, 12, 14, 6, 30), HORAIRES, JOURS);
  assert.equal(state.open, false);
  assert.equal(state.label, 'Fermé · ouvre à 7h');
  assert.equal(state.todayHours, '7h – 22h');
});

test('getOpenState boundary at exactly closing time counts as closed', () => {
  const beforeClose = getOpenState(at(2026, 12, 14, 21, 59), HORAIRES, JOURS);
  assert.equal(beforeClose.open, true);

  const atClose = getOpenState(at(2026, 12, 14, 22, 0), HORAIRES, JOURS);
  assert.equal(atClose.open, false);
  assert.equal(atClose.label, 'Fermé · ouvre demain à 7h');
});

test('getOpenState covers weekend hours', () => {
  const satOpen = getOpenState(at(2026, 12, 19, 12, 0), HORAIRES, JOURS);
  assert.equal(satOpen.open, true);
  assert.equal(satOpen.label, 'Ouvert maintenant · jusqu’à 20h');
  assert.equal(satOpen.todayHours, '8h – 20h');

  const satEarly = getOpenState(at(2026, 12, 19, 7, 30), HORAIRES, JOURS);
  assert.equal(satEarly.open, false);
  assert.equal(satEarly.label, 'Fermé · ouvre à 8h');

  const satLate = getOpenState(at(2026, 12, 19, 20, 30), HORAIRES, JOURS);
  assert.equal(satLate.open, false);
  assert.equal(satLate.label, 'Fermé · ouvre demain à 10h');

  const sunOpen = getOpenState(at(2026, 12, 20, 11, 0), HORAIRES, JOURS);
  assert.equal(sunOpen.open, true);
  assert.equal(sunOpen.label, 'Ouvert maintenant · jusqu’à 17h');

  const sunClosed = getOpenState(at(2026, 12, 20, 18, 0), HORAIRES, JOURS);
  assert.equal(sunClosed.open, false);
  assert.equal(sunClosed.label, 'Fermé · ouvre demain à 7h');
});
