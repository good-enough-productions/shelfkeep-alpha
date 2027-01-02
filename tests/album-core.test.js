import test from "node:test";
import assert from "node:assert/strict";

import {
  EXPORT_PRESETS,
  applyAiCaptions,
  buildAiCaptionPrompt,
  buildHeicNotice,
  buildShareWarningText,
  buildViewEntries,
  canUseWebCodecsSampler,
  checkStorageQuotaWarning,
  chooseTemplate,
  compareCropFingerprints,
  countHeicFiles,
  createCropFingerprint,
  detectVideoCodecHint,
  dhashDistance,
  estimateExportBytes,
  estimateFrameSharpness,
  formatVideoPreflight,
  friendlyAlbumTitle,
  isCameraFilename,
  mapPositionAcrossModes,
  meanFrameDifference,
  normalizeRotation,
  sampleFrameTimes,
  searchItems,
  selectPausePlateaus,
  slugify,
  sortPhotoFiles,
  titleFromFilename,
} from "../album-core.js";
import { buildPortableAlbumDocument } from "../portable-export.js";
import { SAMPLE_ALBUM_META } from "../sample-album.js";

test("sample album metadata is complete, unique, and searchable", () => {
  assert.equal(SAMPLE_ALBUM_META.length, 6);
  assert.equal(new Set(SAMPLE_ALBUM_META.map((meta) => meta.id)).size, 6);
  for (const meta of SAMPLE_ALBUM_META) {
    assert.ok(meta.width > 0 && meta.height > 0, `${meta.id} needs positive dimensions`);
    for (const field of ["caption", "title", "sourceName", "pageLabel"]) {
      assert.ok(String(meta[field] || "").trim(), `${meta.id} needs ${field}`);
    }
  }
  assert.equal(searchItems(SAMPLE_ALBUM_META, "cobbler").length, 1);
});

test("portable album document has hovertext, mobile tap targets, attribution, and unique scan labels", () => {
  const html = buildPortableAlbumDocument({
    title: "Check",
    layout: "page-scan",
    items: [{ id: "a", title: "A", pageLabel: "Captured page", dataUrl: "data:image/jpeg;base64,AA==" }],
  });
  assert.match(html, /title="[^"]+"/);
  assert.match(html, /@media\(max-width:780px\)[^\n]*min-height:44px/);
  assert.ok(html.includes("Good Enough Productions"));
  assert.ok(html.includes("/\\d+$/.test(baseLabel)"));
  assert.match(html, /\\d\+\$/);
});

test("photo files sort naturally and titleFromFilename stays readable", () => {
  const files = [
    { name: "page10.jpg", webkitRelativePath: "Family/page10.jpg" },
    { name: "page2.jpg", webkitRelativePath: "Family/page2.jpg" },
    { name: "page1.jpg", webkitRelativePath: "Family/page1.jpg" },
  ];
  assert.deepEqual(
    sortPhotoFiles(files).map((file) => file.name),
    ["page1.jpg", "page2.jpg", "page10.jpg"],
  );
  assert.equal(titleFromFilename("summer-trip_1995.jpeg"), "Summer Trip 1995");
  assert.equal(slugify("  Family & Friends!  "), "family-friends");
});

test("video times cover the readable portion without exceeding the alpha limit", () => {
  const short = sampleFrameTimes(0.2);
  assert.equal(short.length, 1);
  assert.equal(short[0], 0.05);

  const long = sampleFrameTimes(300);
  assert.equal(long.length, 80);
  assert.ok(long[0] >= 0);
  assert.ok(long.at(-1) < 300);
  assert.ok(long.every((time, index) => index === 0 || time > long[index - 1]));
});

test("frame difference rejects identical signatures and scores changed frames", () => {
  const left = new Uint8Array([0, 80, 160, 255]);
  assert.equal(meanFrameDifference(left, new Uint8Array(left)), 0);
  assert.ok(meanFrameDifference(left, new Uint8Array([255, 160, 80, 0])) > 0.4);
  assert.equal(meanFrameDifference(left, new Uint8Array(2)), 1);
});

test("templates support explicit choice and deterministic random selection", () => {
  assert.equal(chooseTemplate("heritage", 0), "heritage");
  assert.equal(chooseTemplate("auto", 0), "garden");
  assert.equal(chooseTemplate("auto", 0.99), "midnight");
});

