# ShelfKeep Go-To-Market, Technical Roadmap, Competitive Market Teardown, and Growth Blueprint

---

## 1. Market Opportunity & Strategic Positioning

### 1.1. Macro Market Sizing & Industry Growth Dynamics

The global market for physical photo preservation, digital image workflow software, and automated computer vision infrastructure is undergoing a structural paradigm shift. Demand is fueled by expanding consumer print archives, demographic turnover among estate holders, and the migration of machine learning models from centralized cloud hubs to local edge runtimes. 

```
+-----------------------------------------------------------------------------------------+
|                              GLOBAL MARKET LANDSCAPE                                    |
|                                                                                         |
|  [ Photo Printing & Merchandise ]  -----> $26.40B (2026) -> $42.10B (2036) | 5.10% CAGR  |
|  [ Digital Photo Printing ]        -----> $8.17B  (2025) -> $20.54B (2033) | 12.20% CAGR |
|  [ Photographic Services ]         -----> $40.98B (2027) -> $50.70B (2032) | 4.35% CAGR  |
|  [ ML & Image Recognition Soft. ]  -----> $58.56B (2025) -> $212.77B (2034)| 15.20% CAGR |
+-----------------------------------------------------------------------------------------+
```

* **Global Photo Printing and Merchandise Market:** Valued at $26.40 billion in 2026 and projected to reach $42.10 billion by 2036, representing a 5.10% compound annual growth rate (CAGR).
* **Digital Photo Printing Sector:** Estimated at $8.17 billion in 2025 and forecasted to reach $20.54 billion by 2033, driven by a 12.20% CAGR.
* **Photographic Services Market:** Projected to increase from $40.98 billion in 2027 to $50.70 billion by 2032, expanding at a CAGR of 4.35%.
* **Machine Learning & Image Recognition Software Infrastructure:** Valued at $58.56 billion in 2025 and anticipated to reach $212.77 billion by 2034, registering a high-growth CAGR of 15.20%.

#### Strategic Synthesis: Edge Machine Learning Capturing Analog Print Share
The high-growth trajectory of machine learning software ($212.77B by 2034 at a 15.20% CAGR) directly intersects with the expanding physical photo printing market ($42.10B by 2036). Historically, automated document boundary detection, facial clustering, and color restoration required uploading high-resolution media payloads to centralized server farms (e.g., AWS EC2/S3 clusters), incurring massive recurring cloud bandwidth, storage, and compute costs. 

Recent breakthroughs in WebAssembly (WASM), WebGPU, and client-side ONNX runtimes now allow complex computer vision pipelines to execute natively within the client browser. ShelfKeep capitalizes on this architectural shift: by transferring computer vision execution entirely to the user's local device, ShelfKeep captures market demand across analog print collections ($42.10B target market) while maintaining a zero-server compute cost structure. This enables software-grade restoration without the server overhead, egress costs, or subscription dynamics that erode profit margins in traditional SaaS models.

---

### 1.2. Value Proposition & Local-First Privacy Positioning

ShelfKeep is a browser-only, privacy-first local photo album builder and digitization platform. It directly addresses growing consumer friction surrounding cloud lock-in, predatory storage subscriptions, data harvesting, and physical shipping liability.

```
+-------------------------------------------------------------------+
|                        CLIENT WEB BROWSER                         |
|                                                                   |
|  [ File Ingestion ] ---> [ Local Processing ] ---> [ IndexedDB ]   |
|         |                        |                        |       |
|         v                        v                        v       |
|  (Local FileSystem)      (OpenCV.js / Canvas)      (Album State)  |
|                                                                   |
| ----------------------------------------------------------------- |
|               Content Security Policy: connect-src 'none'         |
|               (Zero Outbound Network Requests Permitted)          |
+-------------------------------------------------------------------+
                                  |
                                  x  <--- [ Centralized Cloud Servers ]
```

#### Contrast Against Commercial Cloud Competitors
Legacy mail-in digitizers, big-box drop-off networks, and consumer SaaS scanning apps enforce business models built on centralized data collection and recurring cloud hosting fees:
* **Data Harvesting & Behavioral Tracking:** Commercial apps capture user real names, email addresses, transaction histories, device identifiers (IDFA, GAID), approximate geolocations, and telemetry data via embedded trackers (e.g., PostHog, Shopify analytics, Facebook pixel tags).
* **Expiring Cloud Access Windows:** Big-box retail conversion services (such as CVS and Walmart transfers powered by Capture/YesVideo) host consumer scans on cloud hubs (e.g., MemoryCloud) for only 60 to 90 days. If users fail to download their files before this window closes, file access is revoked and archives are scheduled for permanent deletion unless the customer pays recurring storage fees starting at $4.99 per month.
* **Subscription Auto-Renewals:** SaaS scan platforms default to auto-renewing subscriptions. Should a user's credit card expire or payment fail past a standard 30-day grace period, stored media and back-up archives are purged from cloud storage servers.

