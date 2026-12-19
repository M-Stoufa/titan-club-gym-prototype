import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  BRAND,
  BRAND_ASSETS,
  DISCIPLINES,
  PLANNING,
  HORAIRES,
  KIDS,
  TARIFS_ACCES,
  TARIFS_SPECIFIQUES,
  ASSURANCE,
  SEANCE_NOTE,
  COACHS,
  OBJECTIFS,
  HEURES_PREF,
  JOURS_COACH,
  PANOS,
  PANO_ZONES,
  VISITE,
  GALERIE,
  VISITE_ZONES,
  PROGRAMMES,
  CLUB_PHOTOS,
  DEMO_COPY,
  imgUrl,
  panoUrl,
  visiteUrl,
  waLink,
} from '../src/data.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('BRAND contains the verified destinations', () => {
  assert.equal(BRAND.name, 'TITAN CLUB GYM');
  assert.equal(BRAND.slogan, 'Stronger than yesterday');
  assert.equal(BRAND.phoneDisplay, '29 77 33 19');
  assert.equal(BRAND.phoneHref, 'tel:+21629773319');
  assert.equal(BRAND.whatsappNumber, '21629773319');
  assert.equal(
    BRAND.spinningFormUrl,
    'https://docs.google.com/forms/d/e/1FAIpQLSfFBP5KW71EnziS9JIWFlUAQFmVsYnzz7ZVVDfyKSwRD2HbpA/viewform',
  );
  assert.equal(BRAND.mapsUrl, 'https://maps.app.goo.gl/xoarEe2xJrzr2vb38');
  assert.equal(BRAND.mapsDirectionsUrl, 'https://www.google.com/maps/dir/?api=1&destination=36.5889937,10.5073487');
  assert.equal(BRAND.mapsEmbedUrl, 'https://maps.google.com/maps?q=36.5889937,10.5073487&z=16&output=embed');
  assert.equal(BRAND.gps, '36.5889937,10.5073487');
  assert.equal(waLink(), 'https://wa.me/21629773319?text=Bonjour%20TITAN%20CLUB%20GYM%2C%20');
});

test('brand assets point at the supplied logo files', () => {
  assert.deepEqual(BRAND_ASSETS, {
    horizontal: 'brand/titan-club-gym-horizontal.png',
    emblem: 'brand/titan-emblem-transparent.png',
    emblem128: 'brand/titan-emblem-128.png',
    emblem256: 'brand/titan-emblem-256.png',
    emblem512: 'brand/titan-emblem-512.png',
    favicon32: 'brand/titan-favicon-32.png',
    favicon64: 'brand/titan-favicon-64.png',
  });
  for (const rel of Object.values(BRAND_ASSETS)) {
    assert.ok(existsSync(join(root, 'public/assets/img', rel)), `Missing brand asset: ${rel}`);
  }
});

test('disciplines list only verified club activities', () => {
  assert.deepEqual(
    DISCIPLINES.map((d) => [d.id, d.title]),
    [
      ['musculation', 'Musculation'],
      ['cours-collectifs', 'Cours collectifs'],
      ['spinning', 'Spinning'],
      ['boxe', 'Boxe'],
      ['pilates', 'Pilates'],
      ['kids', 'Kids'],
    ],
  );
  for (const d of DISCIPLINES) {
    assert.ok(d.n && d.text && d.link && d.linkLabel, `incomplete discipline ${d.id}`);
    assert.ok(['photo', 'ink', 'green', 'paper', 'dark'].includes(d.tone), `tone ${d.tone}`);
    if (d.image) {
      assert.ok(existsSync(join(root, 'public/assets/img', d.image)), `Missing ${d.image}`);
    }
  }
  assert.equal(DISCIPLINES[0].image, '1.webp');
});

test('opening hours match the verified schedule', () => {
  assert.deepEqual(HORAIRES, {
    0: [10, 17],
    1: [7, 22],
    2: [7, 22],
    3: [7, 22],
    4: [7, 22],
    5: [7, 22],
    6: [8, 20],
  });
});

