/**
 * TITAN CLUB GYM — verified site content (single source of truth).
 *
 * Every business fact below was taken from the publicly served current site
 * (https://titanclubgym.netlify.app/ — HTML, inline CONFIG/PLANNING/HORAIRES
 * data and public metadata) on 2026-12-16/17, and cross-checked with the
 * handoff content reference. Do not edit prices, schedules, names or
 * destinations without owner approval.
 *
 * NOTE: The production API endpoint and its keys are deliberately NOT included
 * in this prototype. Stage 1 never calls the club's production services.
 */

export const BRAND = {
  name: 'TITAN CLUB GYM',
  slogan: 'Stronger than yesterday',
  locality: 'Grombalia · Nabeul',
  phoneDisplay: '29 77 33 19',
  phoneIntlDisplay: '+216 29 77 33 19',
  phoneHref: 'tel:+21629773319',
  whatsappNumber: '21629773319',
  // Verified from the live site's CONFIG.spinningForm (used by the hero CTA
  // and by every "Réserver" link on Spinning classes).
  spinningFormUrl:
    'https://docs.google.com/forms/d/e/1FAIpQLSfFBP5KW71EnziS9JIWFlUAQFmVsYnzz7ZVVDfyKSwRD2HbpA/viewform',
  mapsUrl: 'https://maps.app.goo.gl/xoarEe2xJrzr2vb38',
  mapsDirectionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=36.5889937,10.5073487',
  mapsEmbedUrl:
    'https://maps.google.com/maps?q=36.5889937,10.5073487&z=16&output=embed',
  mapsLabel: 'Voir sur Google Maps',
  mapsSubLabel: 'Horaires, photos et avis',
  gps: '36.5889937,10.5073487',
};

/**
 * Supplied web-ready brand assets (copied unchanged from TITAN-BRAND-ASSETS).
 * These are raster PNG extractions from the owner's real gym-wall logo photo
 * (`3.webp`) — not source vector artwork. `logo.webp` / `3.webp` stay untouched
 * as source references.
 */
export const BRAND_ASSETS = {
  horizontal: 'brand/titan-club-gym-horizontal.png',
  emblem: 'brand/titan-emblem-transparent.png',
  emblem128: 'brand/titan-emblem-128.png',
  emblem256: 'brand/titan-emblem-256.png',
  emblem512: 'brand/titan-emblem-512.png',
  favicon32: 'brand/titan-favicon-32.png',
  favicon64: 'brand/titan-favicon-64.png',
};