test("loose-photo view creates cover, spreads, and photo-by-photo entries", () => {
  const album = {
    layout: "mounted",
    items: Array.from({ length: 10 }, (_, index) => ({ id: `p-${index}` })),
  };
  const spreads = buildViewEntries(album, "double");
  assert.equal(spreads.length, 3);
  assert.equal(spreads[1].items.length, 8);
  assert.equal(spreads[2].items.length, 2);

  const single = buildViewEntries(album, "single");
  assert.equal(single.length, 4);
  assert.equal(single[1].items.length, 4);

  const photos = buildViewEntries(album, "photo");
  assert.equal(photos.length, 11);
  assert.equal(photos[1].kind, "photo");
});

test("page-scan twin pairs 2 facing pages in double mode and 1 per page in single mode", () => {
  const album = {
    layout: "page-scan",
    items: [
      { id: "cover-page", pageLabel: "Page 1" },
      { id: "inside-page", pageLabel: "Page 2" },
      { id: "last-page", pageLabel: "Page 3" },
    ],
  };
  const doubleEntries = buildViewEntries(album, "double");
  assert.equal(doubleEntries.length, 3);
  assert.equal(doubleEntries[1].kind, "scan-spread");
  assert.equal(doubleEntries[1].label, "Pages 1–2");
  assert.deepEqual(doubleEntries[1].items.map((i) => i.id), ["cover-page", "inside-page"]);
  assert.equal(doubleEntries[2].label, "Page 3");

  const singleEntries = buildViewEntries(album, "single");
  assert.deepEqual(singleEntries.slice(1).map((entry) => entry.items[0].id), ["cover-page", "inside-page", "last-page"]);
  assert.deepEqual(singleEntries.slice(1).map((entry) => entry.label), ["Page 1", "Page 2", "Page 3"]);

  const videoAlbum = {
    layout: "page-scan",
    items: [
      { id: "frame-1", pageLabel: "Captured page" },
      { id: "frame-2", pageLabel: "Captured page" },
    ],
  };
  assert.deepEqual(
    buildViewEntries(videoAlbum, "single").slice(1).map((entry) => entry.label),
    ["Captured page 1", "Captured page 2"],
  );
});

test("mapPositionAcrossModes preserves the reader's place across view modes", () => {
  const album = {
    layout: "mounted",
    items: Array.from({ length: 10 }, (_, index) => ({ id: `p-${index}` })),
  };
  for (const mode of ["double", "single", "photo"]) {
    assert.equal(mapPositionAcrossModes(album, "double", 0, mode), 0);
  }
  assert.equal(mapPositionAcrossModes(album, "double", 2, "single"), 3);
  assert.equal(mapPositionAcrossModes(album, "double", 2, "photo"), 9);
  assert.equal(mapPositionAcrossModes(album, "single", 2, "double"), 1);

  const scans = {
    layout: "page-scan",
    items: Array.from({ length: 5 }, (_, index) => ({ id: `s-${index}`, pageLabel: "Page" })),
  };
  assert.equal(mapPositionAcrossModes(scans, "double", 2, "single"), 3);
  assert.equal(mapPositionAcrossModes(scans, "single", 3, "double"), 2);
  assert.equal(mapPositionAcrossModes(scans, "photo", 4, "double"), 2);
  assert.equal(mapPositionAcrossModes(scans, "single", 3, "photo"), 3);
});

test("formatVideoPreflight summarizes length, samples, and mobile warnings", () => {
  const ok = formatVideoPreflight(175, 50 * 1024 * 1024);
  assert.equal(ok.durationLabel, "2:55");
  assert.equal(ok.sampleCount, 80);
  assert.ok(ok.spacingSeconds >= 2.0 && ok.spacingSeconds <= 2.4);
  assert.equal(ok.warning, "");

  assert.ok(formatVideoPreflight(360, 450 * 1024 * 1024).warning.length > 0);

  const bad = formatVideoPreflight(NaN, 0);
  assert.equal(bad.sampleCount, 0);
  assert.ok(bad.warning.length > 0);
});

test("search matches filenames, titles, and notes with all query terms", () => {
  const items = [
    { title: "Beach 1995", caption: "Family at Daytona", sourceName: "scan-01.jpg" },
    { title: "Birthday", caption: "Maezie turns six", sourceName: "party.png" },
  ];
  assert.deepEqual(searchItems(items, "daytona family").map((item) => item.title), ["Beach 1995"]);
  assert.deepEqual(searchItems(items, "party"), items.slice(1));
  assert.deepEqual(searchItems(items, ""), []);
});