test('adult + weekend planning matches the live PLANNING data', () => {
  const names = (day) => PLANNING[day].map((c) => `${c.time} ${c.name} ${c.coach || ''}`.trim());
  assert.deepEqual(names(1), [
    '17:30 HIIT Nidhal',
    '18:30 Spinning Maryem',
    '18:30 CAF Dorra',
    '19:30 100% Abdos Amine',
  ]);
  assert.deepEqual(names(2), [
    '18:00 Body Combat Nidhal',
    '19:00 100% Abdos Nidhal',
    '19:30 Pilates Wiem',
  ]);
  assert.deepEqual(names(3), [
    '17:30 Tabata Firas',
    '18:00 100% Abdos Firas',
    '18:30 Aerobic Dora',
    '18:30 Spinning Mariem',
    '19:30 Boxe adultes Salah',
  ]);
  assert.deepEqual(names(4), [
    '17:30 Cardio Mix Amine',
    '18:00 Body Combat Nidhal',
    '19:30 Pilates Wiem',
  ]);
  assert.deepEqual(names(5), [
    '17:30 HIIT Nidhal',
    '18:30 Spinning Maryem',
    '18:30 CAF Dorra',
    '19:30 Boxe adultes Salah',
  ]);
  assert.deepEqual(names(6), [
    '13:30 Gymnastique kids',
    '15:00 Taekwondo',
    '16:00 Boxe kids',
  ]);
  assert.deepEqual(names(0), [
    '11:00 Gymnastique kids',
    '15:00 Taekwondo',
    '16:00 Boxe kids',
  ]);

  // Spinning classes are the only ones flagged for the verified booking form.
  const spinning = Object.values(PLANNING)
    .flat()
    .filter((c) => c.spin);
  assert.equal(spinning.length, 3);
  spinning.forEach((c) => assert.equal(c.name, 'Spinning'));
});

test('kids planning is the weekend schedule with the verified price', () => {
  assert.equal(KIDS.length, 2);
  assert.deepEqual(
    KIDS.map((d) => d.title),
    ['Samedi', 'Dimanche'],
  );
  assert.deepEqual(
    KIDS[0].classes.map((c) => `${c.time} ${c.name}`),
    ['13:30 Gymnastique kids', '15:00 Taekwondo', '16:00 Boxe kids'],
  );
  assert.deepEqual(
    KIDS[1].classes.map((c) => `${c.time} ${c.name}`),
    ['11:00 Gymnastique kids', '15:00 Taekwondo', '16:00 Boxe kids'],
  );
});

test('access pricing matches the live site character-for-character', () => {
  assert.deepEqual(
    TARIFS_ACCES.map((t) => [t.title, t.price, t.unit]),
    [
      ['½ mois', '50', 'DT'],
      ['1 mois', '90', 'DT'],
      ['Pack famille', '82', 'DT / pers.'],
      ['3 mois', '230', 'DT'],
      ['6 mois', '440', 'DT'],
      ['12 mois', '810', 'DT'],
    ],
  );
  assert.equal(TARIFS_ACCES[0].detail.replace('’', "'"), "15 jours d'accès libre");
  assert.equal(TARIFS_ACCES[1].detail, 'Accès libre, boxe adultes incluse');
  // Family pack discrepancy is preserved as published by the owner (-10% label vs 82 DT).
  const pack = TARIFS_ACCES.find((t) => t.id === 'pack-famille');
  assert.equal(pack.badge, '-10%');
  assert.equal(pack.detail, '1 mois accès libre, à partir de 2 personnes de la même famille');
  assert.equal(TARIFS_ACCES.find((t) => t.id === '12-mois').detail, 'Accès libre, le meilleur prix');
});

test('specific programmes, insurance and unit note are preserved', () => {
  assert.deepEqual(
    TARIFS_SPECIFIQUES.map((t) => [t.title, t.price, t.unit, t.detail]),
    [
      ['100% femmes', '50', 'DT', 'Programme spécifique'],
      ['Gym bac sport', '60', 'DT', 'Programme spécifique'],
      ['Kids', '50', 'DT', 'Gymnastique, taekwondo ou boxe kids'],
      ['Club d’enfants', '90', 'DT', 'Programme spécifique'],
    ],
  );
  assert.deepEqual(ASSURANCE, {
    title: 'Assurance',
    price: '10',
    unit: 'DT',
    detail: 'À payer une seule fois, à la première inscription.',
  });
  assert.equal(SEANCE_NOTE, 'Séance à l’unité : renseignez-vous à la réception.');
});

