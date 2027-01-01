# ShelfKeep Public Launch Checklist

Use this single, diffable checklist when exiting **Public Beta** and opening ShelfKeep to search engines.

## 1. Two-Line SEO Flip

- [ ] **`index.html`:** Remove `<meta name="robots" content="noindex,nofollow" />` (and its beta gate comment) — *intentionally held pending owner "Go Public" approval (Issue #1)*.
- [x] **`robots.txt`:** Verify `Allow: /` and `Sitemap: https://good-enough-productions.github.io/shelfkeep-alpha/sitemap.xml` are active (comment clarified on 2027-01-01).
- [x] **JSON-LD & Meta Verification:** Confirmed `WebApplication` (`softwareVersion: "1.7.0"`) and `FAQPage` schema in `index.html` match visible page copy and pricing.
- [ ] **Post-Flip:** Submit `sitemap.xml` in Google Search Console and verify `og-preview.png` renders in social link previews.

## 2. Pricing Anchor & Conversion Copy

- [x] **Free Browser Tier (`$0`):** Strict local-only processing (`connect-src 'none'`), up to 250 images (2 GB batch) or 80 video samples, single offline `.html` flipbook export.
- [x] **Standard Album Tier (`$9.99 / album`):** Covers up to **150 photos**, with **+$2.50 per 25 additional photos**.
- [x] **Optional Add-Ons:** True Physical Twin matching, GPU Photo Restoration (Identity-Lock & Rollback Guard), and Layer D LLM Annotations (`album_notes.md` with Obsidian YAML frontmatter).
- [x] **Differentiation Anchors:** Emphasize flexible privacy modes (offline browser -> local Studio -> opt-in cloud), zero vendor lock-in, and portable `.html` + `.md` exports.

## 3. Mobile & Quality Gates

- [x] Confirm inquiry modal renders cleanly on `412×915` mobile viewport with zero clipping or horizontal overflow (Playwright verified `412/412`, `modal_overflow=False`).
- [x] Run `npm test` (all unit tests green: 32/32) and `npm run check` (including `image-worker.js`).
- [x] Confirm CSP `connect-src 'none'` remains intact in both `index.html`, all 5 SEO landing pages, and exported offline `.html` albums.

## 4. High-Intent SEO & Worker Performance (Issues #2 & #3)

- [x] **Issue #3 (`image-worker.js`):** Wired into `app.js` `normalizeImage()` with `OffscreenCanvas` off-thread resizing, `#ffffff` transparent-PNG fill, `finally` bitmap cleanup, safe `postMessage` error handling, and automatic main-thread fallback (Playwright E2E verified).
- [x] **Issue #2 (5 SEO Landing Pages):** Shipped 5 static CSP-strict (`connect-src 'none'`) landing pages with `FAQPage` + `HowTo` JSON-LD, added to `sitemap.xml`, cross-linked from `index.html` footer, and verified `412/412` overflow-free in Playwright.
