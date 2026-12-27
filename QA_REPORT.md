# THE LAST TOY website — QA record

Run on 2026-12-27 (Windows 11 Home 10.0.26300, x86_64; Python 3.13.17 + Pillow 13.0.0; Node 24.22.1;
Microsoft Edge headless via `playwright-core`; site served with `python -m http.server`).
Raw logs and screenshots live under `tests/artifacts/website_work/` (gitignored scratch area).

## 1. Automated static + HTTP validation — `tools/check_site.py`

**Result: 95 passed, 0 failed, 0 warnings** (`check_full_final.txt`). Groups:

| Group | What was verified |
|---|---|
| Required files | 15 site files + `docs/RELEASE_MANIFEST.md` exist and are non-empty; `downloads/THE_LAST_TOY_Windows.zip` is present (294.3 MB) |
| HTML structure | doctype, `lang="en"`, balanced tags, 38 unique ids, `header`/`nav`/`main#main`/`footer` landmarks, skip link is the first link, exactly one `h1` ("The Last Toy"), 23 headings with no skipped levels, all `aria-labelledby`/`for` references resolve |
| Metadata & head | title (45 chars), description (148 chars), responsive viewport, utf-8, theme-color, 8 Open Graph + 4 Twitter tags, `og:image` resolves, favicon + apple-touch-icon, stylesheet, inline SVG icon sprite |
| Local references | all 39 links resolve (no dead anchors, no `#` placeholders, no unexpected external links); all 19 `<img>` have `src`, descriptive `alt`, `width`/`height`, valid `srcset`; 14 lightbox triggers with unique 1600 px targets and captions; 3 `<button>`s declare a type; no reference is root-absolute |
| CSS | braces balanced (324 blocks); 4 `@font-face` rules (`font-display: swap`) resolve locally; `prefers-reduced-motion`, `:focus-visible`, `overflow-x` handled; 41 unique local files referenced |
| Scripts & hygiene | `node --check` passes for `main.js` and `release.js`; no local paths (`C:\`, `res://`, `file:///`), no tokens/secrets, no placeholder text and no external network URLs in public files (only the SVG namespace and the manifest's external `download_url` are exempt) |
| Release consistency | manifest `final`, version `1.0.0`, build date `2026-12-27`; ZIP size 294,337,698 bytes and SHA-256 match the real file; ZIP integrity OK; contains `THE_LAST_TOY.exe` + `README.txt`; EXE inside the ZIP is 381,939,864 bytes with matching `exe_sha256`; `release.js` matches the manifest; all 9 static fallback values in `index.html` match; all 4 download links equal `download_url`; `docs/RELEASE_MANIFEST.md` is current |
| HTTP preview | Python `http.server` mounted at `/` **and** at a project-page path `/the-last-toy/`: page + 43 requests each (CSS, 2 JS files, 4 fonts, 12 gallery + 2 clue images at full and thumbnail size, hero at both sizes, og-image, favicon, touch icon, manifest, release.js and the download HEAD) all return 200; download HEAD returns 200 with the manifest size (external GitHub Release asset) |

Local preview command: `python -m http.server 8080 --directory submission_website`.

## 2. Headless browser QA — Edge (Chromium) via Playwright

Script: `tests/artifacts/website_work/pw/qa.js`; log: `qa_run.log`; JSON: `qa_report.json`;
screenshots: `tests/artifacts/website_work/shots/`. **Result: 0 failures.**

| Viewport | Horizontal scroll | Gallery / chapter columns | Header height | Images | Fonts | Console errors |
|---|---|---|---|---|---|---|
| 1440 × 900 | none (scrollWidth 1425) | 3 / 3 | 79 px | 19/19 loaded | Fraunces + Nunito active | 0 |
| 1280 × 800 | none (1265) | 3 / 3 | 79 px | 19/19 | active | 0 |
| 768 × 1024 (touch) | none (768) | 2 / 1 | 99 px | 19/19 | active | 0 |
| 390 × 844 (touch) | none (390) | 1 / 1 | 99 px | 19/19 | active | 0 |
| 320 × 640 (touch) | none (320) | 1 / 1 | 151 px (3 compact rows) | 19/19 | active | 0 |

Interaction checks (1440 × 900, over HTTP):

- Download link (`a[data-release-link]`): resolves to the manifest `download_url`; `HEAD` → 200 with
  `Content-Length: 294337698`; a ranged `GET` returns the ZIP magic bytes (`PK`).
- Lightbox: opens from a gallery thumbnail (3 / 14 — the two Story clue figures come first in DOM order),
  focus moves to the close button, page scroll locks; `→` advances (4 / 14, `02-winter-garden.jpg`),
  `←` walks back; `Tab` cycles only inside the dialog (close → prev → next); `Esc` closes and returns focus
  to the thumbnail that opened it; clicking the backdrop closes; a Story clue figure opens the same viewer
  (1 / 14); `←`/`→` wrap around at both ends.
- Header anchor `#gallery`: smooth-scrolls so the section title sits 96 px below the viewport top (below the
  79 px sticky header), i.e. the scroll padding is respected.
- Scroll reveal: elements fade in once on first intersection; 21/30 were visible mid-page after jumping to
  `#gallery` (the rest are further down and reveal as the page is scrolled).
- Zero console errors or page errors during the whole session.
- `prefers-reduced-motion: reduce`: snow layer hidden, reveal elements immediately at opacity 1, no
  transform, `scroll-behavior: auto`, transitions disabled.
- `file://` mode: `assets/js/release.js` supplies the release values, fonts and links work, no fetch errors.
- JavaScript disabled: all content is visible and every gallery link opens the full-size JPG directly.

Colour contrast (computed WCAG ratios, sRGB):

| Pair | Ratio |
|---|---|
| body text `#e7ecf4` on `#0a1424` | 15.55 : 1 |
| muted `#b9c5d8` on `#0a1424` / on panel `#101d33` | 10.58 : 1 / 9.67 : 1 |
| faint `#91a1ba` on `#0a1424` / on panel `#101d33` | 7.04 : 1 / 6.43 : 1 |
| gold `#f2cd85` / `#e8b660` on `#0a1424` | 12.16 : 1 / 9.92 : 1 |
| button text `#1d1405` on gold gradient `#eab75e` → `#d59a41` | 9.90 : 1 → 7.39 : 1 |

Content checks: the story summary is 100 words (54 + 46; the 8-word pull quote is separate) — inside the
80–130 target; the ending/reunion is not revealed; "Micheal Telfin" is spelled correctly throughout (6
occurrences, no misspellings); no claims about controller support, multiplayer, combat, accessibility
settings, awards, reviews, player counts, a studio, a publisher or extra team members.

## 3. Images

- 14 gallery/clue images + hero: progressive JPEG, quality 82–87, 1600×900 full + 800×450 thumbnails.
  Hero `hero-house.jpg` = 308 KB (under the 350 KB target); thumbnails 35–92 KB; total gallery + clue
  payload ≈ 3.9 MB on disk, and only the 800 px thumbnails load in the grid (`loading="lazy"`).
- Social card `og-image.jpg`: 1200×630, 166 KB, composed from the real hero capture.
- Icons: `favicon.svg` (star badge) + `apple-touch-icon.png` 180×180 (15 KB).
- All sources are authentic in-engine captures; provenance table in `README.md` §5.

## 4. Live deployment check (read-only)

Checked `https://mixhuuuuuu.github.io/the-last-toy-site/` after the main agent's deployment:

- Page returns 200; all 38 referenced site assets (CSS, JS, fonts, icons, og-image, manifest) and all 30
  screenshot files referenced by the page return 200.
- `release_manifest.json` is served with `status: final`, version 1.0.0, size 294.3 MB, SHA-256 `0aa8896f…`.
- Release asset `…/releases/download/v1.0.0/THE_LAST_TOY_Windows.zip` → `HEAD` 200, `Content-Length`
  294,337,698 (matches the manifest).
- Delta at the time of writing: the live `index.html` was published just before the last copy tweak
  (Chapter II kicker now reads "snow and stars" locally, "snow and lanterns" live) and carries the
  deploy-time absolute `og:image`/`twitter:image` + `og:url`/`canonical`. Re-running the publish steps
  `DEPLOY.md` A4–A6 picks the tweak up; everything else (CSS, JS, manifest, images) is identical.

## 5. Not covered here

- Only Chromium (Microsoft Edge) was exercised; Firefox and Safari were not run on this machine.
- Mobile/tablet checks are viewport/touch emulations in Edge, not physical devices.
- The website QA did not launch the game executable itself (release/EXE validation belongs to the main
  agent's release checks); the download was verified through HTTP headers, archive integrity and hashes.
- Windows 10 was not available for testing; the build/QA host is Windows 11 Home (x86_64).
