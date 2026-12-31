# ShelfKeep — Gemini Notebook (NotebookLM) Deep Research Synthesis

**Notebook ID:** `3d12e73a-ceee-4d96-bbbd-10dfaed6e0e2`
**Generated:** 2026-12-30 22:45
**Sources:** 8 project docs/URL + autonomous web research across market/competitors, browser CV/tech, adjacent markets, and SEO/growth.

---


## 1. Technical Improvements Roadmap

Continuing conversation 939205bf...
Answer:
### Prioritized Technical Roadmap

ShelfKeep’s three-layer architecture already separates **free browser-local 
capture** (Alpha v1.1.0, `$0/mo` on GitHub Pages with strict `connect-src 
'none'`) [1, 2] from **local Python/OpenCV prototyping** (Studio v2.3.0) [3] 
and **paid GPU restoration** (Restoration v3.0 on Colab T4) [4]. Moving 
Studio’s proven computer-vision features into the browser without breaking 
mobile stability or the `connect-src 'none'` promise requires a phased approach
[1, 5].

---

#### (a) Browser-Local Auto-Crop, Perspective Dewarp & Glare Detection

* **Phase 1 — Classical Auto-Crop & Perspective Dewarp (`OpenCV.js` / WASM):**
  * **Pipeline:** Port Studio v2.3.0’s multi-photo/art-sheet cropper and border
logic into a browser pipeline using `OpenCV.js` [3, 6]: convert to grayscale → 
Gaussian blur → Otsu thresholding → contour detection → four-corner heuristic →
`cv.getPerspectiveTransform` and `cv.warpPerspective` to output a flat, cropped
canvas [6, 7].
  * **Constraints & Memory:** The `OpenCV.js` WASM bundle is ~11 MB [6]. In 
past benchmarks, default single-threaded OpenCV WASM ran 24–90× slower than 
native desktop C++, so SIMD/threads flags and lightweight operations matter [8,
9], and every intermediate Mat (`img`, `gray`, `blur`, `thresh`, `contours`, 
`hierarchy`) must be explicitly freed with `.delete()` [10].
  * **Accuracy Caveat:** Classical contour detection works reliably on 
high-contrast scenes (e.g., light page on a dark tabletop) but struggles on 
cluttered backgrounds [7]. Keep a manual four-corner fallback or route complex 
album spreads to Studio/human "True Physical Twin" review [11, 12].
* **Phase 2 — Upfront Glare & Sharpness Detection (`ONNX Runtime Web` + 
`WebGPU`):**
  * **Model Execution:** Port Studio v2.3.0’s traffic-light sharpness and glare
scoring [3] to `ONNX Runtime Web` using `executionProviders: ['webgpu', 
'wasm']` so it accelerates on WebGPU-capable devices and falls back cleanly to 
WASM CPU everywhere else [13, 14].
  * **Performance Guardrails:** Keep models under ~20 MB for acceptable browser
load times [13], fix input tensor dimensions to avoid shader recompilation on 
every photo [13], and run one throwaway inference at startup to absorb 
first-run shader compilation warm-up [13, 15]. For reference, medium 
browser-based ONNX segmentation models run in ~2–5 seconds per photo on a 
laptop and ~8–15 seconds on a phone [16].
  * **Pixel-Level Scoring (`WebGPU` Compute Shaders):** For fast pre-checks 
(grayscale conversion, edge detection, blur/sharpness heuristics, and 
highlight/glare thresholding), custom WGSL compute shaders in WebGPU can 
process pixels in parallel on the GPU [17, 18].
  * **What Stays Server/GPU-Side:** Full specular glare *inpainting* (Studio’s 
homography median de-glare across video frames [3] and v3.0’s VLM 
`glare_boxes_pct` + 25px feathered LaMa reconstruction [19]) and face 
restoration (`CodeFormer` / `Real-ESRGAN` + Identity-Lock QA) [4] remain too 
heavy for reliable cross-device browser execution and should stay in the paid 
Colab/serverless GPU path [5, 11].

---

#### (b) Mobile Stability (`Web Workers`, `OffscreenCanvas` & `WebCodecs`)

Alpha v1.1.0 already mitigates main-thread freezes and out-of-memory crashes 
via `yieldToMain()`, explicit `releaseCanvas()` (`width = 0; height = 0`) 
buffer cleanup, and `lowMem` dimension caps when `files.length > 40` or 
`navigator.deviceMemory <= 4` [20, 21]. To push safely to the 100-photo / 
40-video-candidate cap on mobile [2, 22]:

1. **Offload Orchestration to `Web Workers` + `OffscreenCanvas`:** Move image 
normalization, OpenCV.js WASM calls, and WebGPU shader coordination off the UI 
thread into a Web Worker (WebGPU is supported inside workers) [23]. Use 
`OffscreenCanvas` inside the worker for resizing and transforms so the main 
thread remains responsive for scrolling and touch input [23, 24].
2. **Replace Video Seeking with `WebCodecs`:** Current browser video sampling 
via `HTMLVideoElement.currentTime` seeking often drops or misses frames, while 
`FFMPEG.js` lacks hardware acceleration and hits ~100 MB file-size limits in 
WASM [25]. `WebCodecs` (`VideoDecoder`, `EncodedVideoChunk`, `VideoFrame`) 
provides hardware-accelerated, frame-by-frame decoding [26, 27] paired with 
`OffscreenCanvas` [24].
3. **Strict Resource & Browser Fallbacks:**
   * Always call `frame.close()` immediately after processing each `VideoFrame`
to prevent GPU memory exhaustion on long videos [28].
   * Probe codec support beforehand with `VideoDecoder.isConfigSupported()` 
[29].
   * Keep the existing `HTMLVideoElement` path as a fallback: WebCodecs and 
WebGPU are mature in Chrome and Edge, but Safari has only partial support and 
Firefox has neither in stable releases [28, 30].

---

#### (c) iPhone HEIC / HEVC Decoding Workarounds

* **Current Baseline in Docs:** Alpha v1.1.0 intentionally blocks files it 
cannot decode rather than reporting a false success [22], and advises users in 
its built-in tips: *"If an iPhone HEVC .mov fails to decode in Chrome, 
re-export it as H.264 .mp4 or try Safari"* [31].
* **Gap in Current Sources:** While `PROJECT_DOSSIER.md` flags iPhone HEIC/HEVC
decoding as an open technical research track [5], the imported web research 
does **not** yet cover browser-side WASM decoders (for `.heic` still photos) or
HEVC demuxing/transcoding strategies for non-Safari browsers.

---

#### (d) AVIF / WebP Compression for Portable HTML Album Exports

