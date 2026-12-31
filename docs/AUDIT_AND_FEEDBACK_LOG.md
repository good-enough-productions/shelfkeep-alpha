# AUDIT_AND_FEEDBACK_LOG

**Repository:** ShelfKeep Alpha
**Date:** 2026-12-30
**Version:** v1.1.0

---

## 1. Executive Summary & Project Status

This document logs the results of the external website audit and the subsequent engineering feedback from Antigravity. The project has been updated to **v1.1.0**, incorporating all critical fixes, accessibility improvements, and pre-launch SEO foundations.

**Live Site:** `https://good-enough-productions.github.io/shelfkeep-alpha/`
**Audit Google Doc:** `https://docs.google.com/document/d/1V4u76NhyjFgm_ci0VsvdNvp0JAfXJmP4j4rcnG-cBVs/edit`

### 1.1 External Website Audit Summary (Source A)

**Overall Score: 7.6 / 10**

| Pillar | Score | Key Findings & Gaps |
| :--- | :--- | :--- |
| **First Impression & Value Prop** | 9/10 | Hero visual is CSS mockup only; no interactive preview or sample album for visitors without files handy. |
| **Navigation, IA & User Flows** | 7/10 | Friction points include non-technical user flow into GitHub Issues; lack of sample mode; contradiction between Free tier card and dropdown template selection. |
| **Visual Design & Responsive UX** | 8/10 | Cohesive palette used; misses include insufficient tap targets below 44x44px. |
| **Content Quality & Trust Signals** | 8/10 | Missing creator/studio attribution; no plain-English privacy explainer; no example exported album or before/after proof. |
| **Technical SEO & Discoverability** | 4/10 | Intentionally blocked for alpha (`noindex,nofollow`, `robots.txt` Disallow: `/`); missing canonical tag, OpenGraph tags, and WebApplication JSON-LD. |
| **Performance & Accessibility** | 8/10 | Tiny static payload (~93 KB); WCAG AA contrast misses identified; inferred risk of mobile memory/INP spikes. |

**Competitive Context:**
*   **ShelfKeep Alpha:** $0 alpha preview; zero upload; portable offline HTML export.
*   **Photomyne:** $19.99/mo, $59.99/yr (cloud account required).
*   **Google PhotoScan:** Free (cloud-first, slow capture, no flipbook export).
*   **FlipHTML5:** Free tier / paid plans (publisher/marketing focused, not private family keepsakes).

---

## 2. Antigravity Engineering Audit (Source B)

The following 7 items represent critical engineering and accessibility findings identified during the review:

1.  **Severe WCAG AA Contrast Miss:** Elements like `.build-section .eyebrow` and `.how-section .eyebrow` inherit bright `--gold` (`#d6b266`) on light paper (`#f3eee6`/`#f5f0e7`), resulting in poor contrast (~1.7:1).
2.  **Missing Hovertext:** Dynamic viewer controls (`album-cover`, `scan-frame button`, etc.) and all buttons inside `portable-export.js` lack plain-English hovertext.
3.  **Mobile Performance Risk:** Functions like `normalizeImage`, `extractVideoAlbum`, and `exportPortableAlbum` risk mobile memory/INP spikes due to retaining canvas backing stores and synchronous loops without proper event-loop yields or low-memory dimension caps.
4.  **Duplicate Label Bug:** The `"Captured page"` label bug still exists inside `portable-export.js` line 122, despite patches in `album-core.js`.
5.  **Keyboard Accessibility Gap:** Dropzones (`#photo-dropzone`, `#video-dropzone`) have `tabindex="0"` but ignore `Enter`/`Space` keydowns.
6.  **Missing Documentation:** Lack of a standalone plain-English `readme.html` and structured `CHANGELOG.md` for non-technical users and cross-agent handoff.
7.  **Version Management:** Static cache-busting query strings (`?v=1.0.0`) and `APP_VERSION` / `package.json` version need bumping to `1.1.0`.

---

## 3. Resolution & Disposition Log

This table maps every finding from Source A (Audit) and Source B (Engineering) to its exact fix implemented in v1.1.0.