/** Build a verified wa.me link (same number and greeting as the live site). */
export function waLink(extra = '') {
  const text = extra
    ? `Bonjour TITAN CLUB GYM, ${extra}`
    : 'Bonjour TITAN CLUB GYM, ';
  return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

/** 0 = dimanche … 6 = samedi (same indexing as the live site's data). */
export const JOURS = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

export const JOURS_COURTS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

/** Week order used by the planning tabs and the hours table (Monday first). */
export const SEMAINE = [1, 2, 3, 4, 5, 6, 0];

/** Opening hours, verified from HORAIRES in the live source. */
export const HORAIRES = {
  1: [7, 22],
  2: [7, 22],
  3: [7, 22],
  4: [7, 22],
  5: [7, 22],
  6: [8, 20],
  0: [10, 17],
};

/** Adult + weekend class schedule, verified from PLANNING in the live source. */
export const PLANNING = {
  1: [
    { time: '17:30', name: 'HIIT', coach: 'Nidhal' },
    { time: '18:30', name: 'Spinning', coach: 'Maryem', spin: true },
    { time: '18:30', name: 'CAF', coach: 'Dorra' },
    { time: '19:30', name: '100% Abdos', coach: 'Amine' },
  ],
  2: [
    { time: '18:00', name: 'Body Combat', coach: 'Nidhal' },
    { time: '19:00', name: '100% Abdos', coach: 'Nidhal' },
    { time: '19:30', name: 'Pilates', coach: 'Wiem' },
  ],
  3: [
    { time: '17:30', name: 'Tabata', coach: 'Firas' },
    { time: '18:00', name: '100% Abdos', coach: 'Firas' },
    { time: '18:30', name: 'Aerobic', coach: 'Dora' },
    { time: '18:30', name: 'Spinning', coach: 'Mariem', spin: true },
    { time: '19:30', name: 'Boxe adultes', coach: 'Salah' },
  ],
  4: [
    { time: '17:30', name: 'Cardio Mix', coach: 'Amine' },
    { time: '18:00', name: 'Body Combat', coach: 'Nidhal' },
    { time: '19:30', name: 'Pilates', coach: 'Wiem' },
  ],
  5: [
    { time: '17:30', name: 'HIIT', coach: 'Nidhal' },
    { time: '18:30', name: 'Spinning', coach: 'Maryem', spin: true },
    { time: '18:30', name: 'CAF', coach: 'Dorra' },
    { time: '19:30', name: 'Boxe adultes', coach: 'Salah' },
  ],
  6: [
    { time: '13:30', name: 'Gymnastique kids', coach: '' },
    { time: '15:00', name: 'Taekwondo', coach: '' },
    { time: '16:00', name: 'Boxe kids', coach: '' },
  ],
  0: [
    { time: '11:00', name: 'Gymnastique kids', coach: '' },
    { time: '15:00', name: 'Taekwondo', coach: '' },
    { time: '16:00', name: 'Boxe kids', coach: '' },
  ],
};

/** Weekend kids schedule, verified from the live page and handoff reference. */
export const KIDS = [
  {
    day: 6,
    title: 'Samedi',
    classes: [
      { time: '13:30', name: 'Gymnastique kids', icon: 'sparkles' },
      { time: '15:00', name: 'Taekwondo', icon: 'shield' },
      { time: '16:00', name: 'Boxe kids', icon: 'activity' },
    ],
  },
  {
    day: 0,
    title: 'Dimanche',
    classes: [
      { time: '11:00', name: 'Gymnastique kids', icon: 'sparkles' },
      { time: '15:00', name: 'Taekwondo', icon: 'shield' },
      { time: '16:00', name: 'Boxe kids', icon: 'activity' },
    ],
  },
];

/** Pricing, verified character-for-character from the live site. */
export const TARIFS_ACCES = [
  {
    id: 'demi-mois',
    title: '½ mois',
    price: '50',
    unit: 'DT',
    detail: '15 jours d’accès libre',
  },
  {
    id: '1-mois',
    title: '1 mois',
    price: '90',
    unit: 'DT',
    detail: 'Accès libre, boxe adultes incluse',
  },
  {
    id: 'pack-famille',
    title: 'Pack famille',
    price: '82',
    unit: 'DT / pers.',
    detail: '1 mois accès libre, à partir de 2 personnes de la même famille',
    badge: '-10%',
    highlighted: true,
  },
  {
    id: '3-mois',
    title: '3 mois',
    price: '230',
    unit: 'DT',
    detail: 'Accès libre',
  },
  {
    id: '6-mois',
    title: '6 mois',
    price: '440',
    unit: 'DT',
    detail: 'Accès libre',
  },
  {
    id: '12-mois',
    title: '12 mois',
    price: '810',
    unit: 'DT',
    detail: 'Accès libre, le meilleur prix',
    accent: true,
  },
];

export const TARIFS_SPECIFIQUES = [
  {
    id: 'femmes',
    title: '100% femmes',
    price: '50',
    unit: 'DT',
    detail: 'Programme spécifique',
  },
  {
    id: 'bac-sport',
    title: 'Gym bac sport',
    price: '60',
    unit: 'DT',
    detail: 'Programme spécifique',
  },
  {
    id: 'kids',
    title: 'Kids',
    price: '50',
    unit: 'DT',
    detail: 'Gymnastique, taekwondo ou boxe kids',
  },
  {
    id: 'club-enfants',
    title: 'Club d’enfants',
    price: '90',
    unit: 'DT',
    detail: 'Programme spécifique',
  },
];

export const ASSURANCE = {
  title: 'Assurance',
  price: '10',
  unit: 'DT',
  detail: 'À payer une seule fois, à la première inscription.',
};

export const SEANCE_NOTE =
  'Séance à l’unité : renseignez-vous à la réception.';

/** Private-coaching data, verified from COACHS_PRIVES + coach form in the live source. */
export const COACHS = [
  {
    id: 'amine',
    name: 'Amine',
    specialty: 'Coaching privé',
    image: 'live/coach-amine.jpg',
  },
  {
    id: 'firas',
    name: 'Firas',
    specialty: 'Coaching privé',
    image: 'live/coach-firas.jpg',
  },
  {
    id: 'nidhal',
    name: 'Nidhal',
    specialty: 'Coaching privé',
    image: 'live/coach-nidhal.jpg',
  },
  {
    id: 'salah',
    name: 'Salah',
    specialty: 'Boxe',
    image: 'live/coach-salah.jpg',
  },
];

export const OBJECTIFS = [
  'Perte de poids',
  'Prise de masse',
  'Remise en forme',
  'Préparation physique',
  'Boxe',
  'Autre',
];

export const HEURES_PREF = [
  'Matin (7h – 12h)',
  'Après-midi (12h – 17h)',
  'Soir (17h – 22h)',
];

export const JOURS_COACH = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
];