test("portable export embeds album data without allowing closing-script injection", () => {
  const album = {
    title: "</script><script>alert('x')</script>",
    tier: "replica",
    layout: "mounted",
    sourceType: "photos",
    templateId: "garden",
    cover: { dataUrl: "data:image/jpeg;base64,AAA", title: "Cover" },
    items: [{
      id: "item-1",
      title: "Grandma & Grandpa",
      caption: "A favorite day",
      sourceName: "photo.jpg",
      pageLabel: "Page 1",
      width: 1200,
      height: 800,
      dataUrl: "data:image/jpeg;base64,BBB",
    }],
  };
  const html = buildPortableAlbumDocument(album);
  assert.ok(html.includes('href="https://good-enough-productions.github.io/shelfkeep-alpha/"'));
  assert.ok(html.includes("is-fullscreen"));
  assert.ok(html.includes("state.position=mapPosition(state.mode,state.position,mode)"));
  assert.ok(html.includes("End of album"));
  assert.match(html, /Double page/);
  assert.match(html, /data:image\/jpeg;base64,BBB/);
  assert.doesNotMatch(html, /<script>alert\('x'\)<\/script>/);
  assert.match(html, /&lt;\/script&gt;&lt;script&gt;/);
});

test("estimateExportBytes and buildShareWarningText reflect preset and privacy", () => {
  assert.equal(estimateExportBytes(null, "full"), 0);
  const album = {
    title: "Summer 1995",
    cover: { blob: { size: 200_000 } },
    items: [
      { blob: { size: 400_000 } },
      { blob: { size: 400_000 } },
    ],
  };
  const full = estimateExportBytes(album, "full");
  const compact = estimateExportBytes(album, "compact");
  assert.ok(full > 1_000_000);
  assert.ok(compact < full && compact > 0);
  assert.equal(EXPORT_PRESETS.compact.maxDimension, 1200);

  const note = buildShareWarningText("Summer 1995", compact);
  assert.ok(note.includes("Summer 1995"));
  assert.ok(note.includes(".html"));
  assert.ok(note.includes("no login needed"));
  assert.ok(note.includes("only with people you trust"));
});

test("detectVideoCodecHint, countHeicFiles, and .mov preflight warn clearly", () => {
  assert.ok(detectVideoCodecHint("album.MOV").includes("QuickTime .MOV"));
  assert.ok(detectVideoCodecHint("clip.m4v").includes("H.264"));
  assert.equal(detectVideoCodecHint("album.mp4"), "");

  const files = [
    { name: "IMG_001.HEIC", type: "" },
    { name: "IMG_002.jpg", type: "image/jpeg" },
    { name: "photo.bin", type: "image/heif" },
  ];
  assert.equal(countHeicFiles(files), 2);

  const preflight = formatVideoPreflight(90, 20 * 1024 * 1024, 40, "IMG_001.mov");
  assert.equal(preflight.durationLabel, "1:30");
  assert.ok(preflight.warning.includes("QuickTime .MOV"));
});

test("portable export ships strict CSP, lazy lightbox image, a11y labels, and touch swipe", () => {
  const html = buildPortableAlbumDocument({
    title: "Beta Check",
    layout: "page-scan",
    items: [{ id: "a", title: "Sunset", pageLabel: "Page", dataUrl: "data:image/jpeg;base64,AA==" }],
  });
  assert.ok(html.includes("default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'"));
  assert.ok(!html.includes('id="lb-img"'));
  assert.ok(html.includes('id="lb-media"'));
  assert.ok(html.includes('aria-labelledby="lb-title"'));
  assert.ok(html.includes('aria-label="Next page"'));
  assert.ok(html.includes('aria-label="Previous photo"'));
  assert.ok(html.includes('aria-label="Next photo"'));
  assert.ok(html.includes('touchstart'));
  assert.ok(html.includes('event.target===lightbox'));
  assert.ok(html.includes('document.getElementById("lb-media").innerHTML=""'));
  assert.ok(html.includes('kind:"scan-spread"'));
  assert.ok(html.includes('class="corners"'));
  assert.ok(html.includes('cover-embossed'));
});

test("isCameraFilename and friendlyAlbumTitle clean up raw phone video names", () => {
  assert.equal(isCameraFilename("PXL_20261231_042705194.TS.mp4"), true);
  assert.equal(isCameraFilename("IMG_4821.MOV"), true);
  assert.equal(isCameraFilename("20250412_193012.mp4"), true);
  assert.equal(isCameraFilename("Grandma_1995_Album.mp4"), false);

  assert.equal(friendlyAlbumTitle("PXL_20261231_042705194.TS.mp4"), "Family Keepsake Album");
  assert.equal(friendlyAlbumTitle("Grandma_1995_Album.mp4"), "Grandma 1995 Album");
});