| Finding Source | Description | v1.1.0 Fix Implemented | Files Changed | Status |
| :--- | :--- | :--- | :--- | :--- |
| **A.1** | Hero visual is CSS mockup only; no sample mode. | Added 1-click synthetic 6-keepsake sample mode (`#hero-sample-button` and `#intake-sample-button`) that never overwrites saved IndexedDB albums. | `index.html`, `app.js`, `sample-album.js` | Shipped in v1.1.0 |
| **A.2** | Free tier copy contradicted dropdown ("randomly chosen"). | Updated to *"mounted into your chosen (or surprise) album template"*. | `index.html` | Shipped in v1.1.0 |
| **A.3** | Paid tier badge said `Lab` with no indicative price/turnaround. | Updated badge to `Est. $49+` and added indicative ranges across tier & service cards (`$0`, `$49–$149/album`, `$5–$12/photo`). | `index.html`, `styles.css` | Shipped in v1.1.0 |
| **A.4** | CTA dumped non-technical users into blank GitHub Issues. | Added `<dialog id="inquiry-dialog">` with service selector, count, notes, Copy message, `mailto:` draft, and optional pre-filled GitHub Issue link (zero network calls). | `index.html`, `app.js`, `styles.css` | Shipped in v1.1.0 |
| **A.5** | Mobile tap targets below 44×44px (`.button`, `.source-tab`, `.nav-button`). | Raised `min-height: 44px` inside `@media (max-width: 820px)` on buttons, tabs, nav, selects, and dialog close button (plus portable export mobile controls). | `styles.css`, `portable-export.js` | Shipped in v1.1.0 |
| **A.6** | Missing studio attribution, plain-English privacy explainer & restoration proof. | Added `Good Enough Productions` footer attribution, collapsible `connect-src 'none'` proof, and interactive synthetic before/after restoration slider. | `index.html`, `styles.css`, `app.js`, `assets/` | Shipped in v1.1.0 |
| **A.7** | Missing `canonical`, OpenGraph, Twitter Card, `WebApplication` JSON-LD, `sitemap.xml`. | Added full social & structured metadata, `1200×630` `og-preview.png`, and `sitemap.xml`. | `index.html`, `og-preview.png`, `sitemap.xml` | Shipped in v1.1.0 |
| **A.8** | `noindex,nofollow` and `robots.txt` `Disallow: /`. | Kept intentionally while invite-only public alpha; documented 2-line launch flip checklist below. | `index.html`, `robots.txt`, `README.md` | Intentional Alpha Gate |
| **A.9** | WCAG AA contrast misses: `--muted` (4.37:1) and `--gold-dark` (3.75:1) on `--paper`. | Darkened `--muted` to `#655e53` and `--gold-dark` to `#7c5b24` (both ≥ 5.5:1 on `--paper`). | `styles.css` | Shipped in v1.1.0 |
| **A.10** | Mobile memory / large-album & HEVC `.MOV` guidance missing. | Added collapsible `<details class="limits-guide">` with phone batch sizes, codec tips, and export size notes. | `index.html`, `styles.css` | Shipped in v1.1.0 |
| **B.1** | Severe WCAG AA miss: light-section `.eyebrow` inherited bright `--gold` (~1.7:1). | Set `.build-section .eyebrow, .how-section .eyebrow { color: var(--gold-dark); }`. | `styles.css` | Shipped in v1.1.0 |
| **B.2** | Missing plain-English `title` hovertext on dynamic viewer controls & portable export. | Added descriptive `title` attributes across `app.js`, `index.html`, and `portable-export.js`. | `index.html`, `app.js`, `portable-export.js` | Shipped in v1.1.0 |
| **B.3** | Mobile memory/INP risk from retained canvas buffers & synchronous loops. | Added `yieldToMain()`, `releaseCanvas()`, and dynamic `lowMem` dimension caps (`deviceMemory <= 4` or `> 40` files). | `app.js` | Shipped in v1.1.0 |
| **B.4** | Duplicate `"Captured page"` label bug still inside `portable-export.js`. | Matched `album-core.js` regex deduplication (`/\d+$/.test(baseLabel)`) in exported HTML viewer. | `portable-export.js`, `tests/album-core.test.js` | Shipped in v1.1.0 |
| **B.5** | Dropzones had `tabindex="0"` but ignored `Enter`/`Space` keys. | Added keyboard trigger handlers on `#photo-dropzone` and `#video-dropzone`. | `app.js` | Shipped in v1.1.0 |
| **B.6** | Missing standalone `readme.html`, `CHANGELOG.md`, and project dossier. | Created `readme.html`, `CHANGELOG.md`, `docs/AUDIT_AND_FEEDBACK_LOG.md`, and `docs/PROJECT_DOSSIER.md`. | `readme.html`, `CHANGELOG.md`, `docs/` | Shipped in v1.1.0 |
| **B.7** | Static cache-busting query strings and versions stuck at `1.0.0`. | Bumped `APP_VERSION`, `package.json`, `index.html?v=1.1.0`, and footer to `1.1.0`. | `index.html`, `app.js`, `package.json` | Shipped in v1.1.0 |

