# ShelfKeep Public Beta

ShelfKeep turns local photos or a page-flip video into an interactive digital photo album. This beta is a static GitHub Pages site: files are processed in the visitor's browser and are never sent to a ShelfKeep server.

## Public beta scope

What works in v1.8.0 (see `CHANGELOG.md`):

- **Rotate 90° controls (Issue #23):** Per-photo and global 1-click rotation in the exported offline HTML viewer (persisted in exported JSON & `localStorage`) and workspace photo dialog.
- **Granite/countertop cover-color guard & hand filter (Issues #24–#25):** Neutral-gray countertop detection + cropped-sheet vibrant color sampling (`sampleCoverThemeFromBox`), and edge-weighted skin-tone hand/finger filtering (`estimateSkinToneRatio`) inside `selectPausePlateaus`.
- **BYO-AI Caption Prompt & JSON Import (Issue #26):** **Copy AI prompt** and **Import captions** modal let you optionally enrich titles and handwritten transcriptions via Gemini or local Ollama (`gemma4`) while keeping `connect-src 'none'` zero-upload privacy.

- Precision auto-cropper v3 & 6-video verified intake: chroma + luma tabletop paper detection, border-seeded enclosed-hole fill (keeps shadowed drawings and dense coloring pages whole across 2px oak wood gaps), wood-valley splitting, binder-spine suppression, yellowed-adhesive guard, tight corner-print recovery, video-level album lock, Frame 0 preservation for non-cover openings, and deferred tabletop raw fallbacks (`31/31` unit tests).

- Fridge art & loose keepsake video mode: `photo-cropper.js` auto-detects white/ivory kids' drawings and recipe cards on darker tables (closing marker outlines so drawings stay whole), skips edge-clipped pan frames, deduplicates repeated crops across video pans, and exposes a **What's in this video?** selector (`Auto-detect`, `Photo album pages`, `Fridge art & recipe cards`).
- Color-matched hardcovers (`isLikelyCover` guard), inline renaming & in-viewer editing: samples the center of real book covers (falling back to your Classic cover when no cover is shown), cleans up raw camera filenames (`PXL_...`), lets you **✎ Rename** inline, and adds in-viewer **Crop / Split**, **Retake / Replace**, and **Delete photo** with Undo.
- Video print auto-cropper v2 & tactile template album: `photo-cropper.js` masks tabletop margins, rejects blank cream strips, splits touching/overlapping photo stacks, and mounts cropped prints uncropped into **Garden cloth**, **Heritage leather**, or **Midnight linen** books with vintage photo corners, captions below each print, stacked paper edges, 3D page turns, 2-page facing True-twin spreads, and a live **Template album / Full-page view** toggle.
- Sample mode: try 6 synthetic keepsakes with zero upload, respecting your selected tier and template without ever overwriting or clearing a saved album.
- Photo/video pre-flight & frame curation: flags iPhone HEIC files, QuickTime `.MOV`/`.M4V` codecs, large batches, duration/sample spacing, and blurry shots; supports **←/→ reorder**, **Set cover**, **Remove**, and multi-step **Undo last removal**.
- Export size transparency & sharing preset: live `(~X.X MB)` estimate on the download button, **Full quality** vs. **Smaller for sharing** (1200px / 0.78 JPEG), large-export note, strict zero-network CSP inside exported HTML files, and 1-click **Copy share note**.
- Reading-position preservation across **Double page**, **Single page**, and **Photo by photo** (both in-app and in exported offline HTML albums), touch swipe navigation, live theme switcher, auto-scroll, and CSS fullscreen fallback.
- Before/after restoration slider using a 100% synthetic demo image pair.
- Private 3-step inquiry dialog (auto-prefills photo/page count, shows quote → craft/QA → 14-day deletion, copies message or opens email draft with no public GitHub posting).
- WCAG AA text contrast, 44px mobile tap targets, lazy lightbox `<img>` mounting (no empty image slots), `WebApplication` + `FAQPage` JSON-LD, and privacy-first colophon in exported offline HTML albums.
- Plain-English guide at `readme.html`.
- Roadmap backlog tracked as GitHub Issues (`#1`–`#7`) on `good-enough-productions/shelfkeep-alpha`.
- Audit and research docs: `docs/AUDIT_AND_FEEDBACK_LOG.md`, `docs/PROJECT_DOSSIER.md`, and `docs/GNB_RESEARCH_SYNTHESIS.md`.

- Select loose photos, a browser-readable image folder, or an MP4/WebM/MOV album video.
- Normalize photos locally, sort folders naturally, and sample distinct/stable video frames.
- Build a free close-enough replica in your chosen (or surprise) album template.
- Preview the paid true-twin model by keeping exact page images in upload order.
- Use cover, double-page, single-page, and photo-by-photo views.
- Add and persist photo titles and notes with IndexedDB on the same device.
- Search filenames, titles, and notes.
- Export a standalone HTML album with images embedded.
- Use the album with no analytics, sign-in, API key, payment form, or third-party assets.

The free version supports up to **250 images** (2 GB batch), **80 video sample candidates** (3 GB video), and one remembered album. The site blocks files it cannot decode rather than reporting a false success.

## Suggested use cases

ShelfKeep works best for at least 3 everyday keepsake workflows (plus postcards, ticket stubs, journals, or any flat keepsake):

1. **Photo albums** — Vintage prints, magnetic-page albums, or flip-through videos.
2. **Kid art** — Fridge drawings, school projects, and coloring pages.
3. **Recipe cards** — Handwritten index cards, family cookbooks, and clipped notes.

## What was carried forward from the local prototype

The local ShelfKeep Studio v2.3.0 proved the useful product direction:

- A realistic bookshelf and interactive physical-album metaphor.
- Video-to-page extraction and quality-aware retake guidance.
- Digital Clone, Mounted Book, Single Page, Photo-by-Photo, fullscreen, page jump, lightbox, notes, and portable HTML export.
- OpenCV de-glare, real crop extraction, Gemini-assisted cover matching and captions, voice notes, and BYO-AI restoration in the Python version.
- A separate v3 photo-restoration pipeline for border cleanup, color recovery, glare repair, CodeFormer/Real-ESRGAN enhancement, and identity-lock QA.

The public alpha deliberately carries only browser-safe pieces. The following remain planned paid or opt-in services:

- Human-assisted true twin matching for the physical cover, paper, handwriting, and exact page composition.
- Server/OpenCV extraction and median de-glare for difficult videos.
- Photo restoration with quality review and rollback.
- LLM captions, story questions, and OCR.
- Authentication, private family share links, checkout, and durable cloud storage.

## Privacy model

`index.html` does not load analytics or external scripts. Image and video object URLs stay in memory. If "Keep this album in this browser" is selected, image blobs and notes are stored in IndexedDB on that device. "Start over" deletes that saved copy.

A downloaded portable album contains the selected photos as data URLs. Treat the downloaded HTML like the original photo files.

## Local development

No install is required:

```powershell
Set-Location C:\path\to\shelfkeep-alpha
py -m http.server 8810
Start-Process http://127.0.0.1:8810
```

Run the zero-dependency tests:

```powershell
npm test
npm run check
```

## GitHub Pages deployment

The files at this folder's root are the publishable site. The deployment repo uses `main` at `/`, the same legacy Pages pattern used by the Florida album proof of concept.

The public site intentionally includes `robots.txt` with `Disallow: /` while the alpha is invite/test only.

## Public Launch SEO Flip Checklist

1. In `index.html`, delete the `<meta name="robots" content="noindex,nofollow" />` tag and its comment.
2. In `robots.txt`, replace `Disallow: /` with `Allow: /` (keep the sitemap line), then redeploy.

