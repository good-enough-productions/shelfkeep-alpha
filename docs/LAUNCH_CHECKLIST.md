# ShelfKeep Public Launch Checklist

Use this single, diffable checklist when exiting **Public Beta** and opening ShelfKeep to search engines.

## 1. Two-Line SEO Flip

- [ ] **`index.html`:** Remove `<meta name="robots" content="noindex,nofollow" />` (and its beta gate comment).
- [ ] **`robots.txt`:** Verify `Allow: /` and `Sitemap: https://good-enough-productions.github.io/shelfkeep-alpha/sitemap.xml` are active.
- [ ] **JSON-LD & Meta Verification:** Confirm `WebApplication` and `FAQPage` schema in `index.html` match visible page copy and pricing.
- [ ] **Post-Flip:** Submit `sitemap.xml` in Google Search Console and verify `og-preview.png` renders in social link previews.

## 2. Pricing Anchor & Conversion Copy

- [ ] **Free Browser Tier (`$0`):** Strict local-only processing (`connect-src 'none'`), up to 250 images (2 GB batch) or 80 video samples, single offline `.html` flipbook export.
- [ ] **Standard Album Tier (`$9.99 / album`):** Covers up to **150 photos**, with **+$2.50 per 25 additional photos**.
- [ ] **Optional Add-Ons:** True Physical Twin matching, GPU Photo Restoration (Identity-Lock & Rollback Guard), and Layer D LLM Annotations (`album_notes.md` with Obsidian YAML frontmatter).
- [ ] **Differentiation Anchors:** Emphasize flexible privacy modes (offline browser -> local Studio -> opt-in cloud), zero vendor lock-in, and portable `.html` + `.md` exports.

## 3. Mobile & Quality Gates

- [ ] Confirm inquiry modal renders cleanly on `412×915` mobile viewport with zero clipping or horizontal overflow.
- [ ] Run `npm test` (all unit tests green).
- [ ] Confirm CSP `connect-src 'none'` remains intact in both `index.html` and exported offline `.html` albums.
