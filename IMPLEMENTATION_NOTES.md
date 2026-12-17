# Implementation notes — TITAN CLUB GYM Stage 1 prototype

This document records the stack, folder structure, design decisions, architecture and the
assumptions log for the Stage 1 public website prototype. Read it together with
`CONTENT_AND_ASSET_AUDIT.md` (what content is real and where it comes from) and
`TEST_REPORT.md` (how it was verified).

## 1. Stack and tooling

| Layer | Choice | Why |
| --- | --- | --- |
| Build/dev server | **Vite 8** (`vite ^8.4.4`, the only dependency) | Fast static dev server, ES-module bundling, relative-base production build, zero runtime dependencies |
| Application | **Vanilla ES modules** + template strings | The page is mostly semantic HTML and small, isolated interactive modules; a framework or router would add weight without benefit |
| Styling | **Hand-written CSS** (one token-driven stylesheet, mobile-first) | Total control over the bespoke TITAN look, no utility-class noise, no CSS framework to override |
| Fonts | **Self-hosted Barlow + Barlow Condensed** (OFL, Latin subset, woff2) | New editorial/athletic type direction for the redesign, no third-party font requests, `font-display: swap` |
| Unit/static tests | **Node built-in test runner** (`node --test`) | No extra dependency; covers validators, verified data and static guarantees |
| Static lint | **Custom Node script** (`scripts/lint.mjs`, 358 checks) | Project-specific guardrails: French UI, verified URLs only, no storage/network APIs, alt text, asset existence, owner-original integrity |
| Browser E2E | **Playwright MCP** (Chromium) against `vite preview` | Real-browser behaviour, keyboard, layout, network and storage evidence without adding Playwright to the project |
| Icons | Inline SVG sprite generated in `src/lib/icons.js` | Crisp, themeable, no icon font, no external requests |

No backend, database, authentication, CMS, analytics, or environment variables exist. The app is
purely static once built.

## 2. Folder structure

```text
titan-public-prototype/
├── index.html                      Semantic shell, all static French copy, section anchors
├── package.json                    Scripts: dev, build, preview, lint, test, check
├── vite.config.js                  base './', host 127.0.0.1, dev 5173, preview 4173, target es2020
├── public/
│   ├── manifest.webmanifest        PWA metadata (name, colors, live icons 192/512)
│   ├── sw.js                       Pass-through service worker (installability only)
│   └── assets/img/
│       ├── logo.webp               Owner original (exact, untouched)
│       ├── 1.webp … 5.webp         Owner originals (exact, untouched)
│       └── live/                   49 files recovered from the public live site
├── src/
│   ├── data.js                     Single source of truth: verified business content + helpers
│   ├── fonts.css + fonts/          7 woff2 faces (Barlow 400/500/600/700, Barlow Condensed 600/700/800)
│   ├── styles.css                  Tokens, reset, components, 15 section blocks, responsive rules
│   ├── main.js                     Bootstraps static rendering, modules, service worker
│   ├── lib/
│   │   ├── dom.js                  $ / $$, sleep-free helpers, scroll lock, reduced motion
│   │   ├── icons.js                Inline SVG icon map + hydration
│   │   ├── validators.js           Phone, raffle, subscription, coach validators + WA builders
│   │   └── drag-scroll.js          Pointer drag-to-scroll for horizontal strips
│   └── modules/
│       ├── header.js               Mobile menu (focus trap, Esc, scroll lock), scroll-spy
│       ├── hours.js                Live open/closed state from verified hours (Europe/Tunis local time)
│       ├── planning.js             7-day tabs (roving tabindex, arrows/Home/End), verified schedule
│       ├── raffle.js               Two-field raffle form → validation + honest demo response
│       ├── subscription.js         Matricule + name lookup → validation + "not connected" notice
│       ├── coach.js                Coach request form, validation, WhatsApp message preview
│       ├── panorama.js             15-image panorama strip, auto-pan, drag, keys, zones, fullscreen
│       ├── gallery.js              17-photo filtered carousel + owner-photo mosaic
│       ├── posters.js              7-day programme carousel
│       ├── lightbox.js             Shared focus-trapped dialog for gallery/mosaic/posters
│       ├── static.js               Verified links binding, icons hydration, kids/pricing rendering
│       └── install.js              Dismissible install banner, native prompt or truthful fallback
├── tests/                          validators.test.mjs, data.test.mjs, static.test.mjs (35 tests)
├── scripts/
│   ├── lint.mjs                    Static audit (341 checks)
│   ├── e2e.browser.js              Master Playwright MCP scenario
│   ├── split-e2e.mjs               Splits master scenario into 5 runnable MCP snippets
│   ├── e2e-mobile-a/b/c.browser.js Mobile 390×844 phases
│   ├── e2e-desktop.browser.js      Desktop 1440×900 phase
│   ├── e2e-responsive.browser.js   Widths 320→1366, tablet/landscape menu + reduced-motion phase
│   ├── a11y.browser.js             axe-core WCAG 2.0–2.2 A/AA audit in 8 visible states
│   └── shots-mobile.browser.js, shots-desktop.browser.js  Final screenshot capture
├── screenshots/                    mobile/ (25), desktop/ (20), tablet/ (7), baseline/ (2)
└── docs (this file and the five sibling Markdown deliverables)
```

