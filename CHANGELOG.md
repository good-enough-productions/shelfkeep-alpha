# Changelog

All notable changes to **ShelfKeep Public Alpha** are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and uses Semantic Versioning.

> **Shared Context for GitHub Copilot & Contributors:** See [`docs/AUDIT_AND_FEEDBACK_LOG.md`](./docs/AUDIT_AND_FEEDBACK_LOG.md) for the complete 7.6/10 external website audit plus Antigravity's 7 additional engineering findings, [`docs/PROJECT_DOSSIER.md`](./docs/PROJECT_DOSSIER.md) for full product/market context, and [`readme.html`](./readme.html) for the plain-English user guide.

## [1.8.0] - 2027-01-01

Addresses **Issues #23–#27** from the real-world `video_1.mp4` / `last-week-of-2026.html` review.

### Added
- **Rotate 90° Controls (`portable-export.js`, `index.html`, `app.js`, `album-core.js` — Issue #23):** Added per-photo **Rotate 90°** button in the exported offline HTML lightbox and workspace photo dialog, plus a global **Rotate 90°** button in the exported album header. Rotation (`0 | 90 | 180 | 270`) persists in exported JSON (`item.rotation`, `album.globalRotation`) and `localStorage`.
- **Neutral/Granite Tabletop Cover Guard (`photo-cropper.js`, `app.js` — Issue #24):** Added neutral-gray detection in `sampleCoverTheme()` plus `sampleCoverThemeFromBox()` so mottled gray countertops never wash out `coverTheme.coverHex` to `#918e8b`; when `autoCrop` detects artwork, ShelfKeep samples vibrant colors from inside the cropped sheet.
- **Skin-Tone Hand/Finger Filter (`photo-cropper.js`, `album-core.js`, `app.js` — Issue #25):** Added `estimateSkinToneRatio()` (edge-weighted YCbCr heuristic) and updated `selectPausePlateaus()` to penalize frames with reaching hands/fingers alongside sharpness.
- **BYO-AI Caption Prompt & JSON Import (`album-core.js`, `index.html`, `app.js` — Issue #26):** Added `buildAiCaptionPrompt()`, `applyAiCaptions()`, **Copy AI prompt**, and **Import captions** modal (keeping `connect-src 'none'` zero-upload privacy intact).

## [1.7.2] - 2027-01-01

Completes the **Issue #1 SEO Launch Flip** (`noindex,nofollow` removed from `index.html`) and advances **Issues #4, #5, #6, and #7** with tested helpers, an isolated Cloudflare/Stripe storefront scaffold, and GTM/trust kits (drafted via Gemini API where available and reviewed line-by-line).

### Added
- **Pause-Plateau & WebCodecs Helpers (`album-core.js`, `tests/album-core.test.js` — Issue #4):** Added `canUseWebCodecsSampler()`, `estimateFrameSharpness()`, and `selectPausePlateaus()` with unit tests (`33/33` passing).
- **Isolated Storefront Worker Scaffold (`storefront/` — Issue #5):** Added `wrangler.toml`, `worker.js` (strict origin CORS, Stripe Checkout tiers + referral discount validation, explicit `501` R2 upload-intent guard, zero hardcoded secrets), and `README.md` with 14-day R2 lifecycle deletion setup. Keeps the free browser app strictly `connect-src 'none'`.
- **Restoration Case Study Guide (`docs/CASE_STUDY_SUBMISSION_GUIDE.md` — Issue #6):** Copy-pasteable written photo permission template, 3-tab archetype spec, local asset rules, and JSON schema.
- **B2B Organizer Pilot Kit (`docs/B2B_ORGANIZER_PILOT_KIT.md` — Issue #7):** White-label tier hypothesis (`$49/mo` or `$399/yr`), outreach email/DM pack for *The Photo Managers*, and 8 Pinterest pin variations.

### Changed
- **Public SEO Flip (`index.html`, `docs/LAUNCH_CHECKLIST.md` — Issue #1):** Removed `<meta name="robots" content="noindex,nofollow" />` so search engines can now index `index.html` and the 5 new landing pages.

## [1.7.1] - 2027-01-01

Closes **Issue #2** and **Issue #3** ahead of the Public Launch SEO flip (**Issue #1**), drafted via Gemini API (`gemini-3-flash-preview`), reviewed, and verified in headless Playwright (`412×915`).

### Added
- **Off-Thread Image Worker Wiring (`app.js`, `image-worker.js`, `package.json` — Issue #3):** Lazily spawns same-origin `image-worker.js` (`OffscreenCanvas` + `createImageBitmap`) inside `normalizeImage()` with zero-copy transfer, `#ffffff` fill for transparent PNGs, `finally` bitmap cleanup, safe `postMessage` failure cleanup, and automatic main-thread canvas fallback. Added `image-worker.js` to `npm run check`.
- **5 High-Intent SEO Landing Pages (`sitemap.xml`, `index.html` — Issue #2):** Shipped `private-photo-album-maker.html`, `kids-artwork-archiving.html`, `recipe-card-digitization.html`, `magnetic-album-video-scanning.html`, and `offline-html-album-for-photo-organizers.html` with strict `connect-src 'none'` CSP, valid `FAQPage` + `HowTo` JSON-LD, OpenGraph/canonical tags, `title` hovertext, `sitemap.xml` entries, and `index.html` footer cross-links.

### Fixed
- **Mobile Footer Wrapping (`styles.css` & 2 landing pages):** Added `flex-wrap: wrap` to `.footer-links` (fixed `415/412` mobile overflow on `index.html`) and overridden `.site-footer` grid wrapper display on `magnetic-album-video-scanning.html` and `offline-html-album-for-photo-organizers.html` (`412/412`, 0 console errors, 0 404s across all 6 pages).
- **SEO Launch Checklist & `robots.txt` Comment (`docs/LAUNCH_CHECKLIST.md`, `robots.txt` — Issue #1 prep):** Corrected the misleading `robots.txt` comment and updated checklist verification statuses while keeping `noindex,nofollow` gated until explicit owner go-live approval.

## [1.7.0] - 2026-12-31

Major precision upgrade to ShelfKeep's zero-dependency pure-JS auto-cropper and video intake pipeline, benchmarked across **all 6 real-world `PXL_*.TS.mp4` videos** (2 fridge-art tabletop pans + 4 vintage photo albums) and verified in real Chrome with Gemini API visual QA (`9.5/10`, `SHIP_V170`).

### Added
- **Chroma + Luma Tabletop Paper Model (`estimateTabletopColor()`, `isLikelyTabletopFrame()`):** Learns warm wood/tabletop color from warm border pixels (ignoring shadowed white drawings and black side-cabinets), catches shadowed neutral white sheets on oak tables, and never flags neutral black marker ink inside drawings as tabletop.
- **Border-Seeded Enclosed-Hole Fill & Wood-Valley Splitter (`detectLooseSheets()`):** Replaces outward `morphClose()` with a 4-connected exterior BFS through non-paper pixels so enclosed crayon/marker outlines stay solid inside one whole sheet while narrow 2px oak wood gaps never bridge adjacent drawings. Splits touching loose sheets strictly on clear tabletop valleys (`>= 56%`).
- **Binder-Spine Suppressor & Bright-Page Probe (`findBinderSpine()`, `suppressBinderSpine()`):** Detects continuous low-sat/dark binder spines bounded on both sides by bright cream album pages (`peakFrac >= 0.80`), detaching metallic D-rings from prints and preventing Strategy L from hijacking vintage photo-album spreads in `Auto-detect` mode.
- **Yellowed-Adhesive Guard & Tight Corner-Print Recovery (`photo-cropper.js`):** Ignores bright aged-yellow magnetic-page borders (`luma` high, moderate `sat`), recovers tight-zoomed corner prints (`touchesEdges === 2`, `fill >= 0.62`, detailed), and allows spine-glued clusters (`fill >= 0.44`) only when splitting yields `>= 2` valid prints.
- **4 New Unit Tests (`tests/photo-cropper.test.js`):** Covers shadowed white drawings across a 2px oak gap, dense black-line coloring sheets, binder-spine album spreads with blank margins, and yellowed-edge + tight corner-print recovery (`31/31` unit tests passing).

### Changed
- **Video-Level `effectiveContentType` & Frame 0 Preservation (`app.js`):** Locks `Auto-detect` to `"album"` when `coverTheme.isLikelyCover === true`, keeps Frame 0 (`candidates[0]`) when the video opens directly on drawings/pages instead of a closed cover, and defers raw tabletop fallback frames so uncropped wood frames are only used when zero cropped drawings are detected.
- **Real 6-Video Benchmark Wins:** Fridge art #1 (`8` w/ 2 raw wood frames → `21` clean crops, `0` missed frames), Fridge art #2 (`4–5` → `11` clean crops, `0` missed frames), Rose photo album (`~16` → `32`), Portrait photo album (`~20` → `31`), Navy photo album (`~17` → `23`), Local photo album (`34` auto / `39` album). Real-Chrome E2E exported `9` cropped drawings (`756 KB`) and `7` cropped drawings (`1007 KB`) with `0` raw fallbacks, `0` console errors, and `0` external network requests.

## [1.6.0] - 2026-12-31

Adds **Fridge Art & Loose Keepsakes** support, fixing the inverted contrast polarity discovered when testing a tabletop pan video of kids' drawings on wood grain, plus cross-frame crop deduplication, smart cover fallback, and 3 UI fixes.

### Added
- **Bright-Paper-on-Tabletop Sheet Detector (`photo-cropper.js`):** Added `isTabletopSheetScene()`, `morphClose()`, and `detectLooseSheets()` so white/ivory drawings and recipe cards on warm/dark wood tables are segmented as whole sheets (closing dark marker/crayon outlines first so drawings like a black-outlined bell never split in half!), while automatically ignoring partial edge-clipped sheets during tabletop pans when intact interior sheets exist.
- **"What's in this video?" Capture Selector (`#video-content-type`):** Choose **Auto-detect (album pages or loose fridge art)**, **Photo album pages**, or **Fridge art, kids' drawings & recipe cards on a table**, paired with a concise pause-over-each-piece filming tip.
- **Cross-Frame Crop Deduplication (`app.js`):** Compares lightweight 24×16 grayscale signatures across auto-cropped items using `meanFrameDifference()` (`< 0.085`) so panning across the same drawing twice never duplicates it.
- **Smart `Matched hardcover` Guard (`sampleCoverTheme().isLikelyCover`):** Only auto-selects `Matched hardcover` when the opening frame looks like an actual solid/textured book cover (low luminance variance + rich color or dark leather); otherwise defaults cleanly to your chosen **Classic cover** (`Garden cloth` / `Heritage leather` / `Midnight linen`) instead of a washed-out grey cover.

### Fixed
- **Unreadable `Check blur` Pill (`styles.css`):** Fixed `.curation-meta span` overriding `.blur-pill`'s dark ink (`color: #2b1e04`).
- **Uncropped Curation Thumbnails (`styles.css`):** Switched `.curation-card img` to `object-fit: contain` so kids' names in drawing corners (e.g., `"Maezie"`) are never sliced off.
- **Confusing Index `Page N` Labels (`app.js`):** Auto-cropped video items now label `pageLabel` as `Captured at Ts`, and mounted-mode index cards prefer `sourceName` / timestamp over raw video frame indices.

## [1.5.0] - 2026-12-31

Upgrades **ShelfKeep Public Beta** with smart color-matched hardcovers, inline album renaming, in-viewer **Crop / Split**, **Retake / Replace**, **Delete photo**, smarter overlapping-photo splitting in `photo-cropper.js`, and quick visual polish wins from the browser UX review.

### Added
- **Smart Cover Color Matching & Cover Styles (`sampleCoverTheme()`, `#workspace-cover-style`):** Samples the center `36%×36%` of the real album cover frame (ignoring wood tabletops and flash glare), matches its color and material (`leather`, `cloth`, or `linen`), and renders an embossed gold-foil hardcover instead of pasting a raw tabletop photo onto the cover. Switch anytime between **Matched hardcover**, **Classic cover**, and **Photo inset cover** (both in-app and in exported offline HTML).
- **Friendly Camera-Filename Cleanup & Inline Title Editing:** Added `isCameraFilename()` and `friendlyAlbumTitle()` so raw phone video names like `PXL_20261231_042705194.TS.mp4` default to `"Family Keepsake Album"`, plus an inline **✎ Rename** editor (`#edit-album-title`) that immediately updates the heading, cover, IndexedDB, and exported HTML title/filename.
- **In-Viewer Crop / Split, Retake / Replace & Delete (`#photo-dialog`):** Added interactive pointer-drag **Crop / Split** directly inside the photo viewer (**Add as new photo** stays open so you can slice 2–3 overlapping prints in seconds, or **Replace this photo**), **Retake / Replace** image swap preserving title/story, and **Delete photo** wired to the multi-step Undo stack. Raw-page fallbacks show a `"Split / crop"` pill in curation and an inline tip in the viewer.
- **Overlapping-Photo Splitter & Tabletop Margin Masking (`photo-cropper.js` v2):** Added `detectPageBounds()` (keeps dark wood borders from fusing with edge prints), `hasPhotoDetail()` (rejects blank yellowed cream strips), `isolatedBrightCard` detection, and recursive `splitMergedCluster()` (waist/notch + strong full-width edge seam detection) to split 2–3 touching/overlapping prints. Verified on the real local `260s` test video (`22 → 38` clean crops across 12 sampled pages) and `25/25` unit tests.

### Fixed
- **Browser UX Review Polish Wins:** Added right clearance on `.inquiry-dialog h2` (fixes mobile `×` overlap), cleaned hero em-dash spacing and generic `"reply directly to your invite email"` copy, aligned all 4 service-card price footers with flex column layout, balanced 6-item curation/index grids (`minmax(280px, 1fr)`), and styled `#cover-file` (`::file-selector-button`).

## [1.4.0] - 2026-12-31

Makes both photo uploads and album flip-through videos feel like a **real, tactile template photo album** instead of raw pictures taken of an album, fixing the layout/cropping gaps caught in live browser review.

### Added
- **Zero-Dependency Print Auto-Cropper (`photo-cropper.js`):** Pure ES module (`isBlankAlbumPage`, `detectPrintBoxes`, `cropNormalizedBox`) that detects individual printed photos on cream magnetic album pages (with dark-tabletop fallback), skips blank cream pages, removes thin binder lines, and mounts each cropped print individually into your chosen template album (`#video-autocrop`, on by default for Close-enough replica).
- **Live Layout Switcher (`#workspace-layout`):** Switch any open album between **Template album** (mounted prints with photo corners on archival cotton pages) and **Full-page view** (facing 2-page scanned spreads) without rebuilding.
- **2-Page Facing True-Twin Spreads (`scan-spread`):** In `Full-page view` / True-twin mode, **Double page** now pairs 2 facing pages across an open ring-bound book spread (`Pages 1–2`, `Pages 3–4`), while **Single page** shows 1 page framed in archival paper.
- **Tactile Book Textures, Photo Corners & Page-Turn Motion:** Added template-specific bookcloth (`Garden cloth`), stitched saddle leather (`Heritage leather`), and navy linen (`Midnight linen`) textures, brass/gold/pewter binder rings, stacked paper page edges, subtle hole-punched binder margins, vintage archival photo-mounting corners, centered `data-count="1"` / `data-count="2"` page layouts, and smooth 3D page-turn animations (respecting `prefers-reduced-motion`).
- **Unit Tests (`tests/photo-cropper.test.js`):** Added tests for blank-page detection, 4-print cream-page extraction & reading order, dark-tabletop fallback, box clamping, and `scan-spread` double-page spreads (`19/19` tests passing).

### Fixed
- **Video Uploads Bypassed Template Book:** Fixed `buildAlbum()` forcing raw `page-scan` layout for all video uploads even when **Close-enough replica** was selected. Videos now auto-crop and mount into your template album by default (with a checkbox to keep raw full pages).
- **Photo Cropping & Dark Caption Overlays:** Removed forced `4/3`/`3/4` `object-fit: cover` cropping that sliced recipe card titles and Polaroids; prints now display their full uncropped image inside crisp white archival borders with captions set *below* the photo in warm serif italic ink.
- **Portable Export Parity:** Mirrored `scan-spread`, archival `.print-mat` framing, vintage photo corners, stacked paper edges, and page-turn animation inside exported offline `.html` albums.
- **Photo Modal Spacing:** Increased top padding inside `.dialog-panel` so the close button never crowds **Next →**.

## [1.3.0] - 2026-12-30

Upgrades ShelfKeep to **Public Beta v1.3.0**, addressing the **v1.2.0 external audit** ([Google Doc](https://docs.google.com/document/d/1pqF3KEcYpP1N1WYxLOZHAyrATJa9NU4o77ySp6fDvYc/edit)) plus Antigravity's beta-readiness engineering, accessibility, and export audit.

### Added
- **Live Export Size & Compact Sharing Preset (`album-core.js`, `app.js`, `index.html`):** Added `EXPORT_PRESETS`, `estimateExportBytes()`, `#export-preset` (`Full quality` vs. `Smaller for sharing` at 1200px / 0.78 JPEG), live `(~X.X MB)` estimate on `#download-album`, and `#export-size-note` warning above 15 MB.
- **One-Click Share Note (`buildShareWarningText()`, `#copy-share-note`):** Copies a plain-English 2-sentence sharing note (with album title, file size, browser instructions, and privacy reminder) to paste when sending the offline HTML file.
- **Multi-Step Undo & Frame Reordering (`app.js`, `index.html`, `styles.css`):** Replaced single-item undo with a full `removedStack` (`Undo last removal (N)`) and added `←` / `→` reorder buttons in `#frame-curation`.
- **Inline Photo Batch, HEIC & `.MOV` Codec Preflight:** Added `countHeicFiles()`, `detectVideoCodecHint()`, and `#photo-preflight` so iPhone HEIC photos, QuickTime `.MOV`/`.M4V` clips, and large >40-photo / >150 MB batches show actionable guidance inline instead of generic errors.
- **3-Step Paid Handoff Clarity & `FAQPage` JSON-LD:** Added `<ol class="handoff-steps">` inside `#inquiry-dialog`, auto-prefill of `#inquiry-count` from the open album, enriched `WebApplication` JSON-LD (`softwareVersion: "1.3.0"`), and added `FAQPage` JSON-LD plus `Sitemap:` inside `robots.txt` (keeping `noindex,nofollow` gated until public launch Issue #1).
- **Touch Swipe Navigation:** Added horizontal swipe page-turning in both the main viewer and exported offline HTML albums.
- **Strict Zero-Network CSP in Exported HTML:** Exported portable `.html` files now ship with `default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'`.

### Fixed
- **Empty Modal `<img>` Bug (App & Export):** Removed static `<img id="dialog-photo" alt="" />` and `<img id="lb-img" alt="" />`; lightbox `<img>` elements are now mounted only while open with non-empty `alt` text and removed on dialog `close`.
- **Unsaved Edit Loss & Dialog Shortcuts:** Added `syncDirtyPhotoEdits()` before Previous/Next photo navigation, `Ctrl+Enter`/`Cmd+Enter` save shortcut in `#dialog-caption`, backdrop click-to-close on exported lightbox, `ArrowLeft`/`ArrowRight` guard when `#inquiry-dialog` is open, and clickable `scan`/`photo` views in exported HTML.
- **Search, Curation & Sample Persistence Honesty:** Editing or reordering items updates active search results and curation cards; IndexedDB now persists `needsReview` and `videoStats`; sample-mode note edits show an honest preview-only toast.
- **Hero & Tier Clarity:** Tightened `.hero-lede` and reduced `.hero-actions` to 2 focused buttons (`Build an album` + `Try a sample album`), clarifying `$0 Free` vs. `$0 preview` (with optional human-assisted services quoted separately).
- **Expanded Unit Tests:** Added coverage for `estimateExportBytes`, `buildShareWarningText`, `detectVideoCodecHint`, `countHeicFiles`, `.mov` `formatVideoPreflight`, and exported HTML CSP/modal/a11y/swipe hardening.

## [1.2.0] - 2026-12-30

Addresses the **7.1 / 10 live browser audit** ([Google Doc](https://docs.google.com/document/d/11vVzYvqcOvnhWuGPIpVzT6DGtiZmMAhihxdIFzFsegU/edit)) plus self-feedback hardening verified on Desktop, Mobile, Exported HTML, and a real local `.mp4` flip-through video.

### Added
- **Video Pre-Flight & Google Photos / iCloud Guidance (`album-core.js`, `app.js`, `index.html`):** Added `formatVideoPreflight()` to probe video duration locally on selection and display exact sample count, spacing (e.g., `2:55` → `40` frames, `~1 every 4.4s`), and mobile duration/size warnings (`>4 min` / `>300 MB`), plus an inline reminder that cloud videos must be downloaded locally first.
- **Post-Sampling Frame Curation UI (`#frame-curation`):** Auto-opens for video albums (collapsible for photo/sample albums). Displays thumbnails, timestamps, lightweight blur/motion `"Check blur"` flags, **Set cover**, **Remove**, and 1-click **Undo last removal**—with smart mid-flip retry (`+0.55s`) during video sampling.
- **Live Workspace Theme Switcher (`#workspace-template`):** Switch between `Garden cloth`, `Heritage leather`, and `Midnight linen` live inside the open album viewer.
- **Visual Tier Comparison Thumbnails:** Pure-CSS mini page previews inside `.tier-picker` clearly contrast the 4-photo mounted cream replica vs. full-bleed exact scanned true-twin page.
- **Privacy-First Viral Colophon & End-of-Album Note (`portable-export.js`):** Zero-tracking-pixel colophon link back to ShelfKeep plus subtle end-of-album prompt inside downloaded offline HTML albums.
- **Paid Inquiry Trust & Zero-Party Attribution (`#inquiry-dialog`):** Removed the public GitHub Issue link from paid inquiries so families never post private details publicly; added a **How paid service privacy works** callout (private 1-on-1 transfer, 14-day deletion policy), optional **"How did you hear about ShelfKeep?"** attribution select, and a collapsible **About Good Enough Productions** studio bio.
- **Unit Tests:** Added tests for `mapPositionAcrossModes`, `formatVideoPreflight`, portable-export colophon, `.is-fullscreen` fallback, mode-switch preservation, and end-of-album hint (now `12/12` passing).

### Fixed
- **Auto-Scroll After Build / Sample Load:** Added double-`requestAnimationFrame` `scrollToWorkspace()` focusing `#album-heading` so visitors never stay stranded on the intake form.
- **Mode-Switch Reading Position Preservation:** Added `mapPositionAcrossModes()` in both `app.js` and `portable-export.js` so toggling between **Double page**, **Single page**, and **Photo by photo** keeps your place instead of jumping back to Cover.
- **Sample Mode Respects Builder Selections:** Clicking **Try with 6 sample keepsakes** or **Try a sample album** now honors the selected tier (`replica` vs `twin`) and template (`garden`, `heritage`, `midnight`) while still never overwriting or clearing a real saved IndexedDB album.
- **Sticky Toolbar Clearance:** Added `scroll-margin-top: 76px`, tightened workspace spacing, and removed toolbar overlap against the open album book.
- **Bulletproof Fullscreen Fallback & Modal Focus Return:** `toggleFullscreen()` falls back cleanly to CSS `.is-fullscreen` whenever native `requestFullscreen()` is unavailable or blocked (both in-app and in portable HTML exports); closing `#photo-dialog` or `#inquiry-dialog` restores keyboard focus to the trigger button.
- **Missing Hovertext:** Added `title` attributes on `#template-select` and `#inquiry-service`.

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
