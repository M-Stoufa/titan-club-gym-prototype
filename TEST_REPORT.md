# Test report — TITAN CLUB GYM Stage 1 prototype

All results below were actually produced on 17 December 2026 against the final code in
`titan-public-prototype/`. Nothing is projected or assumed.

## 1. Environment

| Item | Value |
| --- | --- |
| OS | Ubuntu 26.04.1 LTS on WSL2 (Windows host, `/mnt/c/...`) |
| Node.js | v22.23.5 |
| npm | 10.9.9 |
| Build tool | Vite 8.4.x (15 packages installed, dev dependency only) |
| Preview server | `vite preview --host 127.0.0.1 --port 4173` → `http://127.0.0.1:4173/` (HTTP 200, 0.01 s) |
| Browser E2E | Chromium driven through the OpenCode Playwright MCP (`browser_run_code_unsafe`); viewports 390×844, 1440×900, 768×1024 and widths 320→1366 |
| Python (asset auditing only) | 3.14 with Pillow (dimensions/format checks, contact sheets for visual review) |

No Playwright npm dependency is added to the project; the browser scripts live in `scripts/` and
are executed by the MCP browser tool (see §7).

## 2. Commands and results

| Command | Result | Evidence |
| --- | --- | --- |
| `npm install` | **PASS** | 15 packages, Vite 8 installed, lockfile written |
| `npm run lint` | **PASS** | `Lint OK — 341 checks, 0 errors, 0 warning(s).` |
| `npm test` | **PASS** | `tests 35 / pass 35 / fail 0` (≈0.3 s) |
| `npm run build` | **PASS** | `✓ built in 1.73s` (re-run 3.70 s inside `check`); `index.html` 39.32 kB (gzip 7.62 kB), CSS 52.98 kB (gzip 10.65 kB), JS 40.62 kB (gzip 13.30 kB), 7 woff2 fonts, static media copied to `dist/assets/img/` (`dist/` ≈ 17 MB, 67 files) |
| `npm run check` (`lint` + `test` + `build`) | **PASS** | exit code 0 |
| `npm run preview` | **PASS** | serving `dist/` on `http://127.0.0.1:4173/`, HTTP 200 |
| `npm run dev` | **PASS** | Vite 8.4.4 ready in 1.5 s, HTTP 200 at `http://127.0.0.1:5173/` (10 s smoke run, stopped afterwards; preview stayed up on 4173) |
| Browser E2E (5 phases, Chromium) | **PASS** | **290 runtime checks passed, 0 failed**; 0 console errors, 0 console warnings, 0 failed HTTP responses across all phases |
| Accessibility audit (axe-core 4.10.3, WCAG 2.0–2.2 A/AA) | **PASS** | **0 violations across 8 visible states** (33 rules passed per state); no axe console errors |
| Public review link (GitHub Pages) | **PASS** | https://m-stoufa.github.io/titan-club-gym-prototype/ HTTP 200; **67/67** published files HTTP 200 (including `sw.js`, manifest, video with `accept-ranges`) |
| Public live browser smoke check (Chromium, 390×844) | **PASS** | 0 console errors, 0 console warnings, 0 HTTP responses ≥ 400; 38 images loaded (0 broken); logo, self-hosted fonts, service worker (scope `/titan-club-gym-prototype/`, activated), mobile menu and video metadata (65.4 s) all verified on the public URL |

## 3. Static lint (`npm run lint`, 341 checks)

`scripts/lint.mjs` audits the project without a browser:

- **HTML**: duplicate ids, every internal `#anchor` resolves, all required source sections exist,
  every `<img>` has `alt`, every `<button>` has an explicit `type`, iframes have `title`,
  `_blank` links have `rel="noopener"`, referenced local assets exist in `public/`, no external
  image/script embeds (the Google Map iframe is created from the verified embed URL by JS).
- **Source JS**: forbidden APIs (`localStorage`, `sessionStorage`, `indexedDB`,
  `document.cookie`, `console.log`, `fetch`, `XMLHttpRequest`, `sendBeacon`, `eval`,
  `new Function`), production Apps Script endpoint pattern absent from `src/` and `index.html`.