## 3. Content architecture

- `src/data.js` is the **single source of truth**. Every business fact lives there with a
  provenance comment: brand + verified destinations, opening hours, full weekly planning, kids
  schedule, access pricing, specific programmes, insurance, unit-session note, coaches,
  objectives, preferred time windows, coach days, 15 panoramas + 9 zones, 17-photo gallery +
  7 zones, 7 programme posters, owner-photo mosaic metadata, URL helpers, and the exact French
  `DEMO_COPY` messages.
- `static.js` renders kids cards, pricing cards, insurance and the unit note from that data,
  binds verified external links (`data-wa`, `data-link`) and hydrates inline SVG icons. So the
  HTML stays semantic and the verified numbers exist in exactly one place.
- Interactive modules are isolated functions (`initX()`), each querying its own DOM subtree and
  returning early if absent. `main.js` composes them; the shared `createLightbox()` factory is
  passed to gallery, mosaic and posters.
- There is no client-side router: the site is one document with native hash navigation
  (`#accueil`, `#tirage`, `#actu`, `#visite`, `#planning`, `#kids`, `#abo`, `#tarifs`, `#coach`,
  `#horaires`, `#affiches`, `#acces` + source anchor `#contact`).

## 4. Design decisions

### Visual language

- **Palette sampled from the brand**: near-black `#070907` page, elevated greens-tinted charcoal
  surfaces (`#101510`, `#151c15`), thin white-alpha hairline borders, Titan green `#5cbb12` and
  bright lime `#8be832` reserved for key actions, active states, highlights and the accent words
  in headings. WhatsApp CTAs use `#25d366` with dark ink for contrast. Destructive/error text
  uses a soft red (`#ffb0b0`) on dark surfaces.
- **Typography**: huge condensed uppercase headings in Barlow Condensed 800 (`clamp()` scale,
  0.92–0.98 line-height, balanced wrapping) over calm Barlow body text. This gives the strong
  editorial, athletic voice visible in the reference boards while staying legible on a 390 px
  phone. The live site used Montserrat/Oswald from Google Fonts; Barlow/Barlow Condensed is a
  deliberate prototype redesign choice, self-hosted to remove third-party requests.
- **Photography**: the six exact owner originals are the visual backbone — `2.webp` full-bleed
  hero, `5.webp` in Actualités, and an editorial mosaic in Visite (`1.webp` musculation,
  `4.webp` cardio, `3.webp` brick-wall emblem). Real live-site media fills the panorama, gallery,
  visit video, programme posters and coach portraits.
- **Sections as chapters**: each section opens with an eyebrow (short green rule + small caps
  label), a condensed headline with one lime accent word, and a short muted lead; generous
  vertical rhythm (`clamp(56px, 8vw, 104px)`), consistent card radii (12/18/26 px), restrained
  inner-highlight surfaces instead of heavy shadows.
- **Mobile-first**: single-column layouts, comfortable 44–54 px touch targets, horizontal
  snap carousels with edge-fade masks, sticky compact header (68 px), and no horizontal page
  overflow from 320 px up.

### Navigation and header

- Demo strip (always visible at the very top) stating the prototype sends no real data.
- Sticky translucent header (backdrop blur) with the exact logo, 10 desktop nav links matching
  the source **names and order** (Actualités, Mon abonnement, Visite, Accès, Planning, Kids,
  Tarifs, Coach privé, Horaires, Programmes), a WhatsApp action and (below 1200 px) a burger.
