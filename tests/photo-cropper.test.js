import test from "node:test";
import assert from "node:assert/strict";

import {
  cropNormalizedBox,
  detectPrintBoxes,
  isBlankAlbumPage,
  sampleCoverTheme,
} from "../photo-cropper.js";

function makeCanvasBuffer(w, h, r, g, b) {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    const o = i * 4;
    buf[o] = r;
    buf[o + 1] = g;
    buf[o + 2] = b;
    buf[o + 3] = 255;
  }
  return buf;
}

function fillRect(buf, w, h, x, y, rw, rh, r, g, b) {
  const xEnd = Math.min(w, x + rw);
  const yEnd = Math.min(h, y + rh);
  for (let yy = Math.max(0, y); yy < yEnd; yy += 1) {
    for (let xx = Math.max(0, x); xx < xEnd; xx += 1) {
      const o = (yy * w + xx) * 4;
      buf[o] = r;
      buf[o + 1] = g;
      buf[o + 2] = b;
      buf[o + 3] = 255;
    }
  }
}

function fillTexturedPhoto(buf, w, h, x, y, rw, rh, r, g, b) {
  fillRect(buf, w, h, x, y, rw, rh, r, g, b);
  // Add realistic interior contrast (horizon + subject block) so hasPhotoDetail keeps real prints
  fillRect(buf, w, h, x + 4, y + Math.floor(rh * 0.55), rw - 8, Math.floor(rh * 0.35), Math.max(0, r - 45), Math.max(0, g - 35), Math.max(0, b - 25));
  fillRect(buf, w, h, x + Math.floor(rw * 0.3), y + Math.floor(rh * 0.2), Math.floor(rw * 0.4), Math.floor(rh * 0.45), Math.min(255, r + 40), Math.min(255, g + 35), Math.min(255, b + 30));
}

test("isBlankAlbumPage detects blank cream pages and rejects pages with photos", () => {
  const blank = makeCanvasBuffer(160, 120, 238, 230, 210);
  assert.equal(isBlankAlbumPage(blank, 160, 120), true);

  fillTexturedPhoto(blank, 160, 120, 20, 20, 55, 45, 45, 90, 120);
  assert.equal(isBlankAlbumPage(blank, 160, 120), false);
});

test("sampleCoverTheme reads rose-pink cover center and ignores outer dark oak wood", () => {
  const w = 200;
  const h = 200;
  const buf = makeCanvasBuffer(w, h, 96, 62, 34); // dark oak tabletop
  fillRect(buf, w, h, 28, 28, 144, 144, 178, 108, 114); // vintage rose-pink cover
  const theme = sampleCoverTheme(buf, w, h);
  const r = parseInt(theme.coverHex.slice(1, 3), 16);
  const g = parseInt(theme.coverHex.slice(3, 5), 16);
  const b = parseInt(theme.coverHex.slice(5, 7), 16);
  assert.ok(r > g && r > b, `Expected rose-mauve hex, got ${theme.coverHex}`);
  assert.equal(theme.material, "leather");
  assert.equal(theme.isLikelyCover, true);
  assert.ok(theme.coverDarkHex.startsWith("#") && theme.accentHex.startsWith("#"));
});

test("sampleCoverTheme marks cluttered tabletop and flat grey frames as not a cover", () => {
  const w = 200;
  const h = 200;
  const tabletop = makeCanvasBuffer(w, h, 118, 82, 48); // oak wood
  fillRect(tabletop, w, h, 64, 64, 72, 72, 245, 244, 240); // bright white drawing centered
  assert.equal(sampleCoverTheme(tabletop, w, h).isLikelyCover, false);

  const flatGrey = makeCanvasBuffer(w, h, 152, 150, 146);
  assert.equal(sampleCoverTheme(flatGrey, w, h).isLikelyCover, false);
});

test("detectPrintBoxes extracts intact fridge-art sheets on wood and ignores edge-clipped sheets", () => {
  const w = 320;
  const h = 200;
  const buf = makeCanvasBuffer(w, h, 132, 92, 54); // warm oak tabletop
  // Intact white drawing #1 (left) with thick black bell outline running across middle
  fillRect(buf, w, h, 24, 34, 92, 132, 244, 242, 236);
  fillRect(buf, w, h, 38, 70, 64, 3, 25, 25, 25); // horizontal black marker line
  fillRect(buf, w, h, 50, 110, 40, 3, 25, 25, 25); // word "bell" stroke
  // Intact white drawing #2 (middle-right)
  fillRect(buf, w, h, 148, 30, 96, 138, 242, 240, 234);
  fillRect(buf, w, h, 168, 60, 56, 3, 30, 30, 30);
  // Partial cut-off drawing touching right edge of the pan
  fillRect(buf, w, h, 280, 36, 40, 128, 244, 242, 236);

  const autoBoxes = detectPrintBoxes(buf, w, h, { contentType: "auto" });
  const looseBoxes = detectPrintBoxes(buf, w, h, { contentType: "loose" });
  assert.equal(autoBoxes.length, 2, `Auto mode expected 2 intact drawings, got ${JSON.stringify(autoBoxes)}`);
  assert.equal(looseBoxes.length, 2, `Loose mode expected 2 intact drawings, got ${JSON.stringify(looseBoxes)}`);
  assert.ok(autoBoxes[0].x < autoBoxes[1].x);
  assert.ok(autoBoxes[0].h > 0.55, `Bell drawing must stay whole, got h=${autoBoxes[0].h}`);
});