* **Current Baseline in Docs:** Portable HTML exports embed every normalized 
photo as data URLs inside a single self-contained `.html` file, and the user 
guide currently warns visitors to check file size before emailing [31, 32]. 
`PROJECT_DOSSIER.md` lists AVIF/WebP export shrinking as an open research track
[5].
* **Gap in Current Sources:** The imported sources do **not** yet include 
browser encoder support matrices, WASM encoder footprints, or 
compression/file-size benchmarks comparing JPEG vs. WebP vs. AVIF for 
multi-photo data-URL HTML exports.

---

#### (e) Zero-Knowledge E2E Encrypted Family Share Links & `connect-src 'none'`

* **Current Baseline in Docs:** Alpha v1.1.0 enforces `connect-src 'none'; 
form-action 'none'; object-src 'none'` via CSP so the browser itself blocks any
outgoing uploads, trackers, or API calls [33]. Both `README.md` and 
`PROJECT_DOSSIER.md` place hosted infrastructure (Cloudflare Pages + R2, Stripe
checkout) and private grandparent read-only share links on the post-alpha 
roadmap [5, 31, 34], alongside zero-knowledge E2E encrypted share links as an 
open research track [5].
* **Gap in Current Sources:** The imported sources do **not** yet detail a 
zero-knowledge cryptographic architecture (e.g., client-side encryption, 
key-in-URL-fragment handling, or how to isolate the `connect-src 'none'` 
local-only capture tab from an opt-in encrypted upload/share origin).

---

#### (f) MVP Effort vs. Impact Recommendations

| Priority | Initiative | Effort | Impact | Rationale & Source Grounding |
| :--- | :--- | :--- | :--- | :--- |
| **1 (Immediate)** | **Flip Alpha SEO Gate (`noindex` → `Allow: /`)** | **Very
Low** | **High** | Canonical, OpenGraph, JSON-LD, and `sitemap.xml` are already
shipped in v1.1.0; only the 2-line `index.html` / `robots.txt` flip remains for
organic discovery [2, 32]. |
| **2 (MVP Next)** | **Web Worker + `OffscreenCanvas` Image Pipeline** | 
**Low–Med** | **High** | Builds directly on v1.1.0’s `yieldToMain()` / 
`releaseCanvas()` / `lowMem` work [20, 21] to prevent mobile crashes on 40–100 
photo batches [22, 23]. |
| **3 (MVP Next)** | **`WebCodecs` Video Frame Sampling (with Fallback)** | 
**Medium** | **High** | Eliminates dropped frames from `currentTime` seeking on
Chrome/Edge [25, 26, 28] and unlocks reliable page-flip video extraction on 
Android/desktop. |
| **4 (Post-MVP)** | **`OpenCV.js` Auto-Crop & Perspective Dewarp** | 
**Med–High** | **High** | Brings Studio v2.3.0’s loose-print/page cropping to 
the free browser wedge [3, 6], though ~11 MB WASM size and cluttered-background
edge cases require careful UX [6, 7]. |
| **5 (Post-MVP)** | **`ONNX Runtime Web` / `WebGPU` Glare & Sharpness Check** 
| **High** | **Medium** | Porting Studio’s traffic-light retake guidance [3] 
improves input quality before paid True Twin/Restoration [11], but requires 
model sizing (<20 MB) and warm-up tuning [13, 15]. |
| **6 (Paid/Hosted)** | **E2E Encrypted Grandparent Share Links + R2** | 
**High** | **High (Revenue)** | Best paired with the Cloudflare Pages + R2 + 
Stripe launch [5, 34] as an opt-in tier so the free capture tab keeps 
`connect-src 'none'` intact [33]. |

🔍 For parts **(c) HEIC/HEVC decoding**, **(d) AVIF/WebP export shrinking**, 
and **(e) zero-knowledge E2E encrypted share links**, your notebook lists these
as open research tracks without technical implementation sources yet—want me to
run web research on those three areas so we can fill in the exact libraries, 
browser support, and architecture?

Resumed conversation: 939205bf-79b4-4771-aed3-b346171c2c02


---


## 2. Market Research & Competitor Teardown

Answer:
### Market Size & Growth Trajectory

Physical photo album digitization sits at the intersection of specialized 
transfer services, digital printing, and AI image processing [1, 2]:

| Market Segment | Base Valuation | Forecast Valuation | Forecast Period | CAGR
|
| :--- | :--- | :--- | :--- | :--- |
| **Photo Scanning & Digital Transfer Services** | \$0.27B (2026) [1, 3] | 
\$0.69B (2035) [1, 3] | 2026–2035 | **11.00%** [1, 3] |
| **Digital Photo Printing (Data Bridge)** | \$8.17B (2025) [2, 4] | \$20.54B 
(2033) [2, 4] | 2026–2033 | **12.20%** [2, 4] |
| **Digital Photo Printing (MRFR)** | \$7.20B (2025) [5, 6] | \$12.86B (2035) 
[5, 6] | 2025–2035 | **5.97%** [5, 6] |
| **Photo Printing & Merchandise** | \$26.40B (2026) [2, 7] | \$42.10B (2036) 
[2, 7] | 2026–2036 | **5.10%** [2, 7] |
| **Global Photographic Services** | \$40.98B (2027) [2, 8] | \$50.70B (2032) 
[2, 8] | 2027–2032 | **4.35%** [2, 8] |
| **Image Recognition & ML Infrastructure** | \$58.56B (2025) [2, 4] | 
\$212.77B (2034) [2, 4] | 2026–2034 | **15.20%** [2, 4] |

The market is splitting into two camps: a convenience-driven consumer tier that
accepts cloud subscriptions and shipping disclaimers, and a control-driven 
archival tier moving toward local-first tools to protect irreplaceable 
originals and personal data [9].

---

### Competitor Pricing & Feature Comparison

