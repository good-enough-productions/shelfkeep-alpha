# Changelog

All notable changes to **ShelfKeep Public Alpha** are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and uses Semantic Versioning.

> **Shared Context for GitHub Copilot & Contributors:** See [`docs/AUDIT_AND_FEEDBACK_LOG.md`](./docs/AUDIT_AND_FEEDBACK_LOG.md) for the complete 7.6/10 external website audit plus Antigravity's 7 additional engineering findings, [`docs/PROJECT_DOSSIER.md`](./docs/PROJECT_DOSSIER.md) for full product/market context, and [`readme.html`](./readme.html) for the plain-English user guide.

## [1.1.0] - 2026-12-30

Addresses every actionable finding from the **7.6 / 10 external website audit** ([Google Doc](https://docs.google.com/document/d/1V4u76NhyjFgm_ci0VsvdNvp0JAfXJmP4j4rcnG-cBVs/edit)) and **Antigravity's 7 original engineering findings**.

### Added
- **1-Click Synthetic Sample Mode (`sample-album.js`):** New `#hero-sample-button` and `#intake-sample-button` generate 6 diverse synthetic keepsakes locally on canvas (Daytona Beach Sunset, Grandma's Peach Cobbler recipe card, Maezie's Rainbow House crayon drawing, Blue Ridge Overlook 1988, Backyard Birthday Cake Polaroid, and Harbor Town Postcard 1974). Sample mode sets `remember = false` so it never overwrites a user's saved IndexedDB album.
- **Interactive Before/After Restoration Slider (`assets/restoration-before.jpg`, `assets/restoration-after.jpg`):** Pixel-aligned 100% synthetic coastal lighthouse demo showing border cleanup, flash glare repair, fade/color recovery, and fold crease removal with keyboard-accessible range control.
- **Non-Technical Request Modal (`#inquiry-dialog`):** Lets non-technical visitors choose a service, album/photo count, and notes, then **Copy request message**, **Open email draft** (`mailto:`), or optionally **Submit via GitHub Issue** with pre-filled text (zero network calls; CSP `connect-src 'none'` stays strict).
- **Pre-Launch SEO & Social Sharing Foundations:** Added `<link rel="canonical">`, OpenGraph tags with `1200×630` `og-preview.png`, Twitter Card tags, `WebApplication` JSON-LD structured data, and `sitemap.xml`. *(Alpha gate intentionally kept: `noindex,nofollow` and `robots.txt` `Disallow: /` stay active until public launch.)*
- **Trust, Privacy & Mobile Guidance:** Added `Good Enough Productions` studio attribution in the footer, collapsible plain-English `connect-src 'none'` privacy proof, and collapsible **Mobile, large album & video tips** inside `#album-form`.
- **Documentation Suite:** Added standalone plain-English [`readme.html`](./readme.html), [`CHANGELOG.md`](./CHANGELOG.md), [`docs/AUDIT_AND_FEEDBACK_LOG.md`](./docs/AUDIT_AND_FEEDBACK_LOG.md), and [`docs/PROJECT_DOSSIER.md`](./docs/PROJECT_DOSSIER.md), plus a context pointer in `.github/copilot-instructions.md`.
- **Unit Tests:** Added tests for `SAMPLE_ALBUM_META`, portable-export hovertext, `44px` mobile targets, `Good Enough Productions` attribution, and `page-scan` label deduplication.

### Changed
- **Pricing & Copy Transparency:** Fixed the Free tier card mismatch (*"mounted into your chosen (or surprise) album template"*). Replaced the `Lab` badge on True-twin preview with `Est. $49+` (`$49–$149/album`, ~3–5 business days) and added indicative ranges across all four service cards (`$0`, `$49–$149/album`, `$5–$12/photo`, optional add-on).
- **Version Bump:** Updated `APP_VERSION`, `package.json`, `index.html?v=1.1.0`, and footer version marker from `1.0.0` to `1.1.0`, and added `sample-album.js` to `npm run check`.

### Fixed
- **Duplicate `"Captured page"` Label in Portable Export:** Synced `portable-export.js` `page-scan` label logic with `album-core.js` (`/\d+$/.test(baseLabel)`) so video-extracted albums label pages `"Captured page 1"`, `"Captured page 2"`, etc.

### Accessibility
- **WCAG AA Contrast Fixes:** Darkened `--muted` (`#766f64` → `#655e53`) and `--gold-dark` (`#9a7437` → `#7c5b24`) so both exceed 5.5:1 on `--paper` (`#f6f0e3`).
- **Light-Section Eyebrow Fix (Antigravity B.1):** Fixed `.build-section .eyebrow` and `.how-section .eyebrow` inheriting bright `--gold` (`#d6b266`, ~1.7:1) on light backgrounds by switching them to `var(--gold-dark)`.
- **Mobile Touch Targets (`>= 44×44px`):** Raised `min-height: 44px` in `@media (max-width: 820px)` on `.button`, `.source-tab`, `.nav-button`, `.view-button`, `.page-jump`, `.site-nav a`, and `.dialog-close` (plus mobile controls in `portable-export.js`).
- **Hovertext Everywhere (Antigravity B.2):** Added plain-English `title` attributes across all static and dynamically rendered buttons/links in `index.html`, `app.js`, and `portable-export.js`.
- **Keyboard Dropzones (Antigravity B.5):** Added `Enter`/`Space` keydown handling on `#photo-dropzone` and `#video-dropzone`.

### Performance
- **Mobile Memory & INP Hardening (Antigravity B.3):** Added `yieldToMain()` between photo/video/export iterations, explicit `releaseCanvas()` (`width = 0; height = 0`) buffer cleanup after encoding, and dynamic `lowMem` downscaling caps when `files.length > 40` or `navigator.deviceMemory <= 4`.

## [1.0.0] - 2026-12-30

- Initial public alpha release on GitHub Pages (`good-enough-productions/shelfkeep-alpha`).
- Local browser-only photo/folder/video album builder with strict `connect-src 'none'` CSP.
- Close-enough replica (3 templates: Garden cloth, Heritage leather, Midnight linen) and True-twin preview.
- Double-page, Single-page, Photo-by-photo, fullscreen, IndexedDB single-album resume, live search, photo story notes dialog, and standalone portable HTML export.
- `f5547cd`: Fixed duplicate page-scan labels in `album-core.js` and added initial button hovertext in `index.html`.
- `bd3e929`: Updated intro copy to emphasize physical keepsakes (old photo albums, kids' drawings, handwritten recipe cards).