#### Technical Privacy Boundary
ShelfKeep operates entirely within the client's web browser DOM thread and Web Worker environment, enforcing a hard boundary against external servers:
1. **Client-Side Execution:** File parsing, optical normalization, frame sampling, canvas rendering, dynamic memory scaling, and structural assembly execute strictly on local CPU/GPU hardware.
2. **Strict Content Security Policy (CSP):** The platform operates under a restrictive `connect-src 'none'` CSP directive. This programmatic network lock blocks outbound fetch/XHR calls, tracking pixels, third-party analytics scripts, and remote API calls.
3. **Isolated Local Storage:** Album configurations, user notes, page layouts, and image metadata are stored locally on the client device using browser `IndexedDB` storage, eliminating remote data leakage risks.

---

## 2. Competitive Teardown & Landscape Analysis

### 2.1. Mail-In Digitization & Big-Box Retail Chains

Mail-in conversion services (Legacybox, Capture/YesVideo, CVS/Walmart transfers, Artkive, EverPresent) process analog photo prints, slides, film reels, and videotapes through centralized regional hubs. 

```
+------------------+----------------------------------+-----------------------------------+------------------------------------+
| Provider         | Operational Model                | Turnaround & Mechanics            | Financial & Liability Terms        |
+------------------+----------------------------------+-----------------------------------+------------------------------------+
| Legacybox        | Custom pack-and-ship kit         | 2–3 weeks processing time         | Disclaims transit/handling risk;   |
|                  | sent to consumer home            | (under 30 days door-to-door)      | limits liability to raw media cost |
+------------------+----------------------------------+-----------------------------------+------------------------------------+
| Capture / CVS /  | Retail drop-off outsourced to    | 2–3 weeks turn-around;            | Big-box retail partners disclaim   |
| Walmart          | central Georgia processing hub   | MemoryCloud digital delivery      | store liability for lost goods     |
+------------------+----------------------------------+-----------------------------------+------------------------------------+
| Artkive          | Starter kit box ($39 upfront)    | Kit sent; artwork photographed;   | $39 non-refundable starter fee     |
|                  | sent for kids' artwork           | mandatory final itemized invoice  | does not apply to final book cost  |
+------------------+----------------------------------+-----------------------------------+------------------------------------+
| EverPresent      | Prepaid UPS label, local drop-   | Custom itemized quote issued      | Quote accepted before work starts; |
|                  | off, or nationwide mail-in       | upon lab receipt and hand-count   | high custom photographic costs     |
+------------------+----------------------------------+-----------------------------------+------------------------------------+
```

#### Financial Liability & Loss Exposure Contrast
A critical vulnerability of mail-in and retail drop-off workflows is the complete absence of financial liability for lost or destroyed physical media. Big-box retailers (CVS, Walmart) act strictly as drop-off locations, delegating physical transit and conversion to third-party labs (Capture/YesVideo). Retail drop-off contracts explicitly disclaim store liability for original items lost, stolen, or damaged during transport.

Furthermore, mail-in digitizers standardly limit their maximum legal financial liability to the unexposed replacement cost of the raw physical media (e.g., reimbursing the user $2 to $5 for a blank tape or standard piece of photographic paper). Irreplaceable family heirlooms, multi-generational albums, and historic prints are carried through physical shipping carriers without financial backing. ShelfKeep eliminates transit loss, lab damage, and carrier misplacement by digitizing original albums locally within the home environment.