- **Data integrity**: every image path referenced by `src/data.js` exists under `public/`.
- **CSS / PWA**: no CSS filter/transform applied to owner originals, fonts referenced by
  `fonts.css` exist, manifest JSON parses and icons exist.
- **Copy**: visitor-facing strings are French (apart from the exact English slogan and brand
  tokens).

## 4. Unit and static tests (`npm test`, 35 tests)

Run with Node's built-in runner: `node --test tests/*.test.mjs`.

### `tests/validators.test.mjs` (12 tests)

- `normalizePhone` strips spaces, dots, dashes and parentheses.
- `isValidPhone` accepts Tunisian mobile formats and rejects invalid input.
- `validateRaffle` requires a full name and a valid phone.
- `validateSubscription` checks matricule (digits, max 8) and member name.
- `validateCoach` mirrors the live rules (coach, name ≥ 3 chars, at least one day).
- `buildCoachMessage` produces the exact live WhatsApp template.
- `buildCoachWhatsAppUrl` targets the verified number with an encoded message.
- `waLink` uses the verified number and greeting.
- `getOpenState` reports open during weekday hours; closed before opening on the same day;
  boundary at exactly closing time counts as closed; covers weekend hours.

### `tests/data.test.mjs` (13 tests)

- Brand/verified destinations; opening hours; adult + weekend planning; kids schedule and price;
  access pricing character-for-character; specific programmes, insurance and unit note; coaches,
  objectives, time windows and days; 15 panoramas in order; 17-photo gallery across 7 zones;
  7 programme posters Monday→Sunday with alt text; every referenced image exists on disk; URL
  helpers respect the relative base; demo copy is explicit, honest and French.

### `tests/static.test.mjs` (10 tests)

- All required public anchors exist; navigation preserves source names and order; sections
  appear in reading order; footer line is exact; owner originals are not filtered/transformed;
  no external network calls or storage APIs in source; only verified external URLs appear; forms
  are marked demo-only; required files (project + doc list) exist; every HTML image has alt and
  every iframe a title.

## 5. Browser end-to-end checks (Playwright MCP, Chromium, final build)

The master scenario `scripts/e2e.browser.js` is split by `scripts/split-e2e.mjs` into five
runnable snippets so each MCP call completes below the tool timeout. Each returns a JSON summary
(`passed`, `failed`, `info`) and every phase gathers console errors/warnings and failed HTTP
responses.

| Phase | File | Checks passed | Failed | Duration | Requests | Console errors / warnings / failed responses |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Mobile A — 390×844 (install banner, skip link, menu, hours, planning) | `e2e-mobile-a.browser.js` | 48 | 0 | 7.9 s | 49 | 0 / 0 / 0 |
| Mobile B — 390×844 (panorama, gallery + lightbox, mosaic, video, posters) | `e2e-mobile-b.browser.js` | 96 | 0 | 24.3 s | 68 | 0 / 0 / 0 |
| Mobile C — 390×844 (raffle, subscription, coach, verified content, images/overflow, demo guarantees) | `e2e-mobile-c.browser.js` | 88 | 0 | 22.2 s | 78 | 0 / 0 / 0 |
| Desktop — 1440×900 (header, scroll-spy, pano fullscreen, lightbox fit, lazy images, overflow) | `e2e-desktop.browser.js` | 22 | 0 | 23.6 s | 90 | 0 / 0 / 0 |
| Responsive — widths 320→1366, tablet/landscape menu + `prefers-reduced-motion` | `e2e-responsive.browser.js` | 42 | 0 | 11.2 s | 273 | 0 / 0 / 0 |
| **Total** | | **290** | **0** | | | |

The `check(...)` calls expand per loop iteration (7 planning days, 7 posters, 9 widths,
2 tablet/landscape shapes, etc.), giving 290 runtime assertions.

### What the E2E run verified

**Install prompt & first load (mobile A)**
- Banner hidden immediately after load, appears after the 2.6 s delay, stays open with a truthful
  manual-instructions fallback (no false "installed" claim), and stays dismissed after the close
  button.

**Skip link & landmarks (mobile A)**
- `lang="fr"`, exactly one `h1`, one `main`; first `Tab` focuses the skip link visibly (after its
  slide-in transition); `Enter` jumps to `#contenu` and moves focus to `main`.