- **1200 px breakpoint** chosen because 10 links + logo + WhatsApp need that width to stay on
  one row without crowding; both CSS media queries and the JS `DESKTOP` media query use the same
  `(min-width: 1200px)` value. Below it the burger opens a full-height overlay menu with numbered
  links, contact actions and a focus trap.
- Scroll-spy highlights the current section on desktop with the same lime underline accent and
  `aria-current="location"`.
- At ≤ 420 px the header WhatsApp button collapses to its icon with an explicit French
  `aria-label` ("Écrire sur WhatsApp au 29 77 33 19").
- A skip link ("Aller au contenu principal") is the first focusable element and moves focus to
  `<main id="contenu" tabindex="-1">`.

### Key interaction decisions

- **Panorama**: real 15-image strip (800 px tall originals) inside a horizontally scrollable
  frame; zone chips jump to the first pano of each verified zone. Auto-pan drifts slowly
  (~16 px/s) while visible and stops permanently on first user interaction; it is disabled under
  `prefers-reduced-motion`. Arrows pan a wide pano, or switch panorama when the current image is
  narrower than the frame; the position counter stays outside `aria-live`. Fullscreen is a CSS
  overlay on the same card (no Fullscreen API permission issues on iOS), locks page scroll, moves
  focus to the viewport and restores focus to the toggle on Escape. The drag hint is hidden when
  the current image has no horizontal pan range or once auto-pan has stopped.
- **Gallery**: 17 photos, filter chips ("Toutes" + 7 zones), centered snap carousel, prev/next
  arrows, mouse drag scroll and native touch scroll, click opens the shared lightbox. Counter is
  decorative (`1 / 17 · Entrée`).
- **Lightbox**: one shared accessible dialog (`role="dialog" aria-modal="true"`), focus trap,
  Escape/backdrop close, focus returned to the trigger, prev/next hidden for single-item sets,
  captions and counter, body scroll lock.
- **Programme posters**: 7 real posters in the same snap carousel; lightbox navigates across the
  week; clicking a poster opens it at its index.
- **Planning**: 7 day tabs (`role="tablist"`), roving tabindex, Arrow/Home/End keys, panel
  labelled by the active tab. Verified live schedule rendered exactly; Spinning classes (only)
  expose a "Réserver" link to the verified official Google Form.
- **Coach form**: 4 verified coaches as accessible radio cards (Salah pre-selects objective
  "Boxe"), name, objective select, 7 day chips, preferred-time select. Validation mirrors the
  live rules (coach, name ≥ 3 chars, at least one day) with exact French messages. On valid
  submit, the result shows the honest demo notice and the WhatsApp message preview built locally;
  editing any field clears the stale preview. The `wa.me` link uses the verified number and
  `encodeURIComponent` of the exact template.
- **Raffle form**: exactly two fields (`Prénom et nom`, `Téléphone`), the published rule text,
  phone normalization accepting Tunisian formats (8 digits starting 2/4/5/9, optional +216,
  spaces/dots/dashes) and inline errors. Valid submit shows the honest demo message.
- **Membership lookup**: `Matricule` (digits only, max 8, placeholder "Ex : 7708") and
  `Ton nom ou prénom` (placeholder "Comme à l'inscription"), button "Voir mon abonnement". Valid
  submit shows the exact "système d'abonnement non connecté" notice; no synthetic member data is
  ever displayed.
- **Install banner**: appears once after 2.6 s (unless dismissed or already standalone), uses
  the live copy ("Installe l'appli TITAN" / "Ajoute-la à ton écran d'accueil." / "Installer"),
  triggers the real `beforeinstallprompt` when the browser offers it, otherwise replaces the
  subtitle with truthful manual instructions (iOS Share sheet vs browser menu) and keeps the
  banner open. Dismissal is in memory only. A pass-through service worker (production builds)
  and manifest (live icons) make the prototype installable where the browser supports it;
  nothing is cached and no offline behaviour is claimed.