| Competitor | Model | Entry / Base Pricing | Ongoing / Add-On Costs | Key 
Limitation / Gap |
| :--- | :--- | :--- | :--- | :--- |
| **ShelfKeep (Alpha v1.1.0)** | Browser-local PWA + optional paid tiers | 
**\$0** (instant local preview, 3 templates) [10, 11] | Optional **True Twin** 
(est. \$49–\$149/album) & **Restoration** (est. \$5–\$12/photo) [12] | Alpha 
capped at 100 images / 40 video samples; no hosted share links yet [13, 14] |
| **Photomyne** | Mobile SaaS (iOS/Android) | Free download (ad-supported, no 
save/share) [15, 16] | **\$19.99/mo**, **\$59.99/yr** (3-day trial), or 
**\$119.99** (3-yr non-renewing); AI credits extra (\$3.99+) [15, 17] | Cloud 
account required; \$119.99 is 3-year access, not lifetime [15, 18] |
| **Google PhotoScan** | Free mobile app | **\$0** [18] | Free (cloud-first via
Google Photos) [18] | Slow single-print capture; **no flipbook export** [18] |
| **Legacybox** | Mail-in kit bundles | **\$24.50** promo (2-item Starter 
~\$59.98 for ~50 photos) up to **\$875** (80-item Vault) [19-21] | **Legacybox 
Cloud \$79.99/yr** after 30-day–1-yr trial; USB **\$49.99**; 300 photos ≈ \$224
[20, 22, 23] | **8–12 week** turnaround; expensive unit economics at scale [21,
24] |
| **Capture** (incl. CVS / Walmart) | Mail-in / retail drop-off (per-item) | 
**\$19.99** (first 50 photos/album); Walmart **\$15.96** (35); CVS **\$16.00** 
(30) [20] | **\$0.29** (2K), **\$0.39** (4K), **\$0.59** (6K) per extra photo; 
**MemoryCloud \$4.99/mo** after 60–90 days; USB **\$14.99** [20, 25] | Files 
scheduled for deletion after 60–90 days without paid cloud plan [25] |
| **Heirloom (iOS App)** | Local mobile app | Free (first 50 scans) [20, 26] | 
**€5.99 / ₪14.90** one-time "Unlimited" unlock (removes ads) [20, 26] | 
**iPhone-only**; exports to Photos/ZIP+CSV, not an interactive flipbook [26] |
| **Heirloom Cloud** | Mail-in inspection-first | **\$29.99** (100-print 
starter promo) [20] | Itemized quote post-inspection; optional USB [20] | 
Mail-in transit wait/risk; priced higher than some expect [27] |
| **Mylio Photos** | Local P2P mesh software | **Annual software license** 
*(exact \$ price not in sources)* [28] | Annual license renewal; user supplies 
local "Vault" drives/NAS [28, 29] | Moderate setup complexity (device pairing);
library manager, not instant album sharing [28, 29] |
| **Forever.com** | Upfront permanent cloud + mail-in | **\$179.99** (10 GB) to
**\$10,999.99** (2 TB) *(prices rising Jan 1, 2027)* [20, 30] | Digitization 
boxes **\$36–\$360** (1:1 credit offset) [20] | High upfront capital barrier; 
relies on 100-year endowment fund [20, 31] |
| **Artkive** | Mail-in kids' art & photo books | **\$39.00** Box kit (not a 
deposit) + **\$45** (25-item scan) or **\$75–\$740** per book (20–350 items) 
[20, 32, 33] | **3 months free** digital access, then membership/download; Art 
Return **\$20**; USB **\$25** [34, 35] | Multi-stage billing; every sent item 
is charged with no post-ship cancellations [32, 33] |
| **FlipHTML5** | Online flipbook SaaS | Free tier / paid plans *(exact \$ 
tiers not in sources)* [18] | Subscription plans [18] | Built for publishers 
and marketers, **not private family keepsakes** [18] |
| **Chatbooks** | Photo book app | *Not covered in current notebook sources* 
[36] | *Not covered in current notebook sources* [36] | Listed as an open 
research track; no pricing/complaint data imported yet [36] |

---

### Biggest User Complaints & Subscription Fatigue Points

* **Expiring Cloud Windows ("Subscription Ransom"):** Capture and its retail 
partners (CVS, Walmart) cut off MemoryCloud access and schedule files for 
deletion after **60–90 days** unless users subscribe at **\$4.99/mo** [20, 25].
Legacybox includes a 30-day to 1-year trial before auto-renewing at 
**\$79.99/yr** [20, 22] (and requires an active membership just to view 
memories in its mobile app [37]), while Artkive limits free digital access to 
**3 months** [34, 38].
* **Opaque & Multi-Layered Pricing:** Photomyne locks saving, sharing, and 
backup behind a **\$19.99/mo** or **\$59.99/yr** membership, sells a 
non-renewing 3-year plan (\$119.99) that users must distinguish from lifetime 
access, and charges **separate AI credits** for restoration [15, 17]. Artkive’s
\$39 box fee does not apply toward photography or book costs (\$75–\$740/book),
and customers are billed for every piece shipped with no reductions for removed
images [32, 33].
* **Kit Inflation & Slow Turnaround:** Legacybox’s 25-photos-per-slot kit 
structure inflates bulk costs (300 loose prints cost ~\$224; 500 prints can 
reach ~\$600 before USB/cloud add-ons), alongside **8–12 week** turnarounds and
complaints over paid add-ons for cloud access and shipping protection [23, 24, 
39].

---

### Privacy & Physical Custody Risks

* **Cloud Data Harvesting & Broad Licenses (Photomyne):** Photomyne requires an
account, backs up scanned items to AWS (retaining deleted documents in backups 
for "a few months"), and collects device advertising IDs (IDFA/AAID/GAID), IP 
addresses, approximate geolocation, and biometric data (with consent) while 
sharing data with ad networks [18, 28, 40]. Its Terms of Use also grant 
Photomyne a **perpetual, royalty-free editorial and advertising license** over 
any content marked as "Public Material" [41].
* **E-Commerce Tracking & Mail-In Liability (Legacybox & Capture):** Both 
Legacybox and Capture collect personal identifiers and analytics (such as 
Shopify integrations) for targeted advertising and conversion tracking [42]. 
More critically, mailing originals carries **transit loss and damage risk**: 
Legacybox’s Terms state customers may not receive materials back in the same 
condition and bear transit risk unless they buy Added-Safety Protection 
(\$500/\$1,000 cap, 30-day claim waiver) [43, 44], while retail drop-offs 
(CVS/Walmart) disclaim store liability and limit legal recourse to the 
replacement value of unexposed media [42].
* **High-Friction Local Alternatives:** While **Mylio Photos** and self-hosted 
**Immich** solve cloud privacy via local Vaults or Docker containers, they 
require moderate-to-high technical setup (device pairing, Linux/Docker) [28, 
29, 45], and the **Heirloom** app is locked to iPhone [26].

---

### How ShelfKeep Creates an Underserved Wedge

ShelfKeep combines three structural advantages that no single competitor in the
market currently pairs together:

1. **Browser-Enforced Zero-Account Privacy (`connect-src 'none'`):** Unlike 
Photomyne or FlipHTML5, ShelfKeep Alpha v1.1.0 requires **zero account, zero 
app install, and zero upload** [13, 18, 46]. Its strict Content Security Policy
(`connect-src 'none'; form-action 'none'; object-src 'none'`) instructs the 
browser itself to block outgoing uploads, trackers, and API calls [11, 47], 
while keeping physical originals safely at home [48].
2. **Portable Offline HTML Artifact (Zero Vendor Lock-In):** Instead of 
trapping families in expiring 60-to-90-day portals or \$59.99–\$79.99/yr cloud 
renewals [22, 25], ShelfKeep exports a **single self-contained `.html` 
flipbook** with embedded photos, search, story notes, and 
double-page/single-page/photo-by-photo views that opens in any browser 
indefinitely [13, 46].
3. **"Digitize First. Add Services Only When They Help."** Free instant local 
assembly (plus a 6-keepsake synthetic sample mode) proves value before asking 
for a credit card [11, 49]. Once trust is established, families can selectively
pay only for high-craft upgrades that local phones cannot do alone: **True 
Physical Twin** album matching (est. \$49–\$149/album, ~3–5 business days) and 
**Photo Restoration** (est. \$5–\$12/photo with glare repair, 
CodeFormer/Real-ESRGAN, and identity-lock QA) [12, 49].

