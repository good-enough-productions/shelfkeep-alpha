# Grandparent Read-Only Share Links & Print-Ready PDF Export — Spec

**Status:** Lightweight Product/Security Spec (Issue #20)

## 1. Grandparent Read-Only Share Links

**Goal:** Let families share a completed album with grandparents or relatives via a simple, zero-login link without exposing private metadata or edit controls.

### Security & UX Invariants
- **High-Entropy Token / Unlisted Bundle:** Static unlisted bundle URL or encrypted blob (`AES-GCM` with key in URL `#fragment` so the host never sees the decryption key).
- **Strictly Read-Only:** Only HTTP `GET` / static asset reads allowed; zero comment/edit/delete mutation endpoints.
- **Zero-PII Payload:** Exported bundle strips billing info, inquiry emails, and internal storage paths.
- **Instant Revocation (Hosted Tier):** When hosted on Cloudflare R2/Pages, owner can delete or rotate the share key at any time.
- **Offline Compatibility:** Every recipient can also save the single `.html` flipbook for permanent offline viewing.

## 2. Print-Ready PDF Export

**Goal:** Produce a clean, heirloom-quality PDF ready for home printing or hardcover photo-book services.

### Technical & Quality Invariants
- **300 DPI Target:** Page layouts target 300 DPI sRGB output with standard `0.125 in` bleed and safe inner text margins.
- **Bounded Memory:** Render one spread at a time (stream/chunk pages rather than holding all decoded bitmaps in RAM simultaneously).
- **Typography & Margins:** Include optional cover title page, era/date subtitles, and clean caption placement below prints without clipping.
- **Ownership Gate:** For hosted exports, verify album ownership before streaming the generated PDF.
