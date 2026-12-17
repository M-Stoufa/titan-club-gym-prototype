# Content and asset audit — TITAN CLUB GYM Stage 1 prototype

Audit date: 16–17 December 2026. Two evidence sources were used:

1. **Handoff** — `TITAN-CLUB-GYM-OPENCODE-HANDOFF/` (brief, content reference, asset map,
   `SHA256SUMS.txt`, original owner assets). Read-only; nothing in the handoff was modified.
2. **Live public site** — `https://titanclubgym.netlify.app/` (public HTML/CSS/JS and public
   media fetched with plain HTTP requests; no login, no production API calls, no writes).

Rule applied everywhere: **if a fact or media file could not be verified, it was omitted or
marked as not connected — never invented.**

## 1. Owner-supplied originals (exact, untouched)

All six files were copied byte-for-byte from `TITAN-CLUB-GYM-OPENCODE-HANDOFF/assets/original/`
into `public/assets/img/`. SHA-256 of the handoff copies was checked with
`sha256sum -c SHA256SUMS.txt` (all OK) and the prototype copies match byte-for-byte.

| File | Dimensions | Detected format | Size | SHA-256 | Where used in the prototype | Transformations |
| --- | --- | --- | ---: | --- | --- | --- |
| `logo.webp` | 1024 × 1024 | JPEG data in `.webp` container name (as supplied) | 365 KB | `c563282844a88e4c1e897eca6b7d7814550ca133da0c7f244e6c3a9ca0471a4c` | Header brand, footer brand, mobile menu brand | None — displayed whole, native aspect ratio, opaque dark background preserved; never cropped, recoloured, redrawn or stretched |
| `1.webp` | 1184 × 844 | WEBP | 143 KB | `09192ddc650529cd9c5b3f7d3ecfcffa179e34714a2cbfe3ba17bd3f7b7d568e` | Visite → "Espace musculation" mosaic tile + lightbox | Rendered at natural aspect ratio (`width`/`height` attributes, no distortion) |
| `2.webp` | 1223 × 800 | WEBP | 223 KB | `ffb90e521bb86566575b344b027f8f07ea98bb4c2441a6a367aa9a42033aac4e` | Hero background (`object-fit: cover`, no stretching) | CSS cover crop only in layout |
| `3.webp` | 925 × 1120 | JPEG data in `.webp` container name (as supplied) | 693 KB | `059000a782698856cc280419a25df09e0aa666260d70b968817bcaf226543862` | Visite → "L'emblème TITAN" mosaic tile + lightbox | Rendered at natural aspect ratio |
| `4.webp` | 1280 × 798 | WEBP | 177 KB | `9761aa02b9c7c763ee0e2f6fd29ae818e77cd219c5630291fc467415f780e35b` | Visite → "Espace cardio" mosaic tile + lightbox | Rendered at natural aspect ratio |
| `5.webp` | 756 × 1344 | WEBP | 124 KB | `a623c2f4189ca9f2452a56e40f9074077682195bde26c5898628db3bbb9d1c2a` | Actualités → editorial illustration (real outdoor club banner photo), alt "Drapeau TITAN Club Gym sur la piste lors d'un événement extérieur" | Shown as delivered, `object-fit: cover` thumbnail without distortion |

Notes:

- `logo.webp` and `3.webp` carry JPEG payloads despite their `.webp` filename (detected with
  Pillow). They are the owner's exact supplied files and decode correctly in all tested browsers,
  so they were **not** re-encoded or renamed.
- The test suite (`tests/static.test.mjs`) asserts that no CSS `filter` or `transform` is applied
  to owner originals and that no generated concept-board image is referenced anywhere.
- The two generated concept boards in the handoff were used only as mood/layout guidance and are
  **not** part of the project.

## 2. Public media recovered from the live site

All files were fetched from the publicly served live site and stored under
`public/assets/img/live/` (49 files, 14.4 MB). None were edited.

