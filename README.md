# TITAN CLUB GYM — Stage 1 public website prototype

A complete, polished, locally runnable redesign prototype of the **public** TITAN CLUB GYM
website (Grombalia, Nabeul — Tunisia), built so the gym owner can review the visual direction,
content and interactions before any production work starts.

> **Demo prototype — not production.** Every form and the membership lookup are honestly
> labelled in French as demonstrations: no request is sent, no data is saved, and the club's
> production services are never called. A public review build is published on GitHub Pages:
> **https://m-stoufa.github.io/titan-club-gym-prototype/** (review only, `noindex, nofollow`).

- **Stack:** Vite 8 + vanilla ES modules + hand-written CSS (no framework, no runtime dependency).
- **Content:** all business facts (prices, hours, planning, kids schedule, coaches, links) were
  verified against the handoff reference and the club's live public site on 16–17 December 2026.
- **Assets:** the six exact owner originals (SHA-256 unchanged) plus the real public media
  recovered from the live site (panorama, visit gallery, video, programme posters, coach photos).
  No stock or AI-generated gym imagery is used.
- **Primary review target:** mobile (390 × 844 first), then tablet and desktop.

## Requirements

- Node.js 22 LTS (tested with **v22.23.5**) and npm 10 (tested with **10.9.9**).
- A modern browser (Chromium, Firefox, Safari).
- No environment variables, no API keys, no database, no backend.

## Install and run

```bash
cd titan-public-prototype
npm install          # installs vite (15 packages, dev dependency only)
npm run dev          # development server → http://127.0.0.1:5173/
```

Production build and local preview (this is the mode used for all QA and screenshots):

```bash
npm run build        # outputs the static site to dist/
npm run preview      # serves dist/ → http://127.0.0.1:4173/
```

The preview server from the QA run was started on **http://127.0.0.1:4173/** (if it is no
longer running, `npm run preview` restarts it; `npm run dev` uses port 5173 instead).

Everything is built with a relative base (`base: './'`), so `dist/` can also be served by any
static file server from any sub-path.

## Public review link (GitHub Pages)

At the owner's request, the built site (`dist/` only) is published for review at:

**https://m-stoufa.github.io/titan-club-gym-prototype/** — repository
[`M-Stoufa/titan-club-gym-prototype`](https://github.com/M-Stoufa/titan-club-gym-prototype)
(public, branch `main` = built files + repo `README.md` + `.nojekyll`; GitHub Pages legacy build
from the branch root). No source, handoff file or parent-directory file is involved.

- The page keeps `noindex, nofollow`; it is a review prototype, not the club's official site.
- The service worker registers under the `/titan-club-gym-prototype/` scope and stays
  pass-through (no caching). Forms remain demo-only.
- To publish a new build, replace the repo contents with a fresh `dist/` + `.nojekyll` +
  the repo `README.md` and update the `main` branch. To take it offline:
  `gh api -X DELETE repos/M-Stoufa/titan-club-gym-prototype/pages` (or delete/disable the repo on
  GitHub).

## Quality commands

| Command | What it does | Last result |
| --- | --- | --- |
| `npm run lint` | Static audit of HTML, JS, CSS, data, assets, French UI, no network/storage APIs (341 checks) | **PASS** — 341 checks, 0 errors, 0 warnings |
| `npm test` | Node test runner: validators, verified data, static guarantees (35 tests) | **PASS** — 38/38 |
| `npm run build` | Vite production build to `dist/` | **PASS** — see `TEST_REPORT.md` |
| `npm run check` | `lint` + `test` + `build` in one go | **PASS** |

Browser end-to-end checks were run against the built site on the preview server with the
Playwright MCP browser (Chromium): **290 runtime checks, 0 failures**, no console errors, no
failed HTTP responses. An axe-core WCAG 2.0–2.2 A/AA audit across 8 visible states (mobile,
desktop, menu, lightboxes, panorama fullscreen, form errors and demo result) returned
**0 violations**. The scripts are kept in `scripts/e2e-*.browser.js` and
`scripts/a11y.browser.js`; they are executed through the Playwright MCP tool rather than
`npm test` (see `TEST_REPORT.md`).

## What the page contains

Section order and anchors (all preserved from the source site):

1. **En-tête** — exact owner logo, 10 desktop links, WhatsApp action, burger menu below 1200 px,
   scroll-spy, skip link, demo strip.
2. **Accueil `#accueil`** — hero on owner photo `2.webp`, slogan *Stronger than yesterday*,
   live open/closed status from verified hours, Spinning CTA and coach CTA.
3. **Tirage au sort gratuit `#tirage`** — two-field participation form (Prénom et nom, Téléphone)
   with the published rule text and an honest demo response.
4. **Actualités `#actu`** — honest "news feed not connected" state with owner photo `5.webp`
   (no invented news or promotions).
5. **Visite `#visite`** — real 15-image panorama tour (zones, arrows, drag, auto-pan, fullscreen),
   17-photo gallery with 7 zone filters + lightbox, owner photo mosaic (`1.webp`, `4.webp`,
   `3.webp`), and the real `visite.mp4` visit video with poster.
6. **Planning `#planning`** — 7-day keyboard-accessible tabs with the verified class schedule;
   only verified Spinning classes show the booking link (to the official Google Form).
7. **Kids `#kids`** — exact verified weekend schedule and "Le week-end · 50 DT / mois".
8. **Mon abonnement `#abo`** — matricule + name lookup interface with the exact
   "système non connecté" notice; no fake member record.
9. **Tarifs `#tarifs`** — all 6 access offers, 4 specific programmes, insurance 10 DT and
   the unit-session note, character-for-character from the verified content.
10. **Coach privé `#coach`** — 4 verified coaches, objective, days, preferred time; exact
    validation messages and a WhatsApp message preview generated only after validation.
11. **Horaires `#horaires`** — verified hours table, today highlight and live open/closed card.
12. **Programmes `#affiches`** — the 7 real Monday–Sunday programme posters in a carousel with
    lightbox.
13. **Accès `#acces`** (source anchor `#contact` preserved inside) — verified WhatsApp,
    telephone, Google Maps links, directions link and the verified map embed.
14. **Pied de page** — exact line `© TITAN CLUB GYM · Stronger than yesterday`, verified
    contact info, section links, back-to-top.
15. **Invitation d'installation** — "Installe l'appli TITAN", dismissible, real browser install
    prompt when available, honest manual instructions otherwise.

## Demo-only behaviour (by design)

- The **raffle**, **membership lookup** and **coach request** never send, store or forward data.
  They validate in the browser and show explicit French demonstration notices.
- The **coach form** generates a WhatsApp message preview locally and offers a link to the
  verified number (`wa.me/21629773319`); nothing is sent until the visitor confirms inside WhatsApp.
- **No** `localStorage`, `sessionStorage`, cookies, `indexedDB`, analytics, `fetch`/XHR or
  production API calls exist in the source (enforced by `npm run lint` and E2E checks).
- The **news feed** and **subscription system** are not connected; their sections say so.
- **External destinations** are limited to the verified WhatsApp/phone/Maps/Google Form links and
  the Google Maps embed iframe from the live site. No admin link was visible on the live public
  site, and no admin/CMS/member portal was built.

## Screenshots

`screenshots/` contains the final visual evidence captured from the built prototype:

- `screenshots/mobile/` — 25 views at 390 × 844 (hero, install banner + help, menu, raffle demo,
  actualités, panorama, gallery, lightbox, video/mosaic, planning, kids, lookup demo, pricing,
  coach form + result, hours, programmes, access/map, footer, fullscreen panorama).
- `screenshots/desktop/` — 20 views at 1440 × 900.
- `screenshots/tablet/` — 7 views at 768 × 1024.
- `screenshots/baseline/` — the two "before" screenshots of the current live site used for
  comparison.

## Project structure

```text
titan-public-prototype/
├── index.html                  Semantic page shell + all French static copy
├── package.json                Scripts and the single devDependency (vite)
├── vite.config.js              Relative base, local hosts/ports
├── public/
│   ├── manifest.webmanifest    App name/icons taken from the live site
│   ├── sw.js                   Pass-through service worker (installability only, no caching)
│   └── assets/img/
│       ├── logo.webp, 1–5.webp Exact owner originals (untouched)
│       └── live/               49 real public media files recovered from the live site
├── src/
│   ├── data.js                 Single source of truth for every verified business fact
│   ├── fonts.css, fonts/       Self-hosted Barlow / Barlow Condensed (OFL, Latin subset)
│   ├── styles.css              Complete design system and responsive layout
│   ├── main.js                 Bootstrap
│   ├── lib/                    dom, icons, validators, drag-scroll helpers
│   └── modules/                header, hours, planning, raffle, subscription, coach,
│                               panorama, gallery, posters, lightbox, static, install
├── tests/                      Node unit + static tests (35)
├── scripts/                    lint.mjs, E2E + axe accessibility scripts, screenshot scripts
├── screenshots/                Final screenshots + live baseline
├── README.md                   This file
├── IMPLEMENTATION_NOTES.md     Stack, architecture, design decisions, assumptions log
├── CONTENT_AND_ASSET_AUDIT.md  Asset provenance, content verification, discrepancies
├── TEST_REPORT.md              Commands, results, browser evidence, limitations
├── OWNER_REVIEW_GUIDE.md       Guided review checklist (French, for the owner)
└── STAGE_1_COMPLETION_REPORT.md Final scope checklist, gaps and deferred Stage 2 items
```

## Known limitations (summary)

- Demo only: no backend, no persistence, no real submissions. See `STAGE_1_COMPLETION_REPORT.md`.
- The embedded Google Map is a third-party iframe and needs internet access; the verified
  WhatsApp/phone/Maps links still work without it.
- Browser E2E ran on Chromium via mobile/desktop emulation; Instagram's in-app browser and real
  iOS Safari could not be directly simulated.
- The service worker intentionally does not cache anything, so there is no offline mode claim.
- Open owner inputs (family-pack label discrepancy, raffle rules/prize, exact street address,
  real news items, subscription/news backends) are listed in `CONTENT_AND_ASSET_AUDIT.md` and
  `STAGE_1_COMPLETION_REPORT.md`.