test("portable export persists coverStyle and coverTheme for matched hardcovers", () => {
  const html = buildPortableAlbumDocument({
    title: "Rose Album",
    templateId: "midnight",
    coverStyle: "matched",
    coverTheme: { coverHex: "#a86b6e", coverDarkHex: "#794d4f", accentHex: "#f5ebd6", material: "leather" },
    items: [{ id: "1", title: "Page 1", dataUrl: "data:image/jpeg;base64,AA==" }],
  });
  assert.ok(html.includes('"coverStyle":"matched"'));
  assert.ok(html.includes('"coverHex":"#a86b6e"'));
  assert.ok(html.includes('"material":"leather"'));
});

test("buildHeicNotice and checkStorageQuotaWarning enforce offline privacy guardrails", () => {
  assert.equal(buildHeicNotice(0), "");
  assert.ok(buildHeicNotice(1).includes("1 HEIC/HEIF photo"));
  assert.ok(buildHeicNotice(3).includes("connect-src 'none'"));

  const okQuota = checkStorageQuotaWarning(200, 1000);
  assert.equal(okQuota.warn, false);
  const highQuota = checkStorageQuotaWarning(900, 1000);
  assert.equal(highQuota.warn, true);
  assert.ok(highQuota.message.includes("90% full"));
  assert.ok(highQuota.message.includes("Export"));
  assert.equal(checkStorageQuotaWarning(100, 0).warn, false);
});

test("canUseWebCodecsSampler, estimateFrameSharpness, and selectPausePlateaus work accurately", () => {
  assert.equal(typeof canUseWebCodecsSampler(), "boolean");
  assert.equal(estimateFrameSharpness(null, 2, 2), 0);
  const flat = new Uint8Array([100, 100, 100, 100]);
  const sharp = new Uint8Array([0, 255, 255, 0]);
  assert.equal(estimateFrameSharpness(flat, 2, 2), 0);
  assert.ok(estimateFrameSharpness(sharp, 2, 2) > 10000);

  const p1 = new Uint8Array([20, 20, 20, 20]);
  const p2 = new Uint8Array([220, 220, 220, 220]);
  const frames = [
    { time: 1.0, signature: p1, sharpness: 10 },
    { time: 1.5, signature: p1, sharpness: 42 },
    { time: 2.0, signature: p1, sharpness: 15 },
    { time: 3.0, signature: p2, sharpness: 12 },
    { time: 3.5, signature: p2, sharpness: 55 },
  ];
  const picked = selectPausePlateaus(frames, { motionThreshold: 0.05, minPlateauLength: 2 });
  assert.deepEqual(picked.map((f) => f.time), [1.5, 3.5]);

  // Short-clip fallback when no plateau reaches minPlateauLength
  const shortPicked = selectPausePlateaus([{ time: 0.5, signature: p1, sharpness: 9 }], { minPlateauLength: 2 });
  assert.equal(shortPicked.length, 1);
  assert.equal(shortPicked[0].time, 0.5);
  assert.deepEqual(selectPausePlateaus([]), []);
});

test("portable export supports optional B2B whiteLabel footer branding", () => {
  const html = buildPortableAlbumDocument({
    title: "Client Album",
    whiteLabel: { studioName: "Harbor Photo Co", studioUrl: "https://harbor.example" },
    items: [{ id: "1", title: "Photo 1", dataUrl: "data:image/jpeg;base64,AA==" }],
  });
  assert.ok(html.includes("Curated by"));
  assert.ok(html.includes("Harbor Photo Co"));
  assert.ok(html.includes('href="https://harbor.example"'));
  assert.ok(!html.includes("Made privately with"));
});

test("portable export ships Rotate 90 controls and persists item/global rotation", () => {
  assert.equal(normalizeRotation(0), 0);
  assert.equal(normalizeRotation(90), 90);
  assert.equal(normalizeRotation(450), 90);
  assert.equal(normalizeRotation(-90), 270);
  assert.equal(normalizeRotation(180), 180);

  const html = buildPortableAlbumDocument({
    title: "Sideways Pan",
    globalRotation: 90,
    items: [{ id: "p1", title: "Mermaid", rotation: 180, dataUrl: "data:image/jpeg;base64,AA==" }],
  });
  assert.ok(html.includes('id="rotate-all"'));
  assert.ok(html.includes('id="lb-rotate"'));
  assert.ok(html.includes('"globalRotation":90'));
  assert.ok(html.includes('"rotation":180'));
  assert.ok(html.includes("shelfkeep-rot:"));
});