| Group | Files | Dimensions | Used in |
| --- | --- | --- | --- |
| Panorama tour | `pano-01.jpg` … `pano-15.jpg` (15) | all 800 px tall; widths 2298, 952, 1724, 1343, 3315, 1753, 1215, 1221, 1735, 1953, 3355, 3403, 2629, 3237, 3633 | Visite → panorama strip + fullscreen |
| Visit photo gallery | `visite-01.jpg` … `visite-17.jpg` (17) | 720 × 960 | Visite → Galerie photos (7 zone filters) + lightbox |
| Visit video | `visite.mp4` | 8.2 MB MP4, 65.4 s; video track only (no audio track, verified via MP4 `hdlr` boxes: `vide`, no `soun`) | Visite → "Visite en vidéo" (`<video controls muted playsinline preload="none" poster=…>`) |
| Video poster | `visite-poster.jpg` | 540 × 960 | Poster of `visite.mp4` |
| Programme posters | `programme-lundi.jpg` … `programme-dimanche.jpg` (7) | 720 × 960 (one 961 px tall) | Programmes → 7-day carousel + lightbox |
| Coach portraits | `coach-amine.jpg`, `coach-firas.jpg`, `coach-nidhal.jpg`, `coach-salah.jpg` (4) | 400 × 400 | Coach privé → coach radio cards |
| App icons | `icon-192.png`, `icon-512.png` (2) | 192 × 192, 512 × 512 | Manifest icons, favicon, apple-touch-icon |
| Unused recovered files | `logo.jpg` (600 × 600), `salle.jpg` (1400 × 1055) | — | Recovered for completeness but **not referenced**: `logo.webp` is the required exact owner logo, and the gallery uses the real 17-photo set |

**Missing media:** none. Every requested public media type was recovered and is used: the
panorama is the real 15-image tour, the visit gallery is the real 17 photos with the real 7
zones, the visit video is the real file with its poster, and the 7 programme posters are the
actual weekly posters. No placeholder or fabricated image exists anywhere in the project.

Panorama zone map (verified from the live `PANOS` list): Extérieur ×1 (pano 01), Entrée ×1 (02),
Jardin ×3 (03–05), Accueil ×3 (06–08), Musculation ×3 (09–11), Cardio ×1 (12), Spinning ×1 (13),
Salle des cours ×1 (14), Boxe ×1 (15) — 9 zones.

Gallery zone map (live `VISITE` list): Entrée 3, Accueil 2, Musculation 5, Cardio 2, Spinning 2,
Salle des cours 2, Boxe 1 = 17 photos.

## 3. Fonts

Not owner assets. The prototype self-hosts **Barlow** (400/500/600/700) and **Barlow Condensed**
(600/700/800) as Latin-subset `woff2` files in `src/fonts/` with their `@font-face` rules in
`src/fonts.css` (SIL Open Font License). The live site loads Montserrat/Oswald from Google Fonts;
using a new self-hosted pairing is a redesign decision and removes third-party font requests.
No font file is loaded from the network at runtime.

## 4. Verified business content (single source: `src/data.js`)

Every number, label and destination below was checked against the live public page and the
handoff content reference. `tests/data.test.mjs` locks them in.

### Brand, contact and destinations

| Item | Value used | Verification |
| --- | --- | --- |
| Name | TITAN CLUB GYM | Handoff + live |
| Slogan (exact English) | `Stronger than yesterday` | Handoff + live |
| Footer line (exact) | `© TITAN CLUB GYM · Stronger than yesterday` | Handoff + live |
| Locality | Grombalia · Nabeul | Live; no street address is published on the live page, so none is invented |
| WhatsApp | display `29 77 33 19`; link `https://wa.me/21629773319?text=` + `encodeURIComponent('Bonjour TITAN CLUB GYM, ' + extra)` | Live `CONFIG.whatsapp` |
| Telephone | display `29 77 33 19` / `+216 29 77 33 19`; link `tel:+21629773319` | Live |
| Google Maps | `https://maps.app.goo.gl/xoarEe2xJrzr2vb38` | Live |
| Directions | `https://www.google.com/maps/dir/?api=1&destination=36.5889937,10.5073487` | Live |
| Map embed (iframe) | `https://maps.google.com/maps?q=36.5889937,10.5073487&z=16&output=embed` | Live |
| GPS | `36.5889937,10.5073487` | Live |
| Spinning booking (hero CTA + each Spinning class "Réserver") | `https://docs.google.com/forms/d/e/1FAIpQLSfFBP5KW71EnziS9JIWFlUAQFmVsYnzz7ZVVDfyKSwRD2HbpA/viewform` | Live `CONFIG.spinningForm`; opens in a new tab with `rel="noopener"` |
| Production API endpoint | **Not copied, not called** | Present in live source; deliberately excluded (lint blocks it) |

### Opening hours (live `HORAIRES`)

Lundi–Vendredi 7h–22h · Samedi 8h–20h · Dimanche 10h–17h.

### Adult + weekend planning (live `PLANNING`, reproduced per day)