---

## 3B. Live Browser Audit v1.1.0 → v1.2.0 (Source C)

**Audit Doc:** `https://docs.google.com/document/d/11vVzYvqcOvnhWuGPIpVzT6DGtiZmMAhihxdIFzFsegU/edit` — **Overall Score: 7.1 / 10** (live test against `v1.1.0` with real `2:55` Google Photos album flip-through video workflow context).

| Finding | v1.2.0 Fix Implemented | Files Changed | Status |
| :--- | :--- | :--- | :--- |
| Missing auto-scroll after sample load / build | Double-rAF `scrollToWorkspace()` focusing `#album-heading` (`tabindex="-1"`). | `app.js`, `index.html`, `styles.css` | Shipped in v1.2.0 |
| Mode switch reset viewer back to Cover | Added `mapPositionAcrossModes()` in both `app.js` and `portable-export.js` inline script. | `album-core.js`, `app.js`, `portable-export.js`, `tests/album-core.test.js` | Shipped in v1.2.0 |
| Sample mode ignored selected tier & template | Sample mode now reads `tierValue()` and `chooseTemplate(elements.template.value)`; added live `#workspace-template` theme switcher inside the viewer. | `app.js`, `index.html`, `styles.css` | Shipped in v1.2.0 |
| Sticky toolbar overlap on album book | Added `scroll-margin-top: 76px`, tightened workspace spacing, and added `ensureStageVisible()` on page/mode navigation. | `styles.css`, `app.js` | Shipped in v1.2.0 |
| Google Photos / iCloud video intake & pre-flight gap | Added inline cloud-download tip + `formatVideoPreflight()` duration/spacing/mobile-size status probe on selection. | `album-core.js`, `app.js`, `index.html`, `styles.css` | Shipped in v1.2.0 |
| No post-sampling frame curation / blur retry | Added smart `+0.55s` mid-flip retry, `signatureSharpness()` blur flag, and `#frame-curation` UI (auto-opens on video) with **Set cover**, **Remove**, and **Undo**. | `app.js`, `index.html`, `styles.css` | Shipped in v1.2.0 |
| Public GitHub Issue link inside paid request modal | Removed `#github-inquiry` from `#inquiry-dialog`; added 14-day private-transfer retention callout, optional zero-party `#inquiry-source`, and **About Good Enough Productions** bio. | `index.html`, `app.js`, `styles.css` | Shipped in v1.2.0 |
| Fullscreen fallback & modal focus restoration | Guaranteed CSS `.is-fullscreen` fallback in both app and portable export; restored focus to trigger button on dialog `close`. | `app.js`, `portable-export.js` | Shipped in v1.2.0 |
| Visual clarity of Replica vs. True-twin tiers | Added pure-CSS mini page previews (`.tier-preview-replica` vs. `.tier-preview-twin`) inside `.tier-picker`. | `index.html`, `styles.css` | Shipped in v1.2.0 |
| Exported HTML viral loop | Added privacy-first zero-tracking colophon link and subtle end-of-album prompt in `portable-export.js`. | `portable-export.js`, `tests/album-core.test.js` | Shipped in v1.2.0 |

---

## 3C. External Audit v1.2.0 + Antigravity Beta-Readiness Audit (v1.2.0 → v1.3.0)

**Audit Doc:** `https://docs.google.com/document/d/1pqF3KEcYpP1N1WYxLOZHAyrATJa9NU4o77ySp6fDvYc/edit` — **v1.2.0 External Audit Scorecard** (First Impression 8/10, IA & Flows 6/10, Visual/Responsive 7/10, Trust 8/10, SEO 5/10, Perf/A11y 6/10) plus Antigravity's internal code/a11y/export audit.