**Header & mobile menu (mobile A, desktop)**
- Desktop nav hidden and burger visible at 390 px; header WhatsApp link has an accessible French
  label at narrow widths.
- Opening the menu sets `aria-expanded="true"`, locks page scroll, moves focus inside and traps
  `Tab`; `Escape` closes it, restores focus to the toggle and unlocks scroll; clicking a nav link
  closes the menu, navigates to `#planning`, lands below the sticky header and unlocks scroll.
- Mobile nav labels and order match the source (Actualités, Mon abonnement, Visite, Accès,
  Planning, Kids, Tarifs, Coach privé, Horaires, Programmes).
- Desktop: nav visible, burger hidden, no overlap between brand/nav/actions, single-row sticky
  header; clicking "Tarifs" updates the hash, lands below the header, scroll-spy marks the active
  link with `aria-current="location"` and follows to "Coach privé".

**Hours & live status (mobile A)**
- Hero status rendered and identical (case-insensitively, same text) to the Horaires card; state
  dot matches; today's line rendered; 7 opening-hour rows contain the verified ranges; exactly one
  "today" row highlighted.

**Planning (mobile A, tablet, desktop)**
- Defaults to today; 7 tabs with `aria-selected` and panel labelling following the active tab;
  all 7 days match the verified schedule including which classes have the Spinning booking link.
- Keyboard: `ArrowRight` selects Tuesday and moves focus, `End` selects Sunday, `Home` Monday,
  `ArrowLeft` wraps to Sunday.

**Panorama (mobile B, desktop, responsive)**
- Initial 1/15 Extérieur with correct image/alt; 9 zone chips; slow auto-pan moves sideways while
  the hint is visible; any interaction stops auto-pan and hides the hint.
- Mouse drag pans sideways; next/prev with wrap; panos narrower than the viewport (e.g. 02, 07,
  08) hide the drag hint and `ArrowRight` then switches to the next panorama; wide panos pan;
  `ArrowLeft` pans back.
- Zone chip "Boxe" jumps to 15/15, loads `pano-15.jpg`, sets `aria-pressed="true"`, tag follows.
- Fullscreen opens, sets `aria-pressed`, updates the label, locks scroll, moves focus to the
  viewport and covers the window; `Escape` exits, unlocks scroll, restores focus to the toggle
  and resets `aria-pressed`.

**Gallery, mosaic, video & lightbox (mobile B, desktop)**
- 17 photos, 8 filter chips ("Toutes" + 7 zones); counter updates on prev/next/wrap.
- Filters: Boxe → 1 visible photo (photo 17), `aria-pressed`; lightbox opens at 1/1, title "Boxe",
  single-item prev/next hidden, focus starts on close, focus trap holds, `Escape` closes,
  unlocks scroll and returns focus to the trigger. Filter "Toutes" → 17, Musculation → 5,
  Entrée → 3. Mouse drag scrolls the strip without opening the lightbox; keyboard `ArrowRight`
  moves the strip counter.
- Lightbox navigation wraps across the filtered set, backdrop click closes and restores focus.
- Mosaic renders 3 owner photos with alt text, keeps their natural aspect ratio (no stretching),
  opens lightbox at the right index with the right file and title.
- Video has the real sources/poster (checked in markup/DOM).
- Posters: 7 days, initial 1/7 Lundi, prev/next + wrap, clicking poster 3 opens lightbox 3/7
  "Mercredi" with `programme-mercredi.jpg` and caption; `ArrowLeft` → 2/7; focus-trap cycle;
  `Escape` closes and restores focus; keyboard `ArrowRight` moves the strip to 4/7 Jeudi.
- Desktop lightbox image fits inside the viewport and the dialog width is capped.

**Forms (mobile C)**
- Raffle: demo badge and published rule text present; empty submit shows both errors, sets
  `aria-invalid`, focuses the first invalid field; errors clear on input; invalid phone rejected;
  valid submit shows the honest demo notice ("aucune demande réelle… aucune donnée enregistrée"),
  clears errors/`aria-invalid` and focuses the result for assistive tech.