🔍 **Chatbooks** and **FlipHTML5** pricing tiers (plus exact **Mylio Photos** 
annual pricing) aren't covered in your current notebook sources—want me to run 
a quick web search to fill in those remaining competitor rows?

Conversation: 939205bf-79b4-4771-aed3-b346171c2c02 (turn 2)


---


## 3. New Market Ideas & Monetization Models

Answer:
### Adjacent Market Ranking: WTP, Acquisition Ease, Margin & Tech Fit

| Rank | Adjacent Market | Willingness to Pay (WTP) | Acquisition Ease | Margin
Potential | ShelfKeep Tech Fit | Primary Competitor Benchmark |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Kids' Weekly Artwork Archiving** | **Very High** | **High** | 
**High** | **Immediate (Live in Studio v2.3.0)** | Artkive: \$39 box + 
\$75–\$740/book [1, 2] |
| **2** | **B2B Pro Photo Managers (The Photo Managers / APPO)** | **High 
(Recurring)** | **High (Channel)** | **Very High** | **Immediate (Local + Batch
GPU)** | The Photo Managers software discounts [3] |
| **3** | **Handwritten Heirloom Recipe Books** | **High (Gifting)** | **High**
| **High** | **Strong (Needs OCR Add-On)** | Heirloom Recipe Box: \$39.99/yr 
[4]; EverPresent [5] |
| **4** | **Estate & Bereavement Preservation** | **Very High (Urgent)** | 
**Medium** | **High** | **Very Strong (Privacy + Identity-Lock)** | Pixologie 
[6]; EverPresent [7]; Photomyne Memorials [8] |
| **5** | **Vintage Scrapbooks & Military Memorabilia** | **High** | **Medium**
| **Med–High** | **Very Strong (True Physical Twin)** | Capture: \$19.99 + 
\$0.39–\$0.59/photo [9] |
| **6** | **Genealogy Societies & Libraries** | **Low–Medium** | **Low–Med** | 
**Medium** | **Strong (Notes + Portable HTML)** | Photomyne For Libraries [8]; 
Crestleaf [10] |
| **7** | **Senior Living / Memory Care** | **Medium–High** | **Low (B2B)** | 
**Medium** | **Moderate (WCAG AA + Offline)** | *No direct benchmarks in 
current sources* |

---

### Evaluation of the Top 7 Markets

#### 1. Kids' Weekly Artwork Archiving (Top Consumer Wedge)
* **Market & WTP Proof:** Parents, grandparents, and teachers/caregivers pay 
**\$39** for an Artkive shipping box plus **\$75** (20–25 pieces) to **\$740** 
(350 pieces) per hardcover book—plus **\$20** for art return and **\$25** for a
USB—while digital access expires after **3 months** without an upgrade [1, 2, 
11, 12]. Photomyne also targets this niche with a standalone FridgeArt app 
[13].
* **ShelfKeep Fit:** **ShelfKeep Studio v2.3.0** already ships **"Maezie’s 
Weekly Art Hub"** with a weekly capture ritual, paper-clutter-saved tracker, 
Gemini medium tagging, "Ask Maezie" prompts, and voice-note recording attached 
to each drawing [14, 15]. Alpha v1.1.0 also features a kid's drawing in its 
6-keepsake sample mode [16].
* **Why #1:** High emotional urgency ("guilt-free decluttering" [12]), built-in
viral sharing to grandparents [12, 17], and software-only margins if ShelfKeep 
delivers portable HTML flipbooks and print-ready PDFs [17] without Artkive’s 
physical shipping/studio photography overhead [1, 18].

#### 2. B2B Professional Photo Managers (The Photo Managers / APPO White-Label)
* **Market & WTP Proof:** Independent photo organizers have operated for 15+ 
years charging hourly rates and project packages for printed/digital 
organizing, photo books, and memorabilia [3, 19]. **The Photo Managers** 
actively connects members with **discounts on key industry software and 
services** [3].
* **ShelfKeep Fit:** Studio v2.3.0 runs locally on `127.0.0.1:8787`, includes a
no-code **Dynamic Collection Types & Pricing Builder**, batch **Colab v3.0 GPU 
restoration** (`restore.ps1` with idempotent `job_config.json` skipping 
approved photos), **raw ZIP + Obsidian `album_notes.md` export**, and 
**one-click Portable HTML Flipbook** deliverables [14, 15, 17, 20, 21].
* **Why #2:** One B2B organizer brings **repeat multi-client volume** [3], 
eliminating per-consumer CAC while turning ShelfKeep's portable HTML album into
a branded client handoff tool.

#### 3. Handwritten Heirloom Recipe Books
* **Market & WTP Proof:** **Heirloom Recipe Box** charges **\$6.99/mo or 
\$39.99/yr** for cursive OCR card scanning (preserving the original card image 
alongside typed ingredients), bulk 500+ page cookbook PDFs, and templates [4, 
22, 23]. **EverPresent** sells custom-designed family recipe books and fragile 
recipe-scrapbook remakes at higher custom-service rates [5, 24, 25].
* **ShelfKeep Fit:** Alpha v1.1.0 already supports handwritten recipe cards, 
searchable notes, and portable HTML export [26-28], while Studio v2.3.0 adds 
voice-note memories [15, 20]. Adding cursive OCR (listed under ShelfKeep's 
optional "Stories, OCR & AI Notes" roadmap [29]) unlocks full parity with 
Heirloom Recipe Box [23].
* **Why #3:** Strong seasonal gifting demand (holidays, downsizing, family 
reunions [4, 25]) and high software/restoration margins, though slightly 
narrower year-round frequency than weekly kids' art.

#### 4. Estate & Bereavement Preservation
* **Market & WTP Proof:** **Pixologie** ("The Photo Estate Company") and 
**EverPresent** ("Family Legacy Planning" and "Estate and Divorce Services") 
serve families dividing or preserving a loved one’s media [6, 7, 30]. 
**Photomyne** also operates dedicated **Memorial Pages** [8, 13].
* **ShelfKeep Fit:** Grieving families and heirs are especially unwilling to 
mail irreplaceable originals (given Legacybox's 8–12 week turnaround and 
explicit transit loss/damage risk waiver [31]). ShelfKeep’s `connect-src 
'none'` local capture [27, 32], **Identity-Lock QA** in Restoration v3.0 
(preventing AI face hallucinations on deceased relatives [21]), and single-file
HTML sharing across siblings fit directly.
* **Why #4:** Very high WTP and multi-heir project budgets, tempered by lower 
purchase frequency and heavier trust/channel requirements (estate attorneys, 
organizers, or memorial search).