test("detectPrintBoxes finds 4 prints in reading order on a cream album page", () => {
  const w = 240;
  const h = 320;
  const buf = makeCanvasBuffer(w, h, 85, 58, 36);
  fillRect(buf, w, h, 10, 10, w - 20, h - 20, 235, 226, 206);
  fillRect(buf, w, h, 119, 10, 2, h - 20, 40, 32, 24);
  fillTexturedPhoto(buf, w, h, 26, 40, 74, 96, 65, 110, 145);
  fillTexturedPhoto(buf, w, h, 134, 42, 74, 94, 155, 82, 68);
  fillTexturedPhoto(buf, w, h, 28, 178, 72, 92, 62, 120, 78);
  fillTexturedPhoto(buf, w, h, 136, 180, 74, 92, 98, 72, 132);

  const boxes = detectPrintBoxes(buf, w, h);
  assert.equal(boxes.length, 4, `Expected 4 prints, got ${boxes.length}: ${JSON.stringify(boxes)}`);
  assert.ok(boxes[0].x < boxes[1].x, "Top row should sort left-to-right");
  assert.ok(boxes[0].y < boxes[2].y, "Top row should come before bottom row");
  assert.ok(boxes[2].x < boxes[3].x, "Bottom row should sort left-to-right");
});

test("detectPrintBoxes rejects blank yellowed cream strip next to real photos", () => {
  const w = 240;
  const h = 300;
  const buf = makeCanvasBuffer(w, h, 236, 228, 208);
  // Flat slightly yellowed cream strip (no real photo detail)
  fillRect(buf, w, h, 156, 26, 56, 220, 200, 190, 168);
  // One genuine textured photo on the left
  fillTexturedPhoto(buf, w, h, 28, 52, 96, 128, 78, 110, 135);
  const boxes = detectPrintBoxes(buf, w, h);
  assert.equal(boxes.length, 1, `Expected only the real photo, got ${JSON.stringify(boxes)}`);
  assert.ok(boxes[0].x < 0.3);
});

test("detectPrintBoxes splits a 3-photo overlapping vertical stack into 3 prints", () => {
  const w = 220;
  const h = 360;
  const buf = makeCanvasBuffer(w, h, 238, 231, 214); // cream album page
  // 3 stacked prints touching with zero gap and sharp luminance boundaries
  fillTexturedPhoto(buf, w, h, 46, 36, 126, 92, 62, 74, 92);    // dark slate print
  fillTexturedPhoto(buf, w, h, 46, 128, 126, 92, 164, 138, 112); // warm bright print
  fillTexturedPhoto(buf, w, h, 46, 220, 126, 92, 54, 68, 58);    // dark forest print

  const boxes = detectPrintBoxes(buf, w, h);
  assert.equal(boxes.length, 3, `Expected 3 split prints, got ${boxes.length}: ${JSON.stringify(boxes)}`);
  assert.ok(boxes[0].y < boxes[1].y && boxes[1].y < boxes[2].y);
});

test("detectPrintBoxes keeps edge wood tabletop separate from mounted prints", () => {
  const w = 240;
  const h = 320;
  const buf = makeCanvasBuffer(w, h, 88, 56, 32); // thick dark wood border on left & right
  fillRect(buf, w, h, 26, 16, 188, 288, 235, 226, 206); // cream page
  fillTexturedPhoto(buf, w, h, 42, 46, 110, 96, 65, 95, 130);
  fillTexturedPhoto(buf, w, h, 52, 174, 110, 96, 125, 76, 68);
  const boxes = detectPrintBoxes(buf, w, h);
  assert.equal(boxes.length, 2, `Expected 2 prints without tabletop bleed, got ${boxes.length}: ${JSON.stringify(boxes)}`);
});

test("detectPrintBoxes falls back to detecting a bright print on a dark tabletop", () => {
  const w = 200;
  const h = 240;
  const buf = makeCanvasBuffer(w, h, 42, 34, 28);
  fillTexturedPhoto(buf, w, h, 35, 40, 130, 160, 200, 190, 175);
  const boxes = detectPrintBoxes(buf, w, h);
  assert.equal(boxes.length, 1);
  assert.ok(boxes[0].w > 0.5 && boxes[0].h > 0.5);
});

test("cropNormalizedBox clamps safely and enforces minPixels", () => {
  const ok = cropNormalizedBox(1000, 800, { x: 0.1, y: 0.2, w: 0.5, h: 0.5 }, 140);
  assert.deepEqual(ok, { sx: 100, sy: 160, sw: 500, sh: 400 });

  const clamped = cropNormalizedBox(1000, 800, { x: 0.8, y: 0.8, w: 0.5, h: 0.5 }, 100);
  assert.deepEqual(clamped, { sx: 800, sy: 640, sw: 200, sh: 160 });

  assert.equal(cropNormalizedBox(1000, 800, { x: 0.1, y: 0.1, w: 0.05, h: 0.05 }, 140), null);
});