- Subscription: empty submit shows both errors and focuses matricule; invalid matricule rejected;
  short name rejected; matricule input is capped at 8 characters (maxlength + browser check);
  valid submit shows no fabricated member data but the honest explanation card.
- Coach: 4 verified coaches rendered with photos loaded; names Amine, Firas, Nidhal, Salah and
  specialties (3× Coaching privé + Boxe); verified objectives and time options; 7 day chips.
  Empty submit shows the exact three messages and focuses the first radio; choosing Salah
  presets objective "Boxe"; each error clears on edit; day order preserved in the generated
  message; valid submit shows the honest demo notice, the message preview exactly matches the
  live WhatsApp template, and the `wa.me` link carries the verified number and exact encoded
  message with safe `target`/`rel`; result focused; editing any field clears the stale preview.

**Verified content & links (mobile C)**
- 6 access price cards; Pack famille keeps `-10%` + 82 DT as published; subheading "Programmes
  spécifiques (1 mois)"; insurance 10 DT one-time note; unit-session note; family-pack detail.
- 2 kids day cards with verified classes, "50 DT / mois" and WhatsApp CTA.
- News "flux non connecté" copy present and owner photo `5.webp` used.
- All ≥ 4 WhatsApp links use the verified number and greeting; hero Spinning link is the verified
  Google Form; maps, directions and `tel:` links verified; map iframe uses the verified embed
  URL; every `_blank` link has `rel="noopener"`; no `href="#"` placeholders remain in the DOM.
- Footer legal line exact, slogan preserved, demo strip present, brand location Grombalia/Nabeul,
  no invented testimonials or fake member data.
- Images: all page images loaded after scrolling through the page and both carousels (about 37
  image nodes, including lightbox slots), all content images have alt text (only decorative
  icons use `alt=""`).
- Mobile 390 px: no horizontal page overflow; hero uses owner photo `2.webp`.

**Demo-only guarantees (mobile C)**
- After interacting with the page: no `localStorage` / `sessionStorage` / cookie written.
- No production API, form POST or WhatsApp request was fired by the page.
- External requests observed were limited to the verified Google Maps embed
  (`maps.google.com`, `www.google.com`, `maps.gstatic.com`, `maps.googleapis.com`) plus the font
  requests made *inside* the third-party map iframe (`fonts.googleapis.com`,
  `fonts.gstatic.com`). The prototype's own fonts are self-hosted.

**Responsive sweep & reduced motion (responsive)**
- Widths tested: **320, 360, 414, 600, 768, 1024, 1199, 1200, 1366** px.
  At every width `documentElement.scrollWidth === innerWidth` (no horizontal overflow).
  Desktop nav hidden + burger visible at 320–1199; desktop nav visible + burger hidden at
  1200 and 1366.
- **Tablet & landscape menu**: at **768×1024** and **844×390** the burger opens the overlay menu
  (`aria-expanded="true"`), focus moves inside, page scroll locks, the open menu and page have no
  horizontal overflow, the last menu link is reachable by scrolling inside the overlay, and
  `Escape` closes the menu and releases the scroll lock.
- `prefers-reduced-motion: reduce` emulated: panorama auto-pan does not move, while manual
  controls still work.

### Accessibility audit — axe-core 4.10.3 (WCAG 2.0 / 2.1 / 2.2 A + AA)

Run with `scripts/a11y.browser.js` through the Playwright MCP (injects axe-core 4.10.3 from
jsDelivr into the built page; QA only — the prototype itself has no CDN dependency).

| State audited | Viewport | Violations | Rules passed | Console errors |
| --- | --- | ---: | ---: | ---: |
| Default + install banner visible | 390 × 844 | 0 | 33 | 0 |
| Mobile menu open | 390 × 844 | 0 | 33 | 0 |
| Gallery lightbox open | 390 × 844 | 0 | 33 | 0 |
| Panorama fullscreen | 390 × 844 | 0 | 33 | 0 |
| Coach form with validation errors | 390 × 844 | 0 | 33 | 0 |
| Coach form valid demo result | 390 × 844 | 0 | 33 | 0 |
| Default (banner dismissed) | 1440 × 900 | 0 | 33 | 0 |
| Programme poster lightbox open | 1440 × 900 | 0 | 33 | 0 |