| Finding Source | Issue | v1.3.0 Beta Fix Implemented | Files Changed | Status |
| :--- | :--- | :--- | :--- | :--- |
| **External D.1** | Empty modal `<img>` (`![]()`) before photo selection. | Removed static `<img id="dialog-photo">` and `<img id="lb-img">`; dynamically mount `<img>` with non-empty `alt` only when modal opens and clear on `close`. | `index.html`, `app.js`, `portable-export.js` | Shipped in v1.3.0 |
| **External D.2** | No live export MB estimate or share warning before download. | Added `estimateExportBytes()`, `buildShareWarningText()`, live `(~X.X MB)` download button, `#export-size-note` (>15 MB), and 1-click **Copy share note**. | `album-core.js`, `app.js`, `index.html`, `styles.css` | Shipped in v1.3.0 |
| **External D.3** | No smaller export option for texting/emailing. | Added `#export-preset` (`Full quality` vs. `Smaller for sharing`, 1200px / 0.78 JPEG) with `reencodeBlobCompact()` and final size toast. | `album-core.js`, `app.js`, `index.html`, `styles.css` | Shipped in v1.3.0 |
| **External D.4** | Hero & tier badges blurred free preview vs. paid service. | Tightened `.hero-lede`, 2 focused hero buttons, changed tier badges to `$0 Free` and `$0 preview` with clear optional service pricing. | `index.html` | Shipped in v1.3.0 |
| **External D.5** | Manual email handoff lacked visual steps / SLA expectations. | Added 3-step `<ol class="handoff-steps">` (1–2 biz days quote → 3–5 biz days QA → 14-day deletion), auto-prefilled `#inquiry-count`, and `To:` field note (zero hardcoded personal email). | `index.html`, `app.js`, `styles.css` | Shipped in v1.3.0 |
| **External D.6** | Inline batch/HEVC guidance hidden only in `<details>`. | Added `countHeicFiles()`, `detectVideoCodecHint()`, `#photo-preflight` (>40 photos / >150 MB), `.MOV`/`.M4V` warning in `formatVideoPreflight()`, and video decode error guidance. | `album-core.js`, `app.js`, `index.html` | Shipped in v1.3.0 |
| **External D.7** | SEO metadata enrichment & `robots.txt` sitemap pointer. | Enriched `WebApplication` JSON-LD (`softwareVersion: 1.3.0`, `isAccessibleForFree`, `featureList`), added `FAQPage` JSON-LD, added `Sitemap:` to `robots.txt`. (`noindex,nofollow` & `Disallow: /` remain gated for Issue #1.) | `index.html`, `robots.txt` | Shipped in v1.3.0 |
| **Antigravity E.1** | Exported portable HTML lacked its own CSP header. | Added strict `default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'` meta tag. | `portable-export.js` | Shipped in v1.3.0 |
| **Antigravity E.2** | Unsaved note edits lost on Prev/Next; missing `aria-label`s; arrow keys leaked behind `#inquiry-dialog`. | Added `syncDirtyPhotoEdits()`, `Ctrl+Enter` save, honest sample toast, backdrop click-to-close in export, clickable `scan`/`photo` views in export, `#inquiry-dialog` key guard, and missing `aria-label`/`aria-labelledby` attributes. | `app.js`, `portable-export.js`, `index.html` | Shipped in v1.3.0 |
| **Antigravity E.3** | Single-item undo only, no frame reordering, search/curation desync, missing `needsReview` persistence. | Upgraded to multi-step `removedStack`, added `←`/`→` reorder buttons, synced search/curation on edits, persisted `needsReview` & `videoStats` in IndexedDB, added touch swipe navigation in app & export. | `app.js`, `portable-export.js`, `styles.css` | Shipped in v1.3.0 |
| **Antigravity E.4** | Stale docs (`README.md`, `readme.html`, `PROJECT_DOSSIER.md`). | Synced all docs to Public Beta v1.3.0 and fixed stale "randomly selected" / GitHub Issue inquiry copy. | `README.md`, `readme.html`, `CHANGELOG.md`, `package.json`, `docs/` | Shipped in v1.3.0 |

---

## 3D. Owner Template-Album Review & Browser Audit (v1.3.0 → v1.4.0)

Real-user feedback highlighted that video uploads still felt like *"looking at pictures someone took of an album"* instead of a tactile template photo album.

| Finding | v1.4.0 Fix Implemented | Files Changed | Status |
| :--- | :--- | :--- | :--- |
| Video uploads forced raw `page-scan` layout even on Close-enough replica | Added pure zero-dependency `photo-cropper.js` (`isBlankAlbumPage`, `detectPrintBoxes`, `cropNormalizedBox`), verified numerically on local `260s` test video (`22` crops across 12 sampled pages); defaulted replica videos to `mounted` template layout with `#video-autocrop` checkbox. | `photo-cropper.js`, `app.js`, `index.html`, `tests/photo-cropper.test.js` | Shipped in v1.4.0 |
| Forced `4/3`/`3/4` `object-fit: cover` sliced recipe titles & dark captions covered photos | Replaced with `.print-mat` archival white border + `object-fit: contain` (zero cropping!), vintage `.photo-corners`, and warm serif italic captions *below* each photo. | `app.js`, `styles.css`, `portable-export.js` | Shipped in v1.4.0 |
| Open book lacked tactile textures, stacked paper edges, binder holes & page-turn motion | Added template-specific `Garden cloth`, stitched `Heritage leather`, and `Midnight linen` textures, brass/gold/pewter rings, stacked paper page edges, hole-punched margins, centered `data-count="1"` / `"2"` grids, and 3D page-turn animations. | `app.js`, `styles.css`, `portable-export.js` | Shipped in v1.4.0 |
| True-twin mode ignored `Double page` vs `Single page` | Added `scan-spread` pairing 2 facing pages (`Pages 1–2`) inside `.album-book` in `double` mode, archival `.album-book.single` in `single` mode, and live `#workspace-layout` toggle. | `album-core.js`, `app.js`, `index.html`, `portable-export.js`, `tests/album-core.test.js` | Shipped in v1.4.0 |
| Photo dialog close `×` crowded **Next →** button | Increased `.dialog-panel` top padding for clean breathing room. | `styles.css` | Shipped in v1.4.0 |

---

## 3E. Cover Overhaul, In-Viewer Split/Delete & Overlapping-Photo Splitter (v1.4.0 → v1.5.0)

| Finding | v1.5.0 Fix Implemented | Files Changed | Status |
| :--- | :--- | :--- | :--- |
| Raw video cover pasted tabletop photo + `PXL_...TS` filename as title | Added `sampleCoverTheme()` (`36%×36%` center color, glare-trimmed), embossed `Matched hardcover` / `Classic cover` / `Photo inset cover` switcher, `friendlyAlbumTitle()`, and inline **✎ Rename**. | `photo-cropper.js`, `album-core.js`, `index.html`, `app.js`, `styles.css`, `portable-export.js` | Shipped in v1.5.0 |
| No delete, retake, or split/crop inside open photo viewer | Added **Crop / Split** (drag box → **Add as new photo** / **Replace this photo**), **Retake / Replace**, and **Delete photo** with Undo stack and `"Split / crop"` fallback pill. | `index.html`, `app.js`, `styles.css` | Shipped in v1.5.0 |
| Overlapping photos merged, blank cream strip false positives, tabletop bleed | Added `detectPageBounds()`, `hasPhotoDetail()`, `isolatedBrightCard`, and recursive `splitMergedCluster()` (waist + straight-edge seam detection). Real test video: `22 → 38` crops across 12 pages. | `photo-cropper.js`, `tests/photo-cropper.test.js` | Shipped in v1.5.0 |
| Remaining browser UX review polish wins | Mobile inquiry modal `×` clearance, hero em-dash spacing, generic invite-email copy, aligned service-card footers, balanced 3×2 grids, styled `#cover-file`. | `index.html`, `styles.css` | Shipped in v1.5.0 |

---

## 3F. Fridge Art Tabletop Pan Troubleshooting (v1.5.0 → v1.6.0)

| Root Cause | v1.6.0 Fix Implemented | Files Changed | Status |
| :--- | :--- | :--- | :--- |
| Inverted polarity: bright white drawings on warm oak table treated paper as background & split drawings along marker lines | Added `isTabletopSheetScene()`, `morphClose()` before opening, and `detectLooseSheets()` (never calls `splitMergedCluster()`), plus `#video-content-type` selector (`auto` / `album` / `loose`). | `photo-cropper.js`, `index.html`, `app.js`, `tests/photo-cropper.test.js` | Shipped in v1.6.0 |
| Tabletop pan duplicated drawings & captured partial edge-clipped sheets | Prioritized intact interior sheets over edge-clipped sheets and added cross-frame 24×16 signature crop deduplication (`meanFrameDifference < 0.085`). | `photo-cropper.js`, `app.js` | Shipped in v1.6.0 |
| No physical book cover at `t = 0` caused washed-out grey `Matched hardcover` | Added `isLikelyCover` guard on `sampleCoverTheme()` so non-cover openings default cleanly to the chosen Classic cover. | `photo-cropper.js`, `app.js`, `tests/photo-cropper.test.js` | Shipped in v1.6.0 |
| Unreadable `Check blur` badge, cropped curation thumbnails & mismatched index `Page N` labels | Fixed `.curation-meta .blur-pill { color: #2b1e04; }`, `.curation-card img { object-fit: contain; }`, and switched auto-cropped `pageLabel` to `Captured at Ts`. | `styles.css`, `app.js` | Shipped in v1.6.0 |

## 3G. 6-Video Drive Benchmark & Fridge-Art Export Audit (v1.6.0 → v1.7.0)

| Root Cause | v1.7.0 Fix Implemented | Files Changed | Status |
| :--- | :--- | :--- | :--- |
| Strategy L hijacked real vintage photo-album spreads (`042705194`, `043249606`, `043555854`) by matching blank cream margins | Added `findBinderSpine()` (bright-page probe on both sides, `peakFrac >= 0.80`), `perimeterTableFrac >= 0.35`, `hasSheetContent()`, and video-level `effectiveContentType = "album"` lock when `coverTheme.isLikelyCover` is true. | `photo-cropper.js`, `app.js`, `tests/photo-cropper.test.js` | Shipped in v1.7.0 |
| Shadowed white drawings missed & dense coloring pages split/dropped (dumping raw `1472×828` tabletop frames into exported HTML) | Added `estimateTabletopColor()` warm-pool median, chroma+luma shadow-tolerant paper mask, border-seeded BFS enclosed-hole fill (no outward `morphClose` across oak gaps), wood-valley splitter, and deferred raw tabletop fallbacks. | `photo-cropper.js`, `app.js`, `tests/photo-cropper.test.js` | Shipped in v1.7.0 |
| Opening drawing/page at Frame 0 dropped even without a physical book cover | Changed `app.js` to keep `candidates[0]` whenever `coverTheme.isLikelyCover` is false. | `app.js` | Shipped in v1.7.0 |
| Metallic binder rings & yellowed magnetic-page edges fused onto prints; tight corner prints dropped | Added `suppressBinderSpine()`, yellowed-adhesive guard (`sats > 0.36 \|\| (sats > 0.24 && luma < p80 - 10)`), corner-print recovery (`touchesEdges === 2`, `fill >= 0.62`), and conditional low-fill cluster splitting. | `photo-cropper.js`, `tests/photo-cropper.test.js` | Shipped in v1.7.0 |

**Verified Results:** `31/31` unit tests pass, `0` syntax errors; real Chrome E2E exported `9` crops (`183441451`, `756 KB`) and `7` crops (`183602397`, `1007 KB`) with `0` raw fallbacks, `0` console/page errors, `0` external network requests; Gemini API (`gemini-3.5-flash-lite`) visual sign-off: `9.5/10`, `SHIP_V170`.

**Known Follow-Up for v1.8.0:** A few near-duplicate drawings across panning frames slipped past `meanFrameDifference < 0.085` (1 in `183441451`, 2 in `183602397`), removable in 1 click inside the viewer; future work: illumination-normalized perceptual-hash dedupe, multi-photo album boundary snapping, and portrait-filmed album auto-orientation.

---

## 4. Pre-Launch SEO Flip Checklist

When exiting the invite-only alpha and preparing for public launch, execute the following exact 2-line switch:

1.  Remove `noindex,nofollow` from meta tags.
2.  Switch `robots.txt` to `Allow: /` + `Sitemap:`.

---

## 5. Note for GitHub Copilot

**Constraints for AI Assistance:**

*   **CSP:** Maintain `connect-src 'none'` for privacy and security.
*   **Content:** Do not include real family photos in the repository. Use synthetic assets for demonstrations.
*   **Environment:** Assume the target environment is Windows PowerShell 5.1 (do not use `&&` or `||`; use `;`).
*   **Testing:** Ensure `npm test; npm run check` stays green and passes all unit tests.