| Day | Classes (time — class — coach) |
| --- | --- |
| Lundi | 17:30 HIIT (Nidhal) · 18:30 Spinning (Maryem) · 18:30 CAF (Dorra) · 19:30 100% Abdos (Amine) |
| Mardi | 18:00 Body Combat (Nidhal) · 19:00 100% Abdos (Nidhal) · 19:30 Pilates (Wiem) |
| Mercredi | 17:30 Tabata (Firas) · 18:00 100% Abdos (Firas) · 18:30 Aerobic (Dora) · 18:30 Spinning (Mariem) · 19:30 Boxe adultes (Salah) |
| Jeudi | 17:30 Cardio Mix (Amine) · 18:00 Body Combat (Nidhal) · 19:30 Pilates (Wiem) |
| Vendredi | 17:30 HIIT (Nidhal) · 18:30 Spinning (Maryem) · 18:30 CAF (Dorra) · 19:30 Boxe adultes (Salah) |
| Samedi | 13:30 Gymnastique kids · 15:00 Taekwondo · 16:00 Boxe kids |
| Dimanche | 11:00 Gymnastique kids · 15:00 Taekwondo · 16:00 Boxe kids |

Only Spinning classes have a booking button, exactly like the source. Weekend kids classes appear
in the Planning tabs and again in the dedicated Kids section, as on the live site.

### Kids (exact, both sources agree)

- Samedi : 13:30 Gymnastique · 15:00 Taekwondo · 16:00 Boxe kids
- Dimanche : 11:00 Gymnastique · 15:00 Taekwondo · 16:00 Boxe kids
- Price pill: `Le week-end · 50 DT / mois`

### Pricing (character-for-character from the live site)

| Offer | Price | Detail | Badge |
| --- | --- | --- | --- |
| ½ mois | 50 DT | 15 jours d'accès libre | — |
| 1 mois | 90 DT | Accès libre, boxe adultes incluse | — |
| Pack famille | 82 DT / pers. | 1 mois accès libre, à partir de 2 personnes de la même famille | `-10%` (highlighted) |
| 3 mois | 230 DT | Accès libre | — |
| 6 mois | 440 DT | Accès libre | — |
| 12 mois | 810 DT | Accès libre, le meilleur prix | accent card |
| 100% femmes (1 mois) | 50 DT | Programme spécifique | — |
| Gym bac sport (1 mois) | 60 DT | Programme spécifique | — |
| Kids (1 mois) | 50 DT | Gymnastique, taekwondo ou boxe kids | — |
| Club d'enfants (1 mois) | 90 DT | Programme spécifique | — |
| Assurance | 10 DT | À payer une seule fois, à la première inscription. | — |
| Séance à l'unité | not displayed | `Séance à l'unité : renseignez-vous à la réception.` | — |

Section subheading: `Programmes spécifiques (1 mois)`.

### Private coaching (live `COACHS_PRIVES` + live form)

- Coaches: **Amine** (Coaching privé), **Firas** (Coaching privé), **Nidhal** (Coaching privé),
  **Salah** (Boxe). Only these four exist in the verified data; none invented.
- Objectives: `Perte de poids`, `Prise de masse`, `Remise en forme`, `Préparation physique`,
  `Boxe`, `Autre`.
- Preferred time: `Matin (7h – 12h)`, `Après-midi (12h – 17h)`, `Soir (17h – 22h)`.
- Preferred days: Lundi → Dimanche (7 chips).
- Fields: coach, `Nom et prénom`, objective, preferred days, preferred time. Selecting Salah
  pre-selects objective "Boxe".
- Validation messages: `Choisis ton coach.`, `Écris ton nom et prénom.`, `Choisis au moins un
  jour.` (mirrors the live rules: coach required; name trimmed ≥ 3 characters; at least one day).
- Generated WhatsApp message template (built locally only after valid submit):

  ```text
  Bonjour TITAN CLUB GYM, je souhaite réserver un coach privé.
  • Coach : Salah
  • Nom : Sami Ben Ali
  • Objectif : Boxe
  • Jours : Lundi, Mercredi
  • Heure : Soir (17h – 22h)
  ```

### Raffle and membership lookup fields

- Raffle: exactly two fields — `Prénom et nom`, `Téléphone (ex : 29 77 33 19)`; button
  `Je participe →`; rule text `Une seule participation par numéro. Ton numéro sert uniquement à te
  contacter si tu gagnes.` The prize, draw date and full rules are **not published** on the live
  page and are not invented; the form validates in the browser and then shows the demo notice.
- Membership lookup: `Matricule (ton numéro à la salle)` (placeholder `Ex : 7708`, numeric,
  max 8 digits), `Ton nom ou prénom` (placeholder `Comme à l'inscription`), button
  `Voir mon abonnement`. No password field, no member portal. Valid input shows:
  `Consultation indisponible dans cette maquette : le système d'abonnement du club n'est pas
  connecté. Aucune recherche réelle n'a été effectuée et aucune donnée n'a été enregistrée.`