`incomplete` items returned by axe (not violations) and their disposition:

- **`color-contrast`** (189–218 nodes per state): axe could not compute ratios over gradient /
  translucent backgrounds. Key palette pairs were computed manually and all pass AA (primary
  7.8–18.3:1; secondary `--muted-2` 5.6–6.0:1; see `IMPLEMENTATION_NOTES.md` §4).
- **`video-caption`** (`#tourVideo`): the recovered `visite.mp4` contains **no audio track** — a
  box-level inspection found a single `vide` handler and no `soun` track (65.4 s, 8.2 MB). There
  is no audio content to caption and no caption source was fabricated; the element is `muted`
  by default, has `controls`, `playsinline`, a poster, an `aria-label` and a poster frame.
- **`link-in-text-block`** (`.brand--footer`): the footer brand link is a block logo lockup
  (logo + TITAN / CLUB GYM wordmark) with an explicit `aria-label`, not a link embedded in a
  paragraph; the rule does not apply.

## 6. Visual QA

- Final screenshots were captured from the built site at **390×844** (25 mobile views),
  **1440×900** (20 desktop views) and **768×1024** (7 tablet views). Contact sheets were reviewed
  visually for every view, plus full-resolution spot checks of critical states.
- Baseline "before" screenshots of the live site are kept in `screenshots/baseline/` for
  comparison.
- Issues found during visual QA and fixed before final capture:
  1. **Mobile coach result**: the "Ouvrir WhatsApp avec ce message" button overflowed its
     preview card and the 390 px viewport (`white-space: nowrap` in a flex-start column). Fixed
     by allowing the label to wrap (`max-width: 100%; white-space: normal; text-align: center`)
     inside `.wa-preview`; verified numerically (button right 317 px < card 372 px < viewport
     390 px) and visually.
  2. **Mobile fullscreen panorama**: the zone-chip strip shrank under the position label
     ("1 / 15 · Extérieur") and the chips overlapped it. Fixed by giving `.pano__zones`
     `flex: 0 0 auto` and `.pano__pos` `flex: none` in fullscreen so the meta bar scrolls
     horizontally instead; verified numerically (zones right 777 px < position left 793 px) and
     visually.
  3. **Lightbox single-item navigation**: prev/next stayed laid out when a filtered set had one
     item; hidden via `.lightbox__nav[hidden] { display: none; }`.
  4. **Carousel edge treatment**: added a subtle edge-fade mask and centered snap padding for
     `.tour` and `.posters` so partial cards read correctly on mobile.
  5. **Hours CTA alignment** and hint auto-hide refinements (`syncHint()`) corrected after the
     first mobile pass.
- E2E regressions were re-run after every code change; the final 290/290 pass above is from the
  build containing all fixes.

## 7. Reproducing the browser checks

The browser scripts are stored as documentation/reproducible artifacts and require the
OpenCode Playwright MCP server (Chromium) and a running preview server:

```bash
cd titan-public-prototype
npm run build
npm run preview            # http://127.0.0.1:4173/
# then, in OpenCode with the Playwright MCP server enabled:
#   browser_run_code_unsafe({ filename: "titan-public-prototype/scripts/e2e-mobile-a.browser.js" })
#   browser_run_code_unsafe({ filename: "titan-public-prototype/scripts/e2e-mobile-b.browser.js" })
#   browser_run_code_unsafe({ filename: "titan-public-prototype/scripts/e2e-mobile-c.browser.js" })
#   browser_run_code_unsafe({ filename: "titan-public-prototype/scripts/e2e-desktop.browser.js" })
#   browser_run_code_unsafe({ filename: "titan-public-prototype/scripts/e2e-responsive.browser.js" })
#   browser_run_code_unsafe({ filename: "titan-public-prototype/scripts/a11y.browser.js" })   # axe-core audit
```

`scripts/split-e2e.mjs` regenerates the five phase files from the master `scripts/e2e.browser.js`
(each file is a single `async (page) => { ... }` expression without a trailing semicolon, as
required by the MCP tool). To regenerate screenshots:
`scripts/shots-mobile.browser.js` and `scripts/shots-desktop.browser.js`.