/** Panorama tour, verified from PANOS in the live source. */
export const PANOS = [
  { zone: 'Extérieur', n: 1 },
  { zone: 'Entrée', n: 2 },
  { zone: 'Jardin', n: 3 },
  { zone: 'Jardin', n: 4 },
  { zone: 'Jardin', n: 5 },
  { zone: 'Accueil', n: 6 },
  { zone: 'Accueil', n: 7 },
  { zone: 'Accueil', n: 8 },
  { zone: 'Musculation', n: 9 },
  { zone: 'Musculation', n: 10 },
  { zone: 'Musculation', n: 11 },
  { zone: 'Cardio', n: 12 },
  { zone: 'Spinning', n: 13 },
  { zone: 'Salle des cours', n: 14 },
  { zone: 'Boxe', n: 15 },
];

export const PANO_ZONES = [...new Set(PANOS.map((p) => p.zone))];

/** Photo gallery, verified from VISITE in the live source (17 photos, 7 zones). */
export const VISITE = [
  { zone: 'Entrée', photos: [1, 2, 3] },
  { zone: 'Accueil', photos: [4, 5] },
  { zone: 'Musculation', photos: [6, 7, 8, 9, 10] },
  { zone: 'Cardio', photos: [11, 12] },
  { zone: 'Spinning', photos: [13, 14] },
  { zone: 'Salle des cours', photos: [15, 16] },
  { zone: 'Boxe', photos: [17] },
];

/** Flat ordered list of the 17 visit photos. */
export const GALERIE = VISITE.flatMap((group) =>
  group.photos.map((n) => ({ n, zone: group.zone })),
);

export const VISITE_ZONES = VISITE.map((group) => group.zone);

/** The 7 weekly programme posters, verified from the live page. */
export const PROGRAMMES = [
  { day: 'Lundi', file: 'live/programme-lundi.webp', alt: 'Programme lundi' },
  { day: 'Mardi', file: 'live/programme-mardi.webp', alt: 'Programme mardi' },
  { day: 'Mercredi', file: 'live/programme-mercredi.webp', alt: 'Programme mercredi' },
  { day: 'Jeudi', file: 'live/programme-jeudi.webp', alt: 'Programme jeudi' },
  { day: 'Vendredi', file: 'live/programme-vendredi.webp', alt: 'Programme vendredi' },
  { day: 'Samedi', file: 'live/programme-samedi.webp', alt: 'Programme samedi' },
  { day: 'Dimanche', file: 'live/programme-dimanche.webp', alt: 'Programme dimanche' },
];

/**
 * "Nos disciplines" — only the activities actually named on the current site
 * / verified schedule. No invented services, facilities or opening hours.
 */