### Exact demo notices

- Top strip: `Maquette de démonstration — aucun formulaire n'envoie de données réelles.`
- Badge: `Démonstration`
- Raffle: `Démonstration uniquement : aucune demande réelle n'a été envoyée. Le tirage au sort du
  club n'est pas connecté dans cette maquette et aucune donnée n'a été enregistrée.`
- Coach: `Démonstration uniquement : aucune demande réelle n'a été envoyée et aucune donnée n'a
  été enregistrée. Tu peux ouvrir WhatsApp avec le message prérempli ci-dessous : rien n'est
  envoyé tant que tu ne valides pas dans WhatsApp.`
- News: `Les actualités et promotions sont publiées depuis le système du club. Dans cette
  maquette, le flux d'actualités n'est pas connecté : aucune actualité réelle n'est chargée.`
- Install banner: `Installe l'appli TITAN` / `Ajoute-la à ton écran d'accueil.` / `Installer`.

## 5. Discrepancies, unknowns and owner confirmations needed

| # | Item | What the sources say | What the prototype does | Owner action needed |
| --- | --- | --- | --- | --- |
| C1 | **Pack famille maths** | 90 DT → 82 DT is ≈ −8.9 %, but the displayed badge says `-10%` | Both 82 DT and `-10%` are shown exactly as published; flagged in tests | Confirm whether 82 DT, the `-10%` label, or both should change in Stage 2 |
| C2 | **Raffle details** | Only fields, rule text and button are public; no prize, end date, full rules or backend | Two fields + rule text + honest demo response; no countdown, prize or draw claim | Provide prize, dates, official rules and backend/destination |
| C3 | **Street address** | Live site shows Grombalia/Nabeul + GPS + Maps links; no street address text | Locality + verified Maps links/embed only | Confirm exact street address / landmark for the footer and Accès |
| C4 | **Actualités** | No real published news items recoverable on the public page | Honest "flux non connecté" card + real owner photo `5.webp` | Provide verified news/promos or a feed source |
| C5 | **Mon abonnement** | Real lookup runs against the club's production service, which is out of scope | Exact labels + honest "système non connecté" notice; no fake record | Provide an approved Stage 2 backend contract |
| C6 | **Live data spelling variants** | Live planning itself alternates `Maryem`/`Mariem` and `Dorra`/`Dora` | Preserved exactly per day; not "normalized" | Confirm the canonical spellings for Stage 2 |
| C7 | **Social links** | None verified on the live page | None shown | Provide verified social URLs if wanted |
| C8 | **Live admin link** | No public admin/back-office link was present in the live page | No admin UI or link; out of scope | Confirm whether any admin surface exists separately |
| C9 | **Install/offline** | Live site registers a service worker; manifest/app icons recovered | Manifest + live icons + pass-through SW; no offline cache claim | Approve offline shell/maskable icons for Stage 2 |
| C10 | **News photo usage** | `5.webp` is an owner photo of an outdoor event (banner on track) | Used in Actualités as an un-captioned-as-news editorial image with descriptive alt | Confirm caption/context if tied to a real event |

## 6. Provenance & integrity checks

- Handoff originals verified: `sha256sum -c SHA256SUMS.txt` → all 6 OK; prototype copies match
  SHA-256 exactly.
- No handoff file, original asset, launch prompt, blocker report or parent-directory file was
  modified, renamed or deleted (parent directory contains only the original items plus the new
  `titan-public-prototype/` folder).
- No Git repository was initialized in the parent directory. At the owner's request the built
  `dist/` was later published (17 December 2026) to the separate public review repo
  `M-Stoufa/titan-club-gym-prototype` → https://m-stoufa.github.io/titan-club-gym-prototype/
  (static files only; GitHub Pages; page remains `noindex, nofollow`).
- `npm run lint` checks every referenced local asset exists, no unverified external hosts are
  used, no production API URL appears in source, every image has alt text, and all visitor-facing
  copy is French (except the exact English slogan).
- **External destinations live check (17 December 2026):** the WhatsApp link, official Spinning
  Google Form, `maps.app.goo.gl` short link (resolves to the "Titan Club Gym" Google Maps place),
  directions URL and Maps embed URL all returned **HTTP 200** with a mobile browser user agent.
  These are the only external destinations referenced by the page.