#### 5. Vintage Scrapbooks & Military Memorabilia
* **Market & WTP Proof:** **Capture** charges **\$19.99** for the first 50 
scrapbook photos plus **\$0.39/photo (4K)** or **\$0.59/photo (6K)** (\$39.49 
for a 100-photo 4K scrapbook), scanning directly from fragile pages [9]. 
**EverPresent** similarly handles bound scrapbooks and old letters [7, 30]. 
*(Note: Specific pricing or demand benchmarks for military memorabilia are not 
detailed in the current notebook sources.)*
* **ShelfKeep Fit:** Automated single-print croppers fail on layered scrapbooks
with clippings, textures, and margin handwriting; ShelfKeep’s **True Physical 
Twin** (est. **\$49–\$149/album** with human review [16, 29]) and Studio's 
**Digital Clone** (real cover, exact layout, clickable photo hotspots [15]) are
purpose-built for this format.
* **Why #5:** Clear technical differentiation over Photomyne/Capture, though 
human-in-the-loop True Twin QA caps gross margin compared to pure self-serve 
software.

#### 6. Genealogy Societies & Libraries
* **Market & WTP Proof:** **Photomyne** markets a dedicated **For Libraries** 
program alongside its Photo Family Tree app [8, 13], **EverPresent** runs 
**Institutional Digitizing** [7, 33], and **Crestleaf** competes in the 90M+ 
record U.S. genealogy market against Ancestry and MyHeritage [10].
* **ShelfKeep Fit:** Strong alignment with `connect-src 'none'` privacy [27], 
back-of-photo notes/dates [28], Obsidian `album_notes.md` export [14], and 
vendor-independent HTML archives [32], but institutional buyers typically have 
slower procurement cycles and tighter budgets.

#### 7. Senior Living / Memory Care
* **Market & WTP Proof:** Flagged in `PROJECT_DOSSIER.md` as an evaluation 
niche [34], alongside downsizing triggers noted by Heirloom Recipe Box [4]. 
*(Note: The current notebook sources do not contain facility pricing, clinical 
ROI, or B2B memory-care benchmarks.)*
* **ShelfKeep Fit:** Alpha v1.1.0’s **WCAG AA contrast**, **≥44px tap 
targets**, **offline HTML playback** (no Wi-Fi or login required for 
residents), and Studio's **voice-note memories** fit well [14, 35], but B2B 
healthcare/senior-living sales require validation outside current sources.

---

### Proposed Pricing Tiers, Bundles & Unit Economics Hypotheses

*Baseline grounded in ShelfKeep’s documented pricing [16, 28, 29] and 
hosting/compute stack (`$0/mo` GitHub Pages + Colab T4 / serverless GPU + human
QA [15, 21, 35]); niche bundles and unit economics below are **testable 
hypotheses** calibrated against competitor benchmarks.*