They are **not** wired into `npm test` because Playwright is not an npm dependency of this
prototype; `npm test` remains dependency-free and deterministic.

## 8. Known limitations and gaps in test coverage

- **Browser coverage**: E2E ran in Chromium only. Firefox and WebKit/Safari were not available
  through the provided tooling. iOS Safari and Instagram's in-app browser could not be simulated;
  mobile validation used Chromium device metrics at 320–1366 px including 390×844. CSS avoids
  WebKit-hostile features, and touch scrolling is native horizontal overflow, but real-device
  confirmation is recommended.
- **Google Maps iframe**: requires internet access; when offline the map area cannot load, while
  the verified Maps/directions links remain usable. Third-party content inside the iframe is out
  of our control.
- **Install prompt**: the real `beforeinstallprompt` path is browser-dependent and cannot be
  triggered deterministically in headless Chromium. Tests cover the banner timing, honest
  fallback text, dismissal and the manifest/service-worker presence; actual installation on a
  phone was not performed.
- **Offline**: the pass-through service worker intentionally caches nothing; offline behaviour is
  neither implemented nor claimed.
- **Screen readers**: no manual screen-reader (VoiceOver/NVDA) session was performed.
  Accessibility was verified with keyboard E2E (skip link, focus traps, Escape, focus restore,
  tab semantics, labels, error announcements), semantic markup, computed palette contrast ratios
  (primary text pairs 7.8–18.3:1; secondary `--muted-2` 5.6–6.0:1, above the WCAG AA 4.5:1
  threshold for normal text), and an axe-core WCAG 2.0–2.2 A/AA audit in 8 states with 0
  violations. The manual-only contrast cases inside gradient surfaces and real assistive-tech
  output remain unverified on physical devices.
- **Visual regression**: screenshots were reviewed manually (contact sheets + full-res checks);
  no pixel-diff baseline automation is included.
- **Motion**: the 2.6 s install delay, ~16 px/s auto-pan and scroll-spy thresholds are
  time-based; E2E uses explicit waits sized around them. Very slow CI machines could need
  longer waits.
- **Not tested because out of scope**: production backends, payment, admin, member history,
  production hosting/DNS (the public review link is only a static GitHub Pages copy of `dist/`),
  real form delivery.

## 9. Public review deployment check (17 December 2026)

After Stage 1 completion, the owner asked for a public link. Only the built static site
(`dist/`, 67 files) plus `.nojekyll` and a repository `README.md` was published to a separate
public GitHub repository, `M-Stoufa/titan-club-gym-prototype` (branch `main`), served by GitHub
Pages at **https://m-stoufa.github.io/titan-club-gym-prototype/**. The prototype folder and
parent directory were not made into Git repositories, and the page keeps `noindex, nofollow`.

Checks run against the public URL (not localhost):

- **Availability:** home page HTTP 200; every one of the 67 published files returned HTTP 200
  (head requests). `sw.js` served as `application/javascript`; `manifest.webmanifest` as
  `application/manifest+json`; `visite.mp4` as `video/mp4` (8,230,735 bytes, `accept-ranges`).
- **Browser smoke check (Chromium, 390×844):** title and French hero rendered; 38 images
  loaded with **0 broken** (after scrolling the whole page to trigger lazy loading); self-hosted
  Barlow / Barlow Condensed fonts loaded; no horizontal overflow (`scrollWidth == clientWidth`);
  open/closed status rendered; burger menu opens (`aria-expanded="true"`), locks page scroll and
  closes with `Escape`; service worker active with scope
  `https://m-stoufa.github.io/titan-club-gym-prototype/`; visit video metadata resolves
  (65.4 s, 540×960, poster present).
- **Console / network:** 0 console errors, 0 console warnings, 0 HTTP responses ≥ 400. The only
  `requestfailed` events were two `ERR_ABORTED` range requests for `visite.mp4`, produced by the
  probe itself when it forced `preload="metadata"` mid-test; the metadata still loaded normally.
- **Take-down:** `gh api -X DELETE repos/M-Stoufa/titan-club-gym-prototype/pages` or deleting /
  making the repository private on GitHub.