- **Open/closed status**: computed in the browser from the verified hours, using the visitor's
  local clock (assumed club-local for visitors in Tunisia; the label says "Aujourd'hui"). At the
  exact closing minute the status counts as closed ("Fermé · ouvre à 7h" / "Fermé · ouvre demain
  à …"). The same helper feeds the hero pill and the Horaires card so they can never disagree.

### Accessibility decisions

- Semantic landmarks (`header`, `nav`, `main`, `section` with accessible names, `footer`), one `h1`.
- Every interactive control is a native `<button>`, `<a>`, `<input>`, `<select>` or `<label>`
  chip; no clickable `<div>`s. All buttons declare `type`.
- Visible high-contrast focus rings (`:focus-visible`) on every control; skip link slides in on
  focus.
- Modals (mobile menu, lightbox, fullscreen panorama) trap focus, support Escape, lock page
  scroll through a single `html.has-modal` helper and restore focus on close.
- Form errors are announced (`role="alert"`), tied with `aria-describedby`, set `aria-invalid`,
  focus the first invalid control on submit, and clear as the visitor types/selects.
- Decorative images/icons are `aria-hidden`; content images have descriptive French `alt` text;
  the embedded map iframe has a `title`.
- `prefers-reduced-motion: reduce` disables auto-pan, smooth scrolling, hover lifts and
  transitions; state changes remain functional.
- Contrast (computed): body `#f3f6f1` on `#070907` 18.3:1; muted `#a4b19e` on `#070907` 8.9:1
  and on `#101510` 8.2:1; secondary `--muted-2` `#84917f` on `#070907` 6.0:1 and on `#101510`
  5.6:1 (still above WCAG AA 4.5:1); lime `#8be832` on `#070907` 13.0:1; dark ink on
  lime/green/WhatsApp 12.4:1 / 7.8:1 / 9.6:1; demo text `#bccdb1` on `#101510` 11.0:1; error text
  `#ffb0b0` on `#070907` 11.5:1.
- An axe-core 4.10.3 WCAG 2.0–2.2 A/AA audit (`scripts/a11y.browser.js`) reports **0 violations**
  in 8 states: mobile default with install banner, mobile menu open, gallery lightbox,
  panorama fullscreen, coach form errors, coach valid demo result, desktop default and desktop
  programme lightbox. The recovered visit video has no audio track (verified at MP4 box level), so
  no captions are required; the footer brand link is a block logo lockup with an `aria-label`
  rather than an inline text link.

## 5. Privacy, safety and demo guarantees

- No `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `fetch`, `XMLHttpRequest`,
  `sendBeacon`, `eval` or `new Function` in `src/` (lint-enforced; E2E-instrumented).
- The club's production Apps Script API endpoint and keys (present in the live page source) are
  **deliberately not copied** anywhere in this project (lint fails if the production API URL
  appears in `src/` or `index.html`).
- The only external URLs allowed in source are the verified destinations: WhatsApp
  (`wa.me/21629773319`), `tel:+21629773319`, the official Spinning Google Form, Google Maps
  links/embed coordinates published by the club. `_blank` links use `rel="noopener"`.
- All forms are client-side only; on submit they render explicit French demonstration notices
  and never imply success, entry or saving.
- The external map iframe (verified embed URL from the live site) is the only third-party
  network request the page makes; it is plain `<iframe>` content from Google Maps and is isolated
  from our data.

### Service worker

`public/sw.js` is deliberately pass-through: it registers only in production builds, claims
clients, and does not intercept or cache responses. This makes the prototype eligible for the
browser install prompt when served from HTTPS/localhost, without creating stale-cache or
offline claims that Stage 1 cannot maintain.

## 6. Assumptions log

| # | Assumption / decision | Rationale |
| --- | --- | --- |
| A1 | The continuation prompt supersedes the missing-source stop condition; work happens only in `titan-public-prototype/`. | Explicit user authorization; parent folder and handoff untouched. |
| A2 | The live public site (`titanclubgym.netlify.app`) is the authority where it refines the brief; all values were cross-checked against the 16 Dec content reference. | Brief asks to distinguish confirmed visible content; both sources agree on prices, hours, planning, kids and contact. |
| A3 | Section id `#acces` wraps the Accès section, and the live source anchor `#contact` is kept as an inner anchor target on the same section. | Nav names/order and both anchors work; scroll-spy targets `#acces`. |
| A4 | Pack famille stays **82 DT / pers.** with its **-10%** badge, although 82 is about −8.9% vs 90 DT. | Brief explicitly forbids "correcting" either without owner approval; flagged in the audit and owner questions. |
| A5 | Only the four coaches exposed publicly (Amine, Firas, Nidhal, Salah) are shown, with the live specialties (Coaching privé ×3, Boxe for Salah). | No coach may be invented; data verified from the live `COACHS_PRIVES` config. |
| A6 | The planning reproduces the live per-day data exactly, including the live name spellings "Maryem"/"Mariem" and "Dorra"/"Dora". | Do not silently normalize verified club data; flagged in audit. |
| A7 | Actualités shows an honest empty/unconnected state plus owner photo `5.webp` as an editorial illustration, not tied to a dated fact. | No published news items were recoverable from the public page; no news may be invented. |
| A8 | Raffle shows only the two verified fields and the published rule text; prize, date and draw mechanics are omitted. | None are published; a fake draw or backend would be dishonest. Duplicate prevention is not claimed as enforced by the prototype. |
| A9 | Membership lookup never shows synthetic records; valid input yields the exact "not connected" message. | No backend exists; the production endpoint is intentionally excluded. |
| A10 | No street address is invented; the page shows "Grombalia · Nabeul" with the verified GPS coordinates, maps link, directions link and map embed from the live site. | Only those location facts are verified. Owner to confirm a full street address in Stage 2. |
| A11 | Frame rate / auto-pan speed (~16 px/s) and the 2.6 s install-banner delay are design choices, not content facts. | Chosen for a calm, non-distracting demo; reduced-motion disables auto-pan. |
| A12 | Fonts are Barlow / Barlow Condensed, self-hosted, instead of the live Google Fonts Montserrat/Oswald. | Redesign typography + no third-party font requests + offline-friendly. |
| A13 | The install banner is rebuilt from the live copy; a pass-through SW + manifest are included, but no offline caching is implemented. | Honest install affordance without unverified offline behaviour. |
| A14 | In-page phone `29 77 33 19` and international `+216 29 77 33 19` are both used (`wa.me/21629773319`, `tel:+21629773319`). | Matches live `wa.me` target and local display convention. |
| A15 | `#contact` links and generic `Voir sur Google Maps` labels match the live labels; the "Horaires, photos et avis" sub-label is kept from the live copy. | No new claims added. |
| A16 | Desktop navigation switches at 1200 px. | Fits 10 source-ordered links + logo + WhatsApp without overflow; verified at 1199/1200 px. |
| A17 | The service worker is registered only in production builds; `npm run dev` works without it. | Avoid dev caching surprises; preview/build is the review mode. |
| A18 | No public admin/back-office link was visible on the live page, so none is documented as public and no admin UI was built. | Scope: public site only. |
| A19 | All browser QA uses Chromium through Playwright MCP; mobile is emulated at 390×844 (and 320–1366 width sweep). | Only browser automation available; real Instagram in-app browser not simulatable. |

## 7. Known limitations and Stage 2 hooks

- **Backends**: the raffle, subscription lookup and coach request are intentionally disconnected.
  Stage 2 should connect them to owner-approved services (the live site already uses an Apps
  Script endpoint and the official Google Form for Spinning; those integrations were not copied
  nor called here). Each module is isolated so its submit handler can be swapped without
  touching layout or validators.
- **News**: replace the honest empty state with a real verified feed/CMS; keep the
  `DEMO_COPY.news` pattern as fallback.
- **Panorama**: 15 stills are delivered as a scroll-and-switch strip; if 360° spherical media is
  desired later, that is a separate Stage 2 feature.
- **Installability**: `sw.js` caches nothing; Stage 2 can add a versioned offline shell and
  screenshots/maskable icons in the manifest.
- **Address/social**: add the confirmed street address and any verified social links when the
  owner supplies them; none were invented.
- **Analytics/privacy**: none included; add only with owner-approved tooling and a privacy
  notice.
- **Deployment**: `dist/` is a static bundle. At the owner's request the built site was
  published for review on GitHub Pages: https://m-stoufa.github.io/titan-club-gym-prototype/
  (repo `M-Stoufa/titan-club-gym-prototype`, branch `main`, built files only). No production
  hosting, DNS or backend was touched; production deployment remains a Stage 2 / owner-approved
  step.