| Tier / Bundle | Target Niche | Proposed Price | What's Included | Unit 
Economics Hypothesis |
| :--- | :--- | :--- | :--- | :--- |
| **Free Local Wedge** *(Live)* | All Consumers | **\$0** [29, 36] | 
Browser-local capture (`connect-src 'none'`), 3 templates, notes, search, 
portable HTML export (100-image cap) [35, 36] | **~100% gross margin** (`$0/mo`
GitHub Pages static hosting [35]); \$0 CAC conversion funnel. |
| **Kids' Art Annual Pass** *(Hypothesis)* | Kids' Weekly Artwork | 
**\$29–\$39/yr** *(undercuts Artkive's \$75–\$740/book [1, 2])* | Weekly Art 
Hub, voice notes, grandparent read-only link, year-end print-ready PDF [14, 17]
*(print fulfillment optional pass-through)* | **~80–90% gross margin** (minimal
Cloudflare R2/Pages storage + optional Gemini Vision tagging); high annual 
retention. |
| **Heirloom Recipe Bundle** *(Hypothesis)* | Recipe Cards & Cookbooks | 
**\$49–\$79 one-time** *(vs. \$39.99/yr SaaS [4])* | Up to 50–100 cards: 
cursive OCR transcription, stain/fold cleanup, voice-note stories, print-ready 
cookbook PDF + portable HTML [4, 21, 23, 28] | **~75–85% gross margin** 
(low-cost VLM/OCR + batch GPU restoration); strong Q4 gift AOV. |
| **True Physical Twin** *(Documented Est.)* | Scrapbooks, Estates & Albums | 
**\$49–\$149 / album** (~3–5 business days) [16, 29] | Real cover, page 
texture, handwriting, exact sequence/crop placement, human QA [29, 35, 37] | 
**~50–65% gross margin** (driven by human QA time + Gemini Vision/Image Gen 
compositing [35, 38]). |
| **Restoration Pack** *(Documented Est.)* | Estates, Military & Faded Prints |
**\$5–\$12 / photo** *(10-pack \$39, 50-pack \$149 hypothesis)* [28, 29] | 
Border trim, VLM+LaMa glare/crease repair, CodeFormer + Real-ESRGAN 2x, 
Identity-Lock QA [21, 29] | **~70–85% gross margin** (serverless T4/Modal GPU 
runtime per batch + automated Gemini/Ollama QA [17, 21]). |
| **Pro Organizer License** *(Hypothesis)* | B2B Photo Managers (APPO) | 
**\$49/mo or \$399/yr** + wholesale restoration credits | White-label portable 
HTML flipbooks, unlimited client projects, batch `restore.ps1`/GPU queue, 
Obsidian notes export [14, 15, 17, 21] | **~85%+ software gross margin**; 
10–20× LTV vs. single-album consumers via recurring client projects [3]. |

🧩 Since **Kids' Weekly Artwork** and **B2B Photo Managers** rank #1 and #2 
with the strongest existing product fit, would you like to map out a **90-day 
go-to-market & SEO launch plan** targeting those two wedges first?

Conversation: 939205bf-79b4-4771-aed3-b346171c2c02 (turn 3)


---


## 4. Marketing, Distribution & SEO Playbook

Answer:
### (a) Launch SEO Flip, Keyword Clusters & Programmatic Landing Pages

Before any content or link-building campaign can compound, execute the **2-line
pre-launch SEO flip** documented in ShelfKeep Alpha v1.1.0 [1, 2]:
1. Remove `<meta name="robots" content="noindex,nofollow" />` from `index.html`
[2].
2. Replace `Disallow: /` with `Allow: /` in `robots.txt` while keeping the 
`Sitemap:` line, then redeploy [2].

Once indexed, build early domain authority—moving from zero authority by 
pairing **200+ active, regularly crawled SaaS/startup directory submissions** 
(which helped one SaaS case study reach Domain Authority 28 and rank for 47 
long-tail keywords within 90 days) [3, 4] with **"intent-jacking" long-tail 
keyword clusters** that larger competitors ignore [5].

#### High-Intent Long-Tail Keyword Clusters & Landing Page Templates

Ground each programmatic or dedicated landing page in ShelfKeep's verified 
differentiators—**`connect-src 'none'` browser-local privacy**, **portable 
single-file HTML export**, and **no-subscription pricing** [6, 7]—mapped to the
high-intent use cases in your sources:

| Cluster | Target Long-Tail Queries (Derived from Source Themes) | Page 
Template & Core Proof |
| :--- | :--- | :--- |
| **1. Privacy-First / No-Upload Scanning** | *"digitize photo album without 
uploading to cloud"*, *"browser-based photo album scanner no account"*, 
*"offline digital photo album HTML"* | **Hero:** Live browser-enforced 
`connect-src 'none'` explainer + F12 Network tab verification step [8, 9]. 
**Interactive Proof:** 1-click 6-keepsake synthetic sample mode 
(`#hero-sample-button`) [10, 11]. **Comparison:** Zero upload vs. Photomyne's 
AWS backup/ad IDs and mail-in transit liability [12, 13]. |
| **2. Kids' Weekly Artwork** | *"how to archive kids artwork without paying 
monthly"*, *"digital kids art book no shipping"*, *"Artkive alternative no 
subscription"* | **Template:** "Maezie's Weekly Art Hub" framing—weekly capture
ritual, clutter-saved angle, and portable HTML export for grandparents [14, 
15]. **Pricing Anchor:** Contrast `$0` local capture against Artkive's `$39` 
box + `$75–$740` book + 3-month digital window. |
| **3. Handwritten Recipe Cards** | *"preserve handwritten family recipe cards 
digitally"*, *"digitize grandma's recipe box offline"*, *"Heirloom Recipe Box 
alternative"* | **Template:** Highlight Grandma's Peach Cobbler sample card, 
back-of-photo story notes, live search across titles/notes, and 
printable/portable HTML handoff [10, 11]. |
| **4. Photo Restoration & Glare Repair** | *"remove glare from old album 
photos without AI changing faces"*, *"restore faded polaroid online privacy"* |
**Template:** Embed the interactive synthetic before/after restoration slider 
(`assets/restoration-before.jpg` / `after.jpg`), explain `Identity-Lock QA` 
(keeping distant/small faces natural rather than inventing features), and link 
directly to the non-technical `#inquiry-dialog` (`$5–$12/photo`) [10, 16, 17]. 
|
| **5. Pro Photo Managers (B2B)** | *"white-label digital photo album delivery 
for clients"*, *"offline flipbook software for photo organizers"* | 
**Template:** Feature local Studio execution (`127.0.0.1:8787`), Obsidian 
`album_notes.md` + raw ZIP export, and single-file HTML client delivery that 
never expires [14, 15]. |

*(Note: Exact monthly search volume and keyword difficulty figures for these 
specific queries are not in the current notebook sources and should be 
validated via Google Keyword Planner or Semrush before prioritizing build order
[18, 19].)*

---

### (b) Technical SEO & Schema Improvements Beyond `WebApplication`

ShelfKeep Alpha v1.1.0 already ships `<link rel="canonical">`, OpenGraph 
(`1200×630` `og-preview.png`), Twitter Card tags, `WebApplication` JSON-LD, and
`sitemap.xml`, alongside a ~93 KB static payload and WCAG AA contrast / 44px 
mobile tap-target compliance [7, 10, 20]. To strengthen search and AI-answer 
visibility after flipping `noindex`:

* **Expand Structured Data Beyond `WebApplication`:** While `WebApplication` 
JSON-LD is already live [10], the imported sources do not specify additional 
JSON-LD schema types; however, ShelfKeep's existing plain-English guide 
(`readme.html`), collapsible privacy proof (`connect-src 'none'`), and 
step-by-step capture flow ("What are you bringing to the shelf?" → 
Normalize/Sample → Export HTML) [8, 21, 22] map naturally to `FAQPage` and 
`HowTo` structured data on the main landing page and `readme.html`.
* **Build a Public "Trust Moat" with Internal Linking & Outreach:** Combine 
programmatic/cluster pages with strong internal linking [5] and evergreen 
beginner guides—following the **Crestleaf Genealogy** case study, where 
publishing evergreen beginner preservation content plus blog outreach to 
genealogy and baby-boomer sites grew Google inbound links from **100 to nearly 
10,000**, doubled Domain Authority (**18 to 33**), and lifted referring-site 
traffic by **520% in 6 months** [23, 24].
* **First-Party Attribution Without Violating `connect-src 'none'`:** Keep the 
main capture tab 100% tracker-free [7, 8], and gather **zero-party 
attribution** directly inside the non-technical `#inquiry-dialog` (which 
already formats messages for Copy / `mailto:` / GitHub Issue without network 
calls) [10] by adding a single optional *"How did you hear about us?"* field—a 
technique recommended for tracking Reddit and community referrals [25] while 
honoring privacy-first zero-party data principles [26, 27].

---

### (c) Community Distribution Playbook

#### 1. Reddit (Search + AI Visibility Engine)
Reddit's organic search traffic grew 10× since early 2023 and appears in **8.3 
million+ Google AI Overviews** and **23.6 million pages cited in AI responses**
[28, 29]. Because Reddit rolled out stricter spam detection in 2025 that wiped 
out ~70% of automated promotional accounts [30], follow strict community rules:
* **2–4 Week Warm-Up & 90/10 Rule:** Spend 2–4 weeks answering questions and 
sharing non-promotional insights before ever mentioning ShelfKeep; maintain at 
least **90% genuine contributions to ≤10% self-promotion** [30-32].
* **Target Mid-Sized Communities (10–20 posts/day):** Focus on subreddits where
users actively ask for privacy-first photo management and local workflows 
(e.g., `r/selfhosted`, `r/privacy`, `r/photoprism`, `r/HomeNAS`, `r/Genealogy`,
and `r/Parenting`—with `r/selfhosted` and `r/privacy` already surfacing 
discussions on safe photo/AI tools in your sources) [33-35].
* **Thread-Sniper & Disclosure Tactics:** Use `site:reddit.com -intitle: 
"recommendations" ""` to find threads asking for Photomyne/Legacybox/Artkive 
alternatives, reply within the **first 1–2 hours** while the OP is active, and 
**always disclose affiliation** (*"I built ShelfKeep..."*) [35-37].
* **Never** copy-paste identical comments across threads, send unsolicited 
promotional DMs, or use multiple accounts [31, 38].

#### 2. Pinterest (Long-Lifespan Visual Search Engine)
Pinterest reaches **537 million monthly active users** with **600 million 
visual searches/month**, and unlike tweets or Instagram posts, optimized pins 
drive referral traffic for **months or years** (with 3× more conversions per 
click than other social platforms) [39, 40].
* **Account & Board Setup:** Use a Pinterest Business account, verify the site 
for Rich Pins, put a primary keyword in the 30-character display name, and 
create **15–25 keyword-rich boards** (e.g., *"Organizing Kids Artwork Ideas"*, 
*"Heirloom Family Recipe Preservation"*, *"Old Photo Album Digitization"*) with
subtopic sections [18, 41, 42].
* **Pin Formats & Specs:** Create **5–10 vertical pin variations (`1000×1500 
px`, 2:3 ratio)** per landing page/template, plus **9:16 (`1080×1920 px`) Video
Pins** (which earn **2× more engagement** than static pins in 2026) showing 
15-second flip-throughs of the 6-keepsake synthetic sample album or the 
before/after restoration slider [43-45]. Use Pinterest's search autocomplete 
and Pinterest Trends for keyword-rich 40–100 character titles and 500-character
descriptions [18, 43].

#### 3. Facebook (Reels, Groups & Comment-Window Mechanics)
In 2026, Facebook Page link posts receive the lowest algorithmic 
distribution—**Reels, native short video, polls/questions, and Groups** carry 
the reach [46, 47].
* **Cadence & First-Hour Rule:** Post **3–5 times per week** (daily posting can
reduce total reach) and reply to every comment with a real sentence and 
follow-up question **within the first hour**, as early conversation depth 
drives distribution [48].
* **Format Mix:** Run short Reels/videos showing a physical album turning into 
a flipbook on a phone, paired with high-engagement **two-option polls** (e.g., 
*"What's sitting in your closet right now: dusty photo albums or kids' 
drawings?"*) [47, 49].
* **Groups & Giveaways:** Engage in genealogy, downsizing, and parenting 
Groups, or launch a ShelfKeep community Group with 3 membership filter 
questions and a weekly ritual [50]. For spikes, run **comment-to-enter** 
giveaways (e.g., a free True Physical Twin or 10-photo restoration pack), which
outperform like-and-share mechanics in 2026 [51, 52].

#### 4. Professional Photo Organizer Associations (**The Photo Managers**, 
formerly **APPO**)
**The Photo Managers** (formerly APPO) is a global community of independent 
photo organizers offering certification, mentorship, and **member discounts on 
key industry software and services** [53-55].
* **Partner Pitch:** Offer a dedicated **Pro Organizer / TPM Member Tier** 
(e.g., discounted Studio white-label licensing or wholesale restoration 
credits) [14, 54] positioned around solving their exact client bottlenecks: 
turning physical albums into zero-maintenance, client-owned offline HTML 
deliverables and batch-restoring damaged prints with `Identity-Lock QA` [15, 
16].

---

### (d) Privacy-First Viral Loops Inside the Offline HTML Album

Every downloaded ShelfKeep `.html` album is inherently a **multi-player family 
artifact**—built by one family member and opened by siblings, parents, and 
grandparents [6, 15]. SaaS teardowns show that **watermark/artifact loops** 
(like Hotmail, Zoom, and Loom) and **template loops** (like Notion) turn 
single-player usage into compounding distribution without paid ads, where even 
a modest **0.15–0.40 K-factor** multiplies every acquisition by `1 / (1 - K)` 
[56-59].

To engineer a respectful, privacy-first loop inside `portable-export.js` while 
keeping `connect-src 'none'` intact [1, 8]:

1. **Subtle, Non-Intrusive Colophon Attribution (Watermark Loop):**
   * *Mechanism:* Include a quiet colophon link in the exported HTML viewer's 
inside-back-cover or footer (e.g., *"Preserved privately with ShelfKeep — Build
your own offline family album free, zero uploads"*), mirroring the 
non-intrusive "Generated by..." watermark pattern [58, 60].
   * *Paid Removal:* Just as Loom and Calendly make watermark removal a paid 
upgrade rather than an upsell nag [60], let **True Physical Twin** or **B2B Pro
Organizer** exports toggle off or white-label the ShelfKeep footer.
2. **Peak-Moment Prompt at Export & View ("Put the Ask Where the Joy Is"):**
   * *Mechanism:* Referral programs fail when buried in settings menus; they 
convert best at the user's happiest moment [61, 62]. Immediately after a user 
downloads their finished HTML album—or when a grandparent finishes flipping to 
the last page of the exported HTML file—display a clean, dismissible card: 
*"Want to preserve your own box of photos or recipe cards? Start privately in 
your browser (\$0)."*
3. **Zero-Friction "Value Precedes Friction" Viewer Experience:**
   * *Mechanism:* Like Loom letting recipients watch the full video with zero 
signup before nudging creation [63], the exported HTML album must open 
**instantly offline with zero prompts, zero tracking pixels, and zero network 
calls**—preserving total family trust [8, 15].
4. **Double-Sided Referral Hook for Paid Upgrades (Post-Alpha Storefront):**
   * *Mechanism:* Once Stripe checkout launches [64, 65], pair the exported 
album link with a **double-sided incentive** (the single biggest lever in 
referral loops, making referred users **18% less likely to churn and 16% higher
LTV**) [61, 66, 67]: e.g., *"Give a family member \$10 off their first True 
Physical Twin or Restoration pack, and earn a \$10 restoration credit when they
order."* Keep referrer tracking privacy-first via an explicit, opt-in referral 
code entered in the checkout/inquiry modal rather than third-party cookies or 
tracking pixels inside the HTML file [26, 68].

📋 **Next Step:** We now have the technical roadmap, competitive teardown, 
adjacent-market pricing, and this SEO/distribution playbook mapped out—would 
you like me to synthesize everything into a **ranked Top-15 90-day action 
plan** (Impact × Effort × Revenue Potential) from Public Alpha v1.1.0 to your 
first paying customers?

Conversation: 939205bf-79b4-4771-aed3-b346171c2c02 (turn 4)


---


## 5. 90-Day Prioritized Master Action Plan

Answer:
### Top-15 90-Day Action Matrix: Public Alpha v1.1.0 to First Paying Customers

The matrix below synthesizes all four pillars—**Technical**, 
**Market/Competitor**, **New Markets/Monetization**, and 
**Marketing/SEO**—prioritized to capture early revenue with zero infrastructure
burn in Days 1–30 before scaling into Stripe checkout, mobile worker hardening,
and B2B/viral loops in Days 31–90.

| Rank | Action | Pillar | Impact (1–5) | Effort (1–5) | Revenue Potential | 
Target Milestone | Key Metric |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **1** | **Execute 2-line SEO launch flip:** remove `noindex,nofollow` in 
`index.html` and switch `robots.txt` to `Allow: /` [1-3] | Marketing/SEO | 5 | 
1 | Indirect (Top-of-funnel) | Days 1–30 | Pages indexed in Google Search 
Console |
| **2** | **Activate concierge paid fulfillment:** route `#inquiry-dialog` 
leads to manual **True Physical Twin** (\$49–\$149/album) & **Restoration** 
(\$5–\$12/photo) via `restore.ps1` [1, 4-6] | New Markets/Monetization | 5 | 1 
| **High (Immediate Cash)** | Days 1–30 | First 5–10 paying orders & AOV |
| **3** | **Add zero-party attribution to `#inquiry-dialog`:** include an 
optional *"How did you hear about us?"* field while keeping `connect-src 
'none'` intact [1, 7, 8] | Marketing/SEO | 4 | 1 | Indirect (CAC clarity) | 
Days 1–30 | % of inquiries with source attribution |
| **4** | **Ship 5 high-intent landing pages + `FAQPage`/`HowTo` JSON-LD:** 
target No-Upload Privacy, Kids' Art, Recipe Cards, Glare-Free Restoration, and 
Pro Organizers [7-9] | Marketing/SEO | 5 | 2 | **High (Intent-jacking)** | Days
1–30 | Organic impressions & sample-mode CTR |
| **5** | **Embed privacy-first viral colophon & peak-moment prompt in 
`portable-export.js`:** add subtle footer attribution and end-of-album share 
card with zero network calls [5, 10, 11] | Market/Competitor | 4 | 2 | 
Medium–High (K-factor) | Days 1–30 | Referral visits from shared HTML albums |
| **6** | **Run Reddit 90/10 + Thread-Sniper & 200+ SaaS directory 
submissions:** warm up `r/selfhosted`, `r/privacy`, `r/Genealogy` and build 
baseline Domain Authority | Marketing/SEO | 4 | 2 | Medium (Organic traffic) | 
Days 1–30 | Referring domains & qualified alpha visits |
| **7** | **Launch Hosted Storefront + Stripe Checkout:** deploy Cloudflare 
Pages + R2 + Stripe to replace manual email/GitHub Issue invoicing [12-14] | 
New Markets/Monetization | 5 | 3 | **Very High (Self-serve)** | Days 31–60 | 
Checkout conversion rate & weekly GMV |
| **8** | **Move image normalization & HTML export to `Web Workers` + 
`OffscreenCanvas`:** eliminate mobile UI freezes on 40–100 photo batches 
[14-16] | Technical | 5 | 3 | Indirect (Retention) | Days 31–60 | 100-photo 
mobile completion rate |
| **9** | **Launch Pro Organizer / The Photo Managers B2B tier:** pitch 
white-label portable HTML delivery + wholesale restoration credits (\$49/mo or 
\$399/yr hypothesis) [6, 13, 17] | New Markets/Monetization | 5 | 3 | **Very 
High (Recurring LTV)** | Days 31–60 | Signed B2B organizer pilots & client 
albums |
| **10** | **Launch Kids' Weekly Artwork wedge campaign:** pair Studio's 
"Maezie's Weekly Art Hub" positioning with Pinterest 9:16 Video Pins & Facebook
Reels/polls [6, 17] | Marketing/SEO | 4 | 2 | **High (Seasonal/Annual)** | Days
31–60 | Pin saves, Reel engagement & Kids' Art leads |
| **11** | **Implement `WebCodecs` video frame sampling (with 
`HTMLVideoElement` fallback):** fix dropped frames on Chrome/Edge page-flip 
videos [8, 10] | Technical | 4 | 3 | Medium (Video conversion) | Days 31–60 | 
Video-to-album export success rate |
| **12** | **Package Heirloom Recipe Card bundle (\$49–\$79 hypothesis) + 
genealogy outreach:** combine cursive OCR/stain cleanup roadmap with 
Crestleaf-style link building [18, 19] | New Markets/Monetization | 4 | 3 | 
**High (Gifting AOV)** | Days 31–60 | Recipe bundle inquiries & backlinks 
earned |
| **13** | **Deploy serverless GPU workers (Modal/RunPod) for Restoration 
v3.0:** automate burst LaMa glare repair + CodeFormer/Real-ESRGAN + 
Identity-Lock QA [13, 14, 16] | Technical | 4 | 4 | **High (Margin/Scale)** | 
Days 61–90 | GPU cost per photo & turnaround time |
| **14** | **Ship browser-local `OpenCV.js` auto-crop & `cv.warpPerspective` 
dewarp:** add client-side page/print cropping with manual 4-corner fallback 
[14, 20] | Technical | 4 | 4 | Medium (Free wedge moat) | Days 61–90 | 
Auto-crop acceptance rate vs. manual edits |
| **15** | **Launch double-sided referral credits (\$10 give/get) + opt-in 
Grandparent Share Links:** monetize family sharing on Cloudflare R2 while 
keeping capture tab `connect-src 'none'` [12, 13, 18] | Market/Competitor | 4 |
4 | **High (Compounding LTV)** | Days 61–90 | Viral K-factor & referred 
customer revenue |

---

### Execution Sequence Summary

* **Days 1–30 (Validate & Capture Demand at \$0 Burn):** Flip the SEO gate [2, 
3], fulfill initial **True Physical Twin** and **Restoration** orders manually 
via `#inquiry-dialog` and `restore.ps1` [1, 6], ship the 5 high-intent landing 
pages, add the privacy-first viral colophon to `portable-export.js` [5], and 
start directory submissions plus Reddit warm-up.
* **Days 31–60 (Remove Friction & Unlock Top 2 Wedges):** Replace manual 
invoicing with **Cloudflare Pages + R2 + Stripe** [13, 14], harden mobile 
batches with **Web Workers + `OffscreenCanvas`** and **`WebCodecs`** [14], and 
actively acquire **B2B Photo Managers** and **Kids' Weekly Artwork** parents 
[6, 17].
* **Days 61–90 (Automate Margins & Compound Growth):** Move Restoration v3.0 
onto **Modal/RunPod** serverless GPUs [13, 14], bring **`OpenCV.js` 
auto-crop/dewarp** into the free browser wedge [14, 20], and turn on 
**double-sided referrals** and **opt-in grandparent share links** [12, 13].

🚀 Would you like to move straight into drafting the copy and FAQ schema for 
the **5 Day-1–30 landing pages**, or run web research on the three open 
technical tracks (**iPhone HEIC/HEVC decoding**, **AVIF/WebP export 
shrinking**, and **zero-knowledge E2E share links**)?

Conversation: 939205bf-79b4-4771-aed3-b346171c2c02 (turn 5)


---