test('private coaches, objectives, time windows and days are verified options', () => {
  assert.deepEqual(
    COACHS.map((c) => [c.name, c.specialty]),
    [
      ['Amine', 'Coaching privé'],
      ['Firas', 'Coaching privé'],
      ['Nidhal', 'Coaching privé'],
      ['Salah', 'Boxe'],
    ],
  );
  assert.deepEqual(OBJECTIFS, [
    'Perte de poids',
    'Prise de masse',
    'Remise en forme',
    'Préparation physique',
    'Boxe',
    'Autre',
  ]);
  assert.deepEqual(HEURES_PREF, ['Matin (7h – 12h)', 'Après-midi (12h – 17h)', 'Soir (17h – 22h)']);
  assert.deepEqual(JOURS_COACH, ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']);
});

test('panorama tour has 15 panoramas in verified order', () => {
  assert.equal(PANOS.length, 15);
  assert.deepEqual(
    PANOS.map((p) => p.n),
    Array.from({ length: 15 }, (_, i) => i + 1),
  );
  assert.deepEqual(PANOS[0], { zone: 'Extérieur', n: 1 });
  assert.deepEqual(PANOS[14], { zone: 'Boxe', n: 15 });
  assert.deepEqual(PANO_ZONES, [
    'Extérieur',
    'Entrée',
    'Jardin',
    'Accueil',
    'Musculation',
    'Cardio',
    'Spinning',
    'Salle des cours',
    'Boxe',
  ]);
});

test('visit gallery has 17 photos across 7 verified zones', () => {
  assert.deepEqual(VISITE_ZONES, [
    'Entrée',
    'Accueil',
    'Musculation',
    'Cardio',
    'Spinning',
    'Salle des cours',
    'Boxe',
  ]);
  assert.equal(GALERIE.length, 17);
  assert.deepEqual(
    GALERIE.map((p) => p.n),
    Array.from({ length: 17 }, (_, i) => i + 1),
  );
  assert.deepEqual(
    VISITE.map((g) => [g.zone, g.photos.length]),
    [
      ['Entrée', 3],
      ['Accueil', 2],
      ['Musculation', 5],
      ['Cardio', 2],
      ['Spinning', 2],
      ['Salle des cours', 2],
      ['Boxe', 1],
    ],
  );
});

test('programme posters cover Monday to Sunday with exact alt text', () => {
  assert.deepEqual(
    PROGRAMMES.map((p) => [p.day, p.file, p.alt]),
    [
      ['Lundi', 'live/programme-lundi.webp', 'Programme lundi'],
      ['Mardi', 'live/programme-mardi.webp', 'Programme mardi'],
      ['Mercredi', 'live/programme-mercredi.webp', 'Programme mercredi'],
      ['Jeudi', 'live/programme-jeudi.webp', 'Programme jeudi'],
      ['Vendredi', 'live/programme-vendredi.webp', 'Programme vendredi'],
      ['Samedi', 'live/programme-samedi.webp', 'Programme samedi'],
      ['Dimanche', 'live/programme-dimanche.webp', 'Programme dimanche'],
    ],
  );
});

test('every referenced image exists on disk under public/assets/img', () => {
  const files = [
    'logo.webp',
    '2.webp',
    '5.webp',
    ...CLUB_PHOTOS.map((p) => p.file),
    ...COACHS.map((c) => c.image),
    ...PROGRAMMES.map((p) => p.file),
    ...PANOS.map((p) => `live/pano-${String(p.n).padStart(2, '0')}.webp`),
    ...GALERIE.map((p) => `live/visite-${String(p.n).padStart(2, '0')}.webp`),
    'live/visite-poster.jpg',
    'live/visite.mp4',
    'live/icon-192.png',
    'live/icon-512.png',
  ];
  for (const file of files) {
    const full = join(root, 'public/assets/img', file);
    assert.ok(existsSync(full), `Missing asset: public/assets/img/${file}`);
  }
});

test('image URL helpers respect the relative base', () => {
  assert.equal(imgUrl('logo.webp'), './assets/img/logo.webp');
  assert.equal(imgUrl('/2.webp'), './assets/img/2.webp');
  assert.equal(panoUrl(3), './assets/img/live/pano-03.webp');
  assert.equal(visiteUrl(12), './assets/img/live/visite-12.webp');
});

test('demo copy is explicit, honest and in French', () => {
  assert.match(DEMO_COPY.strip, /aucun formulaire n’envoie de données réelles/i);
  assert.match(DEMO_COPY.raffle, /^Démonstration uniquement : aucune demande réelle n’a été envoyée\./);
  assert.match(
    DEMO_COPY.subscription,
    /^Consultation indisponible dans cette maquette : le système d’abonnement du club n’est pas connecté\./,
  );
  assert.match(DEMO_COPY.coach, /^Démonstration uniquement : aucune demande réelle n’a été envoyée/);
  assert.match(DEMO_COPY.news, /flux d’actualités n’est pas connecté/i);
});
