# ShelfKeep — Full Project Dossier (Strategic, Technical & Research Brief)

**Updated:** 2026-12-31 | **Current Public Release:** ShelfKeep Public Beta v1.5.0 | **Studio:** Good Enough Productions

---

## 1. Executive Vision & Core Competitive Wedge

ShelfKeep helps families turn **physical keepsakes that aren't already digital**—old photo albums, loose prints, kids' artwork, handwritten recipe cards, and scrapbooks—into interactive digital albums they can actually flip through.

**Core Competitive Wedge:**
- **Browser-enforced privacy (`connect-src 'none'`):** Unlike cloud scanning apps, ShelfKeep's public alpha processes files 100% locally in the visitor's browser tab. No account, no analytics, no upload.
- **Portable offline HTML artifact:** Users download a single self-contained `.html` album (with embedded photos, search, notes, and flipbook views) that works forever in any browser with zero vendor lock-in or subscription ransom.
- **Tiered craftsmanship ("Digitize first. Add services only when they help."):** Free instant local preview builds trust and separates the easy capture step from higher-value paid human review and GPU restoration.

---

## 2. Three-Layer Product Architecture

### Layer A — ShelfKeep Public Beta v1.3.0 (Live Free Wedge)
- **Live URL:** https://good-enough-productions.github.io/shelfkeep-alpha/
- **Repository:** https://github.com/good-enough-productions/shelfkeep-alpha
- **Stack:** Zero-dependency static HTML, CSS, and ES Modules hosted on GitHub Pages (`$0/mo`). Strict Content Security Policy (`connect-src 'none'; form-action 'none'; object-src 'none'`).
- **Shipped Capabilities:**
  - Loose photo, folder (natural sort), and MP4/WebM/MOV flip-through video capture with HEIC, `.MOV` codec, and large-batch pre-flight warnings.
  - 1-click **6-keepsake synthetic sample mode** (`sample-album.js`, zero upload, respects selected tier/template, never overwrites saved albums).
  - Free **Close-enough replica** (3 themes: Garden cloth, Heritage leather, Midnight linen) and **True-twin exact-page preview** (`$0 preview`).
  - Interactive Double-page, Single-page, Photo-by-photo (preserving position across modes), touch swipe, Fullscreen CSS fallback, IndexedDB resume (with `needsReview` & `videoStats`), live search, photo story modal (auto-saves dirty edits on Prev/Next, `Ctrl+Enter` save, lazy `<img>` mounting), frame reordering, multi-step Undo, live MB export estimate, **Full quality** vs. **Smaller for sharing** export presets, 1-click **Copy share note**, and strict zero-network CSP inside exported HTML files.
  - Synthetic before/after restoration comparison slider (`assets/restoration-before.jpg` / `assets/restoration-after.jpg`).
  - Private 3-step inquiry modal (auto-prefills photo/page count, quote → craft/QA → 14-day deletion policy, Copy / `mailto:` draft, zero public GitHub posting).
  - WCAG AA contrast (`#655e53` muted, `#7c5b24` gold-dark), `>=44px` mobile tap targets, keyboard dropzones, canvas buffer cleanup, event-loop yields, low-memory dimension caps.
  - Pre-launch SEO foundations ready (`canonical`, OpenGraph `og-preview.png`, Twitter Card, `WebApplication` + `FAQPage` JSON-LD, `sitemap.xml`, `Sitemap:` in `robots.txt`), with pre-launch `noindex,nofollow` and `Disallow: /` intentionally active until public launch (Issue #1).
- **Hard Alpha Limits:** 100 images, 40 video sample candidates, 1 GB image batch, 1.5 GB video file, 1 remembered local album.

### Layer B — ShelfKeep Studio v2.3.0 (Local Prototype)
- **Location:** `photo-restoration/shelfkeep/` (Python server on `http://127.0.0.1:8787` + OpenCV + optional Gemini Vision / Image Gen).
- **Proven Capabilities:**
  - Photorealistic virtual bookshelf (leather, linen, cloth covers).
  - Real OpenCV video pause detector + homography median de-glare + multi-photo/art-sheet cropper + upfront traffic-light sharpness & glare scoring.
  - Interactive **Digital Clone** with real cover, exact page layout, handwriting, and clickable photo hotspots.
  - **Maezie's Weekly Art Hub:** kids' art capture ritual, clutter-saved tracker, Gemini medium tagging, "Ask Maezie" prompts, and real voice-note recording attached to drawings.
  - Dynamic collection types & pricing builder, free raw ZIP export + Obsidian `album_notes.md`, 1-click staging into Colab v3.0 restoration, and `$0` BYO-AI restoration prompt/upload workflow.

### Layer C — Vintage Photo Restoration Studio v3.0 (Colab T4 GPU Pipeline)
- **Location:** `photo-restoration/` (`restore.ps1`, drag-and-drop `Restore_Photos.bat`, `vintage_photo_restoration_v3.ipynb`, `gemma4_qa.py`).
- **Proven Capabilities:**
  - Idempotent `job_config.json` state machine (skips already-approved photos on reruns).
  - Auto-trim dark, charcoal, yellowed, and rounded-corner borders.
  - C1-continuous highlight-safe tone shoulder (`HIGHLIGHT_CAP = 0.92`, `0.000%` top-end clipping).
  - VLM `glare_boxes_pct` + 25px feathered LaMa inpainting for glossy flash glare, scratches, fold creases, and dust.
  - CodeFormer + Real-ESRGAN 2x upscaling.
  - **Mandatory Identity-Lock & Rollback Guard** comparing `[Original | Previous | Candidate]` via fast Gemini (`gemini-3.1-flash-lite`) or 100% local private Ollama (`gemma4`).
  - Guaranteed `colab stop` shutdown and automatic mirroring to Google Drive Active Builds.

---

## 3. Audit Baseline (v1.0.0 → v1.1.0)

- External static audit scored ShelfKeep Alpha **7.6 / 10** (First Impression 9, Navigation/IA 7, Visual/Responsive 8, Trust 8, SEO 4 [alpha blocked], Perf/A11y 8).
- Antigravity added 7 internal engineering findings (light-section eyebrow contrast, dynamic hovertext, canvas memory/INP yields, `portable-export.js` duplicate label bug, keyboard dropzones, missing `readme.html`/`CHANGELOG.md`, version bump).
- v1.1.0 ships all code, UX, accessibility, trust, and pre-launch SEO fixes while keeping `noindex`/`robots.txt` gated until public launch.

---

## 4. Business Model & Pricing Hypotheses *(To Research / Validate)*

| Tier | Current Hypothesis | Notes / Delivery Model |
| :--- | :--- | :--- |
| **Free Browser Alpha** | `$0` (instant, local) | Privacy trust wedge, sample mode, portable HTML export. `$0/mo` GitHub Pages hosting. |
| **True Physical Twin** | Est. `$49–$149 / album` (~3–5 business days) | Real cover, page texture, handwriting, crop placement, human QA. |
| **Photo Restoration Add-On** | Est. `$5–$12 / photo` (bundle discounts) | Border cleanup, glare repair, color recovery, CodeFormer/Real-ESRGAN, identity-lock QA. |
| **Stories, OCR & AI Notes** | Optional add-on (TBD) | Opt-in captions, voice memos, searchable family Q&A, print-ready PDF books, grandparent links. |

Future hosted infrastructure options (if demand justifies moving past `$0/mo`): Cloudflare Pages + R2, Stripe checkout, serverless GPU workers (Modal / RunPod) for restoration bursts.

---

## 5. Open Research Tracks for Gemini Notebook (NotebookLM)

1. **Technical Improvements:** How to push browser-local quality further (OpenCV.js/WASM auto-crop & perspective dewarp, ONNX Runtime Web/WebGPU glare detection, Web Workers + `OffscreenCanvas` for 100-photo mobile stability, iPhone HEIC/HEVC decoding, AVIF/WebP export shrinking, zero-knowledge E2E encrypted family share links).
2. **Market Research & Competitor Analysis:** Deep teardown of Photomyne, Google PhotoScan, Legacybox, Capture, Heirloom, Mylio, Forever.com, Artkive, Chatbooks, and FlipHTML5 — pricing, user complaints, subscription fatigue, privacy risks, and ShelfKeep's wedge.
3. **New Market Ideas & Monetization:** Evaluate adjacent high-willingness-to-pay niches — kids' weekly artwork archiving, handwritten heirloom recipe books, estate/bereavement preservation, senior living/memory care, genealogy societies, B2B professional photo managers (APPO), vintage scrapbooks & military memorabilia.
4. **Marketing, Distribution & SEO Playbook:** High-intent long-tail keyword clusters, programmatic landing pages, schema markup, Reddit/Pinterest/Facebook community playbooks, photo-organizer partnerships, and built-in viral sharing loops inside exported offline HTML albums.
5. **90-Day Prioritized Action Plan:** Rank Top-15 initiatives across Impact × Effort × Revenue Potential to take ShelfKeep from Public Alpha v1.1.0 to first paying customers.