test("selectPausePlateaus prefers clean frames over sharp frames with hands", () => {
  const p = new Uint8Array([100, 100, 100, 100]);
  const frames = [
    { time: 6.5, signature: p, sharpness: 38, skinToneRatio: 0.01 },
    { time: 9.0, signature: p, sharpness: 44, skinToneRatio: 0.28 }, // hand reaches in
    { time: 11.5, signature: p, sharpness: 35, skinToneRatio: 0.0 },
  ];
  const picked = selectPausePlateaus(frames, { motionThreshold: 0.05, minPlateauLength: 2 });
  assert.equal(picked.length, 1);
  assert.equal(picked[0].time, 6.5);
});

test("buildAiCaptionPrompt and applyAiCaptions enrich items offline", () => {
  const album = {
    title: "Last Week of 2026",
    items: [
      { id: "c1", title: "Album photo 1", caption: "", sourceName: "frame-1.jpg" },
      { id: "c2", title: "Album photo 2", caption: "", sourceName: "frame-2.jpg" },
    ],
  };
  const prompt = buildAiCaptionPrompt(album);
  assert.ok(prompt.includes("Last Week of 2026"));
  assert.ok(prompt.includes('id="c1"'));

  const fenced = '```json\n[{"index":1,"title":"2027 Resolutions Card","caption":"Read and cook pasta with my Daddy."},{"id":"c2","title":"Mermaid Coloring Sheet","caption":"Colored in pastel markers."}]\n```';
  const res = applyAiCaptions(album.items, fenced);
  assert.equal(res.error, "");
  assert.equal(res.updatedCount, 2);
  assert.equal(album.items[0].title, "2027 Resolutions Card");
  assert.equal(album.items[0].caption, "Read and cook pasta with my Daddy.");
  assert.equal(album.items[1].title, "Mermaid Coloring Sheet");

  const bad = applyAiCaptions(album.items, "not json");
  assert.equal(bad.updatedCount, 0);
  assert.ok(bad.error.includes("Invalid JSON"));
});

test("perceptual crop fingerprints collapse shifted dupes and keep distinct pastel cards separate", () => {
  const makeBuf = (w, h, r, g, b) => {
    const buf = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      const o = i * 4;
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
    }
    return buf;
  };
  const rect = (buf, w, h, x, y, rw, rh, r, g, b) => {
    for (let yy = Math.max(0, y); yy < Math.min(h, y + rh); yy += 1) {
      for (let xx = Math.max(0, x); xx < Math.min(w, x + rw); xx += 1) {
        const o = (yy * w + xx) * 4;
        buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
      }
    }
  };

  // Detailed drawing A + shifted copy A' (4px shift on 80x80)
  const a = makeBuf(80, 80, 244, 242, 238);
  rect(a, 80, 80, 10, 12, 24, 56, 35, 70, 150);
  rect(a, 80, 80, 42, 20, 26, 20, 210, 65, 55);
  rect(a, 80, 80, 44, 48, 22, 18, 40, 155, 85);

  const aShifted = makeBuf(80, 80, 244, 242, 238);
  rect(aShifted, 80, 80, 14, 15, 24, 56, 35, 70, 150);
  rect(aShifted, 80, 80, 46, 23, 26, 20, 210, 65, 55);
  rect(aShifted, 80, 80, 48, 51, 22, 18, 40, 155, 85);

  const fpA = createCropFingerprint(a, 80, 80);
  const fpAShifted = createCropFingerprint(aShifted, 80, 80);
  assert.equal(dhashDistance(fpA.dhash, fpA.dhash), 0);
  assert.equal(compareCropFingerprints(fpA, fpA).isDuplicate, true);
  assert.equal(compareCropFingerprints(fpA, fpAShifted).isDuplicate, true);

  // Two distinct mostly-white pastel cards (pink scribble vs light blue/yellow sheet)
  const pinkCard = makeBuf(80, 60, 242, 240, 236);
  rect(pinkCard, 80, 60, 18, 16, 44, 28, 228, 175, 180);
  rect(pinkCard, 80, 60, 24, 22, 32, 4, 195, 82, 92);

  const blueYellowCard = makeBuf(80, 60, 242, 240, 236);
  rect(blueYellowCard, 80, 60, 6, 8, 28, 44, 185, 212, 236);
  rect(blueYellowCard, 80, 60, 48, 34, 24, 18, 242, 230, 165);

  const fpPink = createCropFingerprint(pinkCard, 80, 60);
  const fpBlue = createCropFingerprint(blueYellowCard, 80, 60);
  assert.equal(compareCropFingerprints(fpPink, fpBlue).isDuplicate, false);
  assert.equal(compareCropFingerprints(fpA, fpPink).isDuplicate, false);
  assert.equal(compareCropFingerprints(null, fpPink).isDuplicate, false);
});