export const DISCIPLINES = [
  {
    id: 'musculation',
    n: '01',
    title: 'Musculation',
    text: 'Plateau de musculation et poids libres.',
    tone: 'photo',
    image: '1.webp',
    alt: 'Espace de musculation avec poids libres et machines TITAN Club Gym',
    link: '#visite',
    linkLabel: 'Voir le club en images',
  },
  {
    id: 'cours-collectifs',
    n: '02',
    title: 'Cours collectifs',
    text: 'HIIT, Body Combat, Tabata, 100% Abdos, CAF, Aerobic, Cardio Mix au planning.',
    tone: 'ink',
    link: '#planning',
    linkLabel: 'Voir le planning',
  },
  {
    id: 'spinning',
    n: '03',
    title: 'Spinning',
    text: 'Séances de spinning encadrées, réservation via le formulaire du club.',
    tone: 'green',
    link: '#planning',
    linkLabel: 'Voir les créneaux',
  },
  {
    id: 'boxe',
    n: '04',
    title: 'Boxe',
    text: 'Boxe adultes en semaine et boxe kids le week-end.',
    tone: 'paper',
    link: '#planning',
    linkLabel: 'Voir les créneaux',
  },
  {
    id: 'pilates',
    n: '05',
    title: 'Pilates',
    text: 'Séances de pilates au planning les mardis et jeudis.',
    tone: 'paper',
    link: '#planning',
    linkLabel: 'Voir les créneaux',
  },
  {
    id: 'kids',
    n: '06',
    title: 'Kids',
    text: 'Gymnastique, taekwondo et boxe kids le week-end.',
    tone: 'dark',
    link: '#kids',
    linkLabel: 'Voir le planning kids',
  },
];

/**
 * Editorial selection of the owner-supplied original photos (asset map 04).
 * 2.webp is used as the hero background; 5.webp is used in Actualités;
 * the three below are featured in the Visite section.
 */
export const CLUB_PHOTOS = [
  {
    file: '1.webp',
    title: 'Espace musculation',
    detail: 'Plateau de musculation et poids libres',
    alt: 'Espace de musculation avec poids libres et machines vertes TITAN Club Gym',
    width: 1184,
    height: 844,
  },
  {
    file: '4.webp',
    title: 'Espace cardio',
    detail: 'Machines de cardio',
    alt: 'Machines de cardio dans la salle TITAN Club Gym',
    width: 1280,
    height: 798,
  },
  {
    file: '3.webp',
    title: 'L’emblème TITAN',
    detail: 'Enseigne sur mur de briques',
    alt: 'Enseigne TITAN Club Gym fixée sur un mur de briques',
    width: 925,
    height: 1120,
  },
];

/** Image path helper (public assets live in /assets/img/). */
export function imgUrl(path) {
  const base = import.meta.env?.BASE_URL || './';
  return `${base}assets/img/${String(path).replace(/^\/+/, '')}`;
}

export function panoUrl(n) {
  return imgUrl(`live/pano-${String(n).padStart(2, '0')}.webp`);
}

export function visiteUrl(n) {
  return imgUrl(`live/visite-${String(n).padStart(2, '0')}.webp`);
}

/** Honest, clearly-labelled demo notices (no real request is ever sent). */
export const DEMO_COPY = {
  strip: 'Maquette de démonstration — aucun formulaire n’envoie de données réelles.',
  badge: 'Démonstration',
  raffle:
    'Démonstration uniquement : aucune demande réelle n’a été envoyée. Le tirage au sort du club n’est pas connecté dans cette maquette et aucune donnée n’a été enregistrée.',
  subscription:
    'Consultation indisponible dans cette maquette : le système d’abonnement du club n’est pas connecté. Aucune recherche réelle n’a été effectuée et aucune donnée n’a été enregistrée.',
  coach:
    'Démonstration uniquement : aucune demande réelle n’a été envoyée et aucune donnée n’a été enregistrée. Tu peux ouvrir WhatsApp avec le message prérempli ci-dessous : rien n’est envoyé tant que tu ne valides pas dans WhatsApp.',
  news:
    'Les actualités et promotions sont publiées depuis le système du club. Dans cette maquette, le flux d’actualités n’est pas connecté : aucune actualité réelle n’est chargée.',
  hoursSource: 'Horaires affichés selon les données publiques du site du club.',
};