#### Pricing Traps and Structural Friction
* **MemoryCloud Deletion Mechanics:** Capture and its retail partners host digital files on MemoryCloud for 60 to 90 days. If consumers do not download their assets or enroll in a paid monthly storage plan ($4.99/month), access is severed and files are permanently purged.
* **Artkive Billing Structure:** Artkive charges an initial $39 fee for a shipping box and prepaid UPS label. This $39 payment is **non-refundable** and **does not count as a deposit** toward photo scanning, editing, or book creation. Once artwork reaches the facility and is photographed, an itemized invoice is generated per piece. Crucially, removing artwork pieces after photography does *not* retroactively reduce the final invoice total.
* **EverPresent Custom Quoting:** EverPresent provides prepaid UPS shipping labels or local drop-offs across non-standard formats (recipe cards, kids' art, scrapbooks). However, final costs require lab inspection and itemized approval, frequently running into hundreds or thousands of dollars for medium-sized family archives.

---

### 2.2. Mobile Scanning & SaaS Applications

Mobile applications leverage smartphone camera hardware and onboard computer vision to digitize physical prints, replacing traditional flatbed hardware. However, they introduce subscription friction and data collection protocols.

#### Photomyne Teardown
* **Monetization Mechanics:** Free to download, but locks basic saving, exporting, and multi-photo cropping behind recurring subscription memberships or an upfront $119.99 3-year pass (which explicitly does *not* provide permanent lifetime access). Advanced enhancement tools—such as AI colorization, facial sharpening, and backlight correction—require separate credit purchases.
* **Data Tracking & Privacy Disclosures:** Photomyne collects real names, email addresses, transaction histories, app interaction events, crash diagnostics, device identifiers (IDFA/GAID), and approximate geolocation data. Scanned materials and document assets are backed up to Amazon Web Services (AWS) cloud servers, and interaction telemetry is shared with ad networks for conversion tracking and targeted advertising.

#### Heirloom Teardown
* **Dual Operational Framework:** Heirloom operates both a consumer iOS scanning application and a mail-in laboratory scanning service.
  * *iOS Application Architecture:* Captures print fronts and back-side handwriting simultaneously, performing local face grouping entirely on-device. The first 50 scans are free and ad-free. Past 50 scans, an in-app banner appears unless unlocked via "Heirloom Unlimited" for a single one-time fee of $5.99. Users can export raw image libraries directly to Apple Photos or export batch archives as a compressed ZIP file accompanied by a structured metadata CSV spreadsheet.
  * *Handwriting OCR Integration:* Heirloom automatically reads handwritten notes on the back of scanned prints using optical character recognition (OCR) to suggest captions and dates for user review. *Contrast:* While Heirloom applies automated cloud/on-device OCR parsing to back-side notes, ShelfKeep prioritizes zero-error manual metadata persistence inside local `IndexedDB` schemas, ensuring exact transcription control without OCR misinterpretation.
  * *Mail-In Scanning Service:* Provides a $14.99 prepaid UPS label, itemizes collections upon lab receipt, scans prints at 600 DPI, and delivers uncompressed digital assets via download.

---

### 2.3. Perpetual Storage & Self-Hosted Alternatives

#### FOREVER.com Analysis
FOREVER.com offers guaranteed, long-term cloud storage built around an upfront financial endowment framework.
* **Capital Economics:** Rejects monthly SaaS subscriptions in favor of high upfront one-time payments or 24-month installment plans, ranging from $179.99 for 10 GB ($18.00/GB) to $10,999.99 for 2 TB ($5.50/GB).
* **Governance Fund:** Backed by the FOREVER Guarantee Fund (FGF), a regulated capital reserve managed to yield investment returns that subsidize cloud maintenance costs for the owner's lifetime plus 100 years.
* **Data Privacy:** Stores original files at uncompressed full resolution with zero data mining, zero ad targeting, and zero third-party telemetry.

#### Immich (Self-Hosted Digital Asset Management) Analysis
Immich targets self-hosted power users seeking an open-source, private cloud alternative to Google Photos.
* **Microservices Architecture:** Deployed locally using Docker Compose, combining Node.js/TypeScript API servers, PostgreSQL for relational metadata, Redis for job queue management, and a microservice stack.
* **Local Machine Learning:** Integrates a local Python container running TensorFlow to execute facial recognition, clustering, and CLIP semantic search (e.g., querying "vintage car" or "beach trip") entirely within the local network boundary.
* **External Libraries Indexing Feature:** Immich includes an "External Libraries" feature that allows the system to index and display existing local photo directories without copying or duplicating files on disk, conserving storage space. *Contrast:* While Immich requires specialized server administration skills (Docker, terminal execution, Nginx reverse proxy configuration for HTTPS) to index local drives, ShelfKeep achieves direct browser ingestion and single-file HTML export with zero server or container installation requirements.

---

### 2.4. Comprehensive Competitive Teardown Matrix

| Feature / Parameter | **ShelfKeep** | **Legacybox / Capture** | **Photomyne** | **FOREVER.com** | **Immich** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Architecture / Storage Strategy** | Client-side DOM execution; local browser `IndexedDB` | Industrial facility processing; cloud host (MemoryCloud / AWS) | Centralized cloud infrastructure (AWS S3) | Permanent cloud storage backed by FGF endowment fund | Self-hosted Docker Compose microservices stack |
| **Data Privacy & Tracking Policy** | Zero tracking; strict `connect-src 'none'` CSP; zero server logs | Collects personal identifiers, device telemetry, and ad data | Tracks app events, ad identifiers, device data, & crash logs | Zero data mining; zero advertising; non-commercial storage | 100% private; zero external telemetry |
| **Cost Structure & Pricing Dynamics** | Free core baseline; optional $9.99–$14.99 lifetime local unlock | High per-item fees + $4.99/mo after 60–90 day cloud window | Subscription SaaS / $119.99 3-yr pass + separate AI credits | High upfront one-time fees ($179.99/10GB to $10,999.99/2TB) | 100% Free, open-source software (FUTO backed) |
| **Cloud Lock-in / Data Deletion Risk** | Zero cloud lock-in; exports portable standalone HTML | Deletes files after 60–90 days unless paying monthly fee | Media locked behind active subscription/membership | Lifetime + 100-year storage guarantee contract | No data deletion risk; complete self-sovereignty |
| **Technical Setup Barrier for Users** | Zero setup; runs instantly in standard modern browsers | Low technical setup; physical pack-and-ship mechanics | Low setup; mobile app store installation | Low setup; standard web browser and mobile app interface | High setup barrier; requires Docker, terminal, & reverse proxy |

---

## 3. Technical Architecture & Product Roadmap

### 3.1. Current Alpha Architecture (v1.1.0 Baseline)

The active ShelfKeep public alpha (`good-enough-productions/shelfkeep-alpha`) is deployed as a static web application on GitHub Pages. It performs file ingestion, dynamic normalization, state management, and export rendering entirely within the client's browser thread without external API calls.

```
+-------------------------------------------------------------------+
|                     SHELFKEEP ALPHA ARCHITECTURE                  |
|                                                                   |
| [ Folder / File Ingest ] -> Natural Alphanumeric Sorting          |
| [ Video Frame Sampling ] -> Extract Frames (MP4/WebM/MOV)        |
| [ Synthetic Demo Core  ] -> 6 Built-in Sample Keepsakes           |
| [ State Engine         ] -> Single-Album Storage via IndexedDB    |
| [ Performance Engine   ] -> Dynamic lowMem Downscaling            |
|                              + yieldToMain() Iteration Throttling |
|                              + releaseCanvas() Buffer Cleanup     |
| [ Compliance Engine    ] -> WCAG AA Contrast & 44px Touch Targets |
| [ Export Engine        ] -> Standalone Portable HTML Bundle       |
+-------------------------------------------------------------------+
```

#### Core Functional Capabilities
* **Local Media Ingestion:** Accepts loose image files, browser-readable directory trees via File System Access APIs, or video containers (`MP4`, `WebM`, `MOV`).
* **Synthetic Sample Keepsakes:** Includes **6 built-in synthetic sample keepsakes**, allowing new users to immediately test album features, search functions, and preview modes without uploading personal media or overwriting existing saved state.
* **Folder & Video Frame Processing:** Executes natural alphanumeric sorting across directory structures and extracts stable, sampled video frames from uploaded video clips.
* **State Persistence & Search:** Persists album layouts, page configurations, photo titles, and text notes locally within `IndexedDB`. Features live search indexing across filenames, titles, and text story notes.
* **Templates & Preview Modes:** Offers three distinct album visual themes (*Garden cloth*, *Heritage leather*, *Midnight linen*) across five display modes (*Cover*, *Double-page*, *Single-page*, *Photo-by-photo*, *Fullscreen*). Supports both *Close-enough replica* mode and non-destructive *True-twin exact preview* mode.
* **Accessibility & Guidance:** Built with **WCAG AA text contrast compliance**, minimum **44px mobile touch targets**, an in-app inquiry dialog generating pre-formatted project briefs (email or GitHub Issue), and a standalone plain-English user guide embedded directly at `readme.html`.
* **Standalone Portable HTML Export:** Compiles the complete album layout, styling, navigation scripts, and image binaries into a single, portable HTML file with embedded Base64/DataURL images for offline viewing.

#### Mobile Memory & INP Hardening Protocols (Antigravity B.3)
To prevent browser process terminations (Out-Of-Memory crashes), high Interaction to Next Paint (INP) latency, and main-thread blocking during large batch ingestion, the execution engine enforces three performance protocols:
1. **Dynamic Low-Memory Downscaling (`lowMem`):** Caps canvas rendering resolution dynamically when `navigator.deviceMemory <= 4` or when an ingested album batch exceeds 40 image files.
2. **Main-Thread Yielding (`yieldToMain`):** Breaks up long-running loops during image normalization, frame extraction, and Base64 export encoding by yielding execution back to the browser's UI thread via `setTimeout(..., 0)` or `scheduler.yield()`.
3. **Canvas Buffer Purging (`releaseCanvas`):** Prevents memory leaks by explicitly clearing canvas context allocation immediately following encoding operations:
   ```javascript
   function releaseCanvas(canvas) {
     const ctx = canvas.getContext('2d');
     if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
     canvas.width = 0;
     canvas.height = 0;
   }
   ```

---

### 3.2. In-Browser Machine Learning & Computer Vision Stack

To upgrade from manual image ingestion to automated quad document cropping and edge enhancement without violating the `connect-src 'none'` boundary, client-side processing utilizes WebAssembly (WASM), OpenCV.js, ONNX Runtime Web, and WebGPU.

#### OpenCV.js Perspective Correction & Quad Contour Selection Engine
To detect document boundaries on physical album page scans, OpenCV.js executes a multi-stage computer vision pipeline directly within the browser DOM thread:

```javascript
/**
 * Executes automatic document boundary detection and quad perspective correction
 * @param {HTMLImageElement|HTMLCanvasElement} imageElement - Input DOM element
 * @param {HTMLCanvasElement} canvasOutputElement - Target DOM canvas for output
 */
function processDocumentScan(imageElement, canvasOutputElement) {
  // Step 1: Image Ingestion and Grayscale Conversion
  let src = cv.imread(imageElement);
  let gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);

  // Step 2: Noise Reduction via Gaussian Blur
  let blurred = new cv.Mat();
  let ksize = new cv.Size(5, 5);
  cv.GaussianBlur(gray, blurred, ksize, 0, 0, cv.BORDER_DEFAULT);

  // Step 3: Edge Detection / Binary Thresholding
  let thresholded = new cv.Mat();
  cv.threshold(blurred, thresholded, 100, 255, cv.THRESH_BINARY);

  // Step 4: Contour Extraction & Largest Quad Identification
  let contours = new cv.MatVector();
  let hierarchy = new cv.Mat();
  cv.findContours(thresholded, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

  let maxArea = 0;
  let approx = new cv.Mat();
  let foundQuad = false;

  for (let i = 0; i < contours.size(); ++i) {
    let cnt = contours.get(i);
    let area = cv.contourArea(cnt);
    if (area > 1000) { // Filter out minor background noise
      let peri = cv.arcLength(cnt, true);
      let tmpApprox = new cv.Mat();
      cv.approxPolyDP(cnt, tmpApprox, 0.02 * peri, true);
      
      // Select the largest quadrilateral contour
      if (tmpApprox.rows === 4 && area > maxArea) {
        maxArea = area;
        tmpApprox.copyTo(approx);
        foundQuad = true;
      }
      tmpApprox.delete();
    }
    cnt.delete();
  }

  if (!foundQuad) {
    console.warn("No valid 4-point quadrilateral contour identified.");
    src.delete(); gray.delete(); blurred.delete(); 
    thresholded.delete(); contours.delete(); hierarchy.delete(); approx.delete();
    return;
  }

  // Step 5: Extract & Sort Corner Points (Top-Left, Top-Right, Bottom-Right, Bottom-Left)
  let rawPoints = [];
  for (let j = 0; j < 4; j++) {
    rawPoints.push({ x: approx.data32F[j * 2], y: approx.data32F[j * 2 + 1] });
  }

  // Sort based on coordinate sums (x + y) and differences (x - y)
  rawPoints.sort((a, b) => (a.x + a.y) - (b.x + b.y));
  let topLeft = rawPoints[0];
  let bottomRight = rawPoints[3];

  let remaining = [rawPoints[1], rawPoints[2]];
  remaining.sort((a, b) => (a.x - a.y) - (b.x - b.y));
  let topRight = remaining[1];
  let bottomLeft = remaining[0];

  let sortedPoints = [topLeft, topRight, bottomRight, bottomLeft];

  // Step 6: Calculate Target Output Dimensions
  function distance(p1, p2) {
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
  }

  let width = Math.max(distance(sortedPoints[0], sortedPoints[1]), distance(sortedPoints[3], sortedPoints[2]));
  let height = Math.max(distance(sortedPoints[0], sortedPoints[3]), distance(sortedPoints[1], sortedPoints[2]));

  // Step 7: Construct Source and Destination Transformation Matrices
  let srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
    sortedPoints[0].x, sortedPoints[0].y,
    sortedPoints[1].x, sortedPoints[1].y,
    sortedPoints[2].x, sortedPoints[2].y,
    sortedPoints[3].x, sortedPoints[3].y
  ]);

  let dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
    0, 0,
    width, 0,
    width, height,
    0, height
  ]);

  // Step 8: Calculate Transformation Matrix and Execute Perspective Warp
  let M = cv.getPerspectiveTransform(srcTri, dstTri);
  let warpedDst = new cv.Mat();
  let dsize = new cv.Size(width, height);
  cv.warpPerspective(src, warpedDst, M, dsize, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar());

  // Render processed quad directly to destination DOM canvas
  cv.imshow(canvasOutputElement, warpedDst);

  // Step 9: Explicit WASM Memory Deallocation (Prevents Heap Bloat)
  src.delete(); gray.delete(); blurred.delete(); thresholded.delete();
  contours.delete(); hierarchy.delete(); approx.delete();
  srcTri.delete(); dstTri.delete(); M.delete(); warpedDst.delete();
}
```

#### Client-Side Background Removal & Image Enhancement Pipeline
Client-side image segmentation and background removal integrate `@imgly/background-removal` via ONNX Runtime Web using a WebAssembly execution context:
1. **Model Loading:** The ONNX segmentation model weights are loaded locally into WebAssembly memory buffers.
2. **Tensor Quantization:** Input canvas pixels are downsampled to the neural network's target matrix tensor size.
3. **Inference Execution:** ONNX Runtime Web executes WASM tensor inference on-device, generating a per-pixel foreground probability map.
4. **Canvas Compositing:** The probability map is converted into an alpha mask channel and merged with the source DOM image, yielding isolated photograph assets on a transparent HTML5 canvas.

#### Browser Video Demuxing and Decoding Pipeline
The browser-native WebCodecs API processes raw `EncodedVideoChunk` objects for hardware-accelerated video decoding. However, WebCodecs lacks container-level parsing capabilities. To ingest video containers (`MP4`, `WebM`, `MOV`) within the DOM, ShelfKeep integrates client-side demuxing libraries (`web-demuxer` or `MediaBunny`). These tools demux raw binary container streams into elementary video tracks before passing encoded chunks to WebCodecs pipelines.

---

### 3.3. Multi-Phase Technical Product Roadmap & WASM Caching Strategy

```
+-------------------------------------------------------------------+
| PHASE 1: Core Optimization & Local Vision (Near-Term)            |
|   * OpenCV.js document boundary auto-cropping                     |
|   * Quad perspective correction (cv.warpPerspective)              |
|   * Workbox (workbox-sw.js) WASM CacheFirst PWA caching strategy  |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| PHASE 2: Edge AI & Hardware Acceleration (Mid-Term)               |
|   * Client-side background removal (@imgly/background-removal)    |
|   * ONNX Runtime Web WebAssembly segmentation models              |
|   * WebGPU WGSL compute shaders for zero-thrash parallel filters  |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| PHASE 3: High-Fidelity Export & Archival Engine (Long-Term)       |
|   * Native WebCodecs frame decoding, demuxing, and remuxing       |
|   * Multi-album local state management in IndexedDB               |
|   * Batch export engine (ZIP archives + structured CSV metadata)  |
+-------------------------------------------------------------------+
```

#### Multi-Megabyte WASM Asset Caching Strategy (Workbox Integration)
Integrating client-side computer vision requires handling multi-megabyte binary assets, such as `opencv.js` (~8–10MB) and `@imgly/background-removal` ONNX neural models (~20–40MB). Standard service worker precaching strategies fail on large binary payloads due to browser storage limits and initial render blocking. 

ShelfKeep enforces a Workbox (`workbox-sw.js`) caching architecture tailored for heavy WebAssembly modules:

```javascript
// workbox-config.js / Service Worker Implementation
importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.0.2/workbox-sw.js');

workbox.setConfig({ debug: false });
workbox.core.setCacheNameDetails({
  prefix: 'shelfkeep-wasm-cache',
  suffix: 'v1.1.0'
});

// Cache Strategy 1: WASM & ONNX Binary Assets (CacheFirst with Range Requests)
workbox.routing.registerRoute(
  ({ request, url }) => url.pathname.endsWith('.wasm') || url.pathname.endsWith('.onnx') || url.pathname.includes('opencv'),
  new workbox.strategies.CacheFirst({
    cacheName: 'shelfkeep-heavy-binaries',
    plugins: [
      new workbox.expiration.ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365, // Cache for 1 Year
      }),
      new workbox.cacheableResponse.CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);
```
* **Background Pre-fetching:** Large WASM binaries are fetched asynchronously only *after* the primary UI thread fires the `window.onload` event, keeping initial PageSpeed and INP metrics optimized.
* **HTTP Range Request Support:** Uses Workbox Range Request handling to stream WASM dynamic chunk segments into IndexedDB and CacheStorage, preventing web worker memory exhaustion on mobile browsers.

#### Phase 1: Near-Term Enhancements (Core Optimization & Local Vision)
* Integrate OpenCV.js contour detection and quadrilateral perspective transformations (`cv.warpPerspective`) into the public ingest pipeline.
* Deploy Workbox (`workbox-sw.js`) Service Worker offline caching for binary assets, enabling complete offline PWA execution.

#### Phase 2: Mid-Term Machine Learning Integration (Edge AI)
* Integrate `@imgly/background-removal` via ONNX Runtime Web WASM, permitting single-click photo extraction from scanned album pages.
* Construct WebGPU WGSL compute shader pipelines for real-time parallel image adjustments (exposure, contrast, tint) without CPU-GPU memory buffer thrashing.

#### Phase 3: High-Fidelity Export & Archival Engine
* Deploy WebCodecs frame decoding combined with client-side container demuxing (`web-demuxer` / `MediaBunny`) to sample high-resolution frames from legacy video clips.
* Expand the local schema to support multi-album persistent management inside `IndexedDB`.
* Build a batch export engine capable of generating compressed ZIP archives containing cropped image assets alongside itemized metadata CSV spreadsheets.

---

## 4. Business & Pricing Tier Architecture

### 4.1. ShelfKeep Product Tiering Structure

ShelfKeep monetizes through local utilities and specialized project services while maintaining a free, local-first core baseline.

| Tier Name | Target Audience | Pricing Model | Included Feature Allocations |
| :--- | :--- | :--- | :--- |
| **Free Tier (Local Core)** | Privacy-conscious consumers; family archivists | **$0 / Permanently Free** | 100% browser-based execution; access to 3 core themes (*Garden*, *Heritage*, *Midnight*); *Close-enough replica* layout mode; 6 synthetic sample keepsakes; local downscaling; standalone HTML export; zero ads, tracking, or cloud uploads. |
| **Pro Unlock (Unlimited Local)** | Power users; family historians; photo organizers | **$9.99 – $14.99 (One-Time Purchase)** | Modeled after Heirloom's single lifetime unlock. Unlocks *True-Twin exact pixel preview*; unlimited album saves; advanced local OpenCV/ONNX restoration filters; batch ZIP archives + CSV metadata spreadsheet exports. |
| **Legacy Keep-Pack (Keepsake Service)** | Families digitizing large heirloom collections | **Project-Based Fee** | Custom project fees for complex physical album conversions, manual graphic retouching, and true-twin physical print book creation. |

---

### 4.2. Monetization Mechanics & CSP-Compliant License Validation

#### In-App Conversion Hooks
* **Non-Destructive True-Twin Preview:** Free users format albums using the *Close-enough replica* mode while non-destructively toggling the locked *True-Twin preview* mode, viewing pixel-exact layout rendering prior to purchase.
* **Interactive Synthetic Restoration Slider:** An interactive before/after restoration slider demonstrates local OpenCV/ONNX tools using non-sensitive synthetic demo media.
* **Direct Inquiry Dialog:** Users seeking physical keepsakes trigger a built-in inquiry dialog that generates pre-formatted project briefs (compatible with email clients or GitHub issues) without requiring account registration.

#### Offline License Verification Architecture (`connect-src 'none'`)
To validate Pro unlocks without violating the strict `connect-src 'none'` Content Security Policy or collecting user telemetry:

```
[ External Payment Gateway ] ---> Issues Cryptographic License Key (Ed25519 Signature)
                                                    |
                                                    v
[ User Enters Key in Browser ] ---> Verified via WebCrypto API (Public Key embedded in JS)
                                                    |
                                                    v
                                [ Pro Features Unlocked Locally ]
```

1. **External Gateway Checkout:** Payment collection occurs on a separate, secure payment processor page (e.g., Stripe Hosted Checkout), completely decoupled from the runtime application DOM.
2. **Asymmetric Key Issuance:** Upon successful payment, the gateway issues a cryptographically signed license string encoded with user parameters (e.g., `LICENSE_PAYLOAD.SIGNATURE`).
3. **Local WebCrypto Verification:** When pasted into ShelfKeep, the application uses the browser's native `WebCrypto API` (`crypto.subtle.verify`) to validate the payload against an embedded public key (`Ed25519`). Verification occurs entirely client-side without making network calls or transmitting telemetry to remote verification servers.

---

## 5. SEO Growth Engine & Marketing Strategy

### 5.1. Keyword Intent Clusters & Content Architecture

| Cluster Name | Target Keywords | Search Intent | Recommended Content Asset |
| :--- | :--- | :--- | :--- |
| **Cluster 1: Privacy & Data Ownership** | `private photo digitizing app`, `scan photos without cloud upload`, `offline photo album builder` | User seeks to digitize personal photo albums without exposing private files to cloud servers, tracking pixels, or AI training data. | Landing Page: *"The Local-First Archival Guide: How to Digitize Photos Directly in Your Browser Without Cloud Uploads."* |
| **Cluster 2: Digitization & Restoration Costs** | `cheapest photo scanning service`, `Legacybox alternatives`, `Photomyne cost vs free` | Consumer is evaluating digitizing service costs, looking for alternatives to cloud access fees, or avoiding MemoryCloud deletion windows. | Teardown Article: *"Comparing Photo Digitization Costs: Subscription Traps, Expiring Cloud Windows, and Lifetime Local Alternatives."* |
| **Cluster 3: DIY Photo Organization & Archiving** | `how to digitize old photo albums`, `scan photo back handwriting`, `convert recipe cards to cookbook` | User is searching for practical steps to digitize physical scrapbooks, hand-written recipe cards, or legacy family prints at home. | Step-by-Step Guide: *"How to Organize Family Recipes and Legacy Albums into Portable Archival HTML Books."* |

---

### 5.2. Platform Distribution Playbooks (Pinterest & Reddit)

#### Pinterest Market Conversion Benchmarks & SEO Blueprint
Pinterest serves as a high-intent discovery engine for DIY photo preservation, wedding archival, and family history projects. Market data indicates that **over 70% of Pinterest users discover new products on the platform**, Pinterest users **spend 40% more money** than users on other social networks, and Pinterest generates **3x more conversions per click** than standard social media channels.

```
+-------------------------------------------------------------------+
|                     PINTEREST METRIC BENCHMARKS                   |
|                                                                   |
|   * Impressions:           5,000+ / month per pin                 |
|   * Pin Click Rate:        1.0% – 3.0%                            |
|   * Save Rate:             2.0% – 5.0%                            |
|   * Outbound Click Rate:   0.5% – 1.5%                            |
+-------------------------------------------------------------------+
```

* **Visual Asset Formats:**
  * Before/after photo restoration graphics.
  * Side-by-side split graphics showing handwritten recipe cards converted into structured HTML cookbook layouts.
  * Infographic checklists detailing home photo preservation steps.

#### Reddit Marketing & Compliance Framework
Acquisition across subreddits (`r/GrowthHacking`, `r/genealogy`, `r/selfhosted`, `r/photoorganizing`, `r/webdev`) mandates strict compliance with community moderation policies to prevent shadowbans or self-promotion penalties.

```
+-------------------------------------------------------------------+
|                    REDDIT DISTRIBUTION FRAMEWORK                  |
|                                                                   |
|  [ Weeks 1–4: Account Warm-Up ] -> Build Karma & Comment History   |
|  [ Subreddit Rules Check    ] -> Verify Sidebar Karma/Thread Rules|
|  [ Value-First Engagement   ] -> Technical Answers + Tool Context |
+-------------------------------------------------------------------+
```

1. **Account Warm-Up (Weeks 1–4):** Build organic karma by commenting constructively, answering technical questions, and sharing non-branded insights across target communities.
2. **Subreddit Rules Compliance Check:** Prior to posting, audit subreddit sidebar rules. Verify minimum karma thresholds, restrict self-promotion to official weekly mega-threads where required, and ensure post histories do not display repetitive promotional link drops.
3. **Value-First Posting Framework:** Lead with technical utility. When addressing scanning or cloud privacy queries, outline the tradeoffs between self-hosted software (Immich), mail-in facilities (EverPresent), and client-side browser runtimes, citing ShelfKeep strictly as one open-source or free local alternative among available tools.

---

### 5.3. Viral Expansion Loops & Zero-Party Data Strategy

#### Embedded Standalone HTML Export Loop
Every album exported via ShelfKeep compiles into a portable HTML file. Embedded within the structural HTML footer is a credit line: 
`"Built privately using ShelfKeep — Local Browser-Only Archival Engine."`

When users share standalone HTML files with family members across local storage or personal drives, recipients open the album directly inside their DOM browser thread, providing an entry point to the platform.

```
[ User Builds Album ] ---> [ Exports Standalone HTML File ]
                                    |
                                    v
                        [ Shared with Family/Friends ]
                                    |
                                    v
                        [ Recipient Opens File in DOM ]
                                    |
                        (Embedded Footer Credit Link)
                                    |
                                    v
                        [ New User Discovers Platform ]
```

* **Viral Growth Coefficient Target:** Target a viral coefficient ($k$-factor) between 0.1 and 0.4 to establish a steady organic referral channel.

#### Privacy-First Zero-Party Data Capture
To maintain compliance with CCPA and GDPR without third-party tracking scripts or cookies:
* **Voluntary Feedback Flows:** User feedback or true-twin keepsake requests generate pre-formatted `mailto:` URI strings or structured GitHub Issue templates populated with user-approved state dumps.
* **Zero Background Telemetry:** The application executes zero background analytics tracking, zero session recording, and zero third-party event logging.

---

## 6. 90-Day Tactical Execution Plan

```
+-------------------------------------------------------------------+
| DAYS 1–30: Technical Hardening & Baseline Distribution            |
|   1. Finalize Antigravity B.3 performance optimizations           |
|   2. Publish Cluster 1 SEO landing pages (Local-First Privacy)    |
|   3. Initiate 2-4 week Reddit karma warm-up protocol              |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| DAYS 31–60: Feature Expansion & Organic SEO Scale                 |
|   1. Deploy OpenCV.js document auto-cropping & quad perspective   |
|   2. Roll out Pinterest visual campaign (5-10 pins weekly)        |
|   3. Publish Cluster 2 & 3 teardowns on competitor cost traps     |
+-------------------------------------------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| DAYS 61–90: Monetization Rollout & Growth Loops                   |
|   1. Launch Pro Tier WebCrypto offline payment unlock mechanics   |
|   2. Activate embedded viral attribution links in HTML exports    |
|   3. Audit outbound clicks & IndexedDB metrics to refine roadmap  |
+-------------------------------------------------------------------+
```

### 6.1. Phase 1: Days 1–30 — Technical Hardening & Baseline Distribution

1. **Deploy Antigravity B.3 Performance Updates:** Deploy mobile hardening protocols to the public alpha (`good-enough-productions/shelfkeep-alpha`). Enforce `yieldToMain()` execution throttling, dynamic `lowMem` downscaling (`navigator.deviceMemory <= 4` or files > 40), and explicit `releaseCanvas()` buffer purging.
2. **Publish Privacy SEO Landing Pages:** Author and launch core Cluster 1 SEO pages targeting privacy keywords (`private photo digitizing app`, `scan photos without cloud upload`).
3. **Execute Reddit Account Warm-Up:** Initiate the 2 to 4-week warm-up protocol across `r/genealogy`, `r/selfhosted`, and `r/photoorganizing`, establishing non-promotional account karma.

---

### 6.2. Phase 2: Days 31–60 — Feature Expansion & Organic SEO Scale

1. **Integrate OpenCV.js Document Detection:** Release OpenCV.js vision tools into the public alpha, enabling quad boundary detection, thresholding, and perspective transforms (`cv.warpPerspective`) for scanned physical photo prints.
2. **Launch Pinterest Visual Campaign:** Deploy the Pinterest SEO strategy by publishing 5 to 10 visual pins weekly focusing on before/after restorations, recipe book transformations, and archival checklists.
3. **Publish Competitor Cost Teardowns:** Release Cluster 2 and Cluster 3 teardown articles contrasting expiring cloud access windows (MemoryCloud 60–90 day deletion policies) against lifetime local HTML exports.

---

### 6.3. Phase 3: Days 61–90 — Monetization Rollout & Growth Loops

1. **Deploy Pro Tier Purchase Mechanics:** Launch the one-time $9.99–$14.99 Pro unlock structure using WebCrypto API offline signature verification (`Ed25519`), integrated alongside the non-destructive *True-Twin preview* mode.
2. **Activate Standalone HTML Attribution Loop:** Verify that all exported standalone HTML files contain embedded attribution links (`"Built privately using ShelfKeep"`), initializing organic referral loops.
3. **Audit Key Metrics & Refine Roadmap:** Evaluate outbound Pinterest conversion traffic, organic search keyword rankings, client-side survey responses, and IndexedDB performance to refine the 180-day technical product roadmap.